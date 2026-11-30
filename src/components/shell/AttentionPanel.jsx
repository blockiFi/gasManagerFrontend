import { useState } from "react"
import { Link } from "react-router-dom"
import { Bell, CircleCheck, Droplets, Package } from "lucide-react"

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import useUnit from "@/hooks/useUnit"
import { formatPercent, formatQuantity } from "@/lib/format"
import { useShellData } from "./ShellData"

const MAX_ROWS = 5

function Row({ to, icon: Icon, tone, title, detail, onClick }) {
  const tones = {
    danger: "bg-danger-soft text-danger",
    warning: "bg-warning-soft text-warning",
  }
  return (
    <li>
      <Link
        to={to}
        onClick={onClick}
        className="flex items-start gap-3 rounded-md px-2 py-2 transition-colors hover:bg-surface-muted"
      >
        <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md ${tones[tone]}`}>
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-foreground">{title}</span>
          <span className="block truncate text-xs text-muted-foreground">{detail}</span>
        </span>
      </Link>
    </li>
  )
}

/**
 * What needs attention right now, built from data the app already loads:
 * tanks under 30% and supplies not yet confirmed as delivered.
 */
export default function AttentionPanel() {
  const [open, setOpen] = useState(false)
  const { lowTanks, pendingSupplies, loading } = useShellData()
  const { label } = useUnit()
  const count = lowTanks.length + pendingSupplies.length
  const close = () => setOpen(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={count > 0 ? `Needs attention, ${count} items` : "Needs attention, nothing pending"}
          className="relative grid h-9 w-9 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
        >
          <Bell className="h-[18px] w-[18px]" aria-hidden />
          {count > 0 ? (
            <span className="num absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-danger px-1 text-xs font-semibold leading-none text-white ring-2 ring-surface">
              {count > 99 ? "99+" : count}
            </span>
          ) : null}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(22rem,calc(100vw-1.5rem))] rounded-lg p-0 shadow-float">
        <div className="border-b border-border px-4 py-3">
          <p className="text-sm font-semibold text-foreground">Needs attention</p>
          <p className="text-xs text-muted-foreground">Low tanks and supplies awaiting confirmation</p>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {loading ? (
            <div className="space-y-2 p-2">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
          ) : count === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
              <CircleCheck className="h-6 w-6 text-success" aria-hidden />
              <p className="text-sm text-muted-foreground">All clear. Nothing needs you right now.</p>
            </div>
          ) : (
            <>
              {lowTanks.length > 0 ? (
                <section aria-label="Low tanks">
                  <p className="px-2 pb-1 pt-2 text-xs font-medium text-subtle">
                    Low tanks ({lowTanks.length})
                  </p>
                  <ul>
                    {lowTanks.slice(0, MAX_ROWS).map((tank) => (
                      <Row
                        key={tank.id}
                        to={`/dashboard/location/${tank.locationId}?tab=tanks`}
                        onClick={close}
                        icon={Droplets}
                        tone="danger"
                        title={`${tank.tankName} at ${tank.locationName}`}
                        detail={`${formatPercent(tank.percent)} full, ${formatQuantity(tank.currentLevel, label)} left`}
                      />
                    ))}
                  </ul>
                  {lowTanks.length > MAX_ROWS ? (
                    <Link
                      to="/dashboard/dispensers"
                      onClick={close}
                      className="block px-2 py-1.5 text-xs font-medium text-brand hover:underline"
                    >
                      See all {lowTanks.length} low tanks
                    </Link>
                  ) : null}
                </section>
              ) : null}

              {pendingSupplies.length > 0 ? (
                <section aria-label="Pending supplies">
                  <p className="px-2 pb-1 pt-3 text-xs font-medium text-subtle">
                    Supplies awaiting confirmation ({pendingSupplies.length})
                  </p>
                  <ul>
                    {pendingSupplies.slice(0, MAX_ROWS).map((supply) => (
                      <Row
                        key={supply.id}
                        to="/dashboard/supplies"
                        onClick={close}
                        icon={Package}
                        tone="warning"
                        title={`${Number(supply.quantity) > 0 ? formatQuantity(supply.quantity, label) : "Supply"} for ${supply.location?.name ?? "a location"}`}
                        detail={supply.supplier?.name ? `From ${supply.supplier.name}` : "Not yet confirmed as delivered"}
                      />
                    ))}
                  </ul>
                  {pendingSupplies.length > MAX_ROWS ? (
                    <Link
                      to="/dashboard/supplies"
                      onClick={close}
                      className="block px-2 py-1.5 text-xs font-medium text-brand hover:underline"
                    >
                      See all {pendingSupplies.length} pending supplies
                    </Link>
                  ) : null}
                </section>
              ) : null}
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
