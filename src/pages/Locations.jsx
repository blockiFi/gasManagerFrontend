import { useMemo, useState } from "react"
import { useSelector } from "react-redux"
import { Link, useLoaderData, useRevalidator } from "react-router-dom"
import { Droplets, Fuel, MapPin, Package, RotateCw, TrendingUp, Wallet, Warehouse } from "lucide-react"

import Can from "@/components/Auth/Can"
import Addlocation from "@/components/location/Addlocation"
import LocationOverviewCard from "@/components/location/LocationOverviewCard"
import LevelBar from "@/components/patterns/LevelBar"
import PageHeader from "@/components/patterns/PageHeader"
import Section from "@/components/patterns/Section"
import StatCard from "@/components/patterns/StatCard"
import { EmptyState, InlineAlert } from "@/components/patterns/States"
import { useShellData } from "@/components/shell/ShellData"
import usePermissions from "@/hooks/usePermissions"
import useUnit from "@/hooks/useUnit"
import { mergeTankIntoDispenser, getDispenserFillPercent } from "@/lib/dispenserLevel"
import { formatMoney, formatNumber, formatPercent, formatQuantity } from "@/lib/format"
import { CAPABILITIES } from "@/lib/permissions"
import { cn } from "@/lib/utils"

const isActive = (d) => d.active === 1

/**
 * Stock figures for one location. Capacity and availability follow the same
 * rules the overview has always used: capacity is summed over active
 * dispensers, availability counts each tank once.
 */
function stockFor(location) {
  const dispensers = Array.isArray(location?.dispensers) ? location.dispensers : []
  let capacity = 0
  let available = 0
  let activePumps = 0
  let lowTanks = 0
  const seenTankIds = new Set()

  for (const dispenser of dispensers) {
    if (!isActive(dispenser)) continue
    activePumps += 1
    const view = mergeTankIntoDispenser(dispenser)
    capacity += Number(view.capacity) || 0
    const tankId = String(view.tank_id ?? view.tank?.id ?? "")
    if (!tankId || seenTankIds.has(tankId)) continue
    seenTankIds.add(tankId)
    const level = Number(view.current_level) || 0
    available += level
    const tankCapacity = Number(view.capacity) || 0
    if (tankCapacity > 0 && getDispenserFillPercent(tankCapacity, level) < 30) lowTanks += 1
  }

  const percent = capacity > 0 ? Number(((available / capacity) * 100).toFixed(2)) : 0
  return { capacity, available: Number(available.toFixed(2)), activePumps, lowTanks, percent }
}

/** Ranked horizontal bars: who sold what, largest first. */
function LocationRanking({ rows }) {
  const max = Math.max(...rows.map((r) => r.value), 0)
  const total = rows.reduce((sum, r) => sum + r.value, 0)

  if (total <= 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">No sales recorded for this period yet.</p>
  }

  return (
    <ol className="space-y-4">
      {rows.map((row, index) => (
        <li key={row.id}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="num w-4 shrink-0 text-xs text-subtle">{index + 1}</span>
              <span className="truncate font-medium text-foreground">{row.name}</span>
            </span>
            <span className="num shrink-0 text-foreground">
              <span className="font-semibold">{formatMoney(row.value)}</span>
              <span className="ml-2 text-xs text-muted-foreground">
                {formatPercent(total > 0 ? (row.value / total) * 100 : 0)}
              </span>
            </span>
          </div>
          <div className="ml-6 h-2 overflow-hidden rounded-full bg-surface-muted">
            <div
              className={cn("h-full rounded-full transition-[width] duration-500", index === 0 ? "bg-brand" : "bg-brand/50")}
              style={{ width: `${max > 0 ? Math.max(1, (row.value / max) * 100) : 0}%` }}
            />
          </div>
        </li>
      ))}
    </ol>
  )
}

const PERIODS = [
  { id: "month", label: "This month", path: (loc) => loc.currentMonthSalesData?.totalSales },
  { id: "all", label: "All time", path: (loc) => loc.totalSalesData?.totalSales },
]

/** Overview: what needs attention, how the business is doing, and every location. */
const Locations = () => {
  const business = useSelector((state) => state.authentication.business)
  const { salesData, businessUsers, locations } = useLoaderData()
  const revalidator = useRevalidator()
  const { can } = usePermissions()
  const { label } = useUnit()
  const { lowTanks, pendingSupplies } = useShellData()
  const [period, setPeriod] = useState("month")
  const showMetrics = can(CAPABILITIES.VIEW_ANALYTICS)

  // When this data was loaded, not the time the page happened to render.
  const loadedAt = useMemo(() => new Date(), [salesData, locations]) // eslint-disable-line react-hooks/exhaustive-deps

  const locationsById = useMemo(() => {
    const map = {}
    for (const loc of locations?.data ?? []) map[String(loc.id)] = loc
    return map
  }, [locations])

  const overviewLocations = useMemo(() => {
    if (!salesData?.success || !Array.isArray(salesData.data)) return []
    return salesData.data.map((loc) => {
      const full = locationsById[String(loc.id)]
      const dispensers = loc.dispensers ?? full?.dispensers
      return { ...loc, dispensers, locked: full?.locked ?? false, stock: stockFor({ dispensers }) }
    })
  }, [salesData, locationsById])

  const totals = useMemo(() => {
    const sum = (pick) => overviewLocations.reduce((acc, loc) => acc + (Number(pick(loc)) || 0), 0)
    let capacity = 0
    let available = 0
    let activePumps = 0
    for (const loc of locations?.data ?? []) {
      const stock = stockFor(loc)
      capacity += stock.capacity
      available += stock.available
      activePumps += stock.activePumps
    }
    return {
      allTimeSales: sum((l) => l.totalSalesData?.totalSales),
      monthSales: sum((l) => l.currentMonthSalesData?.totalSales),
      monthProfit: sum((l) => l.currentMonthSalesData?.profit),
      monthQuantity: sum((l) => l.currentMonthSalesData?.totalKg),
      capacity,
      available: Number(available.toFixed(2)),
      activePumps,
      percent: capacity > 0 ? Number(((available / capacity) * 100).toFixed(2)) : 0,
      locationCount: locations?.data?.length ?? 0,
    }
  }, [overviewLocations, locations])

  const activePeriod = PERIODS.find((p) => p.id === period) ?? PERIODS[0]
  const ranking = useMemo(
    () =>
      overviewLocations
        .map((loc) => ({ id: loc.id, name: loc.name, value: Number(activePeriod.path(loc)) || 0 }))
        .sort((a, b) => b.value - a.value),
    [overviewLocations, activePeriod]
  )

  const loaded = salesData?.success === true
  const empty = loaded && overviewLocations.length === 0
  const canAddLocation = businessUsers?.success === true
  const addLocation = canAddLocation ? (
    <Can capability={CAPABILITIES.LOCATION_CREATE}>
      <Addlocation business_id={business.id} users={businessUsers.data} />
    </Can>
  ) : null

  const attentionCount = lowTanks.length + pendingSupplies.length

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={business.name}
        description={business.address}
        meta={
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            Updated {loadedAt.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
            <button
              type="button"
              onClick={() => revalidator.revalidate()}
              disabled={revalidator.state !== "idle"}
              aria-label="Refresh figures"
              className="grid h-6 w-6 place-items-center rounded text-muted-foreground hover:bg-surface-muted hover:text-foreground disabled:opacity-50"
            >
              <RotateCw className={cn("h-3.5 w-3.5", revalidator.state !== "idle" && "animate-spin")} aria-hidden />
            </button>
          </span>
        }
        actions={addLocation}
      />

      {!loaded ? <InlineAlert tone="danger">{salesData?.error ?? "Could not load sales data."}</InlineAlert> : null}

      {attentionCount > 0 ? (
        <section aria-label="Needs attention" className="grid gap-3 sm:grid-cols-2">
          {lowTanks.length > 0 ? (
            <Link
              to={lowTanks.length === 1 ? `/dashboard/location/${lowTanks[0].locationId}?tab=tanks` : "/dashboard/dispensers"}
              className="flex items-center gap-3 rounded-lg border border-danger/25 bg-danger-soft px-4 py-3 transition-colors hover:border-danger/50"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-surface text-danger">
                <Droplets className="h-[18px] w-[18px]" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-foreground">
                  {lowTanks.length} {lowTanks.length === 1 ? "tank is" : "tanks are"} below 30%
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  Lowest: {lowTanks[0].tankName} at {lowTanks[0].locationName}, {formatPercent(lowTanks[0].percent)}
                </span>
              </span>
            </Link>
          ) : null}
          {pendingSupplies.length > 0 ? (
            <Link
              to="/dashboard/supplies"
              className="flex items-center gap-3 rounded-lg border border-warning/25 bg-warning-soft px-4 py-3 transition-colors hover:border-warning/50"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-surface text-warning">
                <Package className="h-[18px] w-[18px]" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-foreground">
                  {pendingSupplies.length} {pendingSupplies.length === 1 ? "supply awaits" : "supplies await"} confirmation
                </span>
                <span className="block truncate text-xs text-muted-foreground">Confirm delivery to update tank stock</span>
              </span>
            </Link>
          ) : null}
        </section>
      ) : null}

      {showMetrics ? (
        <section aria-label="Key figures" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <StatCard
            label="Sales this month"
            value={formatMoney(totals.monthSales)}
            hint={`${formatQuantity(totals.monthQuantity, label)} sold`}
            icon={TrendingUp}
            tone="brand"
          />
          <StatCard
            label="Profit this month"
            value={formatMoney(totals.monthProfit)}
            hint="After supply cost"
            icon={Wallet}
            tone="success"
          />
          <StatCard
            label="Stock on hand"
            value={formatQuantity(totals.available, label)}
            hint={`${formatPercent(totals.percent)} of ${formatQuantity(totals.capacity, label)} capacity`}
            icon={Warehouse}
            tone={totals.percent < 30 ? "danger" : totals.percent < 60 ? "warning" : "neutral"}
          >
            <LevelBar percent={totals.percent} label="Stock across all locations" className="mt-3" />
          </StatCard>
          <StatCard
            label="All-time sales"
            value={formatMoney(totals.allTimeSales)}
            hint={`${totals.activePumps} active ${totals.activePumps === 1 ? "pump" : "pumps"} in ${totals.locationCount} ${totals.locationCount === 1 ? "location" : "locations"}`}
            icon={Fuel}
          />
        </section>
      ) : null}

      {empty ? (
        <EmptyState
          icon={MapPin}
          title="No locations yet"
          description="Add your first location to track pumps, sales and stock from here."
        >
          {addLocation}
        </EmptyState>
      ) : null}

      {showMetrics && loaded && overviewLocations.length > 1 ? (
        <Section
          card
          title="Sales by location"
          description="Ranked by sales value, with each location's share"
          actions={
            <div role="group" aria-label="Period" className="inline-flex rounded-md border border-border bg-surface-muted p-0.5">
              {PERIODS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={period === p.id}
                  onClick={() => setPeriod(p.id)}
                  className={cn(
                    "h-7 rounded px-2.5 text-xs font-medium transition-colors",
                    period === p.id ? "bg-surface text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
          }
        >
          <LocationRanking rows={ranking} />
        </Section>
      ) : null}

      {loaded && overviewLocations.length > 0 ? (
        <Section
          title="Locations"
          description={`${formatNumber(totals.locationCount)} ${totals.locationCount === 1 ? "site" : "sites"}`}
        >
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {overviewLocations.map((loc) => (
              <LocationOverviewCard key={loc.id} location={loc} stock={loc.stock} />
            ))}
          </div>
        </Section>
      ) : null}

      {!showMetrics && loaded && overviewLocations.length > 0 ? (
        <p className="text-xs text-muted-foreground">
          Sales and profit figures are hidden because your role does not include analytics.
        </p>
      ) : null}

    </div>
  )
}

export default Locations
