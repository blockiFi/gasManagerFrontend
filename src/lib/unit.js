export const UNIT_KG = "kg"
export const UNIT_LITRE = "litre"

/**
 * @param {string} [value]
 * @returns {'kg' | 'litre'}
 */
export function normalizeUnit(value) {
  if (value === UNIT_LITRE || value === "liter" || value === "litre") {
    return UNIT_LITRE
  }
  return UNIT_KG
}

/**
 * Short display label: kg or L
 * @param {string} [unit]
 */
export function unitLabel(unit) {
  return normalizeUnit(unit) === UNIT_LITRE ? "L" : "kg"
}

/**
 * Long display label for aria / prose
 * @param {string} [unit]
 */
export function unitLabelLong(unit) {
  return normalizeUnit(unit) === UNIT_LITRE ? "litres" : "kilograms"
}

/**
 * @param {number|string} value
 * @param {string} [unit]
 * @param {{ decimals?: number }} [opts]
 */
export function formatWithUnit(value, unit, opts = {}) {
  const n = Number(value)
  const decimals = opts.decimals ?? 2
  const formatted = Number.isFinite(n) ? n.toFixed(decimals) : String(value ?? "")
  return `${formatted} ${unitLabel(unit)}`
}
