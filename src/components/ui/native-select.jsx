import * as React from "react"
import { ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"
import { controlClass } from "./input"

/**
 * Styled native select. Works with react-hook-form `register` unchanged, and
 * gives phones their native picker. Use this to replace bare <select> tags.
 */
const NativeSelect = React.forwardRef(({ className, children, ...props }, ref) => (
  <div className="relative">
    <select
      ref={ref}
      className={cn(controlClass, "cursor-pointer appearance-none pr-9", className)}
      {...props}
    >
      {children}
    </select>
    <ChevronDown
      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
      aria-hidden
    />
  </div>
))
NativeSelect.displayName = "NativeSelect"

export { NativeSelect }
