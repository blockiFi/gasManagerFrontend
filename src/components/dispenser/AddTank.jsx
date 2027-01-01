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
import { addTank } from "@/lib/request"
import { Droplets, Loader2, Plus } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useSelector } from "react-redux"
import { useLocation, useNavigate } from "react-router-dom"
import { toast } from "react-toastify"

import useUnit from "@/hooks/useUnit"

const AddTank = ({ business_id, location_id }) => {
  const { label } = useUnit()
  const token = useSelector((state) => state.authentication.token)
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: { name: "", capacity: "" },
  })

  const refresh = () => navigate(location.pathname + location.search, { replace: true })

  const handleOpenChange = (next) => {
    setOpen(next)
    if (!next) reset({ name: "", capacity: "" })
  }

  const onSubmit = async (data) => {
    setLoading(true)
    const result = await addTank(token, {
      business_id,
      location_id,
      name: data.name?.trim() ?? "",
      capacity: data.capacity,
    })
    setLoading(false)

    if (result.success) {
      toast.success("Tank added successfully")
      handleOpenChange(false)
      refresh()
    } else {
      toast.error(result.error ?? "Could not add tank")
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="gap-2">
          <Plus className="h-4 w-4" aria-hidden />
          Add tank
        </Button>
      </DialogTrigger>
      <DialogContent variant="panel">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Droplets className="h-5 w-5 text-sky-600" aria-hidden />
            Add tank
          </DialogTitle>
          <DialogDescription>
            Register gas storage for this location. Link pumps when adding dispensers.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="loc-tank-name">Tank name</Label>
            <Input
              id="loc-tank-name"
              {...register("name", { required: true })}
              type="text"
              placeholder="e.g. Main storage"
            />
            {errors.name ? <p className="text-xs text-rose-600">Tank name is required.</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="loc-tank-cap">Capacity ({label})</Label>
            <Input
              id="loc-tank-cap"
              {...register("capacity", { required: true, min: 0.01 })}
              type="number"
              min="0"
              step="0.01"
            />
            {errors.capacity ? <p className="text-xs text-rose-600">Capacity is required.</p> : null}
          </div>

          <DialogFooter className="mt-auto gap-2">
            <Button type="submit" disabled={loading} className="gap-2">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
              Save tank
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default AddTank
