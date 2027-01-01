"use client";

import { FileDrop } from "@/components/ui/file-drop"
import { EmptyState, } from "@/components/patterns/States"
import { NativeSelect } from "@/components/ui/native-select"
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DatePickerField } from "@/components/ui/date-picker-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  ChevronDown,
  ChevronUp,
  Fuel,
  Images,
  ListPlus,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { addSalesRecord } from "@/lib/request";
import { READ_BATCH_SIZE, readMeterPhoto } from "@/lib/meterReads";
import { dispenserRequiresOpeningReadings, getLastClosingReadings } from "@/lib/dispenserLevel";
import DaySoldSummary from "./DaySoldSummary";
import PriceOverrideDialog, { isPriceThresholdError } from "./PriceOverrideDialog";
import useUnit from "@/hooks/useUnit";

const rowKey = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;

function toYmd(d) {
  const x = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(x.getTime())) return "";
  const m = String(x.getMonth() + 1).padStart(2, "0");
  const day = String(x.getDate()).padStart(2, "0");
  return `${x.getFullYear()}-${m}-${day}`;
}

function dayStartMs(d) {
  const x = d instanceof Date ? new Date(d) : new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
}

const MS_PER_DAY = 86400000;

function revokeRowPreviewUrls(r) {
  if (r?.closing_preview_url) {
    URL.revokeObjectURL(r.closing_preview_url);
  }
  if (r?.opening_preview_url) {
    URL.revokeObjectURL(r.opening_preview_url);
  }
}

const newRow = () => ({
  key: rowKey(),
  sales_date: new Date(),
  closing_kg: 0,
  closing_sales: 0,
  opening_kg: 0,
  opening_sales: 0,
  closing_preview_url: null,
  opening_preview_url: null,
  /** Original file for re-running closing OCR after bulk failure */
  closingSourceFile: null,
  /** Opening meter photo, sent with the sale so it is kept */
  openingSourceFile: null,
  closingOcrFailed: false,
  status: "pending",
  error: null,
});

function statusBadge(status) {
  const map = {
    pending: "bg-slate-100 text-slate-700 ring-slate-200",
    saving: "animate-pulse bg-indigo-50 text-indigo-800 ring-indigo-200",
    saved: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    failed: "bg-rose-50 text-rose-800 ring-rose-200",
  };
  const labels = {
    pending: "Pending",
    saving: "Saving…",
    saved: "Saved",
    failed: "Failed",
  };
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        map[status] ?? map.pending
      )}
    >
      {labels[status] ?? status}
    </span>
  );
}

// eslint-disable-next-line react/prop-types -- API payload `{ success, data }` from parent
export default function BulkAddSales({ dispensers = {} }) {
  const { label } = useUnit();
  const navigate = useNavigate();
  const location = useLocation();
  const token = useSelector((state) => state.authentication.token);

  const list = useMemo(() => dispensers?.data ?? [], [dispensers?.data]);
  const [selectedDispenserId, setSelectedDispenserId] = useState(
    list[0]?.id ?? ""
  );
  const [rows, setRows] = useState([newRow()]);
  const [bulkFirstDate, setBulkFirstDate] = useState(() => new Date());
  const [bulkMultiLoading, setBulkMultiLoading] = useState(false);
  const [bulkProgress, setBulkProgress] = useState({ done: 0, total: 0, waitingSeconds: 0 });
  const [ocrRowKey, setOcrRowKey] = useState(null);
  const [ocrKind, setOcrKind] = useState(null);
  const [running, setRunning] = useState(false);
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const overrideResolverRef = useRef(null);
  const [overrideDialog, setOverrideDialog] = useState({
    open: false,
    errors: [],
    rowIndex: null,
  });

  const activeDispenser = useMemo(
    () => list.find((d) => String(d.id) === String(selectedDispenserId)),
    [list, selectedDispenserId]
  );

  const requiresOpeningReadings = activeDispenser
    ? dispenserRequiresOpeningReadings(activeDispenser)
    : true;

  useEffect(() => {
    return () => {
      rowsRef.current?.forEach(revokeRowPreviewUrls);
    };
  }, []);

  // Stops sending photos once the person leaves this screen.
  const readAbortRef = useRef(null);
  useEffect(() => {
    const controller = new AbortController();
    readAbortRef.current = controller;
    return () => controller.abort();
  }, []);

  /** Read one photo on its own, saying so if it has to wait for the next batch. */
  const readOne = (file) => {
    let told = false;
    return readMeterPhoto(token, file, {
      signal: readAbortRef.current?.signal,
      onWait: (s) => {
        if (told || s <= 0) return;
        told = true;
        toast.info(`${READ_BATCH_SIZE} photos were just read. This one starts in ${s}s.`);
      },
    });
  };

  useEffect(() => {
    if (!list.length) return;
    if (!list.some((d) => String(d.id) === String(selectedDispenserId))) {
      setSelectedDispenserId(list[0].id);
    }
  }, [list, selectedDispenserId]);

  const businessId = activeDispenser?.business_id ?? list[0]?.business_id;
  const locationId = activeDispenser?.location_id ?? list[0]?.location_id;

  const updateRow = useCallback((key, patch) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.key !== key) return r;
        if (
          patch.closing_preview_url !== undefined &&
          r.closing_preview_url &&
          patch.closing_preview_url !== r.closing_preview_url
        ) {
          URL.revokeObjectURL(r.closing_preview_url);
        }
        if (
          patch.opening_preview_url !== undefined &&
          r.opening_preview_url &&
          patch.opening_preview_url !== r.opening_preview_url
        ) {
          URL.revokeObjectURL(r.opening_preview_url);
        }
        const next = { ...r, ...patch };
        if (
          patch.closing_kg != null ||
          patch.closing_sales != null ||
          patch.opening_kg != null ||
          patch.opening_sales != null ||
          patch.sales_date != null
        ) {
          if (next.status === "failed") {
            next.status = "pending";
            next.error = null;
          }
          if (
            patch.closing_kg != null ||
            patch.closing_sales != null
          ) {
            if (
              Number(next.closing_kg) > 0 &&
              Number(next.closing_sales) > 0
            ) {
              next.closingOcrFailed = false;
            }
          }
        }
        return next;
      })
    );
  }, []);

  const addRow = () => setRows((prev) => [...prev, newRow()]);

  const removeRow = (key) => {
    setRows((prev) => {
      const row = prev.find((r) => r.key === key);
      if (row?.status === "saved") {
        toast.warn("Cannot remove a row that was already saved.");
        return prev;
      }
      if (prev.length <= 1) {
        toast.warn("Keep at least one row.");
        return prev;
      }
      revokeRowPreviewUrls(row);
      return prev.filter((r) => r.key !== key);
    });
  };

  const readjustRowDates = useCallback((ordered) => {
    if (!Array.isArray(ordered) || ordered.length === 0) return ordered;
    const baseMs = dayStartMs(ordered[0].sales_date || new Date());
    return ordered.map((r, idx) => ({
      ...r,
      sales_date: new Date(baseMs + idx * MS_PER_DAY),
    }));
  }, []);

  /** Changing the start date re-dates every unsaved row: row 1 gets the start date, each next row one day later. */
  const handleStartDateChange = (d) => {
    setBulkFirstDate(d);
    const baseMs = dayStartMs(d);
    setRows((prev) =>
      prev.map((r, idx) => {
        if (r.status === "saved") return r;
        const next = { ...r, sales_date: new Date(baseMs + idx * MS_PER_DAY) };
        if (next.status === "failed") {
          next.status = "pending";
          next.error = null;
        }
        return next;
      })
    );
  };

  const moveRow = (key, dir) => {
    setRows((prev) => {
      const i = prev.findIndex((r) => r.key === key);
      if (i < 0) return prev;
      const j = i + dir;
      if (j < 0 || j >= prev.length) return prev;
      if (prev[i].status === "saved" || prev[j].status === "saved") {
        toast.warn("Cannot reorder rows that are already saved.");
        return prev;
      }
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return readjustRowDates(next);
    });
  };

  const handleMultiClosingImages = async (e) => {
    const files = Array.from(e.target.files ?? []).filter((f) =>
      f.type.startsWith("image/")
    );
    e.target.value = "";
    if (files.length === 0) return;

    setBulkProgress({ done: 0, total: files.length, waitingSeconds: 0 });
    setBulkMultiLoading(true);
    try {
      const prevRows = rowsRef.current;
      const hasSaved = prevRows.some((r) => r.status === "saved");
      let built = [];

      if (hasSaved) {
        const maxMs = Math.max(
          ...prevRows.map((r) => dayStartMs(r.sales_date))
        );
        built = files.map((file, i) => {
          const r = newRow();
          r.sales_date = new Date(maxMs + (i + 1) * MS_PER_DAY);
          r.closing_preview_url = URL.createObjectURL(file);
          r.closingSourceFile = file;
          return r;
        });
      } else {
        const base = new Date(bulkFirstDate);
        base.setHours(0, 0, 0, 0);
        built = files.map((file, i) => {
          const r = newRow();
          const d = new Date(base);
          d.setDate(d.getDate() + i);
          r.sales_date = d;
          r.closing_preview_url = URL.createObjectURL(file);
          r.closingSourceFile = file;
          return r;
        });
      }

      for (let i = 0; i < files.length; i++) {
        const { values, cancelled } = await readMeterPhoto(token, files[i], {
          signal: readAbortRef.current?.signal,
          onWait: (s) => setBulkProgress((prev) => ({ ...prev, waitingSeconds: s })),
        });
        if (cancelled) {
          built.forEach(revokeRowPreviewUrls);
          return;
        }
        if (values) {
          const [kg, amt] = values;
          built[i] = {
            ...built[i],
            closing_kg: kg,
            closing_sales: amt,
            closingOcrFailed: false,
          };
        } else {
          built[i] = {
            ...built[i],
            closingOcrFailed: true,
          };
          toast.error(
            `Image ${i + 1}: OCR failed — use Read again or enter values manually.`
          );
        }
        setBulkProgress((prev) => ({ ...prev, done: i + 1 }));
      }

      // Meter readings only go up, so put the photos in ascending order of
      // their readings and give them the dates in that order. Photos picked out
      // of order then land on the right days. Unread photos go last.
      const dates = built.map((r) => r.sales_date);
      built = built
        .map((r, i) => ({ r, i }))
        .sort((a, b) => {
          const fa = a.r.closingOcrFailed;
          const fb = b.r.closingOcrFailed;
          if (fa !== fb) return fa ? 1 : -1;
          if (fa) return a.i - b.i;
          return (
            Number(a.r.closing_kg) - Number(b.r.closing_kg) ||
            Number(a.r.closing_sales) - Number(b.r.closing_sales) ||
            a.i - b.i
          );
        })
        .map(({ r }, i) => ({ ...r, sales_date: dates[i] }));

      if (hasSaved) {
        setRows((prev) => [...prev, ...built]);
        toast.success(
          `Added ${files.length} row(s) from images (dates after your latest row).`
        );
      } else {
        prevRows.forEach(revokeRowPreviewUrls);
        setRows(built);
        toast.success(
          `${files.length} row(s) created from images (one row per image).`
        );
      }
    } finally {
      setBulkMultiLoading(false);
    }
  };

  const runClosingOcr = async (key, file) => {
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    updateRow(key, {
      closing_preview_url: previewUrl,
      closingSourceFile: file,
      closingOcrFailed: false,
    });
    setOcrRowKey(key);
    setOcrKind("closing");
    const res = await readOne(file);
    if (res.cancelled) return;
    setOcrRowKey(null);
    setOcrKind(null);
    if (res.values) {
      const [kg, amt] = res.values;
      updateRow(key, {
        closing_kg: kg,
        closing_sales: amt,
        closingOcrFailed: false,
      });
      toast.success("Closing image processed.");
    } else {
      updateRow(key, { closingOcrFailed: true });
      toast.error(
        Array.isArray(res.error) ? res.error[0] : "Closing image OCR failed."
      );
    }
  };

  const retryClosingOcr = async (key) => {
    const row = rowsRef.current.find((r) => r.key === key);
    if (!row?.closingSourceFile) {
      toast.error(
        "No stored image for this row — choose a closing image again."
      );
      return;
    }
    setOcrRowKey(key);
    setOcrKind("closing");
    const res = await readOne(row.closingSourceFile);
    if (res.cancelled) return;
    setOcrRowKey(null);
    setOcrKind(null);
    if (res.values) {
      const [kg, amt] = res.values;
      updateRow(key, {
        closing_kg: kg,
        closing_sales: amt,
        closingOcrFailed: false,
      });
      toast.success("Closing image re-analyzed.");
    } else {
      updateRow(key, { closingOcrFailed: true });
      toast.error(
        Array.isArray(res.error) ? res.error[0] : "Closing OCR failed again."
      );
    }
  };

  const runOpeningOcr = async (key, file) => {
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    updateRow(key, { opening_preview_url: previewUrl, openingSourceFile: file });
    setOcrRowKey(key);
    setOcrKind("opening");
    const res = await readOne(file);
    if (res.cancelled) return;
    setOcrRowKey(null);
    setOcrKind(null);
    if (res.values) {
      const [kg, amt] = res.values;
      updateRow(key, {
        opening_kg: kg,
        opening_sales: amt,
      });
      toast.success("Opening image processed.");
    } else {
      toast.error(
        Array.isArray(res.error) ? res.error[0] : "Opening image OCR failed."
      );
    }
  };

  const buildPayload = (row, rowIndex) => {
    const payload = {
      dispenser_id: selectedDispenserId,
      business_id: String(businessId),
      location_id: String(locationId),
      closing_kg: Number(row.closing_kg),
      closing_sales: Number(row.closing_sales),
      sales_date: toYmd(row.sales_date),
    };
    if (rowIndex === 0 && requiresOpeningReadings) {
      payload.opening_kg = Number(row.opening_kg);
      payload.opening_sales = Number(row.opening_sales);
    } else {
      payload.opening_kg = 0;
      payload.opening_sales = 0;
    }
    return payload;
  };

  const validateAll = (snapshot) => {
    if (!selectedDispenserId) {
      toast.error("Select a dispenser.");
      return false;
    }
    if (!snapshot.length) {
      toast.error("Add at least one row.");
      return false;
    }
    for (let i = 0; i < snapshot.length; i++) {
      const r = snapshot[i];
      if (!toYmd(r.sales_date)) {
        toast.error(`Row ${i + 1}: sales date is required.`);
        return false;
      }
      if (r.status === "saved") continue;
      if (Number(r.closing_kg) <= 0 || Number(r.closing_sales) <= 0) {
        toast.error(
          `Row ${i + 1}: closing ${label} and closing sales must be greater than 0.`
        );
        return false;
      }
      if (i === 0 && requiresOpeningReadings) {
        if (Number(r.opening_kg) < 0 || Number(r.opening_sales) < 0) {
          toast.error(
            `Row ${i + 1}: opening ${label} and opening sales cannot be negative.`
          );
          return false;
        }
      }
    }
    const sameDayRows = [];
    for (let i = 1; i < snapshot.length; i++) {
      const a = dayStartMs(snapshot[i - 1].sales_date);
      const b = dayStartMs(snapshot[i].sales_date);
      if (b < a) {
        toast.error(
          `Row ${i + 1} is dated before row ${i}. Dates can repeat but can't go backwards.`
        );
        return false;
      }
      if (b === a) sameDayRows.push(i + 1);
    }
    if (sameDayRows.length) {
      toast.warn(
        `Row${sameDayRows.length === 1 ? "" : "s"} ${sameDayRows.join(", ")} ${
          sameDayRows.length === 1 ? "has" : "have"
        } the same date as the row above. Saving anyway.`
      );
    }
    return true;
  };

  const allSaved =
    rows.length > 0 && rows.every((r) => r.status === "saved");

  const waitForPriceOverride = (rowIndex, errors) =>
    new Promise((resolve) => {
      overrideResolverRef.current = resolve;
      setOverrideDialog({ open: true, errors, rowIndex });
    });

  const handleOverrideConfirm = () => {
    setOverrideDialog((prev) => ({ ...prev, open: false }));
    overrideResolverRef.current?.(true);
    overrideResolverRef.current = null;
  };

  const handleOverrideCancel = () => {
    setOverrideDialog((prev) => ({ ...prev, open: false }));
    overrideResolverRef.current?.(false);
    overrideResolverRef.current = null;
  };

  const saveSequential = async () => {
    if (allSaved) return;
    const snapshot = rows.map((r) => ({ ...r }));
    if (!validateAll(snapshot)) return;

    setRunning(true);
    for (let i = 0; i < snapshot.length; i++) {
      if (snapshot[i].status === "saved") continue;

      snapshot[i] = { ...snapshot[i], status: "saving", error: null };
      setRows([...snapshot]);

      const payload = buildPayload(snapshot[i], i);
      const photos = {
        closing: snapshot[i].closingSourceFile ?? null,
        opening: i === 0 && requiresOpeningReadings ? snapshot[i].openingSourceFile ?? null : null,
      };
      let res = await addSalesRecord(token, payload, photos);

      if (!res.success && isPriceThresholdError(res)) {
        setRunning(false);
        const confirmed = await waitForPriceOverride(i, res.error || []);
        if (!confirmed) {
          const msg = Array.isArray(res.error)
            ? res.error[0]
            : res.error || "Price difference not overridden";
          snapshot[i] = { ...snapshot[i], status: "failed", error: msg };
          setRows([...snapshot]);
          toast.error(`Row ${i + 1} cancelled — price difference not overridden.`);
          return;
        }
        setRunning(true);
        snapshot[i] = { ...snapshot[i], status: "saving", error: null };
        setRows([...snapshot]);
        res = await addSalesRecord(token, { ...payload, override_price: true }, photos);
      }

      if (!res.success) {
        const msg = Array.isArray(res.error)
          ? res.error[0]
          : res.error || "Request failed";
        snapshot[i] = { ...snapshot[i], status: "failed", error: msg };
        setRows([...snapshot]);
        setRunning(false);
        toast.error(`Row ${i + 1} failed — fix it, then continue. ${msg}`);
        return;
      }

      snapshot[i] = { ...snapshot[i], status: "saved", error: null };
      setRows([...snapshot]);
      toast.success(`Row ${i + 1} saved.`);
    }

    setRunning(false);
    toast.success("All sales saved.");
    navigate(location.pathname + location.search, { replace: true });
  };

  if (!list.length) {
    return (
      <EmptyState icon={Fuel} title="No pumps at this location" description="Add a pump first to use bulk entry." />
    );
  }

  return (
    <div className="flex w-full max-w-full flex-col gap-5">
      <div className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-xs text-slate-700 sm:text-sm">
        <Images className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden />
        <p>
          Each row is one sale day. Use <strong>multi-select images</strong> to create many rows at once, or add
          rows manually. Saving runs top to bottom; fix any failed row, then continue.
        </p>
      </div>

      <div className="space-y-2">
        <Label className="text-sm font-medium text-slate-700">Dispenser</Label>
        <NativeSelect
          value={selectedDispenserId}
          disabled={bulkMultiLoading}
          onChange={(e) => {
            rowsRef.current?.forEach(revokeRowPreviewUrls);
            setSelectedDispenserId(e.target.value);
            setRows([newRow()]);
          }}
        >
          {list.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </NativeSelect>
        <p className="text-xs leading-relaxed text-slate-500">
          {requiresOpeningReadings
            ? "Row 1 must include opening readings after a reset or for the first sale (0 is allowed)."
            : "Opening readings for row 1 come from the last recorded sale on this dispenser."}
        </p>
      </div>

      <div className="space-y-3 rounded-lg border border-border p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Upload className="h-4 w-4 text-indigo-600" aria-hidden />
          Bulk from closing images
        </div>
        <p className="text-xs leading-relaxed text-slate-500">
          Select several images at once—one row per image. If nothing is saved yet, rows replace the list and dates
          start from the date below. If some rows are already saved, new images append with dates after your latest
          sale (one day apart).
        </p>
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-slate-600">Start date (row 1, later rows follow day by day)</Label>
          <DatePickerField
            value={bulkFirstDate}
            onChange={(d) => d && handleStartDateChange(d)}
            disabled={running || bulkMultiLoading || rows.some((r) => r.status === "saved")}
            placeholder="Start date"
            compact
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-slate-600">Closing images (multi-select)</Label>
          <FileDrop
            multiple
            disabled={running || bulkMultiLoading}
            onChange={handleMultiClosingImages}
          />
        </div>
        {bulkMultiLoading ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-900"
          >
            <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden />
            {bulkProgress.waitingSeconds > 0
              ? `${bulkProgress.done} of ${bulkProgress.total} read. Photos are read ${READ_BATCH_SIZE} at a time, next ones start in ${bulkProgress.waitingSeconds}s. Keep this page open.`
              : `Reading photo ${Math.min(bulkProgress.done + 1, bulkProgress.total)} of ${bulkProgress.total}…`}
          </div>
        ) : null}
      </div>

      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5 border-slate-200"
          onClick={addRow}
          disabled={running || bulkMultiLoading}
        >
          <ListPlus className="h-4 w-4" aria-hidden />
          Add row
        </Button>
      </div>

      <div className="space-y-4">
        {rows.map((row, index) => {
          const locked = row.status === "saved";
          const busy =
            running ||
            bulkMultiLoading ||
            (ocrRowKey === row.key && ocrKind === "closing");
          const busyOpen =
            running ||
            bulkMultiLoading ||
            (ocrRowKey === row.key && ocrKind === "opening");

          return (
            <div
              key={row.key}
              className="space-y-4 rounded-lg border border-border bg-surface p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  {statusBadge(row.status)}
                  <span className="text-sm font-semibold text-slate-900">Row {index + 1}</span>
                </div>
                <div className="flex gap-0.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    disabled={locked || running || bulkMultiLoading || index === 0}
                    onClick={() => moveRow(row.key, -1)}
                    aria-label="Move up"
                  >
                    <ChevronUp className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    disabled={
                      locked || running || bulkMultiLoading || index === rows.length - 1
                    }
                    onClick={() => moveRow(row.key, 1)}
                    aria-label="Move down"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    disabled={
                      locked || running || bulkMultiLoading || rows.length <= 1
                    }
                    onClick={() => removeRow(row.key)}
                    aria-label="Remove row"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {row.status === "failed" && row.error ? (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {row.error}
                </p>
              ) : null}

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-slate-600">Sales date</Label>
                <DatePickerField
                  value={row.sales_date}
                  onChange={(date) =>
                    date && updateRow(row.key, { sales_date: date })
                  }
                  disabled={locked}
                  placeholder="Select date"
                  compact
                />
                {index > 0 &&
                dayStartMs(row.sales_date) === dayStartMs(rows[index - 1].sales_date) ? (
                  <p className="text-xs font-medium text-amber-800">
                    Same date as row {index}. That&apos;s allowed, but check it&apos;s what you meant.
                  </p>
                ) : null}
              </div>

              {index === 0 && requiresOpeningReadings && (
                <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
                  <Label className="text-sm font-medium text-slate-800">Opening meter (row 1 only)</Label>
                  <FileDrop
                    disabled={locked || busyOpen}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) runOpeningOcr(row.key, f);
                      e.target.value = "";
                    }}
                  />
                  {row.opening_preview_url ? (
                    <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                      <img
                        src={row.opening_preview_url}
                        alt={`Row ${index + 1} opening meter`}
                        className="max-h-40 w-full object-contain"
                      />
                    </div>
                  ) : null}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs text-slate-600">Opening {label}</Label>
                      <Input
                        type="number"
                        step="0.0001"
                        className="num"
                        disabled={locked}
                        value={row.opening_kg || ""}
                        onChange={(e) =>
                          updateRow(row.key, {
                            opening_kg: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-slate-600">Opening sales (₦)</Label>
                      <Input
                        type="number"
                        step="0.0001"
                        className="num"
                        disabled={locked}
                        value={row.opening_sales || ""}
                        onChange={(e) =>
                          updateRow(row.key, {
                            opening_sales: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label className="text-sm font-medium text-slate-800">Closing meter</Label>
                  {row.closingOcrFailed && row.closingSourceFile && !locked ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1 border-slate-200 text-xs"
                      disabled={busy}
                      onClick={() => retryClosingOcr(row.key)}
                    >
                      {ocrRowKey === row.key && ocrKind === "closing" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                      )}
                      Read again
                    </Button>
                  ) : null}
                </div>
                {row.closingOcrFailed && !row.closingSourceFile && !locked ? (
                  <p className="text-xs text-amber-800">
                    AI could not read this image. Upload a new closing image or enter {label} and amount manually.
                  </p>
                ) : null}
                <FileDrop
                  disabled={locked || busy}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) runClosingOcr(row.key, f);
                    e.target.value = "";
                  }}
                />
                {row.closing_preview_url ? (
                  <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                    <img
                      src={row.closing_preview_url}
                      alt={`Row ${index + 1} closing meter`}
                      className="max-h-40 w-full object-contain"
                    />
                  </div>
                ) : null}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-xs text-slate-600">Closing {label}</Label>
                    <Input
                      type="number"
                      step="0.0001"
                      className="num"
                      disabled={locked}
                      value={row.closing_kg || ""}
                      onChange={(e) =>
                        updateRow(row.key, { closing_kg: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-slate-600">Closing sales (₦)</Label>
                    <Input
                      type="number"
                      step="0.0001"
                      className="num"
                      disabled={locked}
                      value={row.closing_sales || ""}
                      onChange={(e) =>
                        updateRow(row.key, { closing_sales: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>

              {(() => {
                let prevKg = null;
                let prevSales = null;
                let prevLabel = "";
                if (index > 0) {
                  prevKg = rows[index - 1].closing_kg;
                  prevSales = rows[index - 1].closing_sales;
                  prevLabel = `row ${index}`;
                } else if (requiresOpeningReadings) {
                  prevKg = row.opening_kg;
                  prevSales = row.opening_sales;
                  prevLabel = "the opening reading";
                } else if (activeDispenser) {
                  const last = getLastClosingReadings(activeDispenser);
                  prevKg = last.closingKg;
                  prevSales = last.closingSales;
                  prevLabel = "the last recorded sale";
                }
                return (
                  <DaySoldSummary
                    closingKg={row.closing_kg}
                    closingSales={row.closing_sales}
                    previousKg={prevKg}
                    previousSales={prevSales}
                    unitLabel={label}
                    previousLabel={prevLabel}
                  />
                );
              })()}
            </div>
          );
        })}
      </div>

      <div className="sticky bottom-16 z-10 -mx-4 flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:bottom-0">
        <p className="num text-sm text-muted-foreground" aria-live="polite">
          {rows.filter((r) => r.status === "saved").length} of {rows.length} {rows.length === 1 ? "row" : "rows"} saved
        </p>
      <Button
        type="button"
        size="lg"
        className="w-full sm:w-auto sm:min-w-[220px]"
        disabled={running || bulkMultiLoading || allSaved}
        loading={running}
        onClick={saveSequential}
      >
        {rows.some((r) => r.status === "failed")
          ? "Continue from failed row"
          : rows.every((r) => r.status === "saved")
            ? "All rows saved"
            : "Save all rows in order"}
      </Button>
      </div>

      <PriceOverrideDialog
        open={overrideDialog.open}
        onOpenChange={(open) => {
          if (!open) handleOverrideCancel();
        }}
        errors={overrideDialog.errors}
        locationId={locationId}
        onConfirm={handleOverrideConfirm}
      />
    </div>
  );
}
