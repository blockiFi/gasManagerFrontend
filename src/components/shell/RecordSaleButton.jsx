import { Link, useLocation, useNavigate } from "react-router-dom"
import { MapPin, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import usePermissions from "@/hooks/usePermissions"
import { CAPABILITIES } from "@/lib/permissions"
import { useShellData } from "./ShellData"

/**
 * The most frequent task, one step from anywhere. Goes straight to the entry
 * page when the location is known (you are on it, or you only have one);
 * otherwise asks which location. Shown only to users who may add sales.
 */
export default function RecordSaleButton() {
  const { locations } = useShellData()
  const { canForLocation } = usePermissions()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  const allowed = locations.filter(
    (loc) => loc.locked !== true && canForLocation(CAPABILITIES.SALES_ADD, loc.id)
  )
  if (allowed.length === 0) return null
  if (/\/sales\/new$/.test(pathname)) return null

  const href = (id) => `/dashboard/location/${id}/sales/new`
  const currentId = pathname.match(/^\/dashboard\/location\/([^/]+)/)?.[1]
  const current = allowed.find((loc) => String(loc.id) === currentId)
  const direct = current ?? (allowed.length === 1 ? allowed[0] : null)

  const label = (
    <>
      <Plus aria-hidden />
      <span className="hidden sm:inline">Record sale</span>
    </>
  )

  if (direct) {
    return (
      <Button asChild size="sm" className="w-8 px-0 sm:w-auto sm:px-3">
        <Link to={href(direct.id)} aria-label="Record sale">
          {label}
        </Link>
      </Button>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" className="w-8 px-0 sm:w-auto sm:px-3" aria-label="Record sale">
          {label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
          Record a sale at
        </DropdownMenuLabel>
        {allowed.map((loc) => (
          <DropdownMenuItem key={loc.id} onSelect={() => navigate(href(loc.id))}>
            <MapPin className="h-4 w-4 text-muted-foreground" aria-hidden />
            <span className="truncate">{loc.name}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
