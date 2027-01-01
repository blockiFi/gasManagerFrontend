/**
 * Pages, the sidebar and the attention panel often ask for the same list
 * (locations, supplies) within a moment of each other. Identical reads made
 * within a few seconds share one request. Any write clears the shared results,
 * so data read after a save is always fresh.
 */
const SHARE_MS = 4000
const shared = new Map()
let writeVersion = 0

export function shareRead(key, load) {
  const now = Date.now()
  const hit = shared.get(key)
  if (hit && now - hit.at < SHARE_MS) return hit.promise

  const entry = { at: now, promise: load() }
  shared.set(key, entry)
  const forget = () => {
    if (shared.get(key) === entry) shared.delete(key)
  }
  // Failed reads are not shared: the next caller tries again.
  entry.promise.then((res) => {
    if (!res?.success) forget()
  }, forget)
  return entry.promise
}

/** Called for every request that changes data. */
export function markWrite() {
  shared.clear()
  writeVersion += 1
}

export function getWriteVersion() {
  return writeVersion
}

const READ_WITHOUT_GET = /business\/location\/tanks/i
const WRITE_WORDS = /(add|update|set_|confirm|close|transfer|reverse|edit|reset|upload|change|delete|remove|register|initiali[sz]e|verify|assign|revoke)/i

/**
 * Read endpoints are POSTs here too; their paths contain "get" (get_business,
 * get_settings). A path with a write word (update_settings) is still a write.
 */
export function isWriteRequest(config) {
  const method = (config?.method ?? "get").toLowerCase()
  if (method === "get") return false
  const url = config?.url ?? ""
  if (READ_WITHOUT_GET.test(url)) return false
  return !/get/i.test(url) || WRITE_WORDS.test(url)
}
