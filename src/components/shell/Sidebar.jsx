import { useState } from "react"
import { Link, NavLink, useLocation } from "react-router-dom"
import { ChevronDown, Lock, MapPin, PanelLeftClose, PanelLeftOpen } from "lucide-react"

import BrandLogo from "@/components/brand/BrandLogo"
import { Tooltip } from "@/components/ui/tooltip"
import usePermissions from "@/hooks/usePermissions"
import { isNavItemActive, visibleNavGroups } from "@/lib/navigation"
import { cn } from "@/lib/utils"
import { useShellData } from "./ShellData"

const MAX_LOCATIONS = 6

const itemClass = (active, collapsed) =>
  cn(
    "group relative flex h-9 items-center gap-3 rounded-md text-sm font-medium transition-colors",
    collapsed ? "w-9 justify-center" : "px-2.5",
    active
      ? "bg-brand-soft text-brand-soft-foreground"
      : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
  )

function NavItem({ item, collapsed, onNavigate }) {
  const { pathname } = useLocation()
  const active = isNavItemActive(item, pathname)
  const Icon = item.icon
  return (
    <Tooltip label={collapsed ? item.label : null} side="right">
      <NavLink
        to={item.to}
        end={item.end}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={itemClass(active, collapsed)}
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden />
        {collapsed ? <span className="sr-only">{item.label}</span> : <span className="truncate">{item.label}</span>}
      </NavLink>
    </Tooltip>
  )
}

function LocationList({ collapsed, onNavigate }) {
  const { locations, lowTanks } = useShellData()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(true)
  const [showAll, setShowAll] = useState(false)

  if (locations.length === 0) return null

  const lowByLocation = new Set(lowTanks.map((t) => String(t.locationId)))
  const shown = showAll ? locations : locations.slice(0, MAX_LOCATIONS)

  if (collapsed) {
    return (
      <div className="flex flex-col items-center gap-1">
        {shown.map((loc) => {
          const active = pathname === `/dashboard/location/${loc.id}`
          const locked = loc.locked === true
          return (
            <Tooltip key={loc.id} label={locked ? `${loc.name} (locked)` : loc.name} side="right">
              <Link
                to={locked ? "/dashboard/subscribe" : `/dashboard/location/${loc.id}`}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={itemClass(active, true)}
              >
                {locked ? (
                  <Lock className="h-4 w-4" aria-hidden />
                ) : (
                  <span className="text-xs font-semibold uppercase" aria-hidden>
                    {(loc.name || "?").trim().slice(0, 2)}
                  </span>
                )}
                <span className="sr-only">{loc.name}</span>
              </Link>
            </Tooltip>
          )
        })}
      </div>
    )
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex h-8 w-full items-center justify-between rounded-md px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        <span>Locations</span>
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", !open && "-rotate-90")} aria-hidden />
      </button>
      {open ? (
        <ul className="mt-0.5 space-y-0.5">
          {shown.map((loc) => {
            const active = pathname === `/dashboard/location/${loc.id}`
            const locked = loc.locked === true
            const low = lowByLocation.has(String(loc.id))
            return (
              <li key={loc.id}>
                <Link
                  to={locked ? "/dashboard/subscribe" : `/dashboard/location/${loc.id}`}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  title={locked ? "Locked. Upgrade your plan to open this location." : undefined}
                  className={itemClass(active, false)}
                >
                  {locked ? (
                    <Lock className="h-4 w-4 shrink-0" aria-hidden />
                  ) : (
                    <MapPin className="h-4 w-4 shrink-0" aria-hidden />
                  )}
                  <span className={cn("min-w-0 flex-1 truncate", locked && "opacity-70")}>{loc.name}</span>
                  {low && !locked ? (
                    <>
                      <span className="h-2 w-2 shrink-0 rounded-full bg-danger" aria-hidden />
                      <span className="sr-only">has a low tank</span>
                    </>
                  ) : null}
                </Link>
              </li>
            )
          })}
          {locations.length > MAX_LOCATIONS ? (
            <li>
              <button
                type="button"
                onClick={() => setShowAll((s) => !s)}
                className="h-8 w-full rounded-md px-2.5 text-left text-xs font-medium text-brand hover:underline"
              >
                {showAll ? "Show fewer" : `Show all ${locations.length}`}
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  )
}

/**
 * Primary navigation. Used as the fixed desktop sidebar (collapsible to a rail)
 * and inside the mobile menu sheet.
 */
export default function Sidebar({ collapsed = false, onToggleCollapsed, onNavigate, showBrand = true }) {
  const { can } = usePermissions()
  const groups = visibleNavGroups(can)

  return (
    <div className="flex h-full flex-col">
      {showBrand ? (
        <div className={cn("flex h-14 shrink-0 items-center border-b border-border", collapsed ? "justify-center" : "px-4")}>
          <Link to="/dashboard" onClick={onNavigate} className="rounded-md">
            <BrandLogo size="sm" showText={!collapsed} />
          </Link>
        </div>
      ) : null}

      <nav aria-label="Main" className={cn("flex-1 overflow-y-auto py-3", collapsed ? "px-2.5" : "px-3")}>
        {groups.map((group, index) => (
          <div key={group.id} className={cn(index > 0 && "mt-5")}>
            {collapsed ? (
              index > 0 ? <div className="mx-auto mb-3 h-px w-5 bg-border" aria-hidden /> : null
            ) : (
              <p className="mb-1 px-2.5 text-xs font-medium text-subtle">{group.label}</p>
            )}
            <div className={cn("space-y-0.5", collapsed && "flex flex-col items-center")}>
              {group.items.map((item) => (
                <NavItem key={item.id} item={item} collapsed={collapsed} onNavigate={onNavigate} />
              ))}
            </div>
            {group.id === "operations" ? (
              <div className="mt-2">
                <LocationList collapsed={collapsed} onNavigate={onNavigate} />
              </div>
            ) : null}
          </div>
        ))}
      </nav>

      {onToggleCollapsed ? (
        <div className={cn("shrink-0 border-t border-border p-2.5", collapsed && "flex justify-center")}>
          <Tooltip label={collapsed ? "Expand sidebar" : null} side="right">
            <button
              type="button"
              onClick={onToggleCollapsed}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className={cn(
                "flex h-9 items-center gap-3 rounded-md text-sm text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground",
                collapsed ? "w-9 justify-center" : "w-full px-2.5"
              )}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden />
              ) : (
                <>
                  <PanelLeftClose className="h-4 w-4" aria-hidden />
                  <span>Collapse</span>
                </>
              )}
            </button>
          </Tooltip>
        </div>
      ) : null}
    </div>
  )
}
