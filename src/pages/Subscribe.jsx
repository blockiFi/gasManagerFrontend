import { useEffect, useState } from "react"
import PageHeader from "@/components/patterns/PageHeader"
import { InlineAlert } from "@/components/patterns/States"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { useDispatch, useSelector } from "react-redux"
import { useNavigate, useSearchParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Check, Loader2 } from "lucide-react"
import {
  initializeSubscriptionPayment,
  verifySubscriptionPayment,
} from "@/lib/request"
import { setSubscription } from "@/store/AuthenticationSlice"
import { formatCurrency } from "@/lib/utils"
import Can from "@/components/Auth/Can"
import { CAPABILITIES } from "@/lib/permissions"

const formatPlanPrice = (amountNgn) => `₦${formatCurrency(amountNgn)}`

export default function Subscribe() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const token = useSelector((state) => state.authentication.token)
  const business = useSelector((state) => state.authentication.business)
  const subscription = useSelector((state) => state.authentication.subscription)

  const [loadingPlan, setLoadingPlan] = useState(null)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [verifying, setVerifying] = useState(false)

  const plans = subscription?.plans ?? []
  const reference = searchParams.get("reference") || searchParams.get("trxref")

  useEffect(() => {
    const verifyPayment = async () => {
      if (!reference || !token || !business?.id) return
      setVerifying(true)
      setError("")
      const res = await verifySubscriptionPayment(token, business.id, reference)
      setVerifying(false)
      if (res.success) {
        dispatch(setSubscription(res.data))
        setSuccess(res.message ?? "Subscription activated successfully.")
        setSearchParams({})
        setTimeout(() => navigate("/dashboard"), 2000)
      } else {
        setError(res.error ?? "Could not verify payment.")
      }
    }
    verifyPayment()
  }, [reference, token, business?.id, dispatch, navigate, setSearchParams])

  const handleSubscribe = async (planKey) => {
    if (!token || !business?.id) return
    setLoadingPlan(planKey)
    setError("")
    const res = await initializeSubscriptionPayment(token, business.id, planKey)
    setLoadingPlan(null)
    if (!res.success) {
      setError(res.error ?? "Could not start payment.")
      return
    }
    if (res.data?.authorization_url) {
      window.location.href = res.data.authorization_url
    }
  }

  const statusLabel = () => {
    if (subscription?.on_trial) {
      return `Free trial — ${subscription.trial_days_left} day(s) left`
    }
    if (subscription?.is_active) {
      return `Active — ${subscription.plan?.name ?? subscription.plan_key} plan`
    }
    return "Subscription required"
  }

  const currentPlanKey = subscription?.plan_key

  const statusTone = subscription?.is_active ? "success" : subscription?.on_trial ? "warning" : "danger"

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        title="Billing"
        description="Choose a plan by how many locations you operate. Plans are billed monthly through Paystack."
        meta={
          <Badge tone={statusTone} dot>
            {statusLabel()}
          </Badge>
        }
      />

      {verifying ? (
        <InlineAlert tone="info">
          <span className="inline-flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Verifying your payment…
          </span>
        </InlineAlert>
      ) : null}
      {success ? <InlineAlert tone="success">{success}</InlineAlert> : null}
      {error ? <InlineAlert tone="danger">{error}</InlineAlert> : null}

      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent = currentPlanKey === plan.key && subscription?.is_active
          return (
            <div
              key={plan.key}
              className={cn(
                "relative flex flex-col rounded-lg border bg-surface p-6",
                isCurrent ? "border-brand ring-1 ring-brand" : "border-border"
              )}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-foreground">{plan.name}</h2>
                {isCurrent ? <Badge tone="brand">Current plan</Badge> : null}
              </div>
              <p className="num text-3xl font-semibold tracking-tight text-foreground">
                {formatPlanPrice(plan.amount_ngn)}
                <span className="text-sm font-normal text-muted-foreground"> / month</span>
              </p>
              <p className="mt-2 text-sm text-muted-foreground">{plan.description}</p>
              <ul className="mt-4 flex-1 space-y-2 text-sm text-foreground">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-success" aria-hidden />
                  {plan.max_locations === null
                    ? "Unlimited locations"
                    : `${plan.max_locations} location${plan.max_locations === 1 ? "" : "s"}`}
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-success" aria-hidden />
                  Sales, supplies and analytics
                </li>
              </ul>
              <Can capability={CAPABILITIES.BILLING_MANAGE}>
                <Button
                  className="mt-6 w-full"
                  variant={isCurrent ? "secondary" : "default"}
                  disabled={(loadingPlan !== null && loadingPlan !== plan.key) || isCurrent}
                  loading={loadingPlan === plan.key}
                  onClick={() => handleSubscribe(plan.key)}
                >
                  {isCurrent ? "Current plan" : subscription?.is_active ? "Upgrade" : "Subscribe"}
                </Button>
              </Can>
            </div>
          )
        })}
      </div>

      {subscription?.has_access && !reference ? (
        <div className="text-center">
          <Button variant="ghost" onClick={() => navigate("/dashboard")}>
            Back to overview
          </Button>
        </div>
      ) : null}
    </div>
  )
}
