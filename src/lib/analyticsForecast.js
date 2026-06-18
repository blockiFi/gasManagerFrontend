import {
  differenceInCalendarDays,
  endOfMonth,
  endOfQuarter,
  endOfWeek,
  endOfYear,
  getDayOfYear,
  getDaysInMonth,
  getDaysInYear,
  parseISO,
  startOfMonth,
  startOfQuarter,
  startOfWeek,
  startOfYear,
} from "date-fns"
import { nextPeriodDisplayLabel, parseGroupSortKey } from "@/lib/utils"

/** KPI fields aligned with analytics charts. */
export const METRIC_FIELDS = [
  "totalSalesAmount",
  "totalSalesKg",
  "profit",
  "totalProfit",
  "totalExcessKg",
  "ExcessKgProfit",
]

const HOLT_ALPHA = 0.35
const HOLT_BETA = 0.15
const HOLT_PHI = 0.9
const ENSEMBLE_HOLT_WEIGHT = 0.55
const ENSEMBLE_MEDIAN_WEIGHT = 0.45

const PROJECTION_PREFIX = {
  totalSalesAmount: "projected_totalSalesAmount",
  totalSalesKg: "projected_totalSalesKg",
  profit: "projected_profit",
  totalProfit: "projected_totalProfit",
  totalExcessKg: "projected_totalExcessKg",
  ExcessKgProfit: "projected_ExcessKgProfit",
}

function num(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : Number.NaN
  const n = Number(v)
  return Number.isFinite(n) ? n : Number.NaN
}

function medianOf(values) {
  const finite = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b)
  if (finite.length === 0) return null
  const mid = Math.floor(finite.length / 2)
  return finite.length % 2 === 1
    ? finite[mid]
    : (finite[mid - 1] + finite[mid]) / 2
}

function tailMedian(values, k) {
  const tail = values.slice(-Math.min(k, values.length))
  return medianOf(tail)
}

function round2(v) {
  return parseFloat(Number(v).toFixed(2))
}

function clampNonNegative(v) {
  return v < 0 ? 0 : v
}

function periodsToUseFor(timeframe) {
  const tf = String(timeframe || "weekly").toLowerCase()
  if (tf === "quarterly") return 8
  if (tf === "yearly") return 5
  return 12
}

function tailKFor(timeframe) {
  const tf = String(timeframe || "weekly").toLowerCase()
  if (tf === "quarterly") return 3
  if (tf === "yearly") return 2
  return 4
}

function seasonLengthFor(timeframe, m) {
  const tf = String(timeframe || "weekly").toLowerCase()
  if (tf === "weekly") return m >= 104 ? 52 : m >= 8 ? 4 : 0
  if (tf === "monthly") return m >= 24 ? 12 : 0
  if (tf === "quarterly") return m >= 8 ? 4 : 0
  return 0
}

function sortRows(data) {
  return [...data].sort(
    (a, b) => parseGroupSortKey(a.group) - parseGroupSortKey(b.group),
  )
}

function extractSeries(rows, field) {
  return rows.map((row) => num(row[field]))
}

function variance(values) {
  if (values.length < 2) return 0
  const mean = values.reduce((a, v) => a + v, 0) / values.length
  return values.reduce((a, v) => a + (v - mean) ** 2, 0) / values.length
}

/**
 * Damped Holt linear exponential smoothing one-step-ahead forecast.
 * @param {number[]} y
 * @returns {number | null}
 */
function dampedHoltForecast(y) {
  if (y.length < 2) return y.length === 1 ? y[0] : null

  let level = y[0]
  let trend = y[1] - y[0]

  for (let t = 1; t < y.length; t += 1) {
    const prevLevel = level
    const value = y[t]
    level = HOLT_ALPHA * value + (1 - HOLT_ALPHA) * (prevLevel + HOLT_PHI * trend)
    trend = HOLT_BETA * (level - prevLevel) + (1 - HOLT_BETA) * trend
  }

  const forecast = level + HOLT_PHI * trend
  return Number.isFinite(forecast) ? forecast : null
}

/**
 * Multiplicative seasonal adjustment on Holt forecast.
 * @param {number[]} y
 * @param {number} holtForecast
 * @param {number} seasonLen
 * @returns {number}
 */
function applySeasonalFactor(y, holtForecast, seasonLen) {
  if (seasonLen < 2 || y.length < seasonLen + 1) return holtForecast

  const seasonalIdx = y.length % seasonLen
  const sameSeasonValues = []
  for (let i = seasonalIdx; i < y.length; i += seasonLen) {
    sameSeasonValues.push(y[i])
  }
  if (sameSeasonValues.length === 0) return holtForecast

  const seasonVal = medianOf(sameSeasonValues)
  const overallMean = y.reduce((a, v) => a + v, 0) / y.length
  if (!seasonVal || !overallMean || overallMean < 1e-12) return holtForecast

  const factor = seasonVal / overallMean
  return holtForecast * factor
}

/**
 * Ensemble point forecast for a single metric series.
 * @param {number[]} yValues
 * @param {string} timeframe
 * @returns {number | null}
 */
function forecastMetric(yValues, timeframe) {
  const y = yValues.filter((v) => Number.isFinite(v))
  const m = y.length
  if (m < 2) return m === 1 ? round2(clampNonNegative(y[0])) : null

  const k = tailKFor(timeframe)
  const tailMed = tailMedian(y, k)
  if (tailMed == null) return null

  const varY = variance(y)
  if (varY < 1e-12) {
    return round2(clampNonNegative(tailMed))
  }

  const holt = dampedHoltForecast(y)
  if (holt == null) return round2(clampNonNegative(tailMed))

  const sLen = seasonLengthFor(timeframe, m)
  const holtSeasonal = sLen > 0 ? applySeasonalFactor(y, holt, sLen) : holt

  let forecast = ENSEMBLE_HOLT_WEIGHT * holtSeasonal + ENSEMBLE_MEDIAN_WEIGHT * tailMed

  const highVariance = varY > (tailMed * 0.5) ** 2
  if (!highVariance && tailMed > 0) {
    forecast = Math.min(Math.max(forecast, 0.5 * tailMed), 2.0 * tailMed)
  }

  return round2(clampNonNegative(forecast))
}

/**
 * @param {Array<Record<string, unknown>>} rows
 * @param {string} timeframe
 * @returns {Record<string, number | null>}
 */
function forecastAllMetrics(rows, timeframe) {
  const sorted = sortRows(rows)
  const recent = sorted.slice(-periodsToUseFor(timeframe))
  const results = {}

  for (const field of METRIC_FIELDS) {
    const series = extractSeries(recent, field)
    if (series.some((v) => !Number.isFinite(v))) {
      results[field] = null
      continue
    }
    results[field] = forecastMetric(series, timeframe)
  }

  return reconcileProjections(recent, results)
}

/**
 * Light cross-metric reconciliation for profit coherence.
 * @param {Array<Record<string, unknown>>} history
 * @param {Record<string, number | null>} projections
 */
function reconcileProjections(history, projections) {
  const sales = projections.totalSalesAmount
  const kg = projections.totalSalesKg
  if (sales == null || kg == null || kg <= 0) {
    if (projections.profit != null && projections.ExcessKgProfit != null) {
      projections.totalProfit = round2(
        clampNonNegative((projections.profit ?? 0) + (projections.ExcessKgProfit ?? 0)),
      )
    }
    return projections
  }

  const recent = history.slice(-6)
  const margins = recent
    .map((row) => {
      const p = num(row.profit)
      const k = num(row.totalSalesKg)
      if (!Number.isFinite(p) || !Number.isFinite(k) || k <= 0) return Number.NaN
      return p / k
    })
    .filter((v) => Number.isFinite(v))

  const marginPerKg = medianOf(margins)
  if (marginPerKg != null) {
    projections.profit = round2(clampNonNegative(sales - marginPerKg * kg))
  }

  if (projections.ExcessKgProfit != null) {
    projections.totalProfit = round2(
      clampNonNegative((projections.profit ?? 0) + (projections.ExcessKgProfit ?? 0)),
    )
  }

  return projections
}

function parseGroupDate(group, timeframe) {
  if (typeof group !== "string") return null
  const tf = String(timeframe || "weekly").toLowerCase()

  const q = group.match(/^Q([1-4])\s(\d{4})$/)
  if (q || tf === "quarterly") {
    if (!q) return null
    const quarter = parseInt(q[1], 10)
    const year = parseInt(q[2], 10)
    const month = (quarter - 1) * 3
    return new Date(year, month, 1, 12, 0, 0)
  }

  if (/^\d{4}-\d{2}$/.test(group)) {
    return parseISO(`${group}-01T12:00:00`)
  }
  if (/^\d{4}$/.test(group)) {
    return parseISO(`${group}-01-01T12:00:00`)
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(group)) {
    return parseISO(`${group}T12:00:00`)
  }
  const t = new Date(group)
  return Number.isNaN(t.getTime()) ? null : t
}

/**
 * Elapsed fraction f in [0, 1] for the current period bucket.
 * @param {string} group
 * @param {string} timeframe
 * @param {Date} [now]
 * @returns {{ f: number, totalDays: number, remainingDays: number }}
 */
export function periodElapsedFraction(group, timeframe, now = new Date()) {
  const tf = String(timeframe || "weekly").toLowerCase()
  const ref = parseGroupDate(group, timeframe)
  if (!ref) {
    return { f: 1, totalDays: 1, remainingDays: 0 }
  }

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0)

  if (tf === "weekly" || /^\d{4}-\d{2}-\d{2}$/.test(group)) {
    const start = startOfWeek(ref, { weekStartsOn: 1 })
    const end = endOfWeek(ref, { weekStartsOn: 1 })
    const totalDays = 7
    const elapsed = Math.min(
      totalDays,
      Math.max(0, differenceInCalendarDays(today, start) + 1),
    )
    return {
      f: Math.min(1, elapsed / totalDays),
      totalDays,
      remainingDays: Math.max(0, totalDays - elapsed),
    }
  }

  if (tf === "monthly" || /^\d{4}-\d{2}$/.test(group)) {
    const start = startOfMonth(ref)
    const totalDays = getDaysInMonth(ref)
    const elapsed = Math.min(
      totalDays,
      Math.max(0, differenceInCalendarDays(today, start) + 1),
    )
    return {
      f: Math.min(1, elapsed / totalDays),
      totalDays,
      remainingDays: Math.max(0, totalDays - elapsed),
    }
  }

  if (tf === "quarterly" || /^Q[1-4]\s\d{4}$/.test(group)) {
    const start = startOfQuarter(ref)
    const end = endOfQuarter(ref)
    const totalDays = differenceInCalendarDays(end, start) + 1
    const elapsed = Math.min(
      totalDays,
      Math.max(0, differenceInCalendarDays(today, start) + 1),
    )
    return {
      f: Math.min(1, elapsed / totalDays),
      totalDays,
      remainingDays: Math.max(0, totalDays - elapsed),
    }
  }

  if (tf === "yearly" || /^\d{4}$/.test(group)) {
    const start = startOfYear(ref)
    const totalDays = getDaysInYear(ref)
    const elapsed = Math.min(totalDays, getDayOfYear(today))
    return {
      f: Math.min(1, elapsed / totalDays),
      totalDays,
      remainingDays: Math.max(0, totalDays - elapsed),
    }
  }

  return { f: 1, totalDays: 1, remainingDays: 0 }
}

function periodTotalDays(group, timeframe) {
  const ref = parseGroupDate(group, timeframe)
  if (!ref) return 1
  const tf = String(timeframe || "weekly").toLowerCase()
  if (tf === "weekly" || /^\d{4}-\d{2}-\d{2}$/.test(group)) return 7
  if (tf === "monthly" || /^\d{4}-\d{2}$/.test(group)) return getDaysInMonth(ref)
  if (tf === "quarterly" || /^Q[1-4]\s\d{4}$/.test(group)) {
    const start = startOfQuarter(ref)
    const end = endOfQuarter(ref)
    return differenceInCalendarDays(end, start) + 1
  }
  if (tf === "yearly" || /^\d{4}$/.test(group)) return getDaysInYear(ref)
  return 1
}

function medianDailyRate(history, field, timeframe) {
  const sorted = sortRows(history)
  const rates = sorted.slice(-tailKFor(timeframe)).map((row) => {
    const v = num(row[field])
    const group = row.group
    if (!Number.isFinite(v) || typeof group !== "string") return Number.NaN
    const totalDays = periodTotalDays(group, timeframe)
    return totalDays > 0 ? v / totalDays : Number.NaN
  })
  return medianOf(rates.filter((v) => Number.isFinite(v) && v >= 0))
}

function attachProjectionFields(row, projections, projectionKind = null) {
  const out = {
    ...row,
    connection: null,
    projectionKind: projectionKind ?? row.projectionKind ?? null,
    projected_ExcessKgProfit: null,
    projected_profit: null,
    projected_totalExcessKg: null,
    projected_totalProfit: null,
    projected_totalSalesAmount: null,
    projected_totalSalesKg: null,
  }
  if (!projections) return out
  for (const field of METRIC_FIELDS) {
    const key = PROJECTION_PREFIX[field]
    out[key] = projections[field] ?? null
  }
  return out
}

function clearProjectionFields(row) {
  return attachProjectionFields(row, null)
}

/**
 * Next full period forecast from complete historical buckets.
 * @param {Array<Record<string, unknown>>} trainingRows
 * @param {{ timeframe?: string }} [options]
 * @returns {{ group: string, projections: Record<string, number | null> } | null}
 */
export function forecastNextPeriod(trainingRows, options = {}) {
  const { timeframe = "weekly" } = options
  if (!trainingRows || trainingRows.length < 2) return null

  const sorted = sortRows(trainingRows)
  const lastGroup = sorted[sorted.length - 1]?.group
  if (typeof lastGroup !== "string") return null

  const projections = forecastAllMetrics(sorted, timeframe)
  const hasAny = Object.values(projections).some((v) => v != null)
  if (!hasAny) return null

  return {
    group: nextPeriodDisplayLabel(lastGroup, timeframe),
    projections,
  }
}

/**
 * Current partial period completion forecast.
 * @param {Array<Record<string, unknown>>} trainingRows
 * @param {Record<string, unknown>} currentRow
 * @param {{ timeframe?: string, now?: Date }} [options]
 * @returns {Record<string, number | null> | null}
 */
export function forecastCurrentPeriodCompletion(trainingRows, currentRow, options = {}) {
  const { timeframe = "weekly", now = new Date() } = options
  if (!currentRow || typeof currentRow.group !== "string") return null
  if (!trainingRows || trainingRows.length < 1) return null

  const group = currentRow.group
  const { f, remainingDays } = periodElapsedFraction(group, timeframe, now)

  const modelFull = forecastNextPeriod(trainingRows, { timeframe })
  const modelProjections = modelFull?.projections ?? {}

  const completion = {}

  for (const field of METRIC_FIELDS) {
    const actualSoFar = num(currentRow[field])
    const modelVal = modelProjections[field]

    if (!Number.isFinite(actualSoFar)) {
      completion[field] = modelVal ?? null
      continue
    }

    if (f >= 0.98) {
      completion[field] = round2(clampNonNegative(actualSoFar))
      continue
    }

    const dailyRate = medianDailyRate(trainingRows, field, timeframe)
    let runRateCompletion = actualSoFar
    if (dailyRate != null && remainingDays > 0) {
      runRateCompletion = actualSoFar + remainingDays * dailyRate
    }

    let blended = runRateCompletion
    if (modelVal != null) {
      if (actualSoFar === 0 && f < 0.3) {
        blended = modelVal
      } else {
        blended = 0.5 * runRateCompletion + 0.5 * modelVal
      }
    }

    const result = f * actualSoFar + (1 - f) * blended
    completion[field] = round2(clampNonNegative(result))
  }

  return reconcileProjections(sortRows(trainingRows), completion)
}

/**
 * Build chart rows with completion on last bucket and synthetic next-period row.
 * @param {Array<Record<string, unknown>>} data
 * @param {{ timeframe?: string, now?: Date }} [options]
 * @returns {Array<Record<string, unknown>>}
 */
export function buildAnalyticsProjectionRows(data, options = {}) {
  const { timeframe = "weekly", now = new Date() } = options

  if (!data || data.length === 0) return []

  if (data.length === 1) {
    return [clearProjectionFields({ ...data[0], isProjectionRow: false })]
  }

  const sorted = sortRows(data)
  const completeRows = sorted.slice(0, -1)
  const currentRow = sorted[sorted.length - 1]

  const completion = forecastCurrentPeriodCompletion(completeRows, currentRow, {
    timeframe,
    now,
  })
  const nextPeriod = forecastNextPeriod(completeRows, { timeframe })

  const historical = completeRows.map((row) =>
    clearProjectionFields({ ...row, isProjectionRow: false }),
  )

  const lastWithCompletion = attachProjectionFields(
    { ...currentRow, isProjectionRow: false },
    completion,
    "completion",
  )

  const rows = [...historical, lastWithCompletion]

  if (nextPeriod?.group && nextPeriod.projections) {
    const synthetic = attachProjectionFields(
      {
        group: nextPeriod.group,
        isProjectionRow: true,
        totalSalesAmount: null,
        totalSalesKg: null,
        profit: null,
        totalProfit: null,
        totalExcessKg: null,
        ExcessKgProfit: null,
      },
      nextPeriod.projections,
      "next_period",
    )
    rows.push(synthetic)
  }

  return rows
}
