import { useCallback, useEffect, useState } from 'react'
import { FolderTree, Plus, Save, Shield, Trash2 } from 'lucide-react'
import { PageHeader, DataTable, Th, Td } from '../components/AdminUI'
import { Alert, Spinner } from '../../components/ui/Layout'
import { Button } from '../../components/ui/Button'
import { Checkbox, Field, NumberInput, TextArea, TextInput } from '../../components/ui/Field'
import {
  deleteStaffRole,
  deleteStoreCategory,
  fetchStaffRoles,
  fetchStoreCategories,
  saveStaffRole,
  saveStoreCategory,
} from '../../lib/data'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import type { StaffRole, StoreCategory } from '../../types/domain'
import { cn } from '../../lib/format'

const ALLOWED_MANAGER_ROLES = ['owner', 'admin']

export function RolesCategoriesPage() {
  const { profile } = useAuth()
  const { notify } = useToast()
  const [tab, setTab] = useState<'roles' | 'categories'>('roles')

  const [roles, setRoles] = useState<StaffRole[]>([])
  const [categories, setCategories] = useState<StoreCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [roleDraft, setRoleDraft] = useState({
    id: '' as string,
    slug: '',
    name: '',
    level: 50,
    description: '',
    canManageRolesCategories: false,
  })

  const [catDraft, setCatDraft] = useState({
    id: '' as string,
    slug: '',
    label: '',
    description: '',
    sortOrder: 40,
    isActive: true,
  })

  const canManage = profile ? ALLOWED_MANAGER_ROLES.includes(profile.role) : false

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [roleRows, catRows] = await Promise.all([fetchStaffRoles(), fetchStoreCategories()])
      setRoles(roleRows)
      setCategories(catRows)
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not load roles and categories.', 'error')
    } finally {
      setLoading(false)
    }
  }, [notify])

  useEffect(() => {
    void load()
  }, [load])

  if (!canManage) {
    return (
      <Alert tone="danger" title="Access restricted">
        Only Owner and Admin roles can manage Roles and Categories.
      </Alert>
    )
  }

  const handleSaveRole = async () => {
    if (roleDraft.name.trim().length < 2) {
      notify('Role name must be at least 2 characters.', 'error')
      return
    }
    const slug = (roleDraft.slug || roleDraft.name).trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_')
    setSaving(true)
    try {
      const next = await saveStaffRole({
        ...(roleDraft.id ? { id: roleDraft.id } : {}),
        slug,
        name: roleDraft.name.trim(),
        level: Number(roleDraft.level) || 1,
        description: roleDraft.description.trim(),
        canManageRolesCategories: roleDraft.canManageRolesCategories,
      })
      setRoles(next)
      setRoleDraft({ id: '', slug: '', name: '', level: 50, description: '', canManageRolesCategories: false })
      notify(roleDraft.id ? 'Role updated.' : 'Role created with level jabatan.', 'success')
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not save role.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteRole = async (role: StaffRole) => {
    if (role.slug === 'owner' || role.slug === 'admin') {
      notify('Owner and Admin core roles cannot be deleted.', 'error')
      return
    }
    if (!window.confirm(`Delete role "${role.name}"?`)) return
    try {
      const next = await deleteStaffRole(role.id)
      setRoles(next)
      notify('Role deleted.', 'success')
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not delete role.', 'error')
    }
  }

  const handleSaveCategory = async () => {
    if (catDraft.label.trim().length < 2) {
      notify('Category label is required.', 'error')
      return
    }
    const slug = (catDraft.slug || catDraft.label).trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_')
    setSaving(true)
    try {
      const next = await saveStoreCategory({
        ...(catDraft.id ? { id: catDraft.id } : {}),
        slug,
        label: catDraft.label.trim(),
        description: catDraft.description.trim(),
        sortOrder: Number(catDraft.sortOrder) || 100,
        isActive: catDraft.isActive,
      })
      setCategories(next)
      setCatDraft({ id: '', slug: '', label: '', description: '', sortOrder: 40, isActive: true })
      notify(catDraft.id ? 'Category updated.' : 'Category created.', 'success')
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not save category.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteCategory = async (cat: StoreCategory) => {
    if (!window.confirm(`Delete category "${cat.label}"?`)) return
    try {
      const next = await deleteStoreCategory(cat.id)
      setCategories(next)
      notify('Category deleted.', 'success')
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not delete category.', 'error')
    }
  }

  return (
    <>
      <PageHeader
        title="Roles & Categories"
        description="Manage staff roles with level jabatan (rank) and store product categories. Access: Owner and Admin."
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-garage-700 pb-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('roles')}
            className={cn(
              'inline-flex items-center gap-2 px-3 py-1.5 text-sm transition-colors',
              tab === 'roles' ? 'bg-garage-800 text-orange' : 'text-garage-300 hover:text-offwhite',
            )}
          >
            <Shield className="size-4" />
            Roles &amp; Level Jabatan ({roles.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('categories')}
            className={cn(
              'inline-flex items-center gap-2 px-3 py-1.5 text-sm transition-colors',
              tab === 'categories' ? 'bg-garage-800 text-orange' : 'text-garage-300 hover:text-offwhite',
            )}
          >
            <FolderTree className="size-4" />
            Categories ({categories.length})
          </button>
        </div>

        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-garage-400">
          Authorized: <span className="text-amber">Owner</span> · <span className="text-amber">Admin</span>
        </p>
      </div>

      {loading ? (
        <Spinner label="Loading roles and categories" />
      ) : tab === 'roles' ? (
        <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
          <div>
            <DataTable>
              <thead>
                <tr>
                  <Th>Role</Th>
                  <Th>Level Jabatan</Th>
                  <Th>Manage Roles/Cat</Th>
                  <Th>Description</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {roles.map((role) => (
                  <tr key={role.id} className="hover:bg-garage-900/60">
                    <Td>
                      <p className="text-sm font-medium text-offwhite">{role.name}</p>
                      <p className="font-mono text-[10px] text-garage-500">{role.slug}</p>
                    </Td>
                    <Td>
                      <span className="font-mono text-sm font-semibold text-amber">Lv. {role.level}</span>
                    </Td>
                    <Td className="font-mono text-xs">
                      <span className={role.canManageRolesCategories ? 'text-signal-green' : 'text-garage-500'}>
                        {role.canManageRolesCategories ? 'Yes' : 'No'}
                      </span>
                    </Td>
                    <Td className="max-w-xs text-xs text-garage-300">{role.description || '—'}</Td>
                    <Td>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setRoleDraft({
                              id: role.id,
                              slug: role.slug,
                              name: role.name,
                              level: role.level,
                              description: role.description,
                              canManageRolesCategories: role.canManageRolesCategories,
                            })
                          }
                          className="text-xs text-amber hover:text-orange"
                        >
                          Edit
                        </button>
                        {role.slug !== 'owner' && role.slug !== 'admin' ? (
                          <button
                            type="button"
                            onClick={() => void handleDeleteRole(role)}
                            className="text-garage-500 hover:text-signal-red"
                            aria-label={`Delete ${role.name}`}
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          </div>

          <div className="border border-garage-700 bg-garage-900 p-4">
            <p className="label-eyebrow mb-3">{roleDraft.id ? 'Edit role' : 'Create role'}</p>
            <div className="space-y-3">
              <Field label="Role name" required>
                <TextInput
                  value={roleDraft.name}
                  onChange={(e) =>
                    setRoleDraft({
                      ...roleDraft,
                      name: e.target.value,
                      slug: roleDraft.id ? roleDraft.slug : e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
                    })
                  }
                  placeholder="Moderator / Designer"
                />
              </Field>
              <Field label="Slug" hint="Identifier">
                <TextInput
                  value={roleDraft.slug}
                  onChange={(e) => setRoleDraft({ ...roleDraft, slug: e.target.value })}
                  className="font-mono"
                  placeholder="designer"
                />
              </Field>
              <Field label="Level Jabatan" required hint="1 to 1000 (higher = senior)">
                <NumberInput
                  value={roleDraft.level}
                  min={1}
                  max={1000}
                  onChange={(e) => setRoleDraft({ ...roleDraft, level: Number(e.target.value) })}
                />
              </Field>
              <Field label="Description">
                <TextArea
                  value={roleDraft.description}
                  onChange={(e) => setRoleDraft({ ...roleDraft, description: e.target.value })}
                  className="min-h-20"
                  placeholder="Responsibilities for this role..."
                />
              </Field>
              <Checkbox
                checked={roleDraft.canManageRolesCategories}
                onChange={(next) => setRoleDraft({ ...roleDraft, canManageRolesCategories: next })}
                label="Can manage roles & categories"
              />
              <div className="flex gap-2 pt-2">
                <Button
                  size="sm"
                  icon={roleDraft.id ? <Save className="size-3.5" /> : <Plus className="size-3.5" />}
                  loading={saving}
                  onClick={() => void handleSaveRole()}
                >
                  {roleDraft.id ? 'Save role' : 'Add role'}
                </Button>
                {roleDraft.id ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setRoleDraft({
                        id: '',
                        slug: '',
                        name: '',
                        level: 50,
                        description: '',
                        canManageRolesCategories: false,
                      })
                    }
                  >
                    Cancel
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
          <div>
            <DataTable>
              <thead>
                <tr>
                  <Th>Category</Th>
                  <Th>Slug</Th>
                  <Th>Order</Th>
                  <Th>Status</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-garage-900/60">
                    <Td>
                      <p className="text-sm font-medium text-offwhite">{cat.label}</p>
                      <p className="text-xs text-garage-400">{cat.description || '—'}</p>
                    </Td>
                    <Td className="font-mono text-xs text-garage-300">{cat.slug}</Td>
                    <Td className="font-mono text-xs text-garage-400">{cat.sortOrder}</Td>
                    <Td className="font-mono text-xs">
                      <span className={cat.isActive ? 'text-signal-green' : 'text-garage-500'}>
                        {cat.isActive ? 'Active' : 'Hidden'}
                      </span>
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setCatDraft({
                              id: cat.id,
                              slug: cat.slug,
                              label: cat.label,
                              description: cat.description,
                              sortOrder: cat.sortOrder,
                              isActive: cat.isActive,
                            })
                          }
                          className="text-xs text-amber hover:text-orange"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteCategory(cat)}
                          className="text-garage-500 hover:text-signal-red"
                          aria-label={`Delete ${cat.label}`}
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          </div>

          <div className="border border-garage-700 bg-garage-900 p-4">
            <p className="label-eyebrow mb-3">{catDraft.id ? 'Edit category' : 'Add category'}</p>
            <div className="space-y-3">
              <Field label="Category name" required>
                <TextInput
                  value={catDraft.label}
                  onChange={(e) =>
                    setCatDraft({
                      ...catDraft,
                      label: e.target.value,
                      slug: catDraft.id ? catDraft.slug : e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
                    })
                  }
                  placeholder="Vehicle Mods"
                />
              </Field>
              <Field label="Slug" hint="Used in URLs">
                <TextInput
                  value={catDraft.slug}
                  onChange={(e) => setCatDraft({ ...catDraft, slug: e.target.value })}
                  className="font-mono"
                  placeholder="vehicle_mods"
                />
              </Field>
              <Field label="Description">
                <TextArea
                  value={catDraft.description}
                  onChange={(e) => setCatDraft({ ...catDraft, description: e.target.value })}
                  className="min-h-20"
                  placeholder="Short shelf description..."
                />
              </Field>
              <Field label="Sort order">
                <NumberInput
                  value={catDraft.sortOrder}
                  onChange={(e) => setCatDraft({ ...catDraft, sortOrder: Number(e.target.value) })}
                />
              </Field>
              <Checkbox
                checked={catDraft.isActive}
                onChange={(next) => setCatDraft({ ...catDraft, isActive: next })}
                label="Visible in store"
              />
              <div className="flex gap-2 pt-2">
                <Button
                  size="sm"
                  icon={catDraft.id ? <Save className="size-3.5" /> : <Plus className="size-3.5" />}
                  loading={saving}
                  onClick={() => void handleSaveCategory()}
                >
                  {catDraft.id ? 'Save category' : 'Add category'}
                </Button>
                {catDraft.id ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setCatDraft({ id: '', slug: '', label: '', description: '', sortOrder: 40, isActive: true })
                    }
                  >
                    Cancel
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
