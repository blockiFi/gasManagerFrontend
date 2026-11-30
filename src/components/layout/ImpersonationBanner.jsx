export default function ImpersonationBanner() {
  if (sessionStorage.getItem("impersonation") !== "1") {
    return null
  }

  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-sm text-amber-900">
      You are viewing this account via admin impersonation. Actions are performed as the tenant user.
    </div>
  )
}
