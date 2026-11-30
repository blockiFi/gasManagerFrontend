/* eslint-disable react/prop-types */
import Can from "@/components/Auth/Can"
import { Button } from "@/components/ui/button"
import { CAPABILITIES } from "@/lib/permissions"
import { ExternalLink } from "lucide-react"
import { Link } from "react-router-dom"

const OpenLocationLink = ({ locationId, size = "sm", className = "" }) => {
  if (locationId == null || locationId === "") return null

  return (
    <Can capability={CAPABILITIES.VIEW_LOCATION_DETAIL} locationId={locationId}>
      <Button
        variant="outline"
        size={size}
        className={`gap-2 border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 ${className}`}
        asChild
      >
        <Link to={`/dashboard/location/${locationId}`}>
          <ExternalLink className="h-4 w-4 shrink-0" aria-hidden />
          Open location
        </Link>
      </Button>
    </Can>
  )
}

export default OpenLocationLink
