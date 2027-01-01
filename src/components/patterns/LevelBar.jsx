import { LEVEL_TONE, formatPercent, levelTier } from "@/lib/format"
import { cn } from "@/lib/utils"

/**
 * Horizontal tank level. Colour follows the tier (healthy, watch, low) and the
 * tier is also written out, so it never relies on colour alone.
 *
 * @param {object} props
 * @param {number} props.percent 0 to 100
 * @param {string} [props.label] Accessible name, e.g. "Tank A level"
 * @param {boolean} [props.showValue]
 */
export default function LevelBar({ percent, label = "Tank level", showValue = false, className }) {
  const pct = Math.min(100, Math.max(0, Number(percent) || 0))
  const tier = levelTier(pct)
  const tone = LEVEL_TONE[tier]

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        aria-valuetext={`${formatPercent(pct)}, ${tone.label}`}
        className="relative h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-muted"
      >
        <div
          className={cn("h-full rounded-full transition-[width] duration-500", tone.bar)}
          style={{ width: `${pct}%` }}
        />
        {/* 30% low-level marker */}
        <span className="absolute inset-y-0 left-[30%] w-px bg-foreground/20" aria-hidden />
      </div>
      {showValue ? (
        <span className="num w-12 shrink-0 text-right text-xs font-medium text-foreground">
          {formatPercent(pct)}
        </span>
      ) : null}
    </div>
  )
}
