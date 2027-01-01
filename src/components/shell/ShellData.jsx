import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { useSelector } from "react-redux"
import { useLocation, useNavigation } from "react-router-dom"

import usePermissions from "@/hooks/usePermissions"
import { getTankInventoryFromDispenser, getDispenserFillPercent } from "@/lib/dispenserLevel"
import { CAPABILITIES } from "@/lib/permissions"
import { getBusinessLocations, getBusinessSupplies } from "@/lib/request"

const ShellDataContext = createContext({
  locations: [],
  lowTanks: [],
  pendingSupplies: [],
  loading: true,
  refresh: () => {},
})

const isActive = (d) => d?.active === 1 || d?.active === true || d?.active === "1"
const isDelivered = (row) => row.supplied === 1 || row.supplied === true

/** Unique active tanks under 30% for one location. */
function lowTanksFor(location) {
  const seen = new Set()
  const out = []
  for (const dispenser of location.dispensers ?? []) {
    if (!isActive(dispenser)) continue
    const { tankId, capacity, currentLevel } = getTankInventoryFromDispenser(dispenser)
    if (!tankId || seen.has(tankId)) continue
    seen.add(tankId)
    if (capacity <= 0) continue
    const percent = getDispenserFillPercent(capacity, currentLevel)
    if (percent < 30) {
      out.push({
        id: `${location.id}-${tankId}`,
        tankName: dispenser.tank?.name ?? dispenser.tank_name ?? dispenser.name ?? "Tank",
        locationId: location.id,
        locationName: location.name,
        percent,
        currentLevel,
        capacity,
      })
    }
  }
  return out
}

/**
 * Data the shell needs on every page: the user's locations (sidebar and
 * search) and the items that need attention. Uses the same read endpoints the
 * pages already call; nothing here writes.
 */
export function ShellDataProvider({ children }) {
  const token = useSelector((state) => state.authentication.token)
  const businessId = useSelector((state) => state.authentication.business?.id)
  const { can, canForLocation } = usePermissions()
  const { pathname } = useLocation()

  const [state, setState] = useState({ locations: [], supplies: [], loading: true })
  const requestId = useRef(0)

  const canSeeSupplies = can(CAPABILITIES.VIEW_SUPPLIES)

  const load = useCallback(async () => {
    if (!token || !businessId) return
    const id = ++requestId.current
    const [locationsRes, suppliesRes] = await Promise.all([
      getBusinessLocations(token, businessId),
      canSeeSupplies ? getBusinessSupplies(token, businessId) : Promise.resolve(null),
    ])
    if (id !== requestId.current) return
    setState({
      locations: locationsRes?.success && Array.isArray(locationsRes.data) ? locationsRes.data : [],
      supplies: suppliesRes?.success && Array.isArray(suppliesRes.data) ? suppliesRes.data : [],
      loading: false,
    })
  }, [token, businessId, canSeeSupplies])

  // Refresh after each navigation finishes, including the same-page reloads
  // that follow a save, so the attention list follows saves made on the page.
  // The page's loader has usually just fetched the same lists; those requests
  // are shared (see sharedReads.js), so this rarely costs an extra request.
  const navigationState = useNavigation().state
  const [settledCount, setSettledCount] = useState(0)
  const lastNavigationState = useRef(navigationState)
  useEffect(() => {
    if (lastNavigationState.current !== "idle" && navigationState === "idle") {
      setSettledCount((n) => n + 1)
    }
    lastNavigationState.current = navigationState
  }, [navigationState])

  useEffect(() => {
    load()
  }, [load, pathname, settledCount])

  const value = useMemo(() => {
    const locations = state.locations.filter((loc) =>
      canForLocation(CAPABILITIES.VIEW_LOCATION_DETAIL, loc.id)
    )
    const lowTanks = locations
      .filter((loc) => loc.locked !== true)
      .flatMap(lowTanksFor)
      .sort((a, b) => a.percent - b.percent)
    const pendingSupplies = state.supplies.filter((row) => !isDelivered(row))
    return { locations, lowTanks, pendingSupplies, loading: state.loading, refresh: load }
  }, [state, canForLocation, load])

  return <ShellDataContext.Provider value={value}>{children}</ShellDataContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useShellData() {
  return useContext(ShellDataContext)
}
