/**
 * One place for how figures are written across the app.
 * `formatCurrency` in utils.js is kept for existing call sites; new code uses these.
 */

const numberFormat = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 })
const compactFormat = new Intl.NumberFormat("en-NG", {
  notation: "compact",
  maximumFractionDigits: 1,
})

const toNumber = (value) => {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

/** 1234567.891 → "1,234,567.89" */
export function formatNumber(value, { decimals } = {}) {
  if (decimals == null) return numberFormat.format(toNumber(value))
  return toNumber(value).toLocaleString("en-NG", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

/** 1234567.891 → "₦1,234,567.89"; negative values keep the sign before the symbol. */
export function formatMoney(value, { compact = false } = {}) {
  const n = toNumber(value)
  const body = compact ? compactFormat.format(Math.abs(n)) : numberFormat.format(Math.abs(n))
  return `${n < 0 ? "−" : ""}₦${body}`
}

/** 1500 + "kg" → "1,500 kg" */
export function formatQuantity(value, unitLabel, opts) {
  return `${formatNumber(value, opts)} ${unitLabel}`
}

/** 0.4567 or 45.67 (already a percentage) → "45.7%" */
export function formatPercent(value, { decimals = 1 } = {}) {
  return `${toNumber(value).toFixed(decimals).replace(/\.0+$/, "")}%`
}

/**
 * Tank level tier. Thresholds mirror getTankTier in dispenserLevel.js
 * (low under 30%, caution under 60%) so both always agree.
 * @returns {"ok" | "watch" | "low"}
 */
export function levelTier(percent) {
  const p = toNumber(percent)
  if (p < 30) return "low"
  if (p < 60) return "watch"
  return "ok"
}

export const LEVEL_TONE = {
  ok: { tone: "success", label: "OK", bar: "bg-success" },
  watch: { tone: "warning", label: "Caution", bar: "bg-warning-solid" },
  low: { tone: "danger", label: "Low", bar: "bg-danger" },
}
