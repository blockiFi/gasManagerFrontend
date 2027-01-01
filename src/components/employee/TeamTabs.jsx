import { NavLink } from "react-router-dom"

import usePermissions from "@/hooks/usePermissions"
import { CAPABILITIES } from "@/lib/permissions"
import { cn } from "@/lib/utils"

const tabs = [
  { to: "/dashboard/employees", label: "Users", capability: CAPABILITIES.VIEW_EMPLOYEES },
  { to: "/dashboard/roles", label: "Roles & permissions", capability: CAPABILITIES.EMPLOYEE_MANAGE },
]

/** Users and Roles are two views of one Team area. Each keeps its own address and guard. */
export default function TeamTabs() {
  const { can } = usePermissions()
  const visible = tabs.filter((tab) => can(tab.capability))
  if (visible.length < 2) return null

  return (
    <nav aria-label="Team sections" className="flex gap-1 border-b border-border">
      {visible.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            cn(
              "-mb-px border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "border-brand text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  )
}
