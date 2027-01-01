import { useState } from "react"
import { Droplets, Fuel, MapPin, Moon, Plus, Sun, TrendingUp, Wallet } from "lucide-react"

import LevelBar from "@/components/patterns/LevelBar"
import PageHeader from "@/components/patterns/PageHeader"
import Section from "@/components/patterns/Section"
import StatCard from "@/components/patterns/StatCard"
import {
  EmptyState,
  ErrorState,
  InlineAlert,
  LockedByPlan,
  PermissionDenied,
  TableSkeleton,
} from "@/components/patterns/States"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
import { AffixInput, Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatMoney, formatQuantity } from "@/lib/format"

const swatches = [
  ["background", "bg-background"],
  ["surface", "bg-surface"],
  ["surface-muted", "bg-surface-muted"],
  ["border-strong", "bg-border-strong"],
  ["foreground", "bg-foreground"],
  ["brand", "bg-brand"],
  ["brand-soft", "bg-brand-soft"],
  ["success", "bg-success"],
  ["warning-solid", "bg-warning-solid"],
  ["danger", "bg-danger"],
  ["info", "bg-info"],
  ["meter", "bg-meter"],
]

/** Internal reference page for the design system. Only routed in development. */
export default function DevUi() {
  // ?theme=dark lets the page be captured in dark mode without touching saved preferences.
  const [dark, setDark] = useState(() => {
    const forced = new URLSearchParams(window.location.search).get("theme")
    if (forced) document.documentElement.classList.toggle("dark", forced === "dark")
    return document.documentElement.classList.contains("dark")
  })
  const toggleTheme = () => {
    document.documentElement.classList.toggle("dark")
    setDark((d) => !d)
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-8 md:px-8">
      <PageHeader
        title="Pump Master design system"
        description="Tokens and shared components. Every page is built from what is on this page."
        actions={
          <Button variant="secondary" onClick={toggleTheme}>
            {dark ? <Sun aria-hidden /> : <Moon aria-hidden />}
            {dark ? "Light" : "Dark"}
          </Button>
        }
        meta={
          <>
            <Badge tone="brand">Forecourt</Badge>
            <Badge>Geist + Geist Mono</Badge>
          </>
        }
      />

      <Section title="Colour" description="Semantic tokens. Status colours carry meaning only.">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
          {swatches.map(([name, cls]) => (
            <div key={name}>
              <div className={`h-14 rounded-lg border border-border ${cls}`} />
              <p className="mt-1 text-xs text-muted-foreground">{name}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Type">
        <div className="space-y-2">
          <p className="text-2xl font-semibold tracking-tight">Page title, 24</p>
          <p className="text-xl font-semibold tracking-tight">Section title, 20</p>
          <p className="text-base font-semibold">Card title, 16</p>
          <p className="text-sm">Body, 14. Live tank levels, sales and supplies across every station.</p>
          <p className="text-xs text-muted-foreground">Caption, 12. The smallest size in the product.</p>
          <p className="num font-mono text-2xl font-semibold">{formatMoney(136958882.93)}</p>
        </div>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button>
            <Plus aria-hidden />
            Record sale
          </Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="soft">Soft</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Reverse sale</Button>
          <Button variant="destructive-outline">Delete role</Button>
          <Button loading>Saving</Button>
          <Button disabled>Disabled</Button>
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
        </div>
      </Section>

      <Section title="Badges">
        <div className="flex flex-wrap gap-2">
          <Badge dot tone="success">Confirmed</Badge>
          <Badge dot tone="warning">Pending</Badge>
          <Badge dot tone="danger">Low tank</Badge>
          <Badge dot tone="info">Confirming</Badge>
          <Badge dot tone="brand">Open</Badge>
          <Badge dot>Closed</Badge>
        </div>
      </Section>

      <Section title="Stat cards">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Sales this month"
            value={formatMoney(4213010.7)}
            icon={TrendingUp}
            tone="success"
            trend={{ value: "12.4%", direction: "up" }}
            hint="vs last month"
          />
          <StatCard label="Profit this month" value={formatMoney(612400)} icon={Wallet} tone="brand" hint="After supply cost" />
          <StatCard label="Active pumps" value="12" icon={Fuel} hint="Across 2 locations" />
          <StatCard label="Stock on hand" value={formatQuantity(2140, "kg")} icon={Droplets} tone="warning" hint="36% of capacity">
            <LevelBar percent={36} className="mt-3" />
          </StatCard>
        </div>
      </Section>

      <Section title="Tank levels">
        <div className="grid max-w-md gap-3">
          <LevelBar percent={82} showValue label="Tank A" />
          <LevelBar percent={41} showValue label="Tank B" />
          <LevelBar percent={12} showValue label="Tank C" />
        </div>
      </Section>

      <Section title="Forms" card>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Location name" required hint="Shown on reports and receipts.">
            <Input placeholder="Sauka station" />
          </Field>
          <Field label="Closing reading" error="Closing must be higher than opening.">
            <AffixInput suffix="kg" defaultValue="1204.5" inputMode="decimal" />
          </Field>
          <Field label="Price per kg">
            <AffixInput prefix="₦" defaultValue="1,250" inputMode="decimal" />
          </Field>
          <Field label="Pump">
            <Select defaultValue="p1">
              <SelectTrigger aria-label="Pump">
                <SelectValue placeholder="Choose a pump" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="p1">Pump 1</SelectItem>
                <SelectItem value="p2">Pump 2</SelectItem>
                <SelectItem value="p3">Pump 3</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Manager (native select, for forms using register)">
            <NativeSelect defaultValue="">
              <option value="" disabled>
                Choose a manager
              </option>
              <option>Ada Obi</option>
              <option>Musa Bello</option>
            </NativeSelect>
          </Field>
          <div className="flex items-center gap-6 pt-6">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox defaultChecked /> Remember me
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Switch defaultChecked /> Active
            </label>
          </div>
        </div>
      </Section>

      <Section title="Tabs and table" card flush>
        <Tabs defaultValue="all" className="p-5">
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="loading">Loading</TabsTrigger>
          </TabsList>
          <TabsContent value="all" className="mt-4">
            <div className="overflow-hidden rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Pump</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[
                    ["30 Nov 2026", "Pump 1", 320.5, 400625, "success", "Confirmed"],
                    ["30 Nov 2026", "Pump 2", 210, 262500, "warning", "Pending"],
                    ["29 Nov 2026", "Pump 1", 298.2, 372750, "info", "Confirming"],
                  ].map(([date, pump, qty, amount, tone, status]) => (
                    <TableRow key={`${date}-${pump}`}>
                      <TableCell>{date}</TableCell>
                      <TableCell className="font-medium">{pump}</TableCell>
                      <TableCell className="num text-right">{formatQuantity(qty, "kg")}</TableCell>
                      <TableCell className="num text-right font-medium">{formatMoney(amount)}</TableCell>
                      <TableCell>
                        <Badge dot tone={tone}>
                          {status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
          <TabsContent value="pending" className="mt-4">
            <EmptyState
              icon={MapPin}
              title="No pending supplies"
              description="Supplies waiting for confirmation will appear here."
            >
              <Button>
                <Plus aria-hidden />
                Add supply
              </Button>
            </EmptyState>
          </TabsContent>
          <TabsContent value="loading" className="mt-4">
            <TableSkeleton rows={4} />
          </TabsContent>
        </Tabs>
      </Section>

      <Section title="Side panel" description="Create, edit and inspect in a panel. Centred dialogs are for short confirmations.">
        <Dialog defaultOpen={new URLSearchParams(window.location.search).get("panel") === "1"}>
          <DialogTrigger asChild>
            <Button variant="secondary">Open panel</Button>
          </DialogTrigger>
          <DialogContent variant="panel">
            <DialogHeader>
              <DialogTitle>Set selling price</DialogTitle>
              <DialogDescription>The new price applies to sales recorded from now on.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4">
              <Field label="Location">
                <NativeSelect defaultValue="Sauka">
                  <option>Sauka</option>
                  <option>Sabo Iddo</option>
                </NativeSelect>
              </Field>
              <Field label="Price per kg" hint="Current price ₦1,250.">
                <AffixInput prefix="₦" defaultValue="1300" inputMode="decimal" />
              </Field>
            </div>
            <DialogFooter className="mt-auto gap-2">
              <Button variant="ghost">Cancel</Button>
              <Button>Save price</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </Section>

      <Section title="States">
        <div className="grid gap-4 md:grid-cols-2">
          <ErrorState onRetry={() => {}} />
          <PermissionDenied />
          <LockedByPlan>
            <Button>View plans</Button>
          </LockedByPlan>
          <div className="space-y-3">
            <InlineAlert tone="danger">Could not load sales data.</InlineAlert>
            <InlineAlert tone="warning">Free trial: 5 days remaining.</InlineAlert>
            <InlineAlert tone="info">You are viewing this business as an admin.</InlineAlert>
            <InlineAlert tone="success">Supply confirmed.</InlineAlert>
          </div>
        </div>
      </Section>
    </div>
  )
}
