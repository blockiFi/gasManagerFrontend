import { cva } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium [&_svg]:size-3 [&_svg]:shrink-0",
  {
    variants: {
      tone: {
        neutral: "bg-surface-muted text-muted-foreground ring-1 ring-inset ring-border",
        brand: "bg-brand-soft text-brand-soft-foreground",
        success: "bg-success-soft text-success",
        warning: "bg-warning-soft text-warning",
        danger: "bg-danger-soft text-danger",
        info: "bg-info-soft text-info",
      },
    },
    defaultVariants: { tone: "neutral" },
  }
)

const dotTone = {
  neutral: "bg-subtle",
  brand: "bg-brand",
  success: "bg-success",
  warning: "bg-warning-solid",
  danger: "bg-danger",
  info: "bg-info",
}

/**
 * Status is never shown by colour alone: a badge always carries a text label,
 * and `dot` adds a shape cue.
 */
function Badge({ className, tone = "neutral", dot = false, children, ...props }) {
  return (
    <span className={cn(badgeVariants({ tone }), className)} {...props}>
      {dot ? <span className={cn("h-1.5 w-1.5 rounded-full", dotTone[tone])} aria-hidden /> : null}
      {children}
    </span>
  )
}

export { Badge, badgeVariants }
