import { ArrowDownRight, ArrowUpRight } from "lucide-react"

import { cn } from "@/lib/utils"

const toneClass = {
  neutral: "bg-surface-muted text-muted-foreground",
  brand: "bg-brand-soft text-brand-soft-foreground",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
}

/** Earlier pages named tones by palette colour; map those names to semantic tones. */
const ACCENT_TONE = {
  indigo: "brand",
  emerald: "success",
  amber: "warning",
  rose: "danger",
  sky: "info",
  slate: "neutral",
}

/**
 * The single stat card for the whole app.
 *
 * @param {object} props
 * @param {string} props.label
 * @param {React.ReactNode} props.value
 * @param {React.ReactNode} [props.hint] Context under the value.
 * @param {React.ComponentType} [props.icon] Lucide icon.
 * @param {"neutral"|"brand"|"success"|"warning"|"danger"|"info"} [props.tone]
 * @param {{ value: string, direction: "up"|"down", good?: boolean }} [props.trend]
 * @param {boolean} [props.compact]
 * @param {React.ReactNode} [props.children] Extra content, e.g. a level bar.
 */
export default function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone: toneProp,
  accent,
  trend,
  compact = false,
  className,
  children,
}) {
  const tone = toneProp ?? ACCENT_TONE[accent] ?? "neutral"
  const TrendIcon = trend?.direction === "down" ? ArrowDownRight : ArrowUpRight
  const trendGood = trend ? trend.good ?? trend.direction === "up" : false

  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-surface",
        compact ? "p-4" : "p-5",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-sm text-muted-foreground">{label}</p>
        {Icon ? (
          <span
            className={cn(
              "grid shrink-0 place-items-center rounded-md",
              compact ? "h-7 w-7" : "h-8 w-8",
              toneClass[tone]
            )}
          >
            <Icon className="h-4 w-4" aria-hidden />
          </span>
        ) : null}
      </div>
      <p
        className={cn(
          "num mt-2 break-words font-semibold tracking-tight text-foreground",
          compact ? "text-lg" : "text-2xl"
        )}
      >
        {value}
      </p>
      {trend || hint ? (
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
          {trend ? (
            <span
              className={cn(
                "num inline-flex items-center gap-0.5 font-medium",
                trendGood ? "text-success" : "text-danger"
              )}
            >
              <TrendIcon className="h-3.5 w-3.5" aria-hidden />
              {trend.value}
            </span>
          ) : null}
          {hint ? <span className="text-muted-foreground">{hint}</span> : null}
        </div>
      ) : null}
      {children}
    </div>
  )
}
