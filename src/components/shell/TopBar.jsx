import { useSyncExternalStore } from "react"
import { useSelector } from "react-redux"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { ChevronRight, CreditCard, LogOut, Menu, Moon, Search, Settings, Sun } from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import usePermissions from "@/hooks/usePermissions"
import { findNavItem, signOut } from "@/lib/navigation"
import { CAPABILITIES, roleLabel } from "@/lib/permissions"
import { getTheme, toggleTheme } from "@/lib/theme"
import AttentionPanel from "./AttentionPanel"
import RecordSaleButton from "./RecordSaleButton"
import { useShellData } from "./ShellData"

/** Breadcrumb trail derived from the route, so it is always right and always links back. */
function useCrumbs() {
  const { pathname } = useLocation()
  const { locations } = useShellData()
  const path = pathname.replace(/\/+$/, "")

  const locationMatch = path.match(/^\/dashboard\/location\/([^/]+)/)
  if (locationMatch) {
    const loc = locations.find((l) => String(l.id) === locationMatch[1])
    return [{ label: "Overview", to: "/dashboard" }, { label: loc?.name ?? "Location" }]
  }
  if (path === "/dashboard/roles") {
    return [{ label: "Business" }, { label: "Team", to: "/dashboard/employees" }, { label: "Roles" }]
  }
  const item = findNavItem(path)
  if (item) return [{ label: item.group }, { label: item.label }]
  return [{ label: "Overview", to: "/dashboard" }]
}

function subscribeTheme(callback) {
  const observer = new MutationObserver(callback)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
  return () => observer.disconnect()
}

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform)

export default function TopBar({ onOpenMenu, onOpenSearch }) {
  const user = useSelector((state) => state.authentication.user)
  const business = useSelector((state) => state.authentication.business)
  const navigate = useNavigate()
  const { can, role } = usePermissions()
  const crumbs = useCrumbs()
  const theme = useSyncExternalStore(subscribeTheme, getTheme)

  const name = user?.name || "Account"
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background/85 px-3 backdrop-blur supports-[backdrop-filter]:bg-background/70 sm:px-4 lg:px-6">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Open menu"
        className="grid h-9 w-9 shrink-0 place-items-center rounded-md text-foreground hover:bg-surface-muted lg:hidden"
      >
        <Menu className="h-5 w-5" aria-hidden />
      </button>

      <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
        <ol className="flex min-w-0 items-center gap-1.5 text-sm">
          {crumbs.map((crumb, index) => {
            const last = index === crumbs.length - 1
            return (
              <li
                key={`${crumb.label}-${index}`}
                className={`flex min-w-0 items-center gap-1.5 ${last ? "" : "hidden sm:flex"}`}
              >
                {index > 0 ? (
                  <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-subtle sm:block" aria-hidden />
                ) : null}
                {crumb.to && !last ? (
                  <Link to={crumb.to} className="truncate rounded text-muted-foreground hover:text-foreground">
                    {crumb.label}
                  </Link>
                ) : (
                  <span
                    aria-current={last ? "page" : undefined}
                    className={last ? "truncate font-medium text-foreground" : "truncate text-muted-foreground"}
                  >
                    {crumb.label}
                  </span>
                )}
              </li>
            )
          })}
        </ol>
      </nav>

      <button
        type="button"
        onClick={onOpenSearch}
        className="hidden h-9 w-56 items-center gap-2 rounded-md border border-border bg-surface px-3 text-sm text-subtle transition-colors hover:border-border-strong md:flex lg:w-72"
      >
        <Search className="h-4 w-4 shrink-0" aria-hidden />
        <span className="flex-1 text-left">Search</span>
        <kbd className="rounded border border-border px-1.5 text-xs text-muted-foreground">
          {isMac ? "⌘K" : "Ctrl K"}
        </kbd>
      </button>
      <button
        type="button"
        onClick={onOpenSearch}
        aria-label="Search"
        className="grid h-9 w-9 place-items-center rounded-md text-muted-foreground hover:bg-surface-muted hover:text-foreground md:hidden"
      >
        <Search className="h-[18px] w-[18px]" aria-hidden />
      </button>

      <RecordSaleButton />

      <AttentionPanel />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Account menu for ${name}`}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand-soft-foreground ring-1 ring-inset ring-brand/15 transition-shadow hover:ring-brand/40"
          >
            {initials || "?"}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="font-normal">
            <p className="truncate text-sm font-medium text-foreground">{name}</p>
            {user?.email ? <p className="truncate text-xs text-muted-foreground">{user.email}</p> : null}
            <p className="mt-1.5 truncate text-xs text-muted-foreground">
              {roleLabel(role)}
              {business?.name ? ` · ${business.name}` : ""}
            </p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {can(CAPABILITIES.VIEW_SETTINGS) ? (
            <DropdownMenuItem onSelect={() => navigate("/dashboard/settings")}>
              <Settings className="h-4 w-4 text-muted-foreground" aria-hidden />
              Settings
            </DropdownMenuItem>
          ) : null}
          {can(CAPABILITIES.VIEW_BILLING) ? (
            <DropdownMenuItem onSelect={() => navigate("/dashboard/subscribe")}>
              <CreditCard className="h-4 w-4 text-muted-foreground" aria-hidden />
              Billing
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem
            onSelect={(event) => {
              event.preventDefault()
              toggleTheme()
            }}
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 text-muted-foreground" aria-hidden />
            ) : (
              <Moon className="h-4 w-4 text-muted-foreground" aria-hidden />
            )}
            {theme === "dark" ? "Light theme" : "Dark theme"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={signOut}>
            <LogOut className="h-4 w-4 text-muted-foreground" aria-hidden />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
