/* eslint-disable react/prop-types -- dispenser is API model shape */
import Dispenser from "./Dispenser"
import TankCard from "./TankCard"

/**
 * Pairs a tank card and dispenser card for one pump station.
 */
export default function DispenserStation({ dispenser }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:items-stretch">
      <TankCard dispenser={dispenser} />
      <Dispenser dispenser={dispenser} />
    </div>
  )
}
