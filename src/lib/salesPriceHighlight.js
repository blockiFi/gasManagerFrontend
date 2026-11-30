/** Below-list warning band (₦/unit): avg price under sales price by up to this amount. */
export const SALES_PRICE_WARNING_DELTA = 2

/**
 * @param {Array<{ name?: string, default?: string|number, value?: { value?: string|number } }>|undefined} settingsRows
 * @returns {number}
 */
export function parseSalesPriceThreshold(settingsRows) {
  if (!Array.isArray(settingsRows)) return 0
  const row = settingsRows.find((s) => s.name === "sales_price_threshold")
  const raw = row?.value?.value ?? row?.default ?? 0
  const n = Number(raw)
  return Number.isFinite(n) ? n : 0
}

/**
 * Row highlight when avg unit price is below the list sales price.
 * @returns {'warning'|'danger'|null}
 */
export function getSalePriceRowHighlight(avgPrice, listPrice, threshold) {
  const list = Number(listPrice)
  const avg = Number(avgPrice)
  if (!Number.isFinite(list) || !Number.isFinite(avg) || list <= 0 || avg >= list) {
    return null
  }

  const diff = list - avg
  const thresh = Number(threshold)
  const allowed = Number.isFinite(thresh) ? thresh : 0

  if (diff > allowed) return "danger"
  if (diff > 0 && diff <= SALES_PRICE_WARNING_DELTA) return "warning"

  return null
}

export function salePriceRowClassName(highlight, base = "") {
  if (highlight === "danger") {
    return `${base} bg-rose-50/95 hover:bg-rose-50 ring-1 ring-inset ring-rose-200/80`.trim()
  }
  if (highlight === "warning") {
    return `${base} bg-amber-50/95 hover:bg-amber-50 ring-1 ring-inset ring-amber-200/80`.trim()
  }
  return base
}
