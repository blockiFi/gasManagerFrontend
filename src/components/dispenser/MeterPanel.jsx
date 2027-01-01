/* eslint-disable react/prop-types -- sale is API model shape */
import { getLastClosingReadings } from "@/lib/dispenserLevel"
import useUnit from "@/hooks/useUnit"

const GLOW = "font-mono num tracking-tight text-meter-foreground"

function formatReading(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return "—"
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/**
 * LCD-style pump meter readout: last closing sales (₦) and closing kg.
 * @param {{ dispenser: object }} props
 */
export default function MeterPanel({ dispenser }) {
  const { label } = useUnit()
  const { closingSales, closingKg, sale } = getLastClosingReadings(dispenser)
  const hasSale = sale != null

  return (
    <div
      className="w-full rounded-lg bg-meter px-4 py-3 ring-1 ring-inset ring-white/10"
      aria-label={
        hasSale
          ? `Closing sales ${formatReading(closingSales)} naira, closing ${label} ${formatReading(closingKg)}`
          : "No sales recorded yet"
      }
    >
      <div className="flex flex-col gap-3">
        <div className="text-right">
          <p className="text-xs font-medium text-meter-foreground/60">
            Closing sales
          </p>
          <p className={`mt-0.5 text-lg sm:text-xl ${hasSale ? GLOW : "font-mono text-meter-foreground/40"}`}>
            {hasSale ? formatReading(closingSales) : "—"}
          </p>
        </div>
        <div className="border-t border-white/10 pt-3 text-right">
          <p className="text-xs font-medium text-meter-foreground/60">
            Closing {label}
          </p>
          <p
            className={`mt-0.5 text-2xl font-bold sm:text-3xl ${hasSale ? GLOW : "font-mono text-meter-foreground/40"}`}
          >
            {hasSale ? formatReading(closingKg) : "—"}
          </p>
        </div>
      </div>
    </div>
  )
}
