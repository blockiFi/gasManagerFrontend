import { useState } from "react"
import { useForm } from "react-hook-form"
import { useSelector } from "react-redux"
import { useLocation, useNavigate } from "react-router-dom"
import { CircleCheck, Fuel, History } from "lucide-react"

import { EmptyState, InlineAlert } from "@/components/patterns/States"
import { Button } from "@/components/ui/button"
import { DatePickerField } from "@/components/ui/date-picker-field"
import { Field } from "@/components/ui/field"
import { AffixInput } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import useUnit from "@/hooks/useUnit"
import { getLastClosingReadings } from "@/lib/dispenserLevel"
import { formatMoney, formatNumber } from "@/lib/format"
import { addSalesRecord } from "@/lib/request"
import { cn } from "@/lib/utils"
import PriceOverrideDialog, { isPriceThresholdError } from "./PriceOverrideDialog"

const toNumber = (value) => {
  if (value === "" || value == null) return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

/** Live arithmetic from the readings typed so far. Display only; the server stays the source of truth. */
function SaleSummary({ openingSales, closingSales, openingQty, closingQty, unitLabel }) {
  const amount = openingSales != null && closingSales != null ? closingSales - openingSales : null
  const quantity = openingQty != null && closingQty != null ? closingQty - openingQty : null
  const average = amount != null && quantity != null && quantity > 0 ? amount / quantity : null
  const negative = (amount != null && amount < 0) || (quantity != null && quantity < 0)

  const Cell = ({ label, value, bad }) => (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("num mt-0.5 text-base font-semibold", bad ? "text-danger" : "text-foreground")}>{value}</dd>
    </div>
  )

  return (
    <div className="rounded-lg border border-border bg-surface-muted/60 p-4" aria-live="polite">
      <dl className="grid grid-cols-3 gap-4">
        <Cell
          label={`Quantity (${unitLabel})`}
          value={quantity == null ? "—" : formatNumber(quantity, { decimals: 2 })}
          bad={quantity != null && quantity < 0}
        />
        <Cell label="Amount" value={amount == null ? "—" : formatMoney(amount)} bad={amount != null && amount < 0} />
        <Cell label={`Average per ${unitLabel}`} value={average == null ? "—" : formatMoney(average)} />
      </dl>
      {negative ? (
        <p className="mt-3 text-xs font-medium text-danger">
          A closing reading is lower than its opening reading. Check the figures before saving.
        </p>
      ) : null}
    </div>
  )
}

const AddSales = ({ dispensers = {} }) => {
  const { label } = useUnit()
  const navigate = useNavigate()
  const location = useLocation()
  const token = useSelector((state) => state.authentication.token)
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
    setValue,
  } = useForm()

  const [startDate, setStartDate] = useState(new Date())
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(null)
  const [error, setError] = useState(null)
  const [overrideDialog, setOverrideDialog] = useState({
    open: false,
    payload: null,
    errors: [],
  })
  const [overrideLoading, setOverrideLoading] = useState(false)

  const list = Array.isArray(dispensers?.data) ? dispensers.data : []
  const hasDispensers = dispensers?.success === true && list.length > 0

  const refresh = () => {
    setSuccess(null)
    setError(null)
    reset()
    setStartDate(new Date())
  }

  const onSubmit = async (data) => {
    if (!hasDispensers) return
    setError(null)
    const payload = {
      ...data,
      sales_date: startDate,
      business_id: list[0].business_id,
      location_id: list[0].location_id,
    }
    setLoading(true)
    try {
      const responce = await addSalesRecord(token, payload)
      setLoading(false)
      if (responce.success) {
        setSuccess("Sale added successfully.")
        navigate(location.pathname + location.search, { replace: true })
      } else if (isPriceThresholdError(responce)) {
        setOverrideDialog({ open: true, payload, errors: responce.error || [] })
      } else {
        const msg = Array.isArray(responce.error)
          ? responce.error.join(" ")
          : "Could not add sale. Check the values and try again."
        setError(msg)
      }
    } catch {
      setLoading(false)
      setError("Could not add sale. Check the values and try again.")
    }
  }

  const handleOverrideConfirm = async () => {
    if (!overrideDialog.payload) return
    setOverrideLoading(true)
    const responce = await addSalesRecord(token, {
      ...overrideDialog.payload,
      override_price: true,
    })
    setOverrideLoading(false)
    if (responce.success) {
      setOverrideDialog({ open: false, payload: null, errors: [] })
      setSuccess("Sale added successfully.")
      navigate(location.pathname + location.search, { replace: true })
    } else {
      const msg = Array.isArray(responce.error)
        ? responce.error.join(" ")
        : "Could not add sale. Check the values and try again."
      setError(msg)
      setOverrideDialog({ open: false, payload: null, errors: [] })
    }
  }

  if (!hasDispensers) {
    return (
      <EmptyState
        icon={Fuel}
        title="No pumps at this location"
        description="Add an active pump first, then you can record sales here."
      />
    )
  }

  if (success) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-success/30 bg-success-soft px-4 py-8 text-center" role="status">
        <CircleCheck className="h-9 w-9 text-success" aria-hidden />
        <div>
          <p className="text-sm font-semibold text-foreground">{success}</p>
          <p className="mt-1 text-xs text-muted-foreground">Tank stock and totals have been updated.</p>
        </div>
        <Button type="button" variant="secondary" onClick={refresh}>
          Record another
        </Button>
      </div>
    )
  }

  const values = watch()
  const selected = list.find((d) => String(d.id) === String(values.dispenser_id)) ?? list[0]
  const last = selected ? getLastClosingReadings(selected) : { sale: null }

  const fillFromLast = () => {
    if (!last.sale) return
    setValue("opening_sales", last.closingSales ?? "", { shouldValidate: true })
    setValue("opening_kg", last.closingKg ?? "", { shouldValidate: true })
  }

  const required = (field) => (errors[field]?.type === "required" ? "Enter this reading." : undefined)

  return (
    <div className="flex flex-col gap-5">
      {error ? <InlineAlert tone="danger">{error}</InlineAlert> : null}

      <form className="grid gap-5" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Pump" error={errors.dispenser_id ? "Choose a pump." : undefined}>
            <NativeSelect {...register("dispenser_id", { required: true })}>
              {list.map((dispenser) => (
                <option value={dispenser.id} key={dispenser.id}>
                  {dispenser.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Sales date" hint="The business day this sale is for.">
            <DatePickerField
              value={startDate}
              onChange={(d) => d && setStartDate(d)}
              placeholder="Select sales date"
            />
          </Field>
        </div>

        <fieldset className="grid gap-4 rounded-lg border border-border p-4">
          <legend className="flex w-full items-center justify-between gap-3 px-1 text-sm font-medium text-foreground">
            <span>Opening readings</span>
          </legend>
          {last.sale ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-surface-muted px-3 py-2 text-xs text-muted-foreground">
              <span>
                Last closing on {last.sale.sales_date}:{" "}
                <span className="num font-medium text-foreground">{formatMoney(last.closingSales)}</span> and{" "}
                <span className="num font-medium text-foreground">
                  {formatNumber(last.closingKg, { decimals: 2 })} {label}
                </span>
              </span>
              <Button type="button" variant="soft" size="sm" onClick={fillFromLast}>
                <History aria-hidden />
                Use these
              </Button>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              No earlier sale on this pump since its last reset. Enter fresh opening readings (0 is allowed).
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Opening sales" error={required("opening_sales")}>
              <AffixInput
                prefix="₦"
                type="number"
                step="0.0001"
                inputMode="decimal"
                {...register("opening_sales", { required: true })}
              />
            </Field>
            <Field label={`Opening ${label}`} error={required("opening_kg")}>
              <AffixInput
                suffix={label}
                type="number"
                step="0.0001"
                inputMode="decimal"
                {...register("opening_kg", { required: true })}
              />
            </Field>
          </div>
        </fieldset>

        <fieldset className="grid gap-4 rounded-lg border border-border p-4">
          <legend className="px-1 text-sm font-medium text-foreground">Closing readings</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Closing sales" error={required("closing_sales")}>
              <AffixInput
                prefix="₦"
                type="number"
                step="0.0001"
                inputMode="decimal"
                {...register("closing_sales", { required: true })}
              />
            </Field>
            <Field label={`Closing ${label}`} error={required("closing_kg")}>
              <AffixInput
                suffix={label}
                type="number"
                step="0.0001"
                inputMode="decimal"
                {...register("closing_kg", { required: true })}
              />
            </Field>
          </div>
        </fieldset>

        <SaleSummary
          openingSales={toNumber(values.opening_sales)}
          closingSales={toNumber(values.closing_sales)}
          openingQty={toNumber(values.opening_kg)}
          closingQty={toNumber(values.closing_kg)}
          unitLabel={label}
        />

        <div className="flex justify-end">
          <Button type="submit" size="lg" loading={loading} className="w-full sm:w-auto sm:min-w-40">
            {loading ? "Saving" : "Save sale"}
          </Button>
        </div>
      </form>

      <PriceOverrideDialog
        open={overrideDialog.open}
        onOpenChange={(open) => {
          if (!open && !overrideLoading) {
            setOverrideDialog({ open: false, payload: null, errors: [] })
          }
        }}
        errors={overrideDialog.errors}
        locationId={list[0]?.location_id}
        onConfirm={handleOverrideConfirm}
        loading={overrideLoading}
      />
    </div>
  )
}

export default AddSales
