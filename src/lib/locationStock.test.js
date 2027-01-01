import { describe, expect, it } from "vitest"

import { stockForLocation } from "./locationStock"

const tank = (id, capacity, level) => ({ id, capacity, current_level: level })
const pump = (id, t, active = 1) => ({ id, active, tank_id: t.id, tank: t })

describe("stockForLocation", () => {
  it("counts a tank once when two pumps share it", () => {
    const shared = tank(1, 1000, 400)
    const stock = stockForLocation({ dispensers: [pump(1, shared), pump(2, shared)] })
    expect(stock.capacity).toBe(1000)
    expect(stock.available).toBe(400)
    expect(stock.percent).toBe(40)
    expect(stock.activePumps).toBe(2)
    expect(stock.tankCount).toBe(1)
  })

  it("adds separate tanks and flags those under 30%", () => {
    const stock = stockForLocation({
      dispensers: [pump(1, tank(1, 1000, 900)), pump(2, tank(2, 1000, 100))],
    })
    expect(stock.capacity).toBe(2000)
    expect(stock.available).toBe(1000)
    expect(stock.percent).toBe(50)
    expect(stock.lowTanks).toBe(1)
  })

  it("ignores inactive pumps and handles missing data", () => {
    expect(stockForLocation({ dispensers: [pump(1, tank(1, 500, 250), 0)] })).toMatchObject({
      capacity: 0,
      available: 0,
      activePumps: 0,
      percent: 0,
    })
    expect(stockForLocation(undefined).capacity).toBe(0)
  })
})
