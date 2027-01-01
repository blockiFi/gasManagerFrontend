import { cn } from "@/lib/utils"

/**
 * A titled block of content. `card` draws it as a bordered surface;
 * without it the section sits directly on the page.
 */
export default function Section({
  title,
  description,
  actions,
  card = false,
  flush = false,
  className,
  children,
}) {
  const hasHeader = title || description || actions
  return (
    <section className={cn(card && "rounded-lg border border-border bg-surface", className)}>
      {hasHeader ? (
        <div
          className={cn(
            "flex flex-wrap items-end justify-between gap-3",
            card ? "border-b border-border px-5 py-4" : "mb-3"
          )}
        >
          <div className="min-w-0">
            {title ? <h2 className="text-base font-semibold text-foreground">{title}</h2> : null}
            {description ? (
              <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
            ) : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      <div className={cn(card && !flush && "p-5")}>{children}</div>
    </section>
  )
}
