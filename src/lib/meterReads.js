import { analyseImage } from "./request"

/** Photos sent per batch. Matches the server's "analyze-image" limit of 30 per minute. */
export const READ_BATCH_SIZE = 30
/** The server's minute plus a little slack. */
export const READ_WINDOW_MS = 62_000
const MAX_TRIES = 4

// Shared by every screen, because the server counts reads per user and not per screen.
let batch = { startedAt: 0, sent: 0 }

export function resetReadBatch() {
  batch = { startedAt: 0, sent: 0 }
}

/** Counts down to a clock time, so a slowed background tab doesn't stretch the wait. */
async function waitUntil(time, { onWait, signal }) {
  while (!signal?.aborted) {
    const left = time - Date.now()
    if (left <= 0) break
    onWait?.(Math.ceil(left / 1000))
    await new Promise((resolve) => setTimeout(resolve, Math.min(left, 1000)))
  }
  onWait?.(0)
}

/** Takes a place in the current batch, waiting for the next batch when this one is full. */
async function takePlace(options) {
  while (!options.signal?.aborted) {
    if (Date.now() - batch.startedAt >= READ_WINDOW_MS) {
      batch = { startedAt: Date.now(), sent: 0 }
    }
    if (batch.sent < READ_BATCH_SIZE) {
      batch.sent++
      return { batch, first: batch.sent === 1 }
    }
    await waitUntil(batch.startedAt + READ_WINDOW_MS, options)
  }
  return null
}

/**
 * Reads the two figures from one meter photo. Sends at most READ_BATCH_SIZE photos a minute
 * and retries a photo the server turned away for going over its limit.
 *
 * @param {string} token
 * @param {File} file
 * @param {{ onWait?: (seconds: number) => void, signal?: AbortSignal }} [options]
 * @returns {Promise<{ values: [number, number] | null, error?: unknown, cancelled?: boolean }>}
 */
export async function readMeterPhoto(token, file, options = {}) {
  let res = null
  for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
    const place = await takePlace(options)
    if (!place) return { values: null, cancelled: true }

    const fd = new FormData()
    fd.append("image", file)
    res = await analyseImage(token, fd)
    if (options.signal?.aborted) return { values: null, cancelled: true }

    // The server's minute starts once the first photo has uploaded, not when we began sending it.
    if (place.first) place.batch.startedAt = Date.now()

    if (res.success && Array.isArray(res.data?.data)) {
      const [kg, amount] = res.data.data
      return { values: [Number(kg) || 0, Number(amount) || 0] }
    }
    if (res.status !== 429) break
    if (attempt < MAX_TRIES) {
      const seconds = Math.min(Math.max(res.retryAfter || 30, 5), 65)
      await waitUntil(Date.now() + seconds * 1000, options)
      resetReadBatch()
    }
  }
  return { values: null, error: res?.error }
}
