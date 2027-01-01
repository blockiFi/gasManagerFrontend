import { clsx } from "clsx";
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export const  formatCurrency = (value) => {
  return Intl.NumberFormat('ja-JP' ).format(
    value,
  )
}

/**
 * Monotonic sort key for backend `group` labels (weekly, monthly, quarterly, yearly).
 * @param {unknown} group
 * @returns {number}
 */
export function parseGroupSortKey(group) {
  if (typeof group !== "string") return Number.NaN
  const q = group.match(/^Q([1-4])\s(\d{4})$/)
  if (q) {
    const quarter = parseInt(q[1], 10)
    const year = parseInt(q[2], 10)
    return year * 4 + quarter
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(group)) {
    const t = new Date(`${group}T12:00:00`).getTime()
    return Number.isFinite(t) ? t : Number.NaN
  }
  if (/^\d{4}-\d{2}$/.test(group)) {
    const t = new Date(`${group}-01T12:00:00`).getTime()
    return Number.isFinite(t) ? t : Number.NaN
  }
  if (/^\d{4}$/.test(group)) {
    const t = new Date(`${group}-01-01T12:00:00`).getTime()
    return Number.isFinite(t) ? t : Number.NaN
  }
  const t = new Date(group).getTime()
  return Number.isFinite(t) ? t : Number.NaN
}

/**
 * @param {string} lastGroup
 * @param {string} [timeframe]
 * @returns {string}
 */
export function nextPeriodDisplayLabel(lastGroup, timeframe) {
  const tf = String(timeframe || "weekly").toLowerCase()
  if (typeof lastGroup !== "string") return ""

  const q = lastGroup.match(/^Q([1-4])\s(\d{4})$/)
  if (q || tf === "quarterly") {
    if (!q) return lastGroup
    let nq = parseInt(q[1], 10) + 1
    let ny = parseInt(q[2], 10)
    if (nq > 4) {
      nq = 1
      ny += 1
    }
    return `Q${nq} ${ny}`
  }

  if (tf === "monthly" && /^\d{4}-\d{2}$/.test(lastGroup)) {
    const [ys, ms] = lastGroup.split("-")
    let month = parseInt(ms, 10) + 1
    let year = parseInt(ys, 10)
    if (month > 12) {
      month = 1
      year += 1
    }
    return `${year}-${String(month).padStart(2, "0")}`
  }

  if (tf === "yearly" && /^\d{4}$/.test(lastGroup)) {
    return String(parseInt(lastGroup, 10) + 1)
  }

  const key = parseGroupSortKey(lastGroup)
  if (!Number.isFinite(key)) return lastGroup
  const d = new Date(key)
  d.setDate(d.getDate() + 7)
  return d.toISOString().slice(0, 10)
}
