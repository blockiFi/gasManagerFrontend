import { useState } from "react"
import { useSelector } from "react-redux"
import { useLocation, useNavigate } from "react-router-dom"
import { CircleCheck } from "lucide-react"

import { Button } from "@/components/ui/button"
import axios from "@/lib/axios"
import Dialog from "./Dialog"

/** Confirm that payment for a sale was received. Request and payload are unchanged. */
const ConfirmPayment = ({ salesID, businessID, locationID }) => {
  const navigate = useNavigate()
  const location = useLocation()
  const token = useSelector((state) => state.authentication.token)
  const [loading, setLoading] = useState(false)
  const [openDialog, setOpenDialog] = useState(false)
  const [error, setError] = useState([])

  const fail = (messages) => {
    setLoading(false)
    setError(Array.isArray(messages) && messages.length ? messages : ["The payment could not be confirmed. Try again."])
    setOpenDialog(true)
  }

  const confirm = () => {
    const body = {
      sales_id: salesID,
      business_id: businessID,
      location_id: locationID,
    }
    setLoading(true)
    axios
      .post("/api/business/sales/confirm_sales", body, {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${token}`,
        },
      })
      .then((response) => {
        if (response.status == 200) {
          navigate(location.pathname + location.search, { replace: true })
        } else {
          fail(response.data?.errors)
        }
      })
      .catch((err) => fail(err.response?.data?.errors))
  }

  return (
    <>
      <Dialog
        open={openDialog}
        data={error}
        title="Payment not confirmed"
        closeText="OK"
        closeDialog={() => setOpenDialog(false)}
      />
      <Button size="sm" variant="soft" onClick={confirm} loading={loading}>
        {loading ? null : <CircleCheck aria-hidden />}
        Confirm payment
      </Button>
    </>
  )
}

export default ConfirmPayment
