import { useMemo, useState } from "react"
import { useSelector } from "react-redux"
import { useLoaderData, useLocation, useNavigate } from "react-router-dom"
import { toast } from "react-toastify"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { createRole, deleteRole, updateRole } from "@/lib/request"
import { permissionLabel } from "@/lib/permissions"
import { RoleFormFields } from "@/components/roles/RolePermissionPicker"
import { Pencil, Plus, Trash2 } from "lucide-react"
import { useEffect } from "react"
import TeamTabs from "@/components/employee/TeamTabs"
import PageHeader from "@/components/patterns/PageHeader"
import { ErrorState } from "@/components/patterns/States"
import useConfirm from "@/components/patterns/useConfirm"
import { Badge } from "@/components/ui/badge"

export default function RolesPage() {
  const { roles } = useLoaderData()
  const business = useSelector((state) => state.authentication.business)
  const token = useSelector((state) => state.authentication.token)
  const location = useLocation()
  const navigate = useNavigate()

  const [list, setList] = useState(roles?.success ? roles.data ?? [] : [])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [permissions, setPermissions] = useState([])
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [confirm, confirmDialog] = useConfirm()


  useEffect(() => {
    if (roles?.success) setList(roles.data ?? [])
  }, [roles])

  const openCreate = () => {
    setEditing(null)
    setName("")
    setDescription("")
    setPermissions([])
    setDialogOpen(true)
  }

  const openEdit = (role) => {
    setEditing(role)
    setName(role.name)
    setDescription(role.description ?? "")
    setPermissions(role.permissions ?? [])
    setDialogOpen(true)
  }

  const refresh = () => navigate(location.pathname + location.search, { replace: true })

  const handleSave = async () => {
    if (!name.trim()) {
      toast.warn("Role name is required.")
      return
    }
    if (permissions.length === 0) {
      toast.warn("Select at least one permission.")
      return
    }
    setSaving(true)
    const payload = {
      business_id: business.id,
      name: name.trim(),
      description: description.trim() || null,
      permissions,
    }
    const res = editing
      ? await updateRole(token, editing.id, payload)
      : await createRole(token, payload)
    setSaving(false)
    if (res.success) {
      toast.success(res.message ?? "Role saved.")
      setDialogOpen(false)
      refresh()
    } else {
      toast.error(res.error)
    }
  }

  const handleDelete = async (role) => {
    if (role.is_system) {
      toast.warn("System roles cannot be deleted.")
      return
    }
    const ok = await confirm({
      title: `Delete the "${role.name}" role?`,
      description: "Anyone assigned this role loses the access it gives. This cannot be undone.",
      confirmLabel: "Delete role",
      destructive: true,
    })
    if (!ok) return
    setDeletingId(role.id)
    const res = await deleteRole(token, business.id, role.id)
    setDeletingId(null)
    if (res.success) {
      toast.success(res.message ?? "Role deleted.")
      refresh()
    } else {
      toast.error(res.error)
    }
  }

  const sorted = useMemo(
    () => [...list].sort((a, b) => a.name.localeCompare(b.name)),
    [list]
  )

  if (!roles?.success) {
    return <ErrorState title="Roles didn't load" description={roles?.error ?? "Could not load roles."} onRetry={refresh} />
  }

  return (
    <div className="flex flex-col gap-6">
      {confirmDialog}
      <PageHeader
        title="Team"
        description="Create roles and choose exactly what each one can view and do."
        actions={
          <Button onClick={openCreate}>
            <Plus aria-hidden />
            Create role
          </Button>
        }
      />
      <TeamTabs />

      <div className="grid gap-4">
        {sorted.map((role) => (
          <article key={role.id} className="rounded-lg border border-border bg-surface p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-foreground">{role.name}</h2>
                  {role.is_system ? <Badge>System</Badge> : null}
                  <span className="text-xs text-muted-foreground">
                    {(role.permissions ?? []).length} {(role.permissions ?? []).length === 1 ? "permission" : "permissions"}
                  </span>
                </div>
                {role.description ? (
                  <p className="mt-1 text-sm text-muted-foreground">{role.description}</p>
                ) : null}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(role.permissions ?? []).map((p) => (
                    <Badge key={p} tone="brand" className="rounded-md">
                      {permissionLabel(p)}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button variant="secondary" size="sm" onClick={() => openEdit(role)}>
                  <Pencil aria-hidden />
                  Edit
                </Button>
                {!role.is_system ? (
                  <Button
                    variant="destructive-outline"
                    size="icon-sm"
                    loading={deletingId === role.id}
                    aria-label={`Delete ${role.name}`}
                    onClick={() => handleDelete(role)}
                  >
                    {deletingId === role.id ? null : <Trash2 aria-hidden />}
                  </Button>
                ) : null}
              </div>
            </div>
          </article>
        ))}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit role" : "Create role"}</DialogTitle>
          </DialogHeader>
          <RoleFormFields
            name={name}
            description={description}
            permissions={permissions}
            onNameChange={setName}
            onDescriptionChange={setDescription}
            onPermissionsChange={setPermissions}
            disabled={saving}
          />
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="button" loading={saving} onClick={handleSave}>
              {editing ? "Save changes" : "Create role"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
