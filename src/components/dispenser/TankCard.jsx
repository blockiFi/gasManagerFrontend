/* eslint-disable react/prop-types -- dispenser is API model shape */
import Tank from "./TankPage"
import ViewTank from "./ViewTank"
import Can from "@/components/Auth/Can"
import { CAPABILITIES } from "@/lib/permissions"
import {
  getDispenserFillPercent,
  getDispenserFillRatioClamped,
  getStatusLabel,
  getStatusPillClass,
  getTankLabel,
  getTankTier,
  mergeTankIntoDispenser,
} from "@/lib/dispenserLevel"
import { Droplets, TriangleAlert } from "lucide-react"
import useUnit from "@/hooks/useUnit"

/**
 * Tank inventory card — fill level, capacity, and status (separate from dispenser meter).
 */
export default function TankCard({ dispenser, tank }) {
  const { label } = useUnit()
  const view = mergeTankIntoDispenser(dispenser, tank)
  const cap = Number(view.capacity) || 0
  const level = Number(view.current_level) || 0
  const tierPct = getDispenserFillPercent(cap, level)
  const displayPct = getDispenserFillRatioClamped(cap, level)
  const statusLabel = getStatusLabel(tierPct)
  const pillClass = getStatusPillClass(tierPct)
  const tier = getTankTier(tierPct)
  const tankLabel = getTankLabel(view, label)
  const remaining = Math.max(0, cap - level)

  return (
    <div className="flex h-full w-full flex-col rounded-2xl border border-slate-200/90 bg-gradient-to-b from-white to-slate-50/90 p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-sky-50 text-sky-600 ring-1 ring-inset ring-sky-100">
            <Droplets className="h-4 w-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold tracking-tight text-slate-900 sm:text-base">
              {tankLabel}
            </h3>
            <p className="text-[11px] font-medium text-slate-500">Tank</p>
          </div>
        </div>
        <span className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${pillClass}`}>
          {statusLabel}
        </span>
      </div>

      <div className="mt-4 flex flex-1 flex-col items-center justify-center gap-2">
        <Tank dispenser={view} />
        <p className="text-center text-xs tabular-nums text-slate-500">
          {level.toFixed(2)} {label} · {displayPct.toFixed(1)}% full
        </p>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4">
        <div className="text-center">
          <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">Capacity</p>
          <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900">{cap.toFixed(0)} {label}</p>
        </div>
        <div className="text-center">
          <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">Current</p>
          <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900">{level.toFixed(2)} {label}</p>
        </div>
        <div className="text-center">
          <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">Remaining</p>
          <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900">{remaining.toFixed(2)} {label}</p>
        </div>
      </div>

      {tier === "low" ? (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200/80 bg-rose-50/90 px-3 py-2 text-rose-900 ring-1 ring-inset ring-rose-100">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden />
          <p className="text-xs font-medium leading-snug">
            Below 30% — consider scheduling a supply soon.
          </p>
        </div>
      ) : null}

      <div className="mt-3">
        <Can capability={CAPABILITIES.DISPENSER_MANAGE}>
          <ViewTank dispenser={view} tank={tank ?? view.tank} triggerVariant="ghost" />
        </Can>
      </div>
    </div>
  )
}
