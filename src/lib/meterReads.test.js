import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import { analyseImage } from "./request"
import { READ_BATCH_SIZE, readMeterPhoto, resetReadBatch } from "./meterReads"

vi.mock("./request", () => ({ analyseImage: vi.fn() }))

const file = new Blob(["x"])
const ok = { success: true, data: { data: [12.5, 900] } }

/** Mimics Laravel's limiter: one batch per minute, counted from the first accepted photo. */
function fakeServer({ uploadMs = 500 } = {}) {
  let resetAt = 0
  let hits = 0
  const stats = { accepted: [], rejected: 0 }
  analyseImage.mockImplementation(async () => {
    await new Promise((r) => setTimeout(r, uploadMs))
    const now = Date.now()
    if (now >= resetAt) {
      resetAt = now + 60_000
      hits = 0
    }
    if (hits >= READ_BATCH_SIZE) {
      stats.rejected++
      return { success: false, status: 429, retryAfter: null, error: ["Too Many Attempts."] }
    }
    hits++
    stats.accepted.push(now)
    return ok
  })
  return stats
}

async function readAll(count, options) {
  const out = []
  for (let i = 0; i < count; i++) out.push(await readMeterPhoto("t", file, options))
  return out
}

describe("readMeterPhoto", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    analyseImage.mockReset()
    resetReadBatch()
  })
  afterEach(() => vi.useRealTimers())

  it("reads three batches without the server rejecting any", async () => {
    const stats = fakeServer()
    const onWait = vi.fn()
    const all = readAll(READ_BATCH_SIZE * 3, { onWait })
    await vi.runAllTimersAsync()
    const results = await all
    expect(results.every((r) => r.values?.[0] === 12.5)).toBe(true)
    expect(stats.accepted).toHaveLength(READ_BATCH_SIZE * 3)
    expect(stats.rejected).toBe(0)
    expect(onWait.mock.calls.filter(([s]) => s === 0)).toHaveLength(2)
  })

  it("does not wait for a single batch", async () => {
    fakeServer()
    const onWait = vi.fn()
    const all = readAll(READ_BATCH_SIZE, { onWait })
    await vi.runAllTimersAsync()
    await all
    expect(onWait).not.toHaveBeenCalled()
  })

  it("recovers when the limit was already used up elsewhere", async () => {
    const stats = fakeServer()
    const before = readAll(READ_BATCH_SIZE)
    await vi.runAllTimersAsync()
    await before
    resetReadBatch() // as after a page reload
    const all = readAll(12)
    await vi.runAllTimersAsync()
    expect((await all).every((r) => r.values)).toBe(true)
    expect(stats.rejected).toBeGreaterThan(0)
  })

  it("does not retry a photo that can't be read", async () => {
    analyseImage.mockResolvedValue({ success: false, status: 400, error: ["No figures"] })
    expect(await readMeterPhoto("t", file)).toEqual({ values: null, error: ["No figures"] })
    expect(analyseImage).toHaveBeenCalledTimes(1)
  })

  it("stops sending when the person leaves during a wait", async () => {
    fakeServer()
    const controller = new AbortController()
    const all = readAll(READ_BATCH_SIZE + 1, { signal: controller.signal })
    await vi.advanceTimersByTimeAsync(40_000)
    controller.abort()
    await vi.runAllTimersAsync()
    expect((await all)[READ_BATCH_SIZE].cancelled).toBe(true)
    expect(analyseImage).toHaveBeenCalledTimes(READ_BATCH_SIZE)
  })
})
