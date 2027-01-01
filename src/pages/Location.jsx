import { lazy, Suspense, useMemo } from "react"
import { useSelector } from "react-redux"
import { Link, useLoaderData, useSearchParams } from "react-router-dom"
import { BarChart3, Droplets, Fuel, Gauge, LayoutGrid, Plus, Receipt, Scale, TrendingUp, Wallet } from "lucide-react"

import Can from "@/components/Auth/Can"
import AddDispenser from "@/components/dispenser/AddDispenser"
import AddTank from "@/components/dispenser/AddTank"
import TankStation from "@/components/dispenser/TankStation"
import LocationKPIs from "@/components/location/LocationKPIs"
import SalesPerformanceCard from "@/components/location/SalesPerformanceCard"
import LevelBar from "@/components/patterns/LevelBar"
import PageHeader from "@/components/patterns/PageHeader"
import Section from "@/components/patterns/Section"
import StatCard from "@/components/patterns/StatCard"
import { EmptyState } from "@/components/patterns/States"
import DataTable from "@/components/table/DataTable"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import usePermissions from "@/hooks/usePermissions"
import useUnit from "@/hooks/useUnit"
import { groupStationsByTank, mergeTankIntoDispenser } from "@/lib/dispenserLevel"
import { formatMoney, formatNumber, formatPercent, formatQuantity } from "@/lib/format"
import { computeLocationMetrics, monthLabel, sumSalesByDate } from "@/lib/locationMetrics"
import { CAPABILITIES } from "@/lib/permissions"

// The charts library is large; load it only when a chart is actually shown.
const BarChartView = lazy(() => import("@/components/charts/BarChartView"))

const TANK_SNAPSHOT_LIMIT = 2
const TAB_IDS = ["overview", "tanks", "sales", "analytics"]

const tabTrigger =
  "h-9 gap-2 rounded-md px-3 data-[state=active]:bg-surface data-[state=active]:shadow-sm"

const CountPill = ({ children }) => (
  <span className="num rounded-full bg-foreground/10 px-1.5 py-px text-xs font-medium">{children}</span>
)

const Location = () => {
  const business = useSelector((state) => state.authentication.business)
  const { sales, dispensers, tanks, salesData, locationOverview } = useLoaderData()
  const { can, canForLocation } = usePermissions()
  const { label } = useUnit()
  const [searchParams, setSearchParams] = useSearchParams()
  const showAnalytics = can(CAPABILITIES.VIEW_ANALYTICS)

  const locationId = sales.location.id
  const locationName = sales.location.name
  const salesRows = useMemo(() => sales.data ?? [], [sales])
  const canAddSale = canForLocation(CAPABILITIES.SALES_ADD, locationId)

  // The open tab lives in the address so it can be linked and survives a refresh.
  const requestedTab = searchParams.get("tab")
  const tab =
    TAB_IDS.includes(requestedTab) && (requestedTab !== "analytics" || showAnalytics)
      ? requestedTab
      : "overview"
  const setTab = (next) => {
    const params = new URLSearchParams(searchParams)
    if (next === "overview") params.delete("tab")
    else params.set("tab", next)
    setSearchParams(params, { replace: true, preventScrollReset: true })
  }

  const activeDispensers = useMemo(
    () =>
      dispensers.success && Array.isArray(dispensers.data)
        ? [...dispensers.data]
            .filter((d) => d.active !== 0 && d.active !== "0")
            .map((d) => mergeTankIntoDispenser(d))
            .sort(
              (a, b) =>
                Number(b.current_level ?? b.tank?.current_level) -
                Number(a.current_level ?? a.tank?.current_level)
            )
        : [],
    [dispensers]
  )

  const locationTanks = useMemo(
    () => (tanks?.success && Array.isArray(tanks.data) ? tanks.data : []),
    [tanks]
  )

  const tankStations = useMemo(
    () => groupStationsByTank(activeDispensers, locationTanks),
    [activeDispensers, locationTanks]
  )

  const metrics = useMemo(
    () => computeLocationMetrics({ salesRows, dispensers, locationOverview }),
    [salesRows, dispensers, locationOverview]
  )

  const last7Days = useMemo(() => sumSalesByDate(salesRows).slice(-7), [salesRows])
  const tankSnapshot = tankStations.slice(0, TANK_SNAPSHOT_LIMIT)
  const hasMoreTanks = tankStations.length > TANK_SNAPSHOT_LIMIT

  const manageTanks = (
    <Can capability={CAPABILITIES.DISPENSER_MANAGE}>
      <AddTank business_id={business.id} location_id={locationId} />
      <AddDispenser business_id={business.id} location_id={locationId} />
    </Can>
  )

  const tanksEmptyState = (
    <EmptyState
      icon={Droplets}
      title="No tanks at this location"
      description="Add a tank, then link a pump to it, to start tracking stock and sales."
    >
      {manageTanks}
    </EmptyState>
  )

  return (
    <div className="flex w-full flex-col gap-6">
      <PageHeader
        title={locationName}
        description={sales.location.address}
        meta={
          metrics.lowTankCount > 0 ? (
            <Badge tone="danger" dot>
              {metrics.lowTankCount} low {metrics.lowTankCount === 1 ? "tank" : "tanks"}
            </Badge>
          ) : metrics.activePumps > 0 ? (
            <Badge tone="success" dot>
              Active
            </Badge>
          ) : (
            <Badge dot>No active pumps</Badge>
          )
        }
        actions={
          canAddSale ? (
            <Button asChild>
              <Link to={`/dashboard/location/${locationId}/sales/new`}>
                <Plus aria-hidden />
                Record sale
              </Link>
            </Button>
          ) : null
        }
      />

      <section aria-label="Key figures" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {showAnalytics ? (
          <StatCard
            label="Sales this month"
            value={formatMoney(metrics.displaySales)}
            hint={metrics.hasMonth ? monthLabel() : "From loaded records"}
            icon={TrendingUp}
            tone="brand"
          />
        ) : null}
        {showAnalytics ? (
          <StatCard
            label="Profit this month"
            value={formatMoney(metrics.monthProfit)}
            hint="After supply cost"
            icon={Wallet}
            tone="success"
          />
        ) : null}
        <StatCard
          label="Stock on hand"
          value={formatQuantity(metrics.levelKg, label)}
          hint={`${formatPercent(metrics.avgTankPct)} of ${formatQuantity(metrics.capacityKg, label)}`}
          icon={Gauge}
          tone={metrics.avgTankPct < 30 ? "danger" : metrics.avgTankPct < 60 ? "warning" : "neutral"}
        >
          <LevelBar percent={metrics.avgTankPct} label={`${locationName} stock level`} className="mt-3" />
        </StatCard>
        <StatCard
          label="Active pumps"
          value={formatNumber(metrics.activePumps)}
          hint={`${metrics.tankCount} ${metrics.tankCount === 1 ? "tank" : "tanks"}`}
          icon={Fuel}
        />
      </section>

      <Tabs value={tab} onValueChange={setTab} className="w-full">
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <TabsList className="h-auto w-max justify-start gap-1 rounded-lg bg-surface-muted p-1">
            <TabsTrigger value="overview" className={tabTrigger}>
              <LayoutGrid className="h-4 w-4" aria-hidden />
              Overview
            </TabsTrigger>
            <TabsTrigger value="tanks" className={tabTrigger}>
              <Droplets className="h-4 w-4" aria-hidden />
              Tanks &amp; pumps
              {tankStations.length > 0 ? <CountPill>{tankStations.length}</CountPill> : null}
            </TabsTrigger>
            <TabsTrigger value="sales" className={tabTrigger}>
              <Receipt className="h-4 w-4" aria-hidden />
              Sales
              {salesRows.length > 0 ? <CountPill>{formatNumber(salesRows.length)}</CountPill> : null}
            </TabsTrigger>
            {showAnalytics ? (
              <TabsTrigger value="analytics" className={tabTrigger}>
                <BarChart3 className="h-4 w-4" aria-hidden />
                Analytics
              </TabsTrigger>
            ) : null}
          </TabsList>
        </div>

        <TabsContent value="overview" className="mt-6 space-y-6">
          {showAnalytics ? (
            <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <Section card title="Last 7 days" description="Daily sales totals for this location">
                <Suspense fallback={<Skeleton className="h-64" />}>
                  <BarChartView data={last7Days} />
                </Suspense>
              </Section>
              <Section card title={monthLabel()} description="This calendar month">
                <dl className="space-y-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Scale className="h-4 w-4" aria-hidden />
                      Sold
                    </dt>
                    <dd className="num text-base font-semibold">{formatQuantity(metrics.monthKg, label)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                      <TrendingUp className="h-4 w-4" aria-hidden />
                      Sales
                    </dt>
                    <dd className="num text-base font-semibold">{formatMoney(metrics.monthSales)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Wallet className="h-4 w-4" aria-hidden />
                      Profit
                    </dt>
                    <dd className="num text-base font-semibold">{formatMoney(metrics.monthProfit)}</dd>
                  </div>
                </dl>
                <Button variant="link" className="mt-4" onClick={() => setTab("analytics")}>
                  Open analytics
                </Button>
              </Section>
            </div>
          ) : null}

          <Section
            title="Tank snapshot"
            description={
              tankStations.length > 0
                ? `Showing ${Math.min(TANK_SNAPSHOT_LIMIT, tankStations.length)} of ${tankStations.length} tanks, fullest first`
                : "Stock level for each tank"
            }
            actions={
              hasMoreTanks ? (
                <Button variant="secondary" size="sm" onClick={() => setTab("tanks")}>
                  View all {tankStations.length} tanks
                </Button>
              ) : null
            }
          >
            {tankStations.length > 0 ? (
              <div className="flex flex-col gap-6">
                {tankSnapshot.map(({ tank, dispensers: stationDispensers }) => (
                  <TankStation key={tank.id} tank={tank} dispensers={stationDispensers} />
                ))}
              </div>
            ) : (
              tanksEmptyState
            )}
          </Section>
        </TabsContent>

        <TabsContent value="tanks" className="mt-6">
          <Section
            title="Tanks & pumps"
            description="Tank stock and each pump's latest meter readings"
            actions={manageTanks}
          >
            {tankStations.length > 0 ? (
              <div className="flex flex-col gap-8">
                {tankStations.map(({ tank, dispensers: stationDispensers }) => (
                  <TankStation key={tank.id} tank={tank} dispensers={stationDispensers} />
                ))}
              </div>
            ) : (
              tanksEmptyState
            )}
          </Section>
        </TabsContent>

        <TabsContent value="sales" className="mt-6">
          <Section
            card
            title="Sales records"
            description={`${formatNumber(salesRows.length)} ${salesRows.length === 1 ? "entry" : "entries"} for ${locationName}`}
          >
            <DataTable data={salesRows} locationId={locationId} />
          </Section>
        </TabsContent>

        {showAnalytics ? (
          <TabsContent value="analytics" className="mt-6 space-y-6">
            <LocationKPIs
              salesRows={salesRows}
              dispensers={dispensers}
              locationOverview={locationOverview}
              showInventory
            />
            <SalesPerformanceCard initialSalesData={salesData.data} />
          </TabsContent>
        ) : null}
      </Tabs>
    </div>
  )
}

export default Location
