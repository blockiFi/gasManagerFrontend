import { useSelector } from "react-redux"
import { useLoaderData } from "react-router-dom"

import Can from "@/components/Auth/Can"
import AddEmployee from "@/components/employee/AddEmployee"
import TeamTabs from "@/components/employee/TeamTabs"
import PageHeader from "@/components/patterns/PageHeader"
import Section from "@/components/patterns/Section"
import { InlineAlert } from "@/components/patterns/States"
import EmployeeTable from "@/components/table/EmployeeTable"
import usePermissions from "@/hooks/usePermissions"
import { CAPABILITIES } from "@/lib/permissions"

const Employees = () => {
  const business = useSelector((state) => state.authentication.business)
  const { users } = useLoaderData()
  const { isOwner } = usePermissions()

  const list = users?.success && Array.isArray(users.data) ? users.data : []

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Team"
        description="Invite staff and manage who can access this business."
        actions={
          <Can capability={CAPABILITIES.EMPLOYEE_MANAGE}>
            <AddEmployee business_id={business.id} />
          </Can>
        }
      />
      <TeamTabs />

      {!users?.success ? <InlineAlert tone="danger">{users?.error ?? "Could not load users."}</InlineAlert> : null}

      <Section
        card
        title="Users"
        description={`${list.length} team ${list.length === 1 ? "member" : "members"}. Assign roles and reset passwords from the actions column.`}
      >
        <EmployeeTable data={list} businessId={business.id} isOwner={isOwner} />
      </Section>
    </div>
  )
}

export default Employees
