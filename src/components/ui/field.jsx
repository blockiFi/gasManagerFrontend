import * as React from "react"

import { cn } from "@/lib/utils"
import { Label } from "./label"

/**
 * Label + control + hint + error, wired for screen readers.
 * Pass a single control as the child; it receives id, aria-invalid and
 * aria-describedby automatically.
 *
 * @param {object} props
 * @param {string} props.label
 * @param {string} [props.hint]
 * @param {string} [props.error]
 * @param {boolean} [props.required]
 */
function Field({ label, hint, error, required, className, children }) {
  const id = React.useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined

  const control = React.isValidElement(children)
    ? React.cloneElement(children, {
        id: children.props.id ?? id,
        "aria-invalid": error ? true : children.props["aria-invalid"],
        "aria-describedby": describedBy,
      })
    : children

  return (
    <div className={cn("grid gap-1.5", className)}>
      <Label htmlFor={React.isValidElement(children) ? children.props.id ?? id : undefined}>
        {label}
        {required ? (
          <span className="ml-0.5 text-danger" aria-hidden>
            *
          </span>
        ) : null}
      </Label>
      {control}
      {hint && !error ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export { Field }
