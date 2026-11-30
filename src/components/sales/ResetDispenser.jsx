import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "../ui/button"
import { Loader2, RotateCcw } from "lucide-react"
import { useState } from "react"
import axios from "@/lib/axios"
import { useSelector } from "react-redux"
import { useLocation, useNavigate } from "react-router-dom"
import { toast } from "react-toastify"

export default function ResetDispenser({ dispenser }) {
  const token = useSelector((state) => state.authentication.token)
  const navigate = useNavigate()
  const location = useLocation()

  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const reset = async () => {
    setError(null)
    setLoading(true)
    try {
      const response = await axios.post(
        "/api/business/dispenser/reset",
        {
          business_id: dispenser.business_id,
          location_id: dispenser.location_id,
          dispenser_id: dispenser.id,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      )

      if (response.status === 200) {
        toast.success(
          response.data?.message ?? "Dispenser meter reset. Enter fresh opening readings on the next sale."
        )
        setOpen(false)
        navigate(location.pathname + location.search, { replace: true })
        return
      }

      setError("Could not reset dispenser.")
    } catch (e) {
      const msg =
        e?.response?.data?.errors?.[0] ||
        e?.response?.data?.error ||
        "Could not reset dispenser."
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="w-full gap-2 text-sm">
          <RotateCcw className="h-4 w-4" aria-hidden />
          Reset meter
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reset dispenser meter</DialogTitle>
          <DialogDescription>
            This breaks the meter-reading chain for {dispenser.name ?? "this dispenser"}. The next
            sale will require fresh opening and closing readings (you can enter 0). Existing sales
            history and tank level are not changed.
          </DialogDescription>
        </DialogHeader>

        {error && <p className="text-xs text-red-500">{error}</p>}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={reset} disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Confirm reset
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
