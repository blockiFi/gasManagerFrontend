import UpdateSetting from "@/components/settings/UpdateSettings"
import { Input } from "@/components/ui/input"
import {
  SETTING_CATEGORIES,
  SETTING_META,
  settingCategory,
  settingDescription,
  settingLabel,
} from "@/lib/settingMeta"
import { Search, Settings2 } from "lucide-react"
import { useMemo, useState } from "react"

function SettingCard({ setting }) {
  const meta = SETTING_META[setting.name] ?? {
    icon: Settings2,
    iconBg: "bg-slate-100",
    iconColor: "text-slate-600",
  }
  const Icon = meta.icon

  return (
    <article className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-1 gap-4">
        <span
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${meta.iconBg} ${meta.iconColor}`}
        >
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-slate-900">{settingLabel(setting.name)}</h3>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">
              {setting.type}
            </span>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-slate-500">
            {settingDescription(setting.name)}
          </p>
        </div>
      </div>
      <div className="shrink-0 sm:pl-4">
        <UpdateSetting setting={setting} />
      </div>
    </article>
  )
}

// eslint-disable-next-line react/prop-types
export default function SettingsPanel({ data = [] }) {
  const [query, setQuery] = useState("")

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return data
    return data.filter((s) => {
      const label = settingLabel(s.name).toLowerCase()
      const desc = settingDescription(s.name).toLowerCase()
      return label.includes(q) || desc.includes(q) || String(s.name).toLowerCase().includes(q)
    })
  }, [data, query])

  const grouped = useMemo(() => {
    const buckets = {}
    for (const setting of filtered) {
      const cat = settingCategory(setting.name)
      if (!buckets[cat]) buckets[cat] = []
      buckets[cat].push(setting)
    }
    return Object.entries(buckets).sort(
      ([a], [b]) =>
        (SETTING_CATEGORIES[a]?.order ?? 99) - (SETTING_CATEGORIES[b]?.order ?? 99),
    )
  }, [filtered])

  if (!data.length) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-16 text-center">
        <Settings2 className="h-10 w-10 text-slate-300" aria-hidden />
        <h2 className="mt-4 text-lg font-semibold text-slate-900">No settings available</h2>
        <p className="mt-2 max-w-sm text-sm text-slate-500">
          Configuration options will appear here once they are defined for your business.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="relative max-w-md">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden
        />
        <Input
          placeholder="Search settings…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-11 border-slate-200 bg-white pl-9 text-sm shadow-sm placeholder:text-slate-400"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500">
          No settings match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        grouped.map(([categoryId, settings]) => (
          <section key={categoryId} className="space-y-3">
            <div className="flex items-center gap-3 px-1">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                {SETTING_CATEGORIES[categoryId]?.label ?? categoryId}
              </h2>
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-xs font-medium tabular-nums text-slate-400">
                {settings.length}
              </span>
            </div>
            <div className="grid gap-3">
              {settings.map((setting) => (
                <SettingCard key={setting.name} setting={setting} />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  )
}
