/* eslint-disable react/prop-types -- tank/dispenser are API model shapes */
import Dispenser from "./Dispenser"
import TankCard from "./TankCard"
import { mergeTankIntoDispenser } from "@/lib/dispenserLevel"

/**
 * One tank with its linked pump(s).
 */
export default function TankStation({ tank, dispensers = [] }) {
  const tankView = mergeTankIntoDispenser(
    dispensers[0] ?? {
      business_id: tank.business_id,
      location_id: tank.location_id,
      tank_id: tank.id,
      name: "",
    },
    tank
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-2 lg:items-stretch">
        <TankCard dispenser={tankView} tank={tank} />
        {dispensers.length > 0 ? (
          <Dispenser dispenser={mergeTankIntoDispenser(dispensers[0], tank)} />
        ) : (
          <div className="flex min-h-[12rem] items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 px-4 text-center text-sm text-slate-500">
            No pumps linked to this tank yet.
          </div>
        )}
      </div>

      {dispensers.length > 1 ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {dispensers.slice(1).map((dispenser) => (
            <Dispenser key={dispenser.id} dispenser={mergeTankIntoDispenser(dispenser, tank)} />
          ))}
        </div>
      ) : null}
    </div>
  )
}
