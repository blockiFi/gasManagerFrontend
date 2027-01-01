/* eslint-disable react/prop-types -- dispenser is API model shape */
import DispenserData from "./DispenserData"
import ViewDispenser from "./ViewDispenser"
import ResetDispenser from "../sales/ResetDispenser"
import MeterPanel from "./MeterPanel"
import Can from "@/components/Auth/Can"
import { CAPABILITIES } from "@/lib/permissions"
import { getTankLabel } from "@/lib/dispenserLevel"
import useUnit from "@/hooks/useUnit"
import { Fuel } from "lucide-react"

/**
 * Dispenser meter card — pump name, linked tank, and closing meter readings.
 */
const Dispenser = ({ dispenser }) => {
  const { label } = useUnit()
  const tankLabel = getTankLabel(dispenser, label)

  return (
    <div className="flex h-full w-full flex-col rounded-2xl border border-slate-200/90 bg-gradient-to-b from-white to-slate-50/90 p-4 shadow-sm ring-1 ring-slate-200 transition-[box-shadow,ring-color] hover:shadow-md hover:ring-slate-300 sm:p-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <DispenserData dispenser={dispenser} compact />
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200/80">
          <Fuel className="h-3 w-3 text-slate-500" aria-hidden />
          {tankLabel}
        </span>
      </div>

      <div className="mt-4 flex flex-1 flex-col gap-3">
        <MeterPanel dispenser={dispenser} />
        <div className="mt-auto flex flex-col gap-2 pt-1">
          <Can capability={CAPABILITIES.SALES_RESET_DISPENSER} locationId={dispenser.location_id}>
            <ResetDispenser dispenser={dispenser} />
          </Can>
          <Can capability={CAPABILITIES.DISPENSER_MANAGE}>
            <ViewDispenser dispenser={dispenser} triggerVariant="ghost" />
          </Can>
        </div>
      </div>
    </div>
  )
}

export default Dispenser
