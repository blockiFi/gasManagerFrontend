import * as React from "react"
import { ImageUp } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * File picker styled as a large tap target. Behaves like a native file input:
 * the same `onChange` event, `accept`, `multiple` and `disabled`.
 *
 * @param {object} props
 * @param {string} [props.label] Main text, e.g. "Choose a meter photo".
 * @param {string} [props.hint] Secondary text.
 */
const FileDrop = React.forwardRef(
  ({ className, label, hint, multiple, disabled, accept = "image/*", ...props }, ref) => {
    const id = React.useId()
    const text = label ?? (multiple ? "Choose photos" : "Choose a photo")
    return (
      <label
        htmlFor={props.id ?? id}
        className={cn(
          "flex min-h-14 cursor-pointer items-center gap-3 rounded-md border border-dashed border-border-strong bg-surface-muted/50 px-3 py-2.5 transition-colors hover:border-brand hover:bg-brand-soft/40 focus-within:border-brand focus-within:ring-2 focus-within:ring-ring/25",
          disabled && "pointer-events-none opacity-60",
          className
        )}
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-surface text-muted-foreground ring-1 ring-inset ring-border">
          <ImageUp className="h-4 w-4" aria-hidden />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-medium text-foreground">{text}</span>
          <span className="block text-xs text-muted-foreground">
            {hint ?? (multiple ? "Select several images at once" : "A clear, straight-on photo of the display works best")}
          </span>
        </span>
        <input
          ref={ref}
          id={props.id ?? id}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          className="sr-only"
          {...props}
        />
      </label>
    )
  }
)
FileDrop.displayName = "FileDrop"

export { FileDrop }
