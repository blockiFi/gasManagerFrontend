import { useState } from "react"
import {
  BarChart3,
  ChevronDown,
  Fuel,
  Gauge,
  Package,
  PiggyBank,
  Scale,
  TrendingUp,
  Wallet,
} from "lucide-react"
import MetricCard from "@/components/location/MetricCard"
import { computeLocationMetrics, monthLabel } from "@/lib/locationMetrics"
import { formatCurrency } from "@/lib/utils"
import useUnit from "@/hooks/useUnit"

const SectionShell = ({
  title,
  description,
  children,
  collapsible = false,
  defaultOpen = true,
}) => {
  const [open, setOpen] = useState(defaultOpen)

  const headerInner = (
    <>
      <h3 className="text-base font-semibold tracking-tight text-slate-900">{title}</h3>
      {description ? <div className="mt-1 text-sm text-slate-500">{description}</div> : null}
    </>
  )

  if (!collapsible) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 shadow-sm">
        <div className="mb-4">{headerInner}</div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">{children}</div>
      </section>
    )
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 shadow-sm">
      <button
        type="button"
        className="-m-1 flex w-full items-start justify-between gap-3 rounded-lg p-1 text-left outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-indigo-500"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? `Collapse ${title}` : `Expand ${title}`}
      >
        <div className="min-w-0 flex-1">{headerInner}</div>
        <ChevronDown
          className={`mt-1 h-5 w-5 shrink-0 text-slate-500 transition-transform duration-200 ${open ? "rotate-0" : "-rotate-90"}`}
          aria-hidden
        />
      </button>
      {open ? (
        <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-3">{children}</div>
      ) : null}
    </section>
  )
}

/**
 * Analytics detail sections (month + lifetime + inventory).
 * @param {{ salesRows?: Array<object>, dispensers?: object, locationOverview?: object, showInventory?: boolean }} props
 */
const LocationKPIs = ({
  salesRows = [],
  dispensers,
  locationOverview,
  showInventory = true,
}) => {
  const { label } = useUnit()
  const m = computeLocationMetrics({ salesRows, dispensers, locationOverview })

  return (
    <div className="flex flex-col gap-8">
      <div>
        <div className="mb-4">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">
            {m.hasMonth ? "Sales analytics" : "Sales overview"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {m.hasMonth
              ? "Current month and all-time totals for this location."
              : "Overview unavailable — showing totals from loaded sales records."}
          </p>
        </div>

        <div className="flex flex-col gap-6">
          {m.hasMonth ? (
            <>
              <SectionShell
                collapsible
                defaultOpen
                title="Current month"
                description={
                  <>
                    <span className="font-medium text-slate-700">{monthLabel()}</span>
                    <span className="text-slate-500">
                      {" "}
                      · Sales, volume, and profit for this calendar month only.
                    </span>
                  </>
                }
              >
                <MetricCard
                  label="Total sales"
                  value={`₦${formatCurrency(m.monthSales)}`}
                  hint="This calendar month"
                  icon={TrendingUp}
                  iconBg="bg-emerald-50"
                  iconColor="text-emerald-600"
                />
                <MetricCard
                  label={`Total ${label} sold`}
                  value={formatCurrency(m.monthKg)}
                  hint="This calendar month"
                  icon={Scale}
                  iconBg="bg-sky-50"
                  iconColor="text-sky-600"
                />
                <MetricCard
                  label="Profit (sales)"
                  value={`₦${formatCurrency(m.monthProfit)}`}
                  hint="After supply cost on volume sold this month"
                  icon={Wallet}
                  iconBg="bg-violet-50"
                  iconColor="text-violet-600"
                />
              </SectionShell>

              {m.hasLifetimeTotals ? (
                <SectionShell
                  collapsible
                  defaultOpen={false}
                  title="All time (totals)"
                  description="Every recorded sale at this location and supply excess metrics."
                >
                  <MetricCard
                    label="Total sales"
                    value={`₦${formatCurrency(m.lifetimeSales)}`}
                    hint="All recorded sales"
                    icon={BarChart3}
                    iconBg="bg-emerald-100"
                    iconColor="text-emerald-800"
                  />
                  <MetricCard
                    label={`Total ${label} sold`}
                    value={formatCurrency(m.lifetimeKg)}
                    hint="All recorded sales"
                    icon={Scale}
                    iconBg="bg-sky-100"
                    iconColor="text-sky-800"
                  />
                  <MetricCard
                    label="Profit (sales)"
                    value={`₦${formatCurrency(m.lifetimeProfit)}`}
                    hint="After supply cost on all sold volume"
                    icon={Wallet}
                    iconBg="bg-violet-100"
                    iconColor="text-violet-800"
                  />
                  <MetricCard
                    label={`Excess ${label}`}
                    value={formatCurrency(m.excessKg)}
                    hint="From closed supplies"
                    icon={Package}
                    iconBg="bg-amber-50"
                    iconColor="text-amber-700"
                  />
                  <MetricCard
                    label="Profit from excess"
                    value={`₦${formatCurrency(m.profitFromExcess)}`}
                    hint={`Excess ${label} valued at supply rates`}
                    icon={PiggyBank}
                    iconBg="bg-teal-50"
                    iconColor="text-teal-700"
                  />
                </SectionShell>
              ) : null}
            </>
          ) : (
            <SectionShell
              title="From loaded records"
              description="Breakdown API unavailable — sums below are from sales shown on this page."
            >
              <MetricCard
                label="Total sales"
                value={`₦${formatCurrency(m.displaySales)}`}
                hint="Loaded sales rows"
                icon={TrendingUp}
                iconBg="bg-emerald-50"
                iconColor="text-emerald-600"
              />
              <MetricCard
                label={`Total ${label} sold`}
                value={formatCurrency(m.displayKg)}
                hint="Loaded sales rows"
                icon={Scale}
                iconBg="bg-sky-50"
                iconColor="text-sky-600"
              />
            </SectionShell>
          )}
        </div>
      </div>

      {showInventory ? (
        <div>
          <div className="mb-4">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">Inventory</h2>
            <p className="mt-1 text-sm text-slate-500">Active pumps and tank levels at this location</p>
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <MetricCard
              label="Active pumps"
              value={m.activePumps}
              hint="Dispensers marked active"
              icon={Fuel}
              iconBg="bg-indigo-50"
              iconColor="text-indigo-600"
            />
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-500">Avg. tank level</span>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
                  <Gauge className="h-4 w-4" aria-hidden />
                </span>
              </div>
              <p className="mt-3 text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
                {m.avgTankPct}%
                <span className="ml-1 text-base font-medium text-slate-500">
                  ({formatCurrency(m.levelKg)} {label})
                </span>
              </p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-[width]"
                  style={{ width: `${m.avgTankPct}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-400">
                {m.tankCount} tank{m.tankCount === 1 ? "" : "s"} · deduped per tank
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default LocationKPIs
