import { useState } from "react"
import { useForm } from "react-hook-form"
import { useSelector } from "react-redux"
import { useLocation, useNavigate } from "react-router-dom"
import { CircleCheck, Plus } from "lucide-react"

import { InlineAlert } from "@/components/patterns/States"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import axios from "@/lib/axios"

/** Create a location and assign its manager. Request and payload are unchanged. */
const Addlocation = ({ business_id, users }) => {
  const token = useSelector((state) => state.authentication.token)
  const navigate = useNavigate()
  const location = useLocation()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm()

  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(null)
  const [error, setError] = useState(null)

  const onOpenChange = (next) => {
    setOpen(next)
    if (!next) {
      setSuccess(null)
      setError(null)
      reset()
    }
  }

  const onSubmit = async (data) => {
    data.business_id = business_id
    setLoading(true)
    setError(null)
    axios
      .post("api/business/add_location", data, { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => {
        setLoading(false)
        if (response.status) {
          setSuccess("Location added.")
          reset()
          navigate(location.pathname + location.search, { replace: true })
        } else {
          setError("The location could not be added. Try again.")
        }
      })
      .catch((err) => {
        setLoading(false)
        setError(err.response?.data?.errors?.[0] ?? "The location could not be added. Try again.")
      })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden />
          Add location
        </Button>
      </DialogTrigger>
      <DialogContent variant="panel">
        <DialogHeader>
          <DialogTitle>Add location</DialogTitle>
          <DialogDescription>Create a new site and choose who manages it.</DialogDescription>
        </DialogHeader>

        {success ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <CircleCheck className="h-10 w-10 text-success" aria-hidden />
            <p className="text-sm font-medium text-foreground" role="status">
              {success}
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setSuccess(null)}>
                Add another
              </Button>
              <Button onClick={() => onOpenChange(false)}>Done</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
            {error ? <InlineAlert tone="danger">{error}</InlineAlert> : null}
            <Field label="Location name" required error={errors.name ? "Enter a name for this location." : undefined}>
              <Input {...register("name", { required: true })} type="text" autoComplete="off" />
            </Field>
            <Field label="Address" required error={errors.address ? "Enter the location's address." : undefined}>
              <Textarea {...register("address", { required: true })} rows={3} />
            </Field>
            <Field label="Manager" required error={errors.user_id ? "Choose a manager." : undefined}>
              <NativeSelect {...register("user_id", { required: true })}>
                {users?.map((user) => (
                  <option value={user.user.id} key={user.user.id}>
                    {user.user.name} ({user.user.email})
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <DialogFooter className="mt-auto gap-2">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={loading}>
                Add location
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default Addlocation
