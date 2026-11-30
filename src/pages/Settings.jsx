import SettingsPanel from "@/components/settings/SettingsPanel"
import PageHeader from "@/components/patterns/PageHeader"
import { InlineAlert } from "@/components/patterns/States"
import { Badge } from "@/components/ui/badge"
import usePermissions from "@/hooks/usePermissions"
import useUnit from "@/hooks/useUnit"
import { CAPABILITIES } from "@/lib/permissions"
import { Lock, Settings2, } from "lucide-react"
import { useMemo } from "react"
import { useLoaderData, } from "react-router-dom"

const Settings = () => {
  const { settings } = useLoaderData()
  const { label } = useUnit()
  const { can } = usePermissions()
  const canUpdate = can(CAPABILITIES.SETTINGS_UPDATE)


  const list = useMemo(
    () => (settings?.success && Array.isArray(settings.data) ? settings.data : []),
    [settings],
  )

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Settings"
        description="Business preferences, sales rules and inventory defaults. Changes apply as soon as you save."
        meta={
          <>
            <Badge>Unit: {label}</Badge>
            {canUpdate ? (
              <Badge tone="success">
                <Settings2 aria-hidden />
                You can edit
              </Badge>
            ) : (
              <Badge>
                <Lock aria-hidden />
                View only
              </Badge>
            )}
          </>
        }
      />

      {!settings?.success ? (
        <InlineAlert tone="danger">{settings?.error ?? "Could not load settings."}</InlineAlert>
      ) : (
        <SettingsPanel data={list} />
      )}
    </div>
  )
}

export default Settings
