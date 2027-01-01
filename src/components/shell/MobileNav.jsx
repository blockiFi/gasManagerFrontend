import { NavLink, useLocation } from "react-router-dom"
import { Menu } from "lucide-react"

import usePermissions from "@/hooks/usePermissions"
import { NAV_ITEMS, isNavItemActive } from "@/lib/navigation"
import { cn } from "@/lib/utils"

const PRIMARY_IDS = ["overview", "tanks", "supplies", "prices"]

/**
 * Bottom bar for phones: the four most-used destinations the user can access,
 * plus the full menu.
 */
export default function MobileNav({ onOpenMenu }) {
  const { can } = usePermissions()
  const { pathname } = useLocation()
  const items = PRIMARY_IDS.map((id) => NAV_ITEMS.find((item) => item.id === id)).filter(
    (item) => item && (!item.capability || can(item.capability))
  )

  const cell =
    "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors"

  return (
    <nav
      aria-label="Quick navigation"
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      {items.map((item) => {
        const active = isNavItemActive(item, pathname)
        const Icon = item.icon
        return (
          <NavLink
            key={item.id}
            to={item.to}
            end={item.end}
            aria-current={active ? "page" : undefined}
            className={cn(cell, active ? "text-brand" : "text-muted-foreground")}
          >
            <Icon className="h-5 w-5" aria-hidden />
            <span className="max-w-full truncate px-1">{item.label.replace(" & pumps", "")}</span>
          </NavLink>
        )
      })}
      <button type="button" onClick={onOpenMenu} className={cn(cell, "text-muted-foreground")}>
        <Menu className="h-5 w-5" aria-hidden />
        <span>More</span>
      </button>
    </nav>
  )
}
