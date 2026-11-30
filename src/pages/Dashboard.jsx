import { Suspense, useEffect, useState } from "react"
import { Outlet, useLocation, useSearchParams } from "react-router-dom"
import { toast } from "react-toastify"

import { PageSkeleton } from "@/components/patterns/States"
import Banners from "@/components/shell/Banners"
import CommandPalette from "@/components/shell/CommandPalette"
import MobileNav from "@/components/shell/MobileNav"
import { ShellDataProvider } from "@/components/shell/ShellData"
import Sidebar from "@/components/shell/Sidebar"
import TopBar from "@/components/shell/TopBar"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

const COLLAPSE_KEY = "pm-sidebar-collapsed"

const readCollapsed = () => {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === "1"
  } catch {
    return false
  }
}

/** Signed-in application shell: sidebar, top bar, banners and the routed page. */
const Dashboard = () => {
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()
  const { pathname } = useLocation()

  useEffect(() => {
    if (searchParams.get("denied") === "1") {
      toast.warn("You don't have permission to access that page.")
      const next = new URLSearchParams(searchParams)
      next.delete("denied")
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  // Close the mobile menu after navigating.
  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  const toggleCollapsed = () => {
    setCollapsed((current) => {
      const next = !current
      try {
        localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0")
      } catch {
        // Preference just won't persist.
      }
      return next
    })
  }

  return (
    <ShellDataProvider>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-brand focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-brand-foreground"
      >
        Skip to content
      </a>

      <div className="flex min-h-screen min-w-0 bg-background">
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-40 hidden border-r border-border bg-surface transition-[width] duration-200 lg:block",
            collapsed ? "w-14" : "w-60"
          )}
        >
          <Sidebar collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
        </aside>

        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetContent side="left" className="w-72 max-w-[85vw] gap-0 p-0 sm:max-w-xs">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <SheetDescription className="sr-only">Main navigation</SheetDescription>
            <Sidebar onNavigate={() => setMenuOpen(false)} />
          </SheetContent>
        </Sheet>

        <div
          className={cn(
            "flex min-h-screen min-w-0 flex-1 flex-col transition-[margin] duration-200",
            collapsed ? "lg:ml-14" : "lg:ml-60"
          )}
        >
          <TopBar onOpenMenu={() => setMenuOpen(true)} onOpenSearch={() => setSearchOpen(true)} />
          <Banners />
          <main
            id="main"
            tabIndex={-1}
            className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-24 pt-5 outline-none sm:px-6 lg:px-8 lg:pb-10 lg:pt-6"
          >
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </main>
        </div>

        <MobileNav onOpenMenu={() => setMenuOpen(true)} />
      </div>

      <CommandPalette open={searchOpen} onOpenChange={setSearchOpen} />
    </ShellDataProvider>
  )
}

export default Dashboard
