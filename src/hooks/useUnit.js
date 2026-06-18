import { unitLabel, unitLabelLong, normalizeUnit } from "@/lib/unit"
import { useSelector } from "react-redux"

export default function useUnit() {
  const unit = useSelector((state) => state.authentication.unit)
  const normalized = normalizeUnit(unit)

  return {
    unit: normalized,
    label: unitLabel(normalized),
    labelLong: unitLabelLong(normalized),
  }
}
