import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { CAPABILITIES } from "@/lib/permissions"
import { normalizeUnit } from "@/lib/unit"
import usePermissions from "@/hooks/usePermissions"
import axios from "@/lib/axios"
import { setUnit } from "@/store/AuthenticationSlice"
import { cn } from "@/lib/utils"
import { Check, Loader2 } from "lucide-react"
import { useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { useLocation, useNavigate } from "react-router-dom"
import { toast } from "react-toastify"

const UNIT_OPTIONS = [
  { value: "kg", label: "Kilograms", short: "kg" },
  { value: "litre", label: "Litres", short: "L" },
]

const UpdateSetting = ({ setting }) => {
  const [loading, setLoading] = useState(false)
  const [value, setInputValue] = useState(setting.value.value)
  const navigate = useNavigate()
  const location = useLocation()
  const token = useSelector((state) => state.authentication.token)
  const dispatch = useDispatch()
  const { can } = usePermissions()
  const canUpdate = can(CAPABILITIES.SETTINGS_UPDATE)
  const isUnitSetting = setting.name === "unit_of_measure"

  const updateSettings = (overrideValue) => {
    const data = {
      setting_id: setting.value.id,
      business_id: setting.value.business_id,
    }

    if (setting.type === "number") {
      data.value = value
    } else if (setting.type === "boolean") {
      data.value = setting.value.value === "true" ? "false" : "true"
    } else if (isUnitSetting) {
      data.value = normalizeUnit(overrideValue ?? value)
    } else {
      data.value = overrideValue ?? value
    }

    setLoading(true)
    axios
      .post("api/get_business/settings/update_settings", data, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((response) => {
        setLoading(false)
        if (response.status) {
          toast.success("Setting saved")
          if (isUnitSetting) {
            dispatch(setUnit(normalizeUnit(data.value)))
          }
          if (setting.type === "boolean") {
            setInputValue(data.value)
          }
          navigate(location.pathname + location.search, { replace: true })
        } else {
          toast.error("Could not save setting")
        }
      })
      .catch(() => {
        setLoading(false)
        toast.error("Could not save setting")
      })
  }

  if (isUnitSetting) {
    const current = normalizeUnit(value)
    if (!canUpdate) {
      const opt = UNIT_OPTIONS.find((o) => o.value === current)
      return (
        <span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700">
          {opt ? `${opt.label} (${opt.short})` : current}
        </span>
      )
    }
    return (
      <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
        {UNIT_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            disabled={loading}
            onClick={() => {
              setInputValue(opt.value)
              updateSettings(opt.value)
            }}
            className={cn(
              "flex min-w-[7rem] flex-col items-center rounded-md px-4 py-2 text-sm transition",
              current === opt.value
                ? "bg-white font-semibold text-indigo-700 shadow-sm ring-1 ring-indigo-100"
                : "font-medium text-slate-600 hover:text-slate-900",
            )}
          >
            <span>{opt.label}</span>
            <span className="text-xs text-slate-500">{opt.short}</span>
          </button>
        ))}
        {loading ? <Loader2 className="ml-2 h-4 w-4 animate-spin self-center text-indigo-600" /> : null}
      </div>
    )
  }

  if (setting.type === "boolean") {
    const active = setting.value.value === "true"
    return (
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "text-sm font-medium",
            active ? "text-emerald-700" : "text-slate-500",
          )}
        >
          {active ? "Enabled" : "Disabled"}
        </span>
        <Switch
          checked={active}
          disabled={!canUpdate || loading}
          onCheckedChange={() => updateSettings()}
          aria-label={`Toggle ${setting.name}`}
        />
        {loading ? <Loader2 className="h-4 w-4 animate-spin text-indigo-600" /> : null}
      </div>
    )
  }

  if (setting.type === "number") {
    if (!canUpdate) {
      return (
        <span className="inline-flex min-w-[4rem] items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold tabular-nums text-slate-800">
          {value}
        </span>
      )
    }
    return (
      <div className="flex items-center gap-2">
        <Input
          type="number"
          value={value}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") updateSettings()
          }}
          className="h-10 w-28 border-slate-200 text-sm tabular-nums shadow-sm"
        />
        <Button
          size="sm"
          className="bg-indigo-600 hover:bg-indigo-700"
          onClick={() => updateSettings()}
          disabled={loading}
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              <Check className="mr-1.5 h-4 w-4" />
              Save
            </>
          )}
        </Button>
      </div>
    )
  }

  return (
    <span className="text-sm text-slate-800">{value}</span>
  )
}

export default UpdateSetting
