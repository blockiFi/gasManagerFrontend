/* eslint-disable react/prop-types -- sale is API model shape */
import { getLastClosingReadings } from "@/lib/dispenserLevel"
import useUnit from "@/hooks/useUnit"

const GLOW =
  "font-mono tabular-nums tracking-tight text-cyan-100 [text-shadow:0_0_10px_rgba(186,230,253,0.75),0_0_20px_rgba(34,211,238,0.35)]"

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
      className="w-full rounded-xl bg-slate-950 px-4 py-3 shadow-inner ring-1 ring-inset ring-slate-800"
      aria-label={
        hasSale
          ? `Closing sales ${formatReading(closingSales)} naira, closing ${label} ${formatReading(closingKg)}`
          : "No sales recorded yet"
      }
    >
      <div className="flex flex-col gap-3">
        <div className="text-right">
          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
            Closing sales
          </p>
          <p className={`mt-0.5 text-lg sm:text-xl ${hasSale ? GLOW : "font-mono text-slate-600"}`}>
            {hasSale ? formatReading(closingSales) : "—"}
          </p>
        </div>
        <div className="border-t border-slate-800/80 pt-3 text-right">
          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
            Closing {label}
          </p>
          <p
            className={`mt-0.5 text-2xl font-bold sm:text-3xl ${hasSale ? GLOW : "font-mono text-slate-600"}`}
          >
            {hasSale ? formatReading(closingKg) : "—"}
          </p>
        </div>
      </div>
    </div>
  )
}
