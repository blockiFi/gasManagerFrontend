import { Gauge, Scale, TrendingUp, Warehouse, Zap } from "lucide-react"

export const SETTING_LABELS = {
  unit_of_measure: "Unit of measure",
  sales_price_threshold: "Sales price threshold",
  minLevel: "Minimum tank level",
  maxLevel: "Maximum tank level",
  empty_sale: "Allow empty sales",
}

export const SETTING_DESCRIPTIONS = {
  unit_of_measure:
    "Choose how volume is labelled across sales, tanks, supply, and analytics.",
  sales_price_threshold:
    "Maximum allowed variance (%) between expected and recorded sale price.",
  minLevel: "Alert when average tank fill drops below this percentage.",
  maxLevel: "Upper percentage bound used in tank level calculations.",
  empty_sale: "Permit recording sales when meter readings show zero volume.",
}

export const SETTING_CATEGORIES = {
  general: { label: "General", order: 0 },
  sales: { label: "Sales & pricing", order: 1 },
  inventory: { label: "Inventory & tanks", order: 2 },
}

export const SETTING_META = {
  unit_of_measure: {
    category: "general",
    icon: Scale,
    iconBg: "bg-indigo-50",
    iconColor: "text-indigo-600",
  },
  sales_price_threshold: {
    category: "sales",
    icon: TrendingUp,
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
  },
  empty_sale: {
    category: "sales",
    icon: Zap,
    iconBg: "bg-amber-50",
    iconColor: "text-amber-600",
  },
  minLevel: {
    category: "inventory",
    icon: Gauge,
    iconBg: "bg-sky-50",
    iconColor: "text-sky-600",
  },
  maxLevel: {
    category: "inventory",
    icon: Warehouse,
    iconBg: "bg-violet-50",
    iconColor: "text-violet-600",
  },
}

export function settingLabel(name) {
  return SETTING_LABELS[name] ?? name
}

export function settingDescription(name) {
  return SETTING_DESCRIPTIONS[name] ?? "Business configuration value."
}

export function settingCategory(name) {
  return SETTING_META[name]?.category ?? "general"
}
