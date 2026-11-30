import { useEffect } from "react"
import { toast } from "react-toastify"

function readImpersonationToken() {
  const hash = window.location.hash.replace(/^#/, "")
  const hashParams = new URLSearchParams(hash)
  const fromHash = hashParams.get("token")
  if (fromHash) return fromHash

  return new URLSearchParams(window.location.search).get("token")
}

export default function ImpersonatePage() {
  useEffect(() => {
    const token = readImpersonationToken()
    if (!token) {
      toast.error("Missing impersonation token")
      window.location.replace("/login")
      return
    }

    sessionStorage.setItem("impersonation", "1")
    localStorage.setItem("authToken", token)
    toast.info("Signing in via admin impersonation…")
    window.location.replace("/dashboard")
  }, [])

  return (
    <div className="flex min-h-screen items-center justify-center text-slate-600">
      Completing impersonation sign-in…
    </div>
  )
}
