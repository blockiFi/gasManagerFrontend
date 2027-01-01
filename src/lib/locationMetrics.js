import { getDispenserFillPercent, getTankInventoryFromDispenser } from "@/lib/dispenserLevel"

const num = (v) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

export const monthLabel = (ref = new Date()) =>
  new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(ref)

/**
 * @param {object} params
 * @param {Array<object>} [params.salesRows]
 * @param {{ success?: boolean, data?: Array<object> }} [params.dispensers]
 * @param {{ success?: boolean, data?: object }} [params.locationOverview]
 */
export function computeLocationMetrics({ salesRows = [], dispensers, locationOverview }) {
  const row = locationOverview?.success ? locationOverview?.data : null
  const cm = row?.currentMonthSalesData ?? null
  const ts = row?.totalSalesData ?? null
  const hasMonth = Boolean(row != null && cm != null)
  const hasLifetimeTotals = Boolean(hasMonth && ts != null)

  const monthSales = num(cm?.totalSales)
  const monthKg = num(cm?.totalKg)
  const monthProfit = num(cm?.profit)
  const lifetimeSales = num(ts?.totalSales)
  const lifetimeKg = num(ts?.totalKg)
  const lifetimeProfit = num(ts?.profit)
  const profitFromExcess = num(row?.totalExcessProfit)
  const excessKg = num(row?.totalExcessKg)

  const totalSalesAll = salesRows.reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0)
  const totalKgAll = salesRows.reduce((sum, r) => sum + (parseFloat(r.kg_quantity) || 0), 0)

  const dispenserData =
    dispensers?.success && Array.isArray(dispensers.data) ? dispensers.data : []
  const activeDispensers = dispenserData.filter((d) => d.active === 1 || d.active === "1")
  const activePumps = activeDispensers.length

  const seenTanks = new Set()
  let capacitySum = 0
  let levelSum = 0
  let lowTankCount = 0

  for (const d of activeDispensers) {
    const { tankId, capacity: cap, currentLevel: lvl } = getTankInventoryFromDispenser(d)
    if (cap > 0 && !seenTanks.has(tankId)) {
      seenTanks.add(tankId)
      capacitySum += cap
      levelSum += lvl
      if (getDispenserFillPercent(cap, lvl) < 30) lowTankCount += 1
    }
  }

  const avgTankPct =
    capacitySum > 0
      ? Math.min(100, Math.max(0, Number(((levelSum / capacitySum) * 100).toFixed(1))))
      : 0

  return {
    hasMonth,
    hasLifetimeTotals,
    monthSales,
    monthKg,
    monthProfit,
    lifetimeSales,
    lifetimeKg,
    lifetimeProfit,
    profitFromExcess,
    excessKg,
    totalSalesAll,
    totalKgAll,
    displaySales: hasMonth ? monthSales : totalSalesAll,
    displayKg: hasMonth ? monthKg : totalKgAll,
    activePumps,
    tankCount: seenTanks.size,
    avgTankPct,
    levelKg: levelSum,
    capacityKg: capacitySum,
    lowTankCount,
  }
}

/**
 * Sum sales by date for bar chart.
 * @param {Array<object>} salesRows
 */
export function sumSalesByDate(salesRows = []) {
  const acc = salesRows.reduce((map, current) => {
    const date = current.sales_date
    if (!map[date]) {
      map[date] = { sales_date: date, total_amount: 0 }
    }
    map[date].total_amount += parseFloat(current.amount) || 0
    return map
  }, {})
  return Object.values(acc)
}
