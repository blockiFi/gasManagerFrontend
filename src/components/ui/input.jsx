import * as React from "react"

import { cn } from "@/lib/utils"

export const controlClass =
  "flex h-10 w-full rounded-md border border-input bg-surface px-3 text-sm text-foreground transition-[border-color,box-shadow] placeholder:text-subtle hover:border-foreground/30 focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:opacity-60 aria-[invalid=true]:border-danger aria-[invalid=true]:ring-danger/20"

const Input = React.forwardRef(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        controlClass,
        "file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
        className
      )}
      ref={ref}
      {...props}
    />
  )
})
Input.displayName = "Input"

/**
 * Input with a fixed prefix and/or suffix (currency sign, unit).
 * Use for money and quantity so the unit is always visible.
 */
const AffixInput = React.forwardRef(({ className, prefix, suffix, ...props }, ref) => (
  <div className="relative">
    {prefix ? (
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
        {prefix}
      </span>
    ) : null}
    <Input
      ref={ref}
      className={cn("num", prefix && "pl-8", suffix && "pr-12", className)}
      {...props}
    />
    {suffix ? (
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
        {suffix}
      </span>
    ) : null}
  </div>
))
AffixInput.displayName = "AffixInput"

export { Input, AffixInput }
