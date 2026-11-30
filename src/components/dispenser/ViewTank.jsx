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
import { Switch } from "@/components/ui/switch"
import axios from "@/lib/axios"
import {
  getDispenserFillPercent,
  getDispenserFillRatioClamped,
  getStatusLabel,
  getStatusPillClass,
  getTankLabel,
  getTankTier,
  mergeTankIntoDispenser,
} from "@/lib/dispenserLevel"
import { ChevronRight, Droplets, Eye, Loader2 } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useSelector } from "react-redux"
import { useLocation, useNavigate } from "react-router-dom"
import { toast } from "react-toastify"
import Tank from "./TankPage"
import useUnit from "@/hooks/useUnit"

const ViewTank = ({ dispenser, tank, triggerVariant = "ghost" }) => {
  const { label } = useUnit()
  const token = useSelector((state) => state.authentication.token)
  const navigate = useNavigate()
  const location = useLocation()
  const [settingsLoading, setSettingsLoading] = useState(false)
  const [updateLoading, setUpdateLoading] = useState(false)

  const view = mergeTankIntoDispenser(dispenser, tank)
  const resolvedTank = tank ?? view.tank

  const cap = Number(view.capacity) || 0
  const level = Number(view.current_level) || 0
  const tierPct = getDispenserFillPercent(cap, level)
  const displayPct = getDispenserFillRatioClamped(cap, level)
  const statusLabel = getStatusLabel(tierPct)
  const pillClass = getStatusPillClass(tierPct)
  const tier = getTankTier(tierPct)
  const tankLabel = getTankLabel(view, label)
  const remaining = Math.max(0, cap - level)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      tank_name: resolvedTank?.name ?? tankLabel,
      capacity: view.capacity ?? "",
    },
  })

  const refresh = () => navigate(location.pathname + location.search, { replace: true })

  const handleEmptySaleToggle = () => {
    const data = {
      business_id: dispenser.business_id,
      location_id: dispenser.location_id,
      tank_id: resolvedTank?.id,
      dispenser_id: dispenser.id,
    }
    setSettingsLoading(true)
    axios
      .post("api/business/update_tank/setting", data, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((response) => {
        setSettingsLoading(false)
        if (response.status === 200) {
          toast.success("Tank settings updated")
          refresh()
        } else {
          toast.error("Could not update tank settings")
        }
      })
      .catch(() => {
        setSettingsLoading(false)
        toast.error("Could not update tank settings")
      })
  }

  const onUpdateTank = (data) => {
    const payload = {
      business_id: dispenser.business_id,
      location_id: dispenser.location_id,
      tank_id: resolvedTank?.id,
      dispenser_id: dispenser.id,
      name: data.tank_name?.trim() ?? "",
      capacity: data.capacity,
    }
    setUpdateLoading(true)
    axios
      .post("api/business/update_tank", payload, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((response) => {
        setUpdateLoading(false)
        if (response.status === 200) {
          toast.success("Tank updated successfully")
          refresh()
        } else {
          toast.error("Could not update tank")
        }
      })
      .catch((err) => {
        setUpdateLoading(false)
        const msg = err?.response?.data?.errors?.[0] ?? "Could not update tank"
        toast.error(msg)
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
                View tank
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
            </>
          ) : (
            <>
              <Eye className="h-4 w-4 shrink-0" aria-hidden />
              View tank
            </>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Droplets className="h-5 w-5 text-sky-600" aria-hidden />
            Tank details
          </DialogTitle>
          <DialogDescription>
            Inventory, settings, and updates for {tankLabel}.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-slate-900">{tankLabel}</p>
              <p className="text-xs text-slate-500">
                Linked pump: <span className="font-medium text-slate-700">{dispenser.name}</span>
              </p>
            </div>
            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${pillClass}`}>
              {statusLabel}
            </span>
          </div>

          <div className="flex justify-center">
            <Tank dispenser={view} />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Capacity", `${cap.toFixed(0)} ${label}`],
              ["Current", `${level.toFixed(2)} ${label}`],
              ["Remaining", `${remaining.toFixed(2)} ${label}`],
              ["Fill", `${displayPct.toFixed(1)}%`],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2 text-center"
              >
                <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">{label}</p>
                <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900">{value}</p>
              </div>
            ))}
          </div>

          {tier === "low" ? (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
              Tank is below 30% — schedule a supply soon.
            </p>
          ) : null}

          <div className="rounded-xl border border-slate-200 p-4">
            <h3 className="text-sm font-semibold text-slate-900">Tank settings</h3>
            <p className="mt-1 text-xs text-slate-500">
              When enabled, sales beyond batch quantity are recorded as excess instead of spilling to the next supply.
            </p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-slate-700">Allow empty sales</span>
              <Switch
                checked={view.empty_sale === "true"}
                disabled={settingsLoading}
                onCheckedChange={handleEmptySaleToggle}
              />
            </div>
          </div>

          <form onSubmit={handleSubmit(onUpdateTank)} className="rounded-xl border border-slate-200 p-4">
            <h3 className="text-sm font-semibold text-slate-900">Update tank</h3>
            <p className="mt-1 text-xs text-slate-500">Change the tank name or capacity.</p>
            <div className="mt-4 grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="tank_name">Tank name</Label>
                <Input
                  id="tank_name"
                  {...register("tank_name", { required: true })}
                  placeholder="e.g. Main storage tank"
                />
                {errors.tank_name ? (
                  <p className="text-xs text-rose-600">Tank name is required.</p>
                ) : null}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="capacity">Capacity ({label})</Label>
                <Input
                  id="capacity"
                  type="number"
                  step="0.01"
                  min={level}
                  {...register("capacity", { required: true, min: level })}
                  placeholder="e.g. 5000"
                />
                {errors.capacity ? (
                  <p className="text-xs text-rose-600">
                    Capacity is required and must be at least {level.toFixed(2)} {label}.
                  </p>
                ) : null}
              </div>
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

export default ViewTank
