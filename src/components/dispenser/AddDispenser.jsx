import { Button } from "@/components/ui/button"
import { useForm } from "react-hook-form"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useEffect, useState } from "react"
import { Fuel, Loader2, Plus } from "lucide-react"
import axios from "@/lib/axios"
import { Input } from "../ui/input"
import { Label } from "../ui/label"
import { useSelector } from "react-redux"
import { useLocation, useNavigate } from "react-router-dom"
import { getLocationTanks } from "@/lib/request"
import { toast } from "react-toastify"

import useUnit from "@/hooks/useUnit"

const AddDispenser = ({ business_id, location_id }) => {
  const { label } = useUnit()
  const token = useSelector((state) => state.authentication.token)
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [tanksLoading, setTanksLoading] = useState(false)
  const [tanks, setTanks] = useState([])

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: { tank_id: "", name: "" },
  })

  const refresh = () => navigate(location.pathname + location.search, { replace: true })

  useEffect(() => {
    if (!open) return
    setTanksLoading(true)
    getLocationTanks(token, business_id, location_id).then((res) => {
      const list = res.success && Array.isArray(res.data) ? res.data : []
      setTanks(list)
      setValue("tank_id", list[0] ? String(list[0].id) : "")
      setTanksLoading(false)
    })
  }, [open, token, business_id, location_id, setValue])

  const handleOpenChange = (next) => {
    setOpen(next)
    if (!next) reset({ tank_id: tanks[0] ? String(tanks[0].id) : "", name: "" })
  }

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      const response = await axios.post(
        "api/business/add_dispenser",
        {
          business_id,
          location_id,
          tank_id: Number(data.tank_id),
          name: data.name?.trim() ?? "",
        },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setLoading(false)
      if (response.status === 200) {
        toast.success("Dispenser added successfully")
        handleOpenChange(false)
        refresh()
      } else {
        toast.error("Could not add dispenser")
      }
    } catch (err) {
      setLoading(false)
      toast.error(err?.response?.data?.errors?.[0] ?? "Could not add dispenser")
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" className="gap-2">
          <Plus className="h-4 w-4" aria-hidden />
          Add dispenser
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Fuel className="h-5 w-5 text-indigo-600" aria-hidden />
            Add dispenser
          </DialogTitle>
          <DialogDescription>Link a pump to an existing tank at this location.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="loc-disp-tank">Tank</Label>
            {tanksLoading ? (
              <p className="flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                Loading tanks…
              </p>
            ) : tanks.length === 0 ? (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                No tanks at this location. Add a tank first.
              </p>
            ) : (
              <select
                id="loc-disp-tank"
                className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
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
            <Label htmlFor="loc-disp-name">Pump name</Label>
            <Input
              id="loc-disp-name"
              {...register("name", { required: true })}
              type="text"
              placeholder="e.g. Pump 1"
            />
            {errors.name ? <p className="text-xs text-rose-600">Pump name is required.</p> : null}
          </div>

          <DialogFooter>
            <Button type="submit" disabled={loading || tanksLoading || tanks.length === 0} className="gap-2">
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Add dispenser
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default AddDispenser
