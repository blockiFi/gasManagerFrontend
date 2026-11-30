import { useSelector } from "react-redux"
import { Link } from "react-router-dom"
import { Clock, UserCog } from "lucide-react"

function Banner({ tone, icon: Icon, children }) {
  const tones = {
    warning: "border-warning/25 bg-warning-soft",
    info: "border-info/25 bg-info-soft",
  }
  const iconTones = { warning: "text-warning", info: "text-info" }
  return (
    <div
      role="status"
      className={`flex items-center justify-center gap-2 border-b px-4 py-2 text-center text-sm text-foreground ${tones[tone]}`}
    >
      <Icon className={`h-4 w-4 shrink-0 ${iconTones[tone]}`} aria-hidden />
      <p>{children}</p>
    </div>
  )
}

/** One slot for system notices: admin impersonation and free trial. */
export default function Banners() {
  const subscription = useSelector((state) => state.authentication.subscription)
  const impersonating = sessionStorage.getItem("impersonation") === "1"

  return (
    <>
      {impersonating ? (
        <Banner tone="info" icon={UserCog}>
          You are viewing this account via admin impersonation. Actions are performed as the tenant user.
        </Banner>
      ) : null}
      {subscription?.on_trial ? (
        <Banner tone="warning" icon={Clock}>
          Free trial: {subscription.trial_days_left} day(s) remaining.{" "}
          <Link to="/dashboard/subscribe" className="font-semibold underline underline-offset-2">
            View plans
          </Link>
        </Banner>
      ) : null}
    </>
  )
}
