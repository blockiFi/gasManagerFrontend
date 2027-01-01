import { Link } from "react-router-dom"
import { ArrowRight, Lock } from "lucide-react"

import LevelBar from "@/components/patterns/LevelBar"
import { Badge } from "@/components/ui/badge"
import usePermissions from "@/hooks/usePermissions"
import useUnit from "@/hooks/useUnit"
import { formatMoney, formatNumber, formatQuantity } from "@/lib/format"
import { CAPABILITIES } from "@/lib/permissions"
import { cn } from "@/lib/utils"

const Figure = ({ label, value, strong = false }) => (
  <div className="min-w-0">
    <p className="truncate text-xs text-muted-foreground">{label}</p>
    <p className={cn("num mt-0.5 truncate text-sm text-foreground", strong ? "font-semibold" : "font-medium")}>
      {value}
    </p>
  </div>
)

/**
 * One location on the overview: stock level, this month, and all-time totals.
 * The whole card is a link; locked locations link to billing instead.
 *
 * @param {object} props
 * @param {object} props.location Sales summary row merged with dispenser data.
 * @param {{ percent: number, available: number, capacity: number, activePumps: number, lowTanks: number }} props.stock
 */
const LocationOverviewCard = ({ location, stock }) => {
  const { can } = usePermissions()
  const { label } = useUnit()
  const showMetrics = can(CAPABILITIES.VIEW_ANALYTICS)
  const locked = location.locked === true

  const total = location.totalSalesData || {}
  const month = location.currentMonthSalesData || {}
  const to = locked ? "/dashboard/subscribe" : `/dashboard/location/${location.id}`

  return (
    <article
      className={cn(
        "group relative flex flex-col rounded-lg border border-border bg-surface transition-[border-color,box-shadow]",
        locked ? "opacity-80" : "hover:border-border-strong hover:shadow-float"
      )}
    >
      <div className="flex items-start justify-between gap-3 p-5 pb-4">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-foreground">
            <Link to={to} className="rounded after:absolute after:inset-0">
              {location.name}
            </Link>
          </h3>
          {location.address ? (
            <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{location.address}</p>
          ) : null}
        </div>
        {locked ? (
          <Badge tone="warning">
            <Lock aria-hidden />
            Locked
          </Badge>
        ) : stock.lowTanks > 0 ? (
          <Badge tone="danger" dot>
            {stock.lowTanks} low {stock.lowTanks === 1 ? "tank" : "tanks"}
          </Badge>
        ) : stock.activePumps > 0 ? (
          <Badge tone="success" dot>
            Active
          </Badge>
        ) : (
          <Badge dot>No active pumps</Badge>
        )}
      </div>

      {!locked ? (
        <div className="px-5 pb-4">
          <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Stock on hand</span>
            <span className="num font-medium text-foreground">
              {formatQuantity(stock.available, label)}
              <span className="font-normal text-muted-foreground"> of {formatNumber(stock.capacity)}</span>
            </span>
          </div>
          <LevelBar percent={stock.percent} label={`${location.name} stock level`} />
        </div>
      ) : null}

      {showMetrics && !locked ? (
        <div className="border-t border-border px-5 py-4">
          <p className="mb-2 text-xs font-medium text-subtle">This month</p>
          <div className="grid grid-cols-3 gap-3">
            <Figure label="Sales" value={formatMoney(month.totalSales)} strong />
            <Figure label={`Sold (${label})`} value={formatNumber(month.totalKg)} strong />
            <Figure label="Profit" value={formatMoney(month.profit)} strong />
          </div>
          <p className="mb-2 mt-4 text-xs font-medium text-subtle">All time</p>
          <div className="grid grid-cols-3 gap-3">
            <Figure label="Sales" value={formatMoney(total.totalSales)} />
            <Figure label={`Sold (${label})`} value={formatNumber(total.totalKg)} />
            <Figure label="Profit" value={formatMoney(total.profit)} />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-3">
            <Figure label={`Excess ${label}`} value={formatNumber(location.totalExcessKg)} />
            <div className="col-span-2">
              <Figure label="Profit from excess" value={formatMoney(location.totalExcessProfit)} />
            </div>
          </div>
        </div>
      ) : null}

      <div className="mt-auto flex items-center justify-between border-t border-border px-5 py-3 text-sm font-medium text-brand">
        <span>{locked ? "Upgrade plan to unlock" : "Open location"}</span>
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </div>
    </article>
  )
}

export default LocationOverviewCard
