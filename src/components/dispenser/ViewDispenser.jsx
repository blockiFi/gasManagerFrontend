/* eslint-disable react/prop-types -- dispenser is API model shape */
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
import { ChevronRight, Eye, Fuel, Loader2 } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useSelector } from "react-redux"
import { useLocation, useNavigate } from "react-router-dom"
import { toast } from "react-toastify"
import { getTankLabel } from "@/lib/dispenserLevel"

const ViewDispenser = ({ dispenser, triggerVariant = "outline" }) => {
  const token = useSelector((state) => state.authentication.token)
  const navigate = useNavigate()
  const location = useLocation()
  const [updateLoading, setUpdateLoading] = useState(false)
  const tankLabel = getTankLabel(dispenser)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: dispenser.name ?? "",
    },
  })

  const refresh = () => navigate(location.pathname + location.search, { replace: true })

  const onUpdateDispenser = (data) => {
    const payload = {
      dispenser_id: dispenser.id,
      name: data.name?.trim() ?? "",
    }
    setUpdateLoading(true)
    axios
      .post("api/business/update_dispenser", payload, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((response) => {
        setUpdateLoading(false)
        if (response.status === 200) {
          toast.success("Dispenser updated successfully")
          refresh()
        } else {
          toast.error("Could not update dispenser")
        }
      })
      .catch(() => {
        setUpdateLoading(false)
        toast.error("Could not update dispenser")
      })
  }

  const triggerClasses =
    triggerVariant === "ghost"
      ? "w-full justify-between gap-2 rounded-lg border border-transparent bg-transparent px-2 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
      : "w-full gap-2 rounded-lg border-slate-200 font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant={triggerVariant === "ghost" ? "ghost" : "outline"}
          className={triggerClasses}
        >
          {triggerVariant === "ghost" ? (
            <>
              <span className="flex items-center gap-2">
                <Eye className="h-4 w-4 shrink-0 opacity-70" aria-hidden />
                View dispenser
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
            </>
          ) : (
            <>
              <Eye className="h-4 w-4 shrink-0" aria-hidden />
              View dispenser
            </>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Fuel className="h-5 w-5 text-indigo-600" aria-hidden />
            Dispenser details
          </DialogTitle>
          <DialogDescription>
            Pump settings for {dispenser.name}. Tank inventory is managed separately.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2">
            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">Linked tank</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">{tankLabel}</p>
          </div>

          <form onSubmit={handleSubmit(onUpdateDispenser)} className="rounded-xl border border-slate-200 p-4">
            <h3 className="text-sm font-semibold text-slate-900">Update dispenser</h3>
            <p className="mt-1 text-xs text-slate-500">Change the pump display name.</p>
            <div className="mt-4 grid gap-2">
              <Label htmlFor="dispenser_name">Dispenser name</Label>
              <Input
                id="dispenser_name"
                {...register("name", { required: true })}
                placeholder="e.g. Pump 1"
              />
              {errors.name ? (
                <p className="text-xs text-rose-600">Dispenser name is required.</p>
              ) : null}
            </div>
            <DialogFooter className="mt-4 sm:justify-start">
              <Button type="submit" disabled={updateLoading}>
                {updateLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Save changes
              </Button>
            </DialogFooter>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default ViewDispenser
