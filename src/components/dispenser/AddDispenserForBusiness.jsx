import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import axios from "@/lib/axios"
import { getLocationTanks } from "@/lib/request"
import { CheckCircle2, Fuel, Loader2, Plus, RotateCcw } from "lucide-react"
import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { useSelector } from "react-redux"

import useUnit from "@/hooks/useUnit"

const AddDispenserForBusiness = ({
  business_id,
  locations = [],
  defaultLocationId = null,
  onSuccess,
  triggerClassName,
}) => {
  const { label } = useUnit()
  const token = useSelector((state) => state.authentication.token)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [tanksLoading, setTanksLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState(null)
  const [tanks, setTanks] = useState([])

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      location_id: defaultLocationId ? String(defaultLocationId) : locations[0] ? String(locations[0].id) : "",
      tank_id: "",
      name: "",
    },
  })

  const locationId = watch("location_id")

  useEffect(() => {
    if (defaultLocationId) {
      setValue("location_id", String(defaultLocationId))
    }
  }, [defaultLocationId, setValue])

  useEffect(() => {
    if (!open || !locationId) return

    let cancelled = false
    setTanksLoading(true)
    getLocationTanks(token, business_id, Number(locationId)).then((res) => {
      if (cancelled) return
      const list = res.success && Array.isArray(res.data) ? res.data : []
      setTanks(list)
      setValue("tank_id", list[0] ? String(list[0].id) : "")
      setTanksLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [open, locationId, token, business_id, setValue])

  const resetForm = () => {
    setSuccess(false)
    setError(null)
    reset({
      location_id: defaultLocationId ? String(defaultLocationId) : locations[0] ? String(locations[0].id) : "",
      tank_id: tanks[0] ? String(tanks[0].id) : "",
      name: "",
    })
  }

  const handleOpenChange = (next) => {
    setOpen(next)
    if (!next) resetForm()
  }

  const onSubmit = async (data) => {
    setError(null)
    setLoading(true)

    const payload = {
      business_id,
      location_id: Number(data.location_id),
      tank_id: Number(data.tank_id),
      name: data.name?.trim() ?? "",
    }

    try {
      const res = await axios.post("api/business/add_dispenser", payload, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (res.status === 200) {
        setSuccess(true)
        onSuccess?.()
      } else {
        setError("Could not add dispenser. Please try again.")
      }
    } catch (err) {
      setError(err?.response?.data?.errors?.[0] ?? "Could not add dispenser. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  if (!Array.isArray(locations) || locations.length === 0) {
    return null
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" size="sm" className={`gap-2 shadow-sm ${triggerClassName ?? ""}`}>
          <Plus className="h-4 w-4" aria-hidden />
          Add dispenser
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Fuel className="h-5 w-5 text-indigo-600" aria-hidden />
            Add dispenser
          </DialogTitle>
          <DialogDescription>Link a new pump to an existing tank at one of your locations.</DialogDescription>
        </DialogHeader>

        {success ? (
          <div className="space-y-4 py-2">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
              <div>
                <p className="font-medium text-emerald-900">Dispenser added</p>
                <p className="mt-1 text-sm text-emerald-800">The pump is linked to the selected tank.</p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                Close
              </Button>
              <Button type="button" onClick={resetForm} className="gap-2">
                <RotateCcw className="h-4 w-4" aria-hidden />
                Add another
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {error ? (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800" role="alert">
                {error}
              </p>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="add-disp-loc">Location</Label>
              <select
                id="add-disp-loc"
                className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/20"
                {...register("location_id", { required: true })}
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={String(loc.id)}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="add-disp-tank">Tank</Label>
              {tanksLoading ? (
                <p className="flex items-center gap-2 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  Loading tanks…
                </p>
              ) : tanks.length === 0 ? (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                  No tanks at this location yet. Add a tank first, then link a dispenser.
                </p>
              ) : (
                <select
                  id="add-disp-tank"
                  className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/20"
                  {...register("tank_id", { required: true })}
                >
                  {tanks.map((tank) => (
                    <option key={tank.id} value={String(tank.id)}>
                      {tank.name} ({Number(tank.capacity).toFixed(0)} {label})
                    </option>
                  ))}
                </select>
              )}
              {errors.tank_id ? <p className="text-xs text-rose-600">Select a tank.</p> : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="add-disp-name">Pump name</Label>
              <Input
                id="add-disp-name"
                {...register("name", { required: true })}
                type="text"
                autoComplete="off"
                placeholder="e.g. Pump 1"
                className="border-slate-200"
              />
              {errors.name ? <p className="text-xs text-rose-600">Pump name is required.</p> : null}
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading || tanksLoading || tanks.length === 0} className="gap-2">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                Save dispenser
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default AddDispenserForBusiness
