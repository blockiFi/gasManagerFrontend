import { Link, useLoaderData, useSearchParams } from "react-router-dom"
import { ArrowLeft, Camera, PenLine, Rows3 } from "lucide-react"

import PageHeader from "@/components/patterns/PageHeader"
import Section from "@/components/patterns/Section"
import AddSales from "@/components/sales/AddSales"
import AiAddSales from "@/components/sales/AiAddSales"
import BulkAddSales from "@/components/sales/BulkAddSales"
import { useShellData } from "@/components/shell/ShellData"
import useUnit from "@/hooks/useUnit"
import { getLastClosingReadings } from "@/lib/dispenserLevel"
import { formatMoney, formatNumber } from "@/lib/format"
import { cn } from "@/lib/utils"

const MODES = [
  {
    id: "manual",
    label: "Manual",
    icon: PenLine,
    description: "Type the opening and closing readings for one pump.",
  },
  {
    id: "ai",
    label: "From photos",
    icon: Camera,
    description: "Upload meter photos and let the service read the figures for you to check.",
  },
  {
    id: "bulk",
    label: "Bulk",
    icon: Rows3,
    description: "Enter several days or pumps at once. Rows save in order; fix and continue if one fails.",
  },
]

const isActive = (d) => d.active === 1 || d.active === "1" || d.active === true

/** Reference panel: each pump's last closing readings, which are the next opening readings. */
function LastReadings({ dispensers }) {
  const { label } = useUnit()
  const pumps = dispensers.filter(isActive)

  if (pumps.length === 0) return null

  return (
    <Section card flush title="Last closing readings" description="Use these as the next opening readings">
      <ul className="divide-y divide-border">
        {pumps.map((pump) => {
          const { closingSales, closingKg, sale } = getLastClosingReadings(pump)
          return (
            <li key={pump.id} className="px-5 py-3">
              <div className="flex items-baseline justify-between gap-3">
                <p className="truncate text-sm font-medium text-foreground">{pump.name}</p>
                <p className="shrink-0 text-xs text-muted-foreground">{sale?.sales_date ?? "No sales yet"}</p>
              </div>
              {sale ? (
                <dl className="mt-2 grid grid-cols-2 gap-2 rounded-md bg-meter px-3 py-2 font-mono text-meter-foreground">
                  <div>
                    <dt className="font-sans text-xs text-meter-foreground/60">Sales</dt>
                    <dd className="num text-sm">{formatMoney(closingSales)}</dd>
                  </div>
                  <div>
                    <dt className="font-sans text-xs text-meter-foreground/60">{label}</dt>
                    <dd className="num text-sm">{formatNumber(closingKg, { decimals: 2 })}</dd>
                  </div>
                </dl>
              ) : (
                <p className="mt-1 text-xs text-muted-foreground">Enter fresh opening readings for this pump.</p>
              )}
            </li>
          )
        })}
      </ul>
    </Section>
  )
}

/**
 * Full-page sale entry. Hosts the three existing entry forms unchanged, with
 * room to work and the previous readings alongside.
 */
export default function RecordSale() {
  const { dispensers, locationId } = useLoaderData()
  const { locations } = useShellData()
  const [searchParams, setSearchParams] = useSearchParams()

  const mode = MODES.find((m) => m.id === searchParams.get("mode")) ?? MODES[0]
  const location = locations.find((l) => String(l.id) === String(locationId))
  const list = dispensers?.success && Array.isArray(dispensers.data) ? dispensers.data : []
  const back = `/dashboard/location/${locationId}?tab=sales`

  const setMode = (id) => {
    const next = new URLSearchParams(searchParams)
    if (id === "manual") next.delete("mode")
    else next.set("mode", id)
    setSearchParams(next, { replace: true })
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={
          <Link to={back} className="inline-flex items-center gap-1.5 rounded hover:text-foreground">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            {location?.name ?? "Back to location"}
          </Link>
        }
        title="Record sale"
        description="Sales update tank stock and profit as soon as they are saved."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 rounded-lg border border-border bg-surface">
          <div role="tablist" aria-label="Entry method" className="grid grid-cols-3 gap-1 border-b border-border p-1.5">
            {MODES.map((m) => {
              const Icon = m.icon
              const selected = m.id === mode.id
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  id={`sale-tab-${m.id}`}
                  aria-selected={selected}
                  aria-controls={`sale-panel-${m.id}`}
                  onClick={() => setMode(m.id)}
                  className={cn(
                    "flex h-10 items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors",
                    selected
                      ? "bg-brand-soft text-brand-soft-foreground"
                      : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  {m.label}
                </button>
              )
            })}
          </div>

          {/* All three stay mounted so switching method never loses what was typed. */}
          {MODES.map((m) => (
            <div
              key={m.id}
              role="tabpanel"
              id={`sale-panel-${m.id}`}
              aria-labelledby={`sale-tab-${m.id}`}
              hidden={m.id !== mode.id}
              className="p-4 sm:p-6"
            >
              <p className="mb-5 text-sm text-muted-foreground">{m.description}</p>
              {m.id === "manual" ? <AddSales dispensers={dispensers} /> : null}
              {m.id === "ai" ? <AiAddSales dispensers={dispensers} /> : null}
              {m.id === "bulk" ? <BulkAddSales dispensers={dispensers} /> : null}
            </div>
          ))}
        </div>

        <aside className="lg:sticky lg:top-20">
          <LastReadings dispensers={list} />
        </aside>
      </div>
    </div>
  )
}
