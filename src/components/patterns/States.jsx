import { CircleAlert, Lock, RotateCw, ShieldOff } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

function StateShell({ icon: Icon, tone = "neutral", title, description, children, className, role }) {
  const tones = {
    neutral: "bg-surface-muted text-muted-foreground",
    danger: "bg-danger-soft text-danger",
    warning: "bg-warning-soft text-warning",
    brand: "bg-brand-soft text-brand-soft-foreground",
  }
  return (
    <div
      role={role}
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-dashed border-border-strong bg-surface px-6 py-12 text-center",
        className
      )}
    >
      {Icon ? (
        <span className={cn("mb-4 grid h-11 w-11 place-items-center rounded-lg", tones[tone])}>
          <Icon className="h-5 w-5" aria-hidden />
        </span>
      ) : null}
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      {description ? (
        <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>
      ) : null}
      {children ? <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div> : null}
    </div>
  )
}

/** Nothing here yet. Says what belongs here and offers the first action. */
export function EmptyState({ icon, title, description, children, className }) {
  return (
    <StateShell icon={icon} title={title} description={description} className={className}>
      {children}
    </StateShell>
  )
}

/** Something failed to load. Always offers a way forward. */
export function ErrorState({
  title = "This didn't load",
  description = "Check your connection and try again.",
  onRetry,
  children,
  className,
}) {
  return (
    <StateShell
      icon={CircleAlert}
      tone="danger"
      title={title}
      description={description}
      className={className}
      role="alert"
    >
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry}>
          <RotateCw aria-hidden />
          Try again
        </Button>
      ) : null}
      {children}
    </StateShell>
  )
}

/** The user's role does not include this. */
export function PermissionDenied({
  title = "You don't have access to this",
  description = "Ask your business owner to add it to your role.",
  children,
  className,
}) {
  return (
    <StateShell icon={ShieldOff} title={title} description={description} className={className}>
      {children}
    </StateShell>
  )
}

/** The current plan does not include this. */
export function LockedByPlan({
  title = "Not included in your plan",
  description = "Upgrade your plan to unlock this.",
  children,
  className,
}) {
  return (
    <StateShell icon={Lock} tone="warning" title={title} description={description} className={className}>
      {children}
    </StateShell>
  )
}

/** Inline alert strip for a section that partially failed. */
export function InlineAlert({ tone = "danger", children, className }) {
  const tones = {
    danger: "border-danger/30 bg-danger-soft text-danger",
    warning: "border-warning/30 bg-warning-soft text-warning",
    info: "border-info/30 bg-info-soft text-info",
    success: "border-success/30 bg-success-soft text-success",
  }
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm", tones[tone], className)}
    >
      <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div className="min-w-0 text-foreground">{children}</div>
    </div>
  )
}

/** Page-shaped loading placeholder: header, stat row, content block. */
export function PageSkeleton({ stats = 4, className }) {
  return (
    <div className={cn("flex flex-col gap-6", className)} role="status" aria-label="Loading page">
      <div className="space-y-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      {stats > 0 ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: stats }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-lg" />
          ))}
        </div>
      ) : null}
      <Skeleton className="h-72 rounded-lg" />
    </div>
  )
}

/** Table-shaped loading placeholder. */
export function TableSkeleton({ rows = 6, className }) {
  return (
    <div className={cn("space-y-2", className)} role="status" aria-label="Loading table">
      <Skeleton className="h-10" />
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-12" />
      ))}
    </div>
  )
}
