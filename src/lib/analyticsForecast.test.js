import { describe, expect, it } from "vitest"
import {
  buildAnalyticsProjectionRows,
  forecastCurrentPeriodCompletion,
  forecastNextPeriod,
  METRIC_FIELDS,
  periodElapsedFraction,
} from "@/lib/analyticsForecast"

function row(group, overrides = {}) {
  return {
    group,
    totalSalesAmount: 1000,
    totalSalesKg: 100,
    profit: 200,
    totalProfit: 220,
    totalExcessKg: 5,
    ExcessKgProfit: 20,
    ...overrides,
  }
}

function series(groups, valueFn) {
  return groups.map((g, i) =>
    row(g, typeof valueFn === "function" ? valueFn(i, g) : valueFn),
  )
}

describe("forecastNextPeriod", () => {
  it("returns stable forecast for flat series", () => {
    const data = series(
      ["2026-01-05", "2026-01-12", "2026-01-19", "2026-01-26"],
      { totalSalesAmount: 1000, totalSalesKg: 100, profit: 200, totalProfit: 220, totalExcessKg: 2, ExcessKgProfit: 20 },
    )
    const result = forecastNextPeriod(data, { timeframe: "weekly" })
    expect(result).not.toBeNull()
    expect(result.group).toBe("2026-02-02")
    expect(result.projections.totalSalesAmount).toBeGreaterThan(900)
    expect(result.projections.totalSalesAmount).toBeLessThan(1100)
  })

  it("returns damped increase for upward trend", () => {
    const data = series(
      ["2026-01-05", "2026-01-12", "2026-01-19", "2026-01-26", "2026-02-02"],
      (i) => ({
        totalSalesAmount: 1000 + i * 100,
        totalSalesKg: 100 + i * 10,
        profit: 200 + i * 20,
        totalProfit: 220 + i * 22,
        totalExcessKg: 2,
        ExcessKgProfit: 20,
      }),
    )
    const result = forecastNextPeriod(data, { timeframe: "weekly" })
    expect(result.projections.totalSalesAmount).toBeGreaterThan(1300)
    expect(result.projections.totalSalesAmount).toBeLessThan(1600)
  })

  it("stays near tail median when outlier present", () => {
    const data = series(
      ["2026-01-05", "2026-01-12", "2026-01-19", "2026-01-26", "2026-02-02"],
      (i) => ({
        totalSalesAmount: i === 4 ? 5000 : 1000,
        totalSalesKg: 100,
        profit: 200,
        totalProfit: 220,
        totalExcessKg: 2,
        ExcessKgProfit: 20,
      }),
    )
    const result = forecastNextPeriod(data, { timeframe: "weekly" })
    expect(result.projections.totalSalesAmount).toBeLessThan(2500)
    expect(result.projections.totalSalesAmount).toBeGreaterThan(800)
  })

  it("returns monthly next period label", () => {
    const data = series(["2025-10", "2025-11", "2025-12"], {})
    const result = forecastNextPeriod(data, { timeframe: "monthly" })
    expect(result.group).toBe("2026-01")
  })

  it("clamps all metrics to non-negative", () => {
    const data = series(
      ["2026-01-05", "2026-01-12", "2026-01-19"],
      { totalSalesAmount: 100, totalSalesKg: 10, profit: -50, totalProfit: -40, totalExcessKg: 0, ExcessKgProfit: 0 },
    )
    const result = forecastNextPeriod(data, { timeframe: "weekly" })
    for (const field of METRIC_FIELDS) {
      expect(result.projections[field]).toBeGreaterThanOrEqual(0)
    }
  })

  it("reconciles totalProfit with profit and ExcessKgProfit", () => {
    const data = series(["2026-01-05", "2026-01-12", "2026-01-19"], {})
    const result = forecastNextPeriod(data, { timeframe: "weekly" })
    const sum = (result.projections.profit ?? 0) + (result.projections.ExcessKgProfit ?? 0)
    expect(result.projections.totalProfit).toBeCloseTo(sum, 1)
  })
})

describe("forecastCurrentPeriodCompletion", () => {
  it("projects completion above partial actuals mid-period", () => {
    const training = series(
      ["2026-01-05", "2026-01-12", "2026-01-19"],
      { totalSalesAmount: 1000, totalSalesKg: 100, profit: 200, totalProfit: 220, totalExcessKg: 2, ExcessKgProfit: 20 },
    )
    const current = row("2026-01-26", {
      totalSalesAmount: 400,
      totalSalesKg: 40,
      profit: 80,
      totalProfit: 88,
      totalExcessKg: 1,
      ExcessKgProfit: 8,
    })
    const midWeek = new Date("2026-01-28T12:00:00")
    const result = forecastCurrentPeriodCompletion(training, current, {
      timeframe: "weekly",
      now: midWeek,
    })
    expect(result.totalSalesAmount).toBeGreaterThan(400)
    expect(result.totalSalesAmount).toBeLessThan(3000)
  })
})

describe("buildAnalyticsProjectionRows", () => {
  it("appends synthetic next-period row", () => {
    const data = series(
      ["2026-01-05", "2026-01-12", "2026-01-19", "2026-01-26"],
      {},
    )
    const rows = buildAnalyticsProjectionRows(data, {
      timeframe: "weekly",
      now: new Date("2026-01-28T12:00:00"),
    })
    expect(rows.length).toBe(5)
    expect(rows[rows.length - 1].isProjectionRow).toBe(true)
    expect(rows[rows.length - 1].projectionKind).toBe("next_period")
    expect(rows[rows.length - 2].projectionKind).toBe("completion")
  })

  it("handles single bucket gracefully", () => {
    const rows = buildAnalyticsProjectionRows([row("2026-01-26")], { timeframe: "weekly" })
    expect(rows.length).toBe(1)
    expect(rows[0].projected_totalSalesAmount).toBeNull()
  })
})

describe("periodElapsedFraction", () => {
  it("returns fraction between 0 and 1 for weekly bucket", () => {
    const { f } = periodElapsedFraction("2026-01-26", "weekly", new Date("2026-01-28T12:00:00"))
    expect(f).toBeGreaterThan(0)
    expect(f).toBeLessThan(1)
  })
})
