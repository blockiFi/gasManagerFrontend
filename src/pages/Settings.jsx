import SettingsPanel from "@/components/settings/SettingsPanel"
import usePermissions from "@/hooks/usePermissions"
import useUnit from "@/hooks/useUnit"
import { CAPABILITIES } from "@/lib/permissions"
import { setActiveMenu } from "@/store/MenuSlice"
import { Building2, Lock, Settings2, SlidersHorizontal } from "lucide-react"
import { useEffect, useMemo } from "react"
import { useDispatch, useSelector } from "react-redux"
import { useLoaderData, useLocation } from "react-router-dom"

const Settings = () => {
  const business = useSelector((state) => state.authentication.business)
  const { settings } = useLoaderData()
  const location = useLocation()
  const dispatch = useDispatch()
  const menu = useSelector((state) => state.menu.menu)
  const { label } = useUnit()
  const { can } = usePermissions()
  const canUpdate = can(CAPABILITIES.SETTINGS_UPDATE)

  useEffect(() => {
    const hit = menu.find((item) => item.route === location.pathname)
    if (hit) dispatch(setActiveMenu(hit.name))
  }, [location.pathname, menu, dispatch])

  const list = useMemo(
    () => (settings?.success && Array.isArray(settings.data) ? settings.data : []),
    [settings],
  )

  return (
    <div className="flex flex-col gap-6">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-white to-indigo-50/50 shadow-sm">
        <div className="flex flex-col gap-6 p-6 sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex gap-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-indigo-600 text-white shadow-sm">
                <SlidersHorizontal className="h-6 w-6" aria-hidden />
              </div>
              <div className="min-w-0">
                <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Settings</h1>
                <p className="mt-1 max-w-xl text-sm leading-relaxed text-slate-600">
                  Configure business preferences, sales rules, and inventory defaults. Changes take
                  effect immediately after you save.
                </p>
                {business?.name ? (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Building2 className="h-3.5 w-3.5" aria-hidden />
                    {business.name}
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          <div className="grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200/80 bg-white/80 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Active settings
              </p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{list.length}</p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white/80 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Unit of measure
              </p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{label}</p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white/80 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Your access</p>
              <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-slate-900">
                {canUpdate ? (
                  <>
                    <Settings2 className="h-4 w-4 text-emerald-600" aria-hidden />
                    Can edit settings
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4 text-slate-400" aria-hidden />
                    View only
                  </>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      {!settings?.success ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-6 py-4 text-sm text-rose-800">
          {settings?.error ?? "Could not load settings."}
        </div>
      ) : (
        <SettingsPanel data={list} />
      )}
    </div>
  )
}

export default Settings
