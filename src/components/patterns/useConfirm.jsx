import { useCallback, useRef, useState } from "react"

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

/**
 * Designed replacement for window.confirm.
 *
 *   const [confirm, confirmDialog] = useConfirm()
 *   if (!(await confirm({ title: "Delete role?", description: "…", confirmLabel: "Delete", destructive: true }))) return
 *   …
 *   return <>{confirmDialog}…</>
 */
export default function useConfirm() {
  const [options, setOptions] = useState(null)
  const resolver = useRef(null)

  const confirm = useCallback(
    (opts) =>
      new Promise((resolve) => {
        resolver.current = resolve
        setOptions(opts)
      }),
    []
  )

  const settle = (value) => {
    resolver.current?.(value)
    resolver.current = null
    setOptions(null)
  }

  const dialog = (
    <AlertDialog open={options !== null} onOpenChange={(open) => (!open ? settle(false) : null)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{options?.title}</AlertDialogTitle>
          {options?.description ? (
            <AlertDialogDescription>{options.description}</AlertDialogDescription>
          ) : null}
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel asChild>
            <Button variant="ghost">{options?.cancelLabel ?? "Cancel"}</Button>
          </AlertDialogCancel>
          <Button variant={options?.destructive ? "destructive" : "default"} onClick={() => settle(true)}>
            {options?.confirmLabel ?? "Confirm"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )

  return [confirm, dialog]
}
