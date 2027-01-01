import { EmptyState } from "@/components/patterns/States"
import Analytic from "@/components/analytic"
import { MapPin } from "lucide-react"
import { useLoaderData, } from "react-router-dom"

const Analytics = () => {
  const { locations } = useLoaderData()

  const list = locations?.data

  if (!list || list.length === 0) {
    return (
      <EmptyState
        icon={MapPin}
        title="No locations yet"
        description="Add a location from the overview to see analytics and trends here."
      />
    )
  }

  return <Analytic locations={locations} />
}

export default Analytics
