import BarChartView from "@/components/charts/BarChartView"
import TankStation from "@/components/dispenser/TankStation"
import LocationHeader from "@/components/location/LocationHeader"
import LocationKPIs from "@/components/location/LocationKPIs"
import MetricCard from "@/components/location/MetricCard"
import SalesPerformanceCard from "@/components/location/SalesPerformanceCard"
import DataTable from "@/components/table/DataTable"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CAPABILITIES } from "@/lib/permissions"
import { groupStationsByTank, mergeTankIntoDispenser } from "@/lib/dispenserLevel"
import { computeLocationMetrics, monthLabel, sumSalesByDate } from "@/lib/locationMetrics"
import usePermissions from "@/hooks/usePermissions"
import useUnit from "@/hooks/useUnit"
import { formatCurrency } from "@/lib/utils"
import {
  BarChart3,
  ChevronRight,
  Droplets,
  LayoutGrid,
  MapPin,
  Receipt,
  Scale,
  TrendingUp,
  Wallet,
} from "lucide-react"
import { useMemo } from "react"
import { useSelector } from "react-redux"
import { Link, useLoaderData } from "react-router-dom"

const TANK_SNAPSHOT_LIMIT = 2

const Location = () => {
  const business = useSelector((state) => state.authentication.business)
  const { sales, dispensers, tanks, salesData, locationOverview } = useLoaderData()
  const { can } = usePermissions()
  const { label } = useUnit()
  const showAnalytics = can(CAPABILITIES.VIEW_ANALYTICS)

  const locationName = sales.location.name
  const salesRows = sales.data ?? []

  const activeDispensers =
    dispensers.success && Array.isArray(dispensers.data)
      ? [...dispensers.data]
          .filter((d) => d.active !== 0 && d.active !== "0")
          .map((d) => mergeTankIntoDispenser(d))
          .sort(
            (a, b) =>
              Number(b.current_level ?? b.tank?.current_level) -
              Number(a.current_level ?? a.tank?.current_level)
          )
      : []

  const locationTanks = tanks?.success && Array.isArray(tanks.data) ? tanks.data : []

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

  const tanksEmptyState = (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 px-4 py-14 text-center">
      <Droplets className="mx-auto h-8 w-8 text-slate-300" aria-hidden />
      <p className="mt-3 text-sm font-medium text-slate-700">No tanks at this location</p>
      <p className="mt-1 text-sm text-slate-500">Add a tank to start tracking inventory and pumps.</p>
    </div>
  )

  return (
    <div className="flex w-full flex-col gap-6">
      <nav className="flex flex-wrap items-center gap-1 text-sm text-slate-500" aria-label="Breadcrumb">
        <Link to="/dashboard" className="font-medium text-indigo-600 hover:text-indigo-700">
          Locations
        </Link>
        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
        <span className="inline-flex min-w-0 items-center gap-1.5 text-slate-900">
          <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
          <span className="truncate font-medium">{locationName}</span>
        </span>
      </nav>

      <LocationHeader
        name={locationName}
        address={sales.location.address}
        businessId={business.id}
        locationId={sales.location.id}
        metrics={metrics}
        showAnalytics={showAnalytics}
      />

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-xl border border-slate-200 bg-slate-50/80 p-1.5">
          <TabsTrigger value="overview" className="gap-2 rounded-lg px-4 py-2 data-[state=active]:shadow-sm">
            <LayoutGrid className="h-4 w-4" aria-hidden />
            Overview
          </TabsTrigger>
          <TabsTrigger value="tanks" className="gap-2 rounded-lg px-4 py-2 data-[state=active]:shadow-sm">
            <Droplets className="h-4 w-4" aria-hidden />
            Tanks &amp; Dispensers
            {tankStations.length > 0 ? (
              <span className="ml-1 rounded-full bg-slate-200/80 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-600">
                {tankStations.length}
              </span>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="sales" className="gap-2 rounded-lg px-4 py-2 data-[state=active]:shadow-sm">
            <Receipt className="h-4 w-4" aria-hidden />
            Sales
            {salesRows.length > 0 ? (
              <span className="ml-1 rounded-full bg-slate-200/80 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-600">
                {salesRows.length}
              </span>
            ) : null}
          </TabsTrigger>
          {showAnalytics ? (
            <TabsTrigger value="analytics" className="gap-2 rounded-lg px-4 py-2 data-[state=active]:shadow-sm">
              <BarChart3 className="h-4 w-4" aria-hidden />
              Analytics
            </TabsTrigger>
          ) : null}
        </TabsList>

        {/* Overview */}
        <TabsContent value="overview" className="mt-6 space-y-6">
          {showAnalytics ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <MetricCard
                label="Month sales"
                value={`₦${formatCurrency(metrics.monthSales)}`}
                hint={metrics.hasMonth ? monthLabel() : "From loaded records"}
                icon={TrendingUp}
                iconBg="bg-emerald-50"
                iconColor="text-emerald-600"
              />
              <MetricCard
                label={`Month ${label} sold`}
                value={formatCurrency(metrics.monthKg)}
                hint="This calendar month"
                icon={Scale}
                iconBg="bg-sky-50"
                iconColor="text-sky-600"
              />
              <MetricCard
                label="Month profit"
                value={`₦${formatCurrency(metrics.monthProfit)}`}
                hint="After supply cost"
                icon={Wallet}
                iconBg="bg-violet-50"
                iconColor="text-violet-600"
              />
            </div>
          ) : null}

          {showAnalytics ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4">
                <h2 className="text-lg font-semibold tracking-tight text-slate-900">Last 7 days sales</h2>
                <p className="mt-1 text-sm text-slate-500">Daily totals for this location</p>
              </div>
              <div className="px-1 sm:px-2">
                <BarChartView data={last7Days} />
              </div>
            </div>
          ) : null}

          <div>
            <div className="mb-4 flex items-end justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-slate-900">Tank snapshot</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {tankStations.length > 0
                    ? `Showing ${Math.min(TANK_SNAPSHOT_LIMIT, tankStations.length)} of ${tankStations.length} tanks`
                    : "Quick view of tank inventory"}
                </p>
              </div>
            </div>
            {tankStations.length > 0 ? (
              <div className="flex flex-col gap-6">
                {tankSnapshot.map(({ tank, dispensers: stationDispensers }) => (
                  <TankStation
                    key={tank.id}
                    tank={tank}
                    dispensers={stationDispensers}
                  />
                ))}
                {hasMoreTanks ? (
                  <p className="text-center text-sm text-slate-500">
                    View all tanks in the{" "}
                    <span className="font-medium text-indigo-600">Tanks &amp; Dispensers</span> tab.
                  </p>
                ) : null}
              </div>
            ) : (
              tanksEmptyState
            )}
          </div>
        </TabsContent>

        {/* Tanks & Dispensers */}
        <TabsContent value="tanks" className="mt-6">
          <div className="mb-4">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">Tanks &amp; dispensers</h2>
            <p className="mt-1 text-sm text-slate-500">
              Tank inventory and pump meter readings — full width layout
            </p>
          </div>
          {tankStations.length > 0 ? (
            <div className="flex flex-col gap-8">
              {tankStations.map(({ tank, dispensers: stationDispensers }) => (
                <TankStation
                  key={tank.id}
                  tank={tank}
                  dispensers={stationDispensers}
                />
              ))}
            </div>
          ) : (
            tanksEmptyState
          )}
        </TabsContent>

        {/* Sales */}
        <TabsContent value="sales" className="mt-6">
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-6">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900">Sales records</h2>
              <p className="mt-1 text-sm text-slate-500">
                All recorded sales for {locationName}
                <span className="text-slate-400"> · </span>
                <span className="font-medium tabular-nums text-slate-600">{salesRows.length}</span>
                <span className="text-slate-500"> {salesRows.length === 1 ? "entry" : "entries"}</span>
              </p>
            </div>
            <div className="p-4 sm:p-6">
              <DataTable
                data={salesRows}
                dispensers={dispensers}
                business={business}
                locationId={sales.location.id}
              />
            </div>
          </section>
        </TabsContent>

        {/* Analytics */}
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
