import { useId, useMemo, useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "react-toastify"
import "react-toastify/dist/ReactToastify.css"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Eye, EyeOff, Lock, Mail } from "lucide-react"
import BrandLogo from "@/components/brand/BrandLogo"
import { UserLogin, storeToken } from "@/lib/request"
import { useNavigate } from "react-router-dom"


const Login = () => {
  const navigate = useNavigate()
  const emailId = useId()
  const passwordId = useId()

  const [viewPassword, setViewPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      email: "",
      password: "",
      remember: true,
    },
    mode: "onSubmit",
  })

  const disabled = loading || isSubmitting

  const greeting = useMemo(() => {
    const hour = new Date().getHours()
    if (hour < 12) return "Good morning"
    if (hour < 18) return "Good afternoon"
    return "Good evening"
  }, [])

  const onSubmit = async (data) => {
    setLoading(true)
    const authentication = await UserLogin(data.email, data.password)

    if (authentication.success) {
      toast.success("Login successful.")
      const token = authentication.data?.token
      if (!token) {
        setLoading(false)
        setError("email", { type: "custom", message: "Login token missing. Please try again." })
        return
      }
      storeToken(token)
      setLoading(false)
      navigate("/dashboard")
      return
    }

    setLoading(false)
    const errs = authentication.error || ["Login failed."]
    errs.forEach((e) => toast.error(e))
    setError("email", { type: "custom", message: "Check your email and password." })
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* Brand panel: always dark, like the pump readouts. */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-meter p-10 text-white lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              "radial-gradient(60% 50% at 20% 0%, hsl(var(--brand) / 0.55), transparent 70%), radial-gradient(50% 40% at 100% 100%, hsl(var(--brand) / 0.3), transparent 70%)",
          }}
          aria-hidden
        />
        <BrandLogo size="md" dark className="relative" />
        <div className="relative">
          <p className="max-w-md text-3xl font-semibold leading-tight tracking-tight">
            Every station, every tank, every sale. One clear picture.
          </p>
          <dl className="mt-10 grid max-w-md grid-cols-2 gap-px overflow-hidden rounded-lg bg-white/10 font-mono">
            <div className="bg-meter/80 p-4">
              <dt className="font-sans text-xs text-white/60">Tank level</dt>
              <dd className="num mt-1 text-2xl text-meter-foreground">72.4%</dd>
            </div>
            <div className="bg-meter/80 p-4">
              <dt className="font-sans text-xs text-white/60">Sold today</dt>
              <dd className="num mt-1 text-2xl text-meter-foreground">1,284.50</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-white/50">Illustrative figures</p>
        </div>
        <p className="relative text-xs text-white/50">Retail gas operations</p>
      </aside>

      <main className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <BrandLogo size="md" />
          </div>
          <p className="text-sm text-muted-foreground">{greeting}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">Sign in to Pump Master</h1>

          <form className="mt-8 grid gap-5" onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className="grid gap-1.5">
              <Label htmlFor={emailId}>Email address</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" aria-hidden />
                <Input
                  id={emailId}
                  type="email"
                  placeholder="you@company.com"
                  autoComplete="email"
                  className="h-11 pl-9"
                  {...register("email", { required: "Enter your email address." })}
                  aria-invalid={errors.email ? "true" : "false"}
                  aria-describedby={errors.email ? `${emailId}-error` : undefined}
                />
              </div>
              {errors.email ? (
                <p id={`${emailId}-error`} role="alert" className="text-xs font-medium text-danger">
                  {errors.email.message}
                </p>
              ) : null}
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor={passwordId}>Password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" aria-hidden />
                <Input
                  id={passwordId}
                  type={viewPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="h-11 pl-9 pr-11"
                  {...register("password", { required: "Enter your password." })}
                  aria-invalid={errors.password ? "true" : "false"}
                  aria-describedby={errors.password ? `${passwordId}-error` : undefined}
                />
                <button
                  type="button"
                  onClick={() => setViewPassword((v) => !v)}
                  className="absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                  aria-label={viewPassword ? "Hide password" : "Show password"}
                  aria-pressed={viewPassword}
                >
                  {viewPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                </button>
              </div>
              {errors.password ? (
                <p id={`${passwordId}-error`} role="alert" className="text-xs font-medium text-danger">
                  {errors.password.message}
                </p>
              ) : null}
            </div>

            <label className="flex items-center gap-2 text-sm text-foreground">
              <Checkbox {...register("remember")} defaultChecked />
              Remember me
            </label>

            <Button type="submit" size="lg" loading={disabled} className="w-full">
              {disabled ? "Signing in" : "Sign in"}
            </Button>
          </form>

          <p className="mt-6 text-sm text-muted-foreground">
            Forgot your password? Ask your business owner to reset it from the Team page.
          </p>
        </div>
      </main>
    </div>
  )
}

export default Login
