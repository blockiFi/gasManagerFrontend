import { isRouteErrorResponse, Link, useNavigate, useRouteError } from "react-router-dom"

import { ErrorState } from "@/components/patterns/States"
import { Button } from "@/components/ui/button"

/**
 * Shown when a page or its data fails to load, instead of the framework's
 * raw error screen. Keeps the user inside the app with a way forward.
 */
export default function RouteError({ fullScreen = false }) {
  const error = useRouteError()
  const navigate = useNavigate()

  const notFound = isRouteErrorResponse(error) && error.status === 404
  const title = notFound ? "Page not found" : "This page didn't load"
  const description = notFound
    ? "The address may be wrong, or the page may have moved."
    : "Something went wrong while loading. Your data is safe. Try again, and if it keeps happening, check your connection."

  if (import.meta.env.DEV && error) {
    console.error(error)
  }

  return (
    <div className={fullScreen ? "grid min-h-screen place-items-center bg-background p-6" : "py-6"}>
      <ErrorState
        title={title}
        description={description}
        onRetry={notFound ? undefined : () => navigate(0)}
        className="w-full max-w-xl"
      >
        <Button asChild variant={notFound ? "default" : "ghost"}>
          <Link to="/dashboard">Go to overview</Link>
        </Button>
      </ErrorState>
    </div>
  )
}
