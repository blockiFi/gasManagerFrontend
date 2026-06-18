/* eslint-disable react/prop-types */
import AddDispenser from "@/components/dispenser/AddDispenser"
import AddTank from "@/components/dispenser/AddTank"
import Can from "@/components/Auth/Can"
import MetricCard from "@/components/location/MetricCard"
import { CAPABILITIES } from "@/lib/permissions"
import { formatCurrency } from "@/lib/utils"
import { Clock, Droplets, Fuel, Gauge, MapPin, TrendingUp } from "lucide-react"
import useUnit from "@/hooks/useUnit"

const LocationHeader = ({
  name,
  address,
  businessId,
  locationId,
  metrics,
  showAnalytics = true,
}) => {
  const { label } = useUnit()
  const updatedLabel = new Date().toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  })

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-white to-indigo-50/40 shadow-sm">
      <div className="flex flex-col gap-5 p-6 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-600 text-white shadow-sm">
                <MapPin className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <h1 className="truncate text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                  {name}
                </h1>
                {address ? (
                  <p className="mt-0.5 max-w-2xl truncate text-sm text-slate-600">{address}</p>
                ) : null}
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />
              <span>Last updated: {updatedLabel}</span>
            </div>
          </div>

          <Can capability={CAPABILITIES.DISPENSER_MANAGE}>
            <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
              <AddTank business_id={businessId} location_id={locationId} />
              <AddDispenser business_id={businessId} location_id={locationId} />
            </div>
          </Can>
        </div>

        {showAnalytics && metrics ? (
          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-4">
            <MetricCard
              compact
              label="Month sales"
              value={`₦${formatCurrency(metrics.displaySales)}`}
              hint={metrics.hasMonth ? "This calendar month" : "From loaded records"}
              icon={TrendingUp}
              iconBg="bg-emerald-50"
              iconColor="text-emerald-600"
            />
            <MetricCard
              compact
              label="Active pumps"
              value={String(metrics.activePumps)}
              hint={`${metrics.tankCount} tank${metrics.tankCount === 1 ? "" : "s"}`}
              icon={Fuel}
              iconBg="bg-indigo-50"
              iconColor="text-indigo-600"
            />
            <MetricCard
              compact
              label="Avg. tank level"
              value={`${metrics.avgTankPct}%`}
              hint={`${formatCurrency(metrics.levelKg)} ${label} on hand`}
              icon={Gauge}
              iconBg="bg-sky-50"
              iconColor="text-sky-600"
            />
            <MetricCard
              compact
              label="Low tanks"
              value={String(metrics.lowTankCount)}
              hint="Below 30% capacity"
              icon={Droplets}
              iconBg={metrics.lowTankCount > 0 ? "bg-rose-50" : "bg-slate-100"}
              iconColor={metrics.lowTankCount > 0 ? "text-rose-600" : "text-slate-500"}
            />
          </div>
        ) : metrics ? (
          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3">
            <MetricCard
              compact
              label="Active pumps"
              value={String(metrics.activePumps)}
              hint={`${metrics.tankCount} tank${metrics.tankCount === 1 ? "" : "s"}`}
              icon={Fuel}
              iconBg="bg-indigo-50"
              iconColor="text-indigo-600"
            />
            <MetricCard
              compact
              label="Avg. tank level"
              value={`${metrics.avgTankPct}%`}
              hint={`${formatCurrency(metrics.levelKg)} ${label} on hand`}
              icon={Gauge}
              iconBg="bg-sky-50"
              iconColor="text-sky-600"
            />
            <MetricCard
              compact
              label="Low tanks"
              value={String(metrics.lowTankCount)}
              hint="Below 30% capacity"
              icon={Droplets}
              iconBg={metrics.lowTankCount > 0 ? "bg-rose-50" : "bg-slate-100"}
              iconColor={metrics.lowTankCount > 0 ? "text-rose-600" : "text-slate-500"}
            />
          </div>
        ) : null}
      </div>
    </div>
  )
}

export default LocationHeader
