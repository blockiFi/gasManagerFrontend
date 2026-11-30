import {
  Banknote,
  BarChart3,
  CreditCard,
  Fuel,
  LayoutDashboard,
  Package,
  Settings,
  Tags,
  Truck,
  Users,
} from "lucide-react"

import { CAPABILITIES } from "@/lib/permissions"

/**
 * The app's navigation, grouped by how a retailer works.
 * Routes and capability checks are the existing ones; only grouping and
 * labels are new. `match` lists extra path prefixes that keep an item active.
 */
export const NAV_GROUPS = [
  {
    id: "operations",
    label: "Operations",
    items: [
      {
        id: "overview",
        label: "Overview",
        to: "/dashboard",
        end: true,
        icon: LayoutDashboard,
        capability: CAPABILITIES.VIEW_DASHBOARD,
      },
      {
        id: "tanks",
        label: "Tanks & pumps",
        to: "/dashboard/dispensers",
        icon: Fuel,
        capability: CAPABILITIES.VIEW_DISPENSERS,
      },
    ],
  },
  {
    id: "stock",
    label: "Stock",
    items: [
      {
        id: "supplies",
        label: "Supplies",
        to: "/dashboard/supplies",
        icon: Package,
        capability: CAPABILITIES.VIEW_SUPPLIES,
      },
      {
        id: "suppliers",
        label: "Suppliers",
        to: "/dashboard/suppliers",
        icon: Truck,
        capability: CAPABILITIES.VIEW_SUPPLIERS,
      },
    ],
  },
  {
    id: "money",
    label: "Money",
    items: [
      {
        id: "prices",
        label: "Prices",
        to: "/dashboard/prices",
        icon: Tags,
        capability: CAPABILITIES.VIEW_PRICES,
      },
      {
        id: "costs",
        label: "Operating costs",
        to: "/dashboard/cost",
        icon: Banknote,
        capability: CAPABILITIES.VIEW_OPERATIONAL_COST,
      },
      {
        id: "analytics",
        label: "Analytics",
        to: "/dashboard/analytics",
        icon: BarChart3,
        capability: CAPABILITIES.VIEW_ANALYTICS,
      },
    ],
  },
  {
    id: "business",
    label: "Business",
    items: [
      {
        id: "team",
        label: "Team",
        to: "/dashboard/employees",
        match: ["/dashboard/roles"],
        icon: Users,
        capability: CAPABILITIES.VIEW_EMPLOYEES,
      },
      {
        id: "settings",
        label: "Settings",
        to: "/dashboard/settings",
        icon: Settings,
        capability: CAPABILITIES.VIEW_SETTINGS,
      },
      {
        id: "billing",
        label: "Billing",
        to: "/dashboard/subscribe",
        icon: CreditCard,
        capability: CAPABILITIES.VIEW_BILLING,
      },
    ],
  },
]

export const NAV_ITEMS = NAV_GROUPS.flatMap((group) =>
  group.items.map((item) => ({ ...item, group: group.label }))
)

const normalize = (pathname) => pathname.replace(/\/+$/, "") || "/"

/** Is this nav item the current page? */
export function isNavItemActive(item, pathname) {
  const path = normalize(pathname)
  if (item.end) return path === item.to
  if (path === item.to || path.startsWith(`${item.to}/`)) return true
  return (item.match ?? []).some((prefix) => path === prefix || path.startsWith(`${prefix}/`))
}

/** Nav item for the current path, if any. */
export function findNavItem(pathname) {
  return NAV_ITEMS.find((item) => isNavItemActive(item, pathname)) ?? null
}

/** Groups filtered to what this user may see. Empty groups are dropped. */
export function visibleNavGroups(can) {
  return NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.capability || can(item.capability)),
  })).filter((group) => group.items.length > 0)
}

/** Ends the session exactly as the previous shell did. */
export function signOut() {
  localStorage.removeItem("authToken")
  sessionStorage.removeItem("impersonation")
  window.location.href = "/"
}
