"use client"

import { FileDrop } from "@/components/ui/file-drop"
import { EmptyState } from "@/components/patterns/States"
import { NativeSelect } from "@/components/ui/native-select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { addSalesRecord } from "@/lib/request"
import { READ_BATCH_SIZE, readMeterPhoto } from "@/lib/meterReads"
import { DatePickerField } from "@/components/ui/date-picker-field"
import { cn } from "@/lib/utils"
import { Fuel, ImageUp, Loader2, RefreshCw, Sparkles, Trash2 } from "lucide-react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useSelector } from "react-redux"
import { useLocation, useNavigate } from "react-router-dom"
import { toast } from "react-toastify"
import useUnit from "@/hooks/useUnit"
import { dispenserRequiresOpeningReadings, getLastClosingReadings } from "@/lib/dispenserLevel"
import DaySoldSummary from "./DaySoldSummary"
import PriceOverrideDialog, { isPriceThresholdError } from "./PriceOverrideDialog"

/** Most photos accepted in one pick. Reading pauses when the per-minute limit is reached. */
const MAX_IMAGES = 20

const rowKey = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`

function toYmd(d) {
  const x = d instanceof Date ? d : new Date(d)
  if (Number.isNaN(x.getTime())) return ""
  const m = String(x.getMonth() + 1).padStart(2, "0")
  const day = String(x.getDate()).padStart(2, "0")
  return `${x.getFullYear()}-${m}-${day}`
}

function firstError(res, fallback) {
  if (Array.isArray(res?.error) && res.error.length) return res.error[0]
  if (typeof res?.error === "string") return res.error
  return fallback
}

const newRow = (file, dispenserId = "") => ({
  key: rowKey(),
  file,
  previewUrl: file ? URL.createObjectURL(file) : null,
  dispenser_id: dispenserId,
  closing_kg: 0,
  closing_sales: 0,
  opening_kg: 0,
  opening_sales: 0,
  openingPreviewUrl: null,
  openingFile: null,
  // queued | reading | read | unreadable | saving | saved | failed
  status: "queued",
  error: null,
})

function revokeRow(r) {
  if (r?.previewUrl) URL.revokeObjectURL(r.previewUrl)
  if (r?.openingPreviewUrl) URL.revokeObjectURL(r.openingPreviewUrl)
}

const STATUS = {
  queued: { label: "Waiting", cls: "bg-slate-100 text-slate-700 ring-slate-200" },
  reading: { label: "Reading…", cls: "animate-pulse bg-indigo-50 text-indigo-800 ring-indigo-200" },
  read: { label: "Ready", cls: "bg-sky-50 text-sky-800 ring-sky-200" },
  unreadable: { label: "Couldn't read", cls: "bg-amber-50 text-amber-800 ring-amber-200" },
  saving: { label: "Saving…", cls: "animate-pulse bg-indigo-50 text-indigo-800 ring-indigo-200" },
  saved: { label: "Saved", cls: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  failed: { label: "Failed", cls: "bg-rose-50 text-rose-800 ring-rose-200" },
}

function StatusBadge({ status }) {
  const s = STATUS[status] ?? STATUS.queued
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        s.cls
      )}
    >
      {s.label}
    </span>
  )
}

// eslint-disable-next-line react/prop-types -- API payload `{ success, data }` from parent
const AiAddSales = ({ dispensers = {} }) => {
  const { label } = useUnit()
  const navigate = useNavigate()
  const location = useLocation()
  const token = useSelector((state) => state.authentication.token)
  const list = useMemo(
    () => (Array.isArray(dispensers?.data) ? dispensers.data : []),
    [dispensers?.data]
  )
  const hasDispensers = dispensers?.success === true && list.length > 0

  const [salesDate, setSalesDate] = useState(new Date())
  const [rows, setRows] = useState([])
  const [reading, setReading] = useState(null) // { done, total, waitingSeconds }
  const [saving, setSaving] = useState(false)
  const [overrideDialog, setOverrideDialog] = useState({ open: false, errors: [] })
  const overrideResolverRef = useRef(null)
  const rowsRef = useRef(rows)
  rowsRef.current = rows

  useEffect(() => () => rowsRef.current.forEach(revokeRow), [])

  // Stops sending photos once the person leaves this screen.
  const readAbortRef = useRef(null)
  useEffect(() => {
    const controller = new AbortController()
    readAbortRef.current = controller
    return () => controller.abort()
  }, [])

  const dispenserById = useMemo(() => {
    const m = new Map()
    list.forEach((d) => m.set(String(d.id), d))
    return m
  }, [list])

  const needsOpening = useCallback(
    (dispenserId) => {
      const d = dispenserById.get(String(dispenserId))
      return d ? dispenserRequiresOpeningReadings(d) : false
    },
    [dispenserById]
  )

  const updateRow = useCallback((key, patch) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.key !== key) return r
        const next = { ...r, ...patch }
        // Editing a failed row makes it ready to save again.
        if (r.status === "failed" && patch.status === undefined) {
          next.status = "read"
          next.error = null
        }
        return next
      })
    )
  }, [])

  /** Read one meter photo, keeping to the per-minute limit. */
  const readImage = useCallback(
    (file) =>
      readMeterPhoto(token, file, {
        signal: readAbortRef.current?.signal,
        onWait: (s) => setReading((prev) => (prev ? { ...prev, waitingSeconds: s } : prev)),
      }),
    [token]
  )

  const readRows = useCallback(
    async (toRead) => {
      setReading({ done: 0, total: toRead.length, waitingSeconds: 0 })
      let failed = 0
      for (let i = 0; i < toRead.length; i++) {
        const row = toRead[i]
        updateRow(row.key, { status: "reading", error: null })
        const { values, cancelled } = await readImage(row.file)
        if (cancelled) return
        if (values) {
          updateRow(row.key, {
            closing_kg: values[0],
            closing_sales: values[1],
            status: "read",
          })
        } else {
          failed++
          updateRow(row.key, {
            status: "unreadable",
            error: "Couldn't read this photo. Type the figures, or try a clearer photo.",
          })
        }
        setReading((prev) => (prev ? { ...prev, done: i + 1 } : prev))
      }
      setReading(null)
      const ok = toRead.length - failed
      if (ok) toast.success(`Read ${ok} of ${toRead.length} photo${toRead.length === 1 ? "" : "s"}. Check the figures, then save.`)
      if (failed) toast.error(`${failed} photo${failed === 1 ? "" : "s"} couldn't be read. Type those figures in.`)
    },
    [readImage, updateRow]
  )

  const handleFiles = async (e) => {
    const picked = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith("image/"))
    e.target.value = ""
    if (!picked.length) return

    const files = picked.slice(0, MAX_IMAGES)
    if (picked.length > MAX_IMAGES) {
      toast.warn(`Only the first ${MAX_IMAGES} photos were added. Add the rest after saving these.`)
    }

    // Give each photo the next pump that isn't already in the list. Change it per row if needed.
    const used = new Set(rowsRef.current.map((r) => String(r.dispenser_id)))
    const free = list.map((d) => String(d.id)).filter((id) => !used.has(id))
    const built = files.map((file, i) => newRow(file, free[i] ?? ""))

    setRows((prev) => [...prev, ...built])
    await readRows(built)
  }

  const handleOpeningFile = async (key, file) => {
    if (!file) return
    const previewUrl = URL.createObjectURL(file)
    const row = rowsRef.current.find((r) => r.key === key)
    if (row?.openingPreviewUrl) URL.revokeObjectURL(row.openingPreviewUrl)
    updateRow(key, { openingPreviewUrl: previewUrl, openingFile: file })
    setReading({ done: 0, total: 1, waitingSeconds: 0 })
    const { values, cancelled } = await readImage(file)
    if (cancelled) return
    setReading(null)
    if (values) {
      updateRow(key, { opening_kg: values[0], opening_sales: values[1] })
      toast.success("Opening photo read")
    } else {
      toast.error("Couldn't read the opening photo. Type the figures in.")
    }
  }

  const retryRead = (key) => {
    const row = rowsRef.current.find((r) => r.key === key)
    if (row?.file) readRows([row])
  }

  const removeRow = (key) => {
    setRows((prev) => {
      const row = prev.find((r) => r.key === key)
      if (row) revokeRow(row)
      return prev.filter((r) => r.key !== key)
    })
  }

  const clearAll = () => {
    rowsRef.current.forEach(revokeRow)
    setRows([])
  }

  const pending = rows.filter((r) => r.status !== "saved")
  const busy = saving || reading !== null

  const validate = () => {
    if (!toYmd(salesDate)) {
      toast.error("Pick a sales date.")
      return false
    }
    const seen = new Map()
    rows.forEach((r) => {
      if (!r.dispenser_id) return
      const id = String(r.dispenser_id)
      seen.set(id, (seen.get(id) ?? 0) + 1)
    })
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i]
      if (r.status === "saved") continue
      const n = i + 1
      if (!r.dispenser_id) {
        toast.error(`Photo ${n}: choose the pump it belongs to.`)
        return false
      }
      if (seen.get(String(r.dispenser_id)) > 1) {
        const name = dispenserById.get(String(r.dispenser_id))?.name ?? "A pump"
        toast.error(`${name} is used for more than one photo. Each pump can have one sale per batch.`)
        return false
      }
      if (Number(r.closing_kg) <= 0 || Number(r.closing_sales) <= 0) {
        toast.error(`Photo ${n}: closing ${label} and closing sales must be greater than 0.`)
        return false
      }
      if (needsOpening(r.dispenser_id) && (Number(r.opening_kg) < 0 || Number(r.opening_sales) < 0)) {
        toast.error(`Photo ${n}: opening readings can't be negative.`)
        return false
      }
    }
    return true
  }

  const buildPayload = (r) => {
    const d = dispenserById.get(String(r.dispenser_id))
    const opening = needsOpening(r.dispenser_id)
    return {
      dispenser_id: String(r.dispenser_id),
      business_id: String(d?.business_id ?? list[0].business_id),
      location_id: String(d?.location_id ?? list[0].location_id),
      sales_date: toYmd(salesDate),
      closing_kg: Number(r.closing_kg),
      closing_sales: Number(r.closing_sales),
      opening_kg: opening ? Number(r.opening_kg) : 0,
      opening_sales: opening ? Number(r.opening_sales) : 0,
    }
  }

  const waitForPriceOverride = (errors) =>
    new Promise((resolve) => {
      overrideResolverRef.current = resolve
      setOverrideDialog({ open: true, errors })
    })

  const resolveOverride = (confirmed) => {
    setOverrideDialog((prev) => ({ ...prev, open: false }))
    overrideResolverRef.current?.(confirmed)
    overrideResolverRef.current = null
  }

  const saveAll = async () => {
    if (!pending.length || !validate()) return
    setSaving(true)
    let savedCount = 0
    let failedCount = 0

    const snapshot = rowsRef.current.map((r) => ({ ...r }))
    for (const r of snapshot) {
      if (r.status === "saved") continue
      updateRow(r.key, { status: "saving", error: null })
      const payload = buildPayload(r)
      const photos = {
        closing: r.file ?? null,
        opening: needsOpening(r.dispenser_id) ? r.openingFile ?? null : null,
      }
      let res = await addSalesRecord(token, payload, photos)

      if (!res.success && isPriceThresholdError(res)) {
        const confirmed = await waitForPriceOverride(res.error || [])
        if (confirmed) {
          res = await addSalesRecord(token, { ...payload, override_price: true }, photos)
        }
      }

      if (res.success) {
        savedCount++
        updateRow(r.key, { status: "saved", error: null })
      } else {
        failedCount++
        updateRow(r.key, { status: "failed", error: firstError(res, "Could not save this sale.") })
      }
    }

    setSaving(false)
    if (failedCount === 0) {
      toast.success(`${savedCount} sale${savedCount === 1 ? "" : "s"} saved`)
      clearAll()
      navigate(location.pathname + location.search, { replace: true })
    } else {
      if (savedCount) toast.success(`${savedCount} sale${savedCount === 1 ? "" : "s"} saved`)
      toast.error(`${failedCount} sale${failedCount === 1 ? "" : "s"} failed. Fix the rows marked Failed, then save again.`)
    }
  }

  if (!hasDispensers) {
    return (
      <EmptyState icon={Fuel} title="No pumps at this location" description="Add a pump first, then you can use AI-assisted entry." />
    )
  }

  return (
    <div className="relative flex flex-col gap-5">
      {reading ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2.5 text-sm text-indigo-900"
        >
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
          <span>
            {reading.waitingSeconds > 0
              ? `${reading.done} of ${reading.total} read. Photos are read ${READ_BATCH_SIZE} at a time, next ones start in ${reading.waitingSeconds}s…`
              : reading.total > 1
                ? `Reading photo ${Math.min(reading.done + 1, reading.total)} of ${reading.total}…`
                : "Analyzing image…"}
          </span>
        </div>
      ) : null}

      <div className="flex items-start gap-3 rounded-lg border border-violet-100 bg-violet-50/60 px-3 py-2.5 text-xs text-violet-900 sm:text-sm">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" aria-hidden />
        <p>
          Select the closing meter photos for all your pumps at once, one photo per pump. Each photo becomes a sale
          for the date below. Check the pump and figures on each row before saving.
        </p>
      </div>

      <div className="space-y-2">
        <Label className="text-sm font-medium text-slate-700">Sales date</Label>
        <DatePickerField
          value={salesDate}
          onChange={(d) => d && setSalesDate(d)}
          disabled={busy}
          placeholder="Select sales date"
        />
      </div>

      <FileDrop
        multiple
        disabled={busy}
        label={rows.length ? "Add more photos" : "Choose meter photos"}
        hint={`One closing photo per pump, up to ${MAX_IMAGES} at a time`}
        onChange={handleFiles}
      />

      {rows.length ? (
        <ul className="space-y-3">
          {rows.map((r, idx) => {
            const locked = r.status === "saved" || r.status === "saving"
            const opening = needsOpening(r.dispenser_id)
            return (
              <li
                key={r.key}
                className={cn(
                  "rounded-xl border bg-slate-50/50 p-3 sm:p-4",
                  r.status === "failed" ? "border-rose-200" : "border-slate-200"
                )}
              >
                <div className="flex flex-col gap-3 sm:flex-row">
                  {r.previewUrl ? (
                    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white sm:w-36 sm:shrink-0">
                      <img
                        src={r.previewUrl}
                        alt={`Closing meter photo ${idx + 1}`}
                        className="max-h-40 w-full object-contain"
                      />
                    </div>
                  ) : null}

                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-800">Photo {idx + 1}</span>
                      <div className="flex items-center gap-1">
                        <StatusBadge status={r.status} />
                        {r.status === "unreadable" ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            disabled={busy}
                            onClick={() => retryRead(r.key)}
                            aria-label={`Read photo ${idx + 1} again`}
                            title="Read again"
                          >
                            <RefreshCw className="h-4 w-4" aria-hidden />
                          </Button>
                        ) : null}
                        {r.status !== "saved" ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-slate-500 hover:text-rose-600"
                            disabled={busy}
                            onClick={() => removeRow(r.key)}
                            aria-label={`Remove photo ${idx + 1}`}
                            title="Remove"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden />
                          </Button>
                        ) : null}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium text-slate-600">Pump</Label>
                      <NativeSelect
                        value={r.dispenser_id}
                        disabled={locked || busy}
                        onChange={(e) => updateRow(r.key, { dispenser_id: e.target.value })}
                      >
                        <option value="">Choose a pump…</option>
                        {list.map((d) => (
                          <option value={d.id} key={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </NativeSelect>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-slate-600">Closing {label}</Label>
                        <Input
                          type="number"
                          step="0.0001"
                          className="num"
                          disabled={locked || r.status === "reading"}
                          value={r.closing_kg}
                          onChange={(e) => updateRow(r.key, { closing_kg: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-slate-600">Closing sales (₦)</Label>
                        <Input
                          type="number"
                          step="0.0001"
                          className="num"
                          disabled={locked || r.status === "reading"}
                          value={r.closing_sales}
                          onChange={(e) => updateRow(r.key, { closing_sales: e.target.value })}
                        />
                      </div>
                    </div>

                    {(() => {
                      const d = dispenserById.get(String(r.dispenser_id))
                      if (!d || r.status === "reading") return null
                      const last = opening ? null : getLastClosingReadings(d)
                      return (
                        <DaySoldSummary
                          closingKg={r.closing_kg}
                          closingSales={r.closing_sales}
                          previousKg={opening ? r.opening_kg : last.closingKg}
                          previousSales={opening ? r.opening_sales : last.closingSales}
                          unitLabel={label}
                          previousLabel={opening ? "the opening reading" : "the last recorded sale"}
                        />
                      )
                    })()}

                    {opening && r.status !== "saved" ? (
                      <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50/50 p-3">
                        <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
                          <ImageUp className="h-4 w-4" aria-hidden />
                          This pump needs opening readings
                        </div>
                        <p className="text-xs text-amber-900/80">
                          It was reset or has no sales yet. Add an opening photo or type the figures. 0 is fine if
                          the meter read zero.
                        </p>
                        <FileDrop
                          disabled={busy}
                          label="Opening photo (optional)"
                          hint="We'll read it and fill the figures below"
                          onChange={(e) => {
                            handleOpeningFile(r.key, e.target.files?.[0])
                            e.target.value = ""
                          }}
                        />
                        {r.openingPreviewUrl ? (
                          <img
                            src={r.openingPreviewUrl}
                            alt={`Opening meter photo ${idx + 1}`}
                            className="max-h-32 w-full rounded-md border border-amber-200 bg-white object-contain"
                          />
                        ) : null}
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="space-y-1.5">
                            <Label className="text-xs font-medium text-slate-600">Opening {label}</Label>
                            <Input
                              type="number"
                              step="0.0001"
                              className="num"
                              disabled={locked}
                              value={r.opening_kg}
                              onChange={(e) => updateRow(r.key, { opening_kg: e.target.value })}
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-medium text-slate-600">Opening sales (₦)</Label>
                            <Input
                              type="number"
                              step="0.0001"
                              className="num"
                              disabled={locked}
                              value={r.opening_sales}
                              onChange={(e) => updateRow(r.key, { opening_sales: e.target.value })}
                            />
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {r.error && (r.status === "failed" || r.status === "unreadable") ? (
                      <p
                        role="alert"
                        className={cn(
                          "text-xs font-medium",
                          r.status === "failed" ? "text-rose-700" : "text-amber-800"
                        )}
                      >
                        {r.error}
                      </p>
                    ) : null}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      ) : null}

      {rows.length ? (
        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <Button type="button" variant="ghost" disabled={busy} onClick={clearAll}>
            Clear all
          </Button>
          <Button
            type="button"
            disabled={busy || pending.length === 0}
            onClick={saveAll}
            className="min-w-[160px] gap-2"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
            {saving
              ? "Saving…"
              : `Save ${pending.length} sale${pending.length === 1 ? "" : "s"}`}
          </Button>
        </div>
      ) : null}

      <PriceOverrideDialog
        open={overrideDialog.open}
        onOpenChange={(open) => {
          if (!open) resolveOverride(false)
        }}
        errors={overrideDialog.errors}
        locationId={list[0]?.location_id}
        onConfirm={() => resolveOverride(true)}
      />
    </div>
  )
}

export default AiAddSales
