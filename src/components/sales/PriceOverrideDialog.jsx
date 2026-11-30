import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import usePermissions from "@/hooks/usePermissions"
import { CAPABILITIES } from "@/lib/permissions"
import { AlertTriangle, Loader2 } from "lucide-react"

export function isPriceThresholdError(result) {
  return result?.errorType === "price_threshold"
}

export default function PriceOverrideDialog({
  open,
  onOpenChange,
  errors = [],
  locationId,
  onConfirm,
  loading = false,
}) {
  const { canForLocation } = usePermissions()
  const canOverride = canForLocation(CAPABILITIES.SALES_OVERRIDE_PRICE, locationId)

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-md border-amber-200">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-amber-900">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" aria-hidden />
            Price difference warning
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-3 text-left text-sm text-slate-700">
              <p>
                The average unit price for this sale differs from the current list price by more
                than your allowed threshold.
              </p>
              {errors.length > 0 ? (
                <ul className="list-inside list-disc space-y-1 rounded-lg border border-amber-100 bg-amber-50/80 px-3 py-2 text-xs text-amber-950">
                  {errors.map((msg) => (
                    <li key={msg}>{msg}</li>
                  ))}
                </ul>
              ) : null}
              {canOverride ? (
                <p className="text-xs text-slate-500">
                  You can save this sale anyway. It will be flagged as a price override for audit.
                </p>
              ) : (
                <p className="rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  You do not have permission to override the price check. Ask a location manager
                  or administrator to save this sale, or adjust the readings.
                </p>
              )}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          {canOverride ? (
            <Button
              type="button"
              className="bg-amber-600 hover:bg-amber-700"
              disabled={loading}
              onClick={onConfirm}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                  Saving…
                </>
              ) : (
                "Save anyway"
              )}
            </Button>
          ) : null}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
