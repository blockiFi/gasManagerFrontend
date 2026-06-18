/* eslint-disable react/prop-types */
const MetricCard = ({
  label,
  value,
  hint,
  icon: Icon,
  iconBg = "bg-slate-100",
  iconColor = "text-slate-600",
  compact = false,
  className = "",
}) => (
  <div
    className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${compact ? "p-4" : "p-5"} ${className}`}
  >
    <div className="flex items-center justify-between gap-2">
      <span className={`font-medium text-slate-500 ${compact ? "text-xs" : "text-sm"}`}>{label}</span>
      {Icon ? (
        <span
          className={`grid shrink-0 place-items-center rounded-lg ${iconBg} ${iconColor} ${compact ? "h-8 w-8" : "h-9 w-9"}`}
        >
          <Icon className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} aria-hidden />
        </span>
      ) : null}
    </div>
    <p
      className={`mt-2 font-semibold tabular-nums tracking-tight text-slate-900 ${compact ? "text-lg" : "mt-3 text-2xl"}`}
    >
      {value}
    </p>
    {hint ? <p className="mt-1 text-xs text-slate-400">{hint}</p> : null}
  </div>
)

export default MetricCard
