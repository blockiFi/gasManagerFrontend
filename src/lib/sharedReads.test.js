import { describe, it, expect, vi, beforeEach } from "vitest"
import { shareRead, markWrite, isWriteRequest, getWriteVersion } from "./sharedReads"

describe("shareRead", () => {
  beforeEach(() => markWrite())

  it("shares one request between identical reads made close together", async () => {
    const load = vi.fn(async () => ({ success: true, data: [1] }))
    const [a, b] = await Promise.all([shareRead("k", load), shareRead("k", load)])
    expect(load).toHaveBeenCalledTimes(1)
    expect(a).toBe(b)
  })

  it("asks again after a write", async () => {
    const load = vi.fn(async () => ({ success: true }))
    await shareRead("k", load)
    const before = getWriteVersion()
    markWrite()
    await shareRead("k", load)
    expect(load).toHaveBeenCalledTimes(2)
    expect(getWriteVersion()).toBe(before + 1)
  })

  it("does not share a failed read", async () => {
    const load = vi.fn(async () => ({ success: false }))
    await shareRead("k", load)
    await Promise.resolve()
    await shareRead("k", load)
    expect(load).toHaveBeenCalledTimes(2)
  })

  it("asks again once the sharing window has passed", async () => {
    vi.useFakeTimers()
    const load = vi.fn(async () => ({ success: true }))
    await shareRead("k", load)
    vi.advanceTimersByTime(5000)
    await shareRead("k", load)
    expect(load).toHaveBeenCalledTimes(2)
    vi.useRealTimers()
  })
})

describe("isWriteRequest", () => {
  it("treats read endpoints as reads, even when they are POSTs", () => {
    expect(isWriteRequest({ method: "post", url: "/api/get_business/locations/" })).toBe(false)
    expect(isWriteRequest({ method: "post", url: "api/business/supply/get_business_supplies" })).toBe(false)
    expect(isWriteRequest({ method: "get", url: "/api/user" })).toBe(false)
    expect(isWriteRequest({ method: "post", url: "/api/get_business/settings/get_settings" })).toBe(false)
    expect(isWriteRequest({ method: "post", url: "api/get_business/sales_by_group" })).toBe(false)
    expect(isWriteRequest({ method: "post", url: "api/business/location/tanks" })).toBe(false)
  })

  it("treats everything else as a write", () => {
    expect(isWriteRequest({ method: "post", url: "/api/business/location/add_sales" })).toBe(true)
    expect(isWriteRequest({ method: "put", url: "/api/business/roles/3" })).toBe(true)
    expect(isWriteRequest({ method: "delete", url: "/api/business/users/1/roles/2" })).toBe(true)
    expect(isWriteRequest({ method: "post", url: "api/get_business/settings/update_settings" })).toBe(true)
    expect(isWriteRequest({ method: "post", url: "/api/business/sales/reverse_latest_sale" })).toBe(true)
    expect(isWriteRequest({ method: "post", url: "/api/subscription/verify" })).toBe(true)
  })
})
