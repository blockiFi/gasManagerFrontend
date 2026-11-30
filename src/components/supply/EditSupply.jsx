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
import { Textarea } from "@/components/ui/textarea"
import useUnit from "@/hooks/useUnit"
import { getLocationTanks, updatePendingSupply } from "@/lib/request"
import { Loader2, Pencil } from "lucide-react"
import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { useSelector } from "react-redux"
import { toast } from "react-toastify"

const selectClass =
  "flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 shadow-sm focus:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"

function toDateInputValue(raw) {
  if (!raw) return ""
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return ""
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${d.getFullYear()}-${m}-${day}`
}

const EditSupply = ({ supply, business_id, locations, suppliers, onSuccess }) => {
  const { label } = useUnit()
  const token = useSelector((state) => state.authentication.token)
  const locList = locations?.data ?? []
  const supList = suppliers?.data ?? []
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [tanksLoading, setTanksLoading] = useState(false)
  const [tanks, setTanks] = useState([])

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    reset,
  } = useForm()

  const loadTanksForLocation = async (locationId, preferredTankId = null) => {
    if (!locationId || !business_id) {
      setTanks([])
      return []
    }
    setTanksLoading(true)
    const res = await getLocationTanks(token, business_id, locationId)
    setTanksLoading(false)
    const list = res.success && Array.isArray(res.data) ? res.data : []
    setTanks(list)
    const preferred = preferredTankId
      ? list.find((t) => String(t.id) === String(preferredTankId))
      : null
    if (preferred) {
      setValue("tank_id", String(preferred.id))
    } else if (list[0]) {
      setValue("tank_id", String(list[0].id))
    } else {
      setValue("tank_id", "")
    }
    return list
  }

  useEffect(() => {
    if (!open || !supply) return
    const locId = String(supply.location_id ?? supply.location?.id ?? "")
    const tankId = String(supply.tank_id ?? supply.tank?.id ?? "")
    reset({
      location_id: locId,
      tank_id: tankId,
      supplier_id: String(supply.supplier_id ?? supply.supplier?.id ?? ""),
      quantity: supply.quantity ?? "",
      amount: supply.amount ?? "",
      purchased_at: toDateInputValue(supply.purchased_at),
      note: supply.note ?? "",
    })
    loadTanksForLocation(locId, tankId)
  }, [open, supply, reset, business_id, token])

  const locationField = register("location_id", { required: true })

  const onLocationChange = (e) => {
    const id = e.target.value
    loadTanksForLocation(id)
  }

  const onSubmit = async (data) => {
    setLoading(true)
    const res = await updatePendingSupply(token, {
      business_id,
      supply_id: supply.id,
      location_id: data.location_id,
      tank_id: data.tank_id,
      supplier_id: data.supplier_id,
      quantity: data.quantity,
      amount: data.amount,
      purchased_at: data.purchased_at,
      note: data.note,
    })
    setLoading(false)
    if (res.success) {
      toast.success(res.message ?? "Supply updated.")
      setOpen(false)
      onSuccess?.()
    } else {
      toast.error(res.error ?? "Could not update supply.")
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="border-slate-200 text-slate-700 hover:bg-slate-50">
          <Pencil className="mr-1.5 h-3.5 w-3.5" aria-hidden />
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit pending supply</DialogTitle>
          <DialogDescription>
            Update order details before delivery is confirmed. Supply #{supply?.id}
          </DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-2">
            <Label htmlFor={`edit-supply-location-${supply?.id}`}>Location</Label>
            <select
              id={`edit-supply-location-${supply?.id}`}
              className={selectClass}
              {...locationField}
              onChange={(e) => {
                locationField.onChange(e)
                onLocationChange(e)
              }}
            >
              {locList.map((loc) => (
                <option value={loc.id} key={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor={`edit-supply-tank-${supply?.id}`}>Tank</Label>
            <select
              id={`edit-supply-tank-${supply?.id}`}
              className={selectClass}
              disabled={tanksLoading || tanks.length === 0}
              {...register("tank_id", { required: true })}
            >
              {tanks.length === 0 ? (
                <option value="">No tanks at this location</option>
              ) : (
                tanks.map((t) => (
                  <option value={t.id} key={t.id}>
                    {t.name}
                  </option>
                ))
              )}
            </select>
            {errors.tank_id ? (
              <p className="text-xs text-red-600" role="alert">
                Tank is required
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor={`edit-supply-supplier-${supply?.id}`}>Supplier</Label>
            <select
              id={`edit-supply-supplier-${supply?.id}`}
              className={selectClass}
              {...register("supplier_id", { required: true })}
            >
              {supList.map((s) => (
                <option value={s.id} key={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor={`edit-supply-qty-${supply?.id}`}>Quantity ({label})</Label>
            <Input
              id={`edit-supply-qty-${supply?.id}`}
              type="number"
              inputMode="decimal"
              {...register("quantity", { required: true })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`edit-supply-amount-${supply?.id}`}>Amount paid (₦)</Label>
            <Input
              id={`edit-supply-amount-${supply?.id}`}
              type="number"
              inputMode="decimal"
              {...register("amount", { required: true })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`edit-supply-purchased-${supply?.id}`}>Purchase date</Label>
            <Input
              id={`edit-supply-purchased-${supply?.id}`}
              type="date"
              {...register("purchased_at", { required: true })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`edit-supply-note-${supply?.id}`}>Note (optional)</Label>
            <Textarea
              id={`edit-supply-note-${supply?.id}`}
              rows={3}
              placeholder="Order reference or delivery notes"
              {...register("note")}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-700"
              disabled={loading || tanksLoading || tanks.length === 0}
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default EditSupply
