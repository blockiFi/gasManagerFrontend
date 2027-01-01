import { describe, expect, it } from "vitest"

import { getTankTier } from "./dispenserLevel"
import { formatMoney, formatNumber, formatPercent, formatQuantity, levelTier } from "./format"

describe("format", () => {
  it("formats money with the naira sign and grouping", () => {
    expect(formatMoney(1234567.891)).toBe("₦1,234,567.89")
    expect(formatMoney(0)).toBe("₦0")
    expect(formatMoney(-500)).toBe("−₦500")
  })

  it("treats missing or invalid values as zero", () => {
    expect(formatMoney(undefined)).toBe("₦0")
    expect(formatMoney("abc")).toBe("₦0")
    expect(formatNumber(null)).toBe("0")
  })

  it("formats quantities with their unit", () => {
    expect(formatQuantity(1500, "kg")).toBe("1,500 kg")
    expect(formatQuantity(12.5, "L", { decimals: 2 })).toBe("12.50 L")
  })

  it("formats percentages without trailing zeros", () => {
    expect(formatPercent(45.67)).toBe("45.7%")
    expect(formatPercent(30)).toBe("30%")
  })

  it("tiers tank levels on the 30% low rule", () => {
    expect(levelTier(29.9)).toBe("low")
    expect(levelTier(30)).toBe("watch")
    expect(levelTier(59.9)).toBe("watch")
    expect(levelTier(60)).toBe("ok")
  })

  it("agrees with the existing tank tier rule at every percentage", () => {
    const map = { low: "low", warn: "watch", ok: "ok" }
    for (let p = 0; p <= 100; p += 1) {
      expect(levelTier(p)).toBe(map[getTankTier(p)])
    }
  })
})
