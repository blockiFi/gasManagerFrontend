import { useEffect } from "react"
import { Command } from "cmdk"
import { useNavigate } from "react-router-dom"
import { Lock, LogOut, MapPin, Moon, Search, Sun } from "lucide-react"

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import usePermissions from "@/hooks/usePermissions"
import { signOut, visibleNavGroups } from "@/lib/navigation"
import { getTheme, toggleTheme } from "@/lib/theme"
import { useShellData } from "./ShellData"

const itemClass =
  "flex min-h-10 cursor-pointer select-none items-center gap-3 rounded-md px-3 text-sm text-foreground data-[selected=true]:bg-surface-muted"
const groupClass =
  "px-1 py-1 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-subtle"

/**
 * Search and jump: locations, pages and a few account actions.
 * Opens with Ctrl/Cmd+K or from the header search field.
 */
export default function CommandPalette({ open, onOpenChange }) {
  const navigate = useNavigate()
  const { can } = usePermissions()
  const { locations } = useShellData()
  const groups = visibleNavGroups(can)

  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        onOpenChange(!open)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onOpenChange])

  const go = (to) => {
    onOpenChange(false)
    navigate(to)
  }

  const dark = getTheme() === "dark"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[12%] max-w-xl translate-y-0 gap-0 overflow-hidden p-0 data-[state=closed]:slide-out-to-top-[10%] data-[state=open]:slide-in-from-top-[10%] [&>button]:hidden">
        <DialogTitle className="sr-only">Search</DialogTitle>
        <DialogDescription className="sr-only">
          Search locations and pages. Use the arrow keys to move and Enter to open.
        </DialogDescription>
        <Command label="Search" loop>
          <div className="flex items-center gap-3 border-b border-border px-4">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            <Command.Input
              autoFocus
              placeholder="Search locations and pages…"
              className="h-12 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-subtle"
            />
            <kbd className="hidden rounded border border-border px-1.5 py-0.5 text-xs text-muted-foreground sm:block">
              Esc
            </kbd>
          </div>
          <Command.List className="max-h-[min(60vh,420px)] overflow-y-auto py-1">
            <Command.Empty className="px-4 py-8 text-center text-sm text-muted-foreground">
              Nothing matches that search.
            </Command.Empty>

            {locations.length > 0 ? (
              <Command.Group heading="Locations" className={groupClass}>
                {locations.map((loc) => {
                  const locked = loc.locked === true
                  return (
                    <Command.Item
                      key={`loc-${loc.id}`}
                      value={`location ${loc.name} ${loc.address ?? ""}`}
                      onSelect={() => go(locked ? "/dashboard/subscribe" : `/dashboard/location/${loc.id}`)}
                      className={itemClass}
                    >
                      {locked ? (
                        <Lock className="h-4 w-4 text-muted-foreground" aria-hidden />
                      ) : (
                        <MapPin className="h-4 w-4 text-muted-foreground" aria-hidden />
                      )}
                      <span className="min-w-0 flex-1 truncate">{loc.name}</span>
                      {locked ? <span className="text-xs text-muted-foreground">Locked</span> : null}
                    </Command.Item>
                  )
                })}
              </Command.Group>
            ) : null}

            {groups.map((group) => (
              <Command.Group key={group.id} heading={group.label} className={groupClass}>
                {group.items.map((item) => {
                  const Icon = item.icon
                  return (
                    <Command.Item
                      key={item.id}
                      value={`${group.label} ${item.label}`}
                      onSelect={() => go(item.to)}
                      className={itemClass}
                    >
                      <Icon className="h-4 w-4 text-muted-foreground" aria-hidden />
                      {item.label}
                    </Command.Item>
                  )
                })}
              </Command.Group>
            ))}

            <Command.Group heading="Account" className={groupClass}>
              <Command.Item
                value="theme dark light appearance"
                onSelect={() => {
                  toggleTheme()
                  onOpenChange(false)
                }}
                className={itemClass}
              >
                {dark ? (
                  <Sun className="h-4 w-4 text-muted-foreground" aria-hidden />
                ) : (
                  <Moon className="h-4 w-4 text-muted-foreground" aria-hidden />
                )}
                Switch to {dark ? "light" : "dark"} theme
              </Command.Item>
              <Command.Item value="sign out log out" onSelect={signOut} className={itemClass}>
                <LogOut className="h-4 w-4 text-muted-foreground" aria-hidden />
                Sign out
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
