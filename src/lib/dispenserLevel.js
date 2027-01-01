/**
 * Fill ratio 0–100 (precise, for bar width and labels).
 */
export function getDispenserFillRatioClamped(capacity, currentLevel) {
  const c = Number(capacity) || 0
  const v = Number(currentLevel) || 0
  if (c <= 0) return 0
  return Math.max(0, Math.min(100, (v * 100) / c))
}

/**
 * Integer 0–100 for tier thresholds.
 */
export function getDispenserFillPercent(capacity, currentLevel) {
  return Math.round(getDispenserFillRatioClamped(capacity, currentLevel))
}

/** @param {number} pct 0–100 */
export function getTankTier(pct) {
  if (pct < 30) return "low"
  if (pct < 60) return "warn"
  return "ok"
}

/** Tailwind bg class for tank fill */
export function getTankFillClass(pct) {
  const t = getTankTier(pct)
  if (t === "low") return "bg-rose-500"
  if (t === "warn") return "bg-amber-500"
  return "bg-emerald-500"
}

/** Status pill classes */
export function getStatusPillClass(pct) {
  const t = getTankTier(pct)
  if (t === "low")
    return "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200"
  if (t === "warn")
    return "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200"
  return "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200"
}

export function getStatusLabel(pct) {
  const t = getTankTier(pct)
  if (t === "low") return "Low"
  if (t === "warn") return "Caution"
  return "OK"
}

/**
 * Sales array on dispenser payloads (API may use `sales` or `Sales`).
 * @param {object} dispenser
 * @returns {Array<object>}
 */
export function getDispenserSales(dispenser) {
  const raw = dispenser?.sales ?? dispenser?.Sales
  return Array.isArray(raw) ? raw : []
}

function meterResetMs(dispenser) {
  const resetAt = dispenser?.meter_reset_at
  if (!resetAt) return null
  const ms = new Date(resetAt).getTime()
  return Number.isFinite(ms) ? ms : null
}

/**
 * Sales recorded after the dispenser's meter reset boundary (if any).
 * @param {object} dispenser
 * @returns {Array<object>}
 */
export function getSalesAfterMeterReset(dispenser) {
  const sales = getDispenserSales(dispenser)
  const resetMs = meterResetMs(dispenser)
  if (resetMs === null) return sales

  return sales.filter((sale) => {
    const created = sale?.created_at ? new Date(sale.created_at).getTime() : null
    if (created === null) return false
    return created > resetMs
  })
}

/**
 * True when the next sale must include opening readings (no prior sale after reset).
 * @param {object} dispenser
 * @returns {boolean}
 */
export function dispenserRequiresOpeningReadings(dispenser) {
  return getSalesAfterMeterReset(dispenser).length === 0
}

/**
 * Most recent sale for a dispenser (by sales_date, then id).
 * @param {object} dispenser
 * @returns {object | null}
 */
export function getLastSale(dispenser) {
  const sales = getSalesAfterMeterReset(dispenser)
  if (sales.length === 0) return null
  return [...sales].sort((a, b) => {
    const da = new Date(a.sales_date ?? 0).getTime()
    const db = new Date(b.sales_date ?? 0).getTime()
    if (db !== da) return db - da
    return (Number(b.id) || 0) - (Number(a.id) || 0)
  })[0]
}

/**
 * Closing meter readings from the most recent sale.
 * @param {object} dispenser
 * @returns {{ closingSales: number | null, closingKg: number | null, sale: object | null }}
 */
export function getLastClosingReadings(dispenser) {
  const sale = getLastSale(dispenser)
  if (!sale) {
    return { closingSales: null, closingKg: null, sale: null }
  }
  const closingSales = Number(sale.closing_sales)
  const closingKg = Number(sale.closing_kg)
  return {
    closingSales: Number.isFinite(closingSales) ? closingSales : null,
    closingKg: Number.isFinite(closingKg) ? closingKg : null,
    sale,
  }
}

/**
 * Tank label for display (name when available, else capacity).
 * @param {object} dispenser
 * @returns {string}
 */
export function getTankLabel(dispenser, unitLabel = "kg") {
  const tank = dispenser?.tank ?? dispenser?.Tank
  if (tank?.name) return tank.name
  const tankName = dispenser?.tank_name
  if (typeof tankName === "string" && tankName.trim() !== "") return tankName.trim()
  const cap = Number(dispenser?.capacity) || 0
  if (cap > 0) return `${cap} ${unitLabel} tank`
  return "Tank"
}

/**
 * @param {object} dispenser
 * @returns {object | null}
 */
export function getTankFromDispenser(dispenser) {
  return dispenser?.tank ?? dispenser?.Tank ?? null
}

/**
 * Merge linked tank inventory onto a dispenser-shaped view model.
 * @param {object} dispenser
 * @param {object} [tankOverride]
 * @returns {object}
 */
export function mergeTankIntoDispenser(dispenser, tankOverride) {
  if (!dispenser) return dispenser
  const tank = tankOverride ?? getTankFromDispenser(dispenser)
  if (!tank) return dispenser
  return {
    ...dispenser,
    tank,
    tank_id: tank.id ?? dispenser.tank_id,
    tank_name: tank.name,
    capacity: tank.capacity ?? dispenser.capacity,
    current_level: tank.current_level,
    prev_level: tank.prev_level,
    empty_sale: tank.empty_sale ?? dispenser.empty_sale,
  }
}

/**
 * Group dispensers by tank for station layout.
 * @param {Array<object>} dispensers
 * @param {Array<object>} [tanks]
 * @returns {Array<{ tank: object, dispensers: Array<object> }>}
 */
export function groupStationsByTank(dispensers, tanks = []) {
  const tankMap = new Map()

  for (const tank of tanks) {
    tankMap.set(String(tank.id), { tank, dispensers: [] })
  }

  for (const dispenser of dispensers) {
    const tankFromDispenser = getTankFromDispenser(dispenser)
    const tankId = String(dispenser.tank_id ?? tankFromDispenser?.id ?? "")
    if (!tankId) continue

    if (!tankMap.has(tankId)) {
      const tank =
        tankFromDispenser ??
        ({
          id: dispenser.tank_id,
          name: getTankLabel(dispenser),
          capacity: tankFromDispenser?.capacity ?? dispenser.capacity,
          current_level: tankFromDispenser?.current_level ?? "0",
          prev_level: tankFromDispenser?.prev_level ?? "0",
          empty_sale: tankFromDispenser?.empty_sale ?? dispenser.empty_sale,
          location_id: dispenser.location_id,
          business_id: dispenser.business_id,
        })
      tankMap.set(tankId, { tank, dispensers: [] })
    }

    tankMap.get(tankId).dispensers.push(dispenser)
  }

  return [...tankMap.values()]
}

/**
 * @param {object} dispenser
 * @returns {{ tankId: string, capacity: number, currentLevel: number }}
 */
export function getTankInventoryFromDispenser(dispenser) {
  const merged = mergeTankIntoDispenser(dispenser)
  return {
    tankId: String(merged.tank_id ?? merged.tank?.id ?? merged.id),
    capacity: Number(merged.capacity) || 0,
    currentLevel: Number(merged.current_level) || 0,
  }
}
