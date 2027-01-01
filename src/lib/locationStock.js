import { getDispenserFillPercent, getTankInventoryFromDispenser } from "@/lib/dispenserLevel"

const isActive = (d) => d?.active === 1 || d?.active === "1" || d?.active === true

/**
 * Stock figures for one location from its dispensers.
 * Each tank counts once for both capacity and level, however many pumps draw
 * from it, matching the location page and the tanks page.
 *
 * @param {{ dispensers?: Array<object> }} location
 * @returns {{ capacity: number, available: number, activePumps: number, tankCount: number, lowTanks: number, percent: number }}
 */
export function stockForLocation(location) {
  const dispensers = Array.isArray(location?.dispensers) ? location.dispensers : []
  const seenTankIds = new Set()
  let capacity = 0
  let available = 0
  let activePumps = 0
  let lowTanks = 0

  for (const dispenser of dispensers) {
    if (!isActive(dispenser)) continue
    activePumps += 1
    const { tankId, capacity: tankCapacity, currentLevel } = getTankInventoryFromDispenser(dispenser)
    if (!tankId || seenTankIds.has(tankId)) continue
    seenTankIds.add(tankId)
    capacity += tankCapacity
    available += currentLevel
    if (tankCapacity > 0 && getDispenserFillPercent(tankCapacity, currentLevel) < 30) lowTanks += 1
  }

  const percent = capacity > 0 ? Number(((available / capacity) * 100).toFixed(2)) : 0
  return {
    capacity,
    available: Number(available.toFixed(2)),
    activePumps,
    tankCount: seenTankIds.size,
    lowTanks,
    percent,
  }
}
