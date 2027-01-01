import { cn } from "@/lib/utils"

const fmt = (n) =>
  Number(n).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })

const toNum = (v) => {
  if (v === null || v === undefined || v === "") return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

/**
 * Shows what was sold in the period: closing reading minus the previous reading.
 *
 * @param {object} props
 * @param {number|string} props.closingKg
 * @param {number|string} props.closingSales
 * @param {number|string|null} props.previousKg  Previous closing (or opening) reading; null when unknown.
 * @param {number|string|null} props.previousSales
 * @param {string} props.unitLabel  e.g. "kg"
 * @param {string} [props.previousLabel]  Where the previous reading came from, e.g. "row 2".
 */
export default function DaySoldSummary({
  closingKg,
  closingSales,
  previousKg,
  previousSales,
  unitLabel,
  previousLabel,
}) {
  const cKg = toNum(closingKg)
  const cSales = toNum(closingSales)
  if (!cKg || !cSales) return null

  const pKg = toNum(previousKg)
  const pSales = toNum(previousSales)
  if (pKg === null || pSales === null) {
    return (
      <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
        No previous reading to compare, so the amount sold can&apos;t be worked out yet.
      </p>
    )
  }

  const soldKg = cKg - pKg
  const soldSales = cSales - pSales
  const negative = soldKg < 0 || soldSales < 0

  return (
    <div
      className={cn(
        "rounded-md border px-3 py-2",
        negative ? "border-amber-200 bg-amber-50" : "border-emerald-200 bg-emerald-50"
      )}
      aria-live="polite"
    >
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className={cn("text-xs font-medium", negative ? "text-amber-900" : "text-emerald-900")}>
          Sold this day
        </span>
        <span className={cn("num text-sm font-semibold", negative ? "text-amber-900" : "text-emerald-900")}>
          {fmt(soldKg)} {unitLabel}
        </span>
        <span className={cn("num text-sm font-semibold", negative ? "text-amber-900" : "text-emerald-900")}>
          ₦{fmt(soldSales)}
        </span>
      </div>
      <p className={cn("mt-0.5 text-[11px]", negative ? "text-amber-800" : "text-emerald-800/80")}>
        {negative
          ? "The closing reading is lower than the previous one. Check the photo or the figures."
          : `Closing minus previous reading (${fmt(pKg)} ${unitLabel}, ₦${fmt(pSales)}${previousLabel ? ` from ${previousLabel}` : ""}).`}
      </p>
    </div>
  )
}
