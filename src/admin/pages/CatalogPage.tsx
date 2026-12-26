import { useCallback, useEffect, useState } from 'react'
import { Plus, Save, Trash2 } from 'lucide-react'
import { PageHeader, DataTable, Th, Td } from '../components/AdminUI'
import { Alert, Spinner } from '../../components/ui/Layout'
import { Button } from '../../components/ui/Button'
import { Checkbox, Field, NumberInput, Select, TextArea, TextInput } from '../../components/ui/Field'
import { requireClient, toAppError } from '../../lib/supabase'
import { formatPrice } from '../../lib/format'
import { useToast } from '../../context/ToastContext'
import type { ComponentCatalogItem } from '../../types/domain'

export function CatalogPage() {
  const { notify } = useToast()
  const [items, setItems] = useState<ComponentCatalogItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState({
    code: '',
    label: '',
    description: '',
    kind: 'modify' as 'modify' | 'from_zero',
    price: 25000,
    sortOrder: 100,
  })
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      const client = requireClient()
      const { data, error: queryError } = await client
        .from('component_catalog')
        .select('*')
        .order('kind')
        .order('sort_order')
      if (queryError) throw toAppError(queryError)
      setItems(
        (data ?? []).map((row) => ({
          id: row.id,
          code: row.code,
          label: row.label,
          description: row.description,
          kind: row.kind,
          price: row.price,
          isActive: row.is_active,
          sortOrder: row.sort_order,
        })),
      )
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load the component catalog.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const save = async () => {
    if (draft.label.trim().length < 3 || draft.code.trim().length < 3) {
      notify('Code and label are required.', 'error')
      return
    }
    setSaving(true)
    try {
      const client = requireClient()
      const payload = {
        code: draft.code.trim().toUpperCase(),
        label: draft.label.trim(),
        description: draft.description.trim(),
        kind: draft.kind,
        price: Math.round(draft.price),
        sort_order: draft.sortOrder,
      }
      if (editingId) {
        const { error: updateError } = await client.from('component_catalog').update(payload).eq('id', editingId)
        if (updateError) throw toAppError(updateError)
        notify('Component updated.', 'success')
      } else {
        const { error: insertError } = await client.from('component_catalog').insert(payload)
        if (insertError) throw toAppError(insertError)
        notify('Component added.', 'success')
      }
      setDraft({ code: '', label: '', description: '', kind: 'modify', price: 25000, sortOrder: 100 })
      setEditingId(null)
      await load()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not save the component.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (item: ComponentCatalogItem) => {
    try {
      const client = requireClient()
      const { error: updateError } = await client
        .from('component_catalog')
        .update({ is_active: !item.isActive })
        .eq('id', item.id)
      if (updateError) throw toAppError(updateError)
      await load()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not update the component.', 'error')
    }
  }

  const remove = async (item: ComponentCatalogItem) => {
    if (!window.confirm(`Remove ${item.label} from the catalog?`)) return
    try {
      const client = requireClient()
      const { error: deleteError } = await client.from('component_catalog').delete().eq('id', item.id)
      if (deleteError) throw toAppError(deleteError)
      notify('Component removed.', 'success')
      await load()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not remove the component.', 'error')
    }
  }

  return (
    <>
      <PageHeader
        title="Component pricing"
        description="The list that drives the custom request estimate. Prices here are added to a base skin when the request type is a modification."
      />

      {error ? (
        <div className="mb-4">
          <Alert tone="danger">{error}</Alert>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div>
          {loading ? (
            <Spinner label="Loading components" />
          ) : (
            <DataTable>
              <thead>
                <tr>
                  <Th>Code</Th>
                  <Th>Label</Th>
                  <Th>Type</Th>
                  <Th>Price</Th>
                  <Th>Active</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className={item.isActive ? '' : 'opacity-50'}>
                    <Td className="font-mono text-[11px]">{item.code}</Td>
                    <Td className="text-xs">
                      {item.label}
                      <span className="block max-w-[260px] truncate text-[10px] text-garage-500">{item.description}</span>
                    </Td>
                    <Td className="text-xs">{item.kind === 'modify' ? 'Modify' : 'From zero'}</Td>
                    <Td className="whitespace-nowrap font-mono text-xs">{formatPrice(item.price)}</Td>
                    <Td>
                      <button
                        type="button"
                        onClick={() => void toggleActive(item)}
                        className={
                          'border px-1.5 py-0.5 font-mono text-[10px] uppercase ' +
                          (item.isActive
                            ? 'border-signal-green/40 text-signal-green'
                            : 'border-garage-600 text-garage-400')
                        }
                      >
                        {item.isActive ? 'On' : 'Off'}
                      </button>
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(item.id)
                            setDraft({
                              code: item.code,
                              label: item.label,
                              description: item.description,
                              kind: item.kind,
                              price: item.price,
                              sortOrder: item.sortOrder,
                            })
                          }}
                          className="border border-garage-600 px-2 py-0.5 text-[11px] text-garage-300 hover:text-offwhite"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void remove(item)}
                          className="grid size-6 place-items-center border border-garage-600 text-garage-400 hover:text-signal-red"
                          aria-label={`Delete ${item.label}`}
                        >
                          <Trash2 className="size-3" />
                        </button>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          )}
        </div>

        <div className="border border-garage-700 bg-garage-900 p-4">
          <div className="mb-3 flex items-center gap-2">
            <Plus className="size-4 text-orange" />
            <p className="text-sm text-offwhite">{editingId ? 'Edit component' : 'Add component'}</p>
          </div>
          <div className="space-y-3">
            <Field label="Code" required hint="Upper case">
              <TextInput
                value={draft.code}
                onChange={(event) => setDraft({ ...draft, code: event.target.value.toUpperCase() })}
                className="font-mono"
                placeholder="MOD_JACKET"
              />
            </Field>
            <Field label="Label" required>
              <TextInput value={draft.label} onChange={(event) => setDraft({ ...draft, label: event.target.value })} />
            </Field>
            <Field label="Description">
              <TextArea
                value={draft.description}
                onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                className="min-h-16"
              />
            </Field>
            <Field label="Request type">
              <Select
                value={draft.kind}
                onChange={(event) => setDraft({ ...draft, kind: event.target.value as 'modify' | 'from_zero' })}
              >
                <option value="modify">Modify an existing skin</option>
                <option value="from_zero">Build from zero</option>
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Price (IDR)">
                <NumberInput
                  value={draft.price}
                  min={0}
                  step={5000}
                  onChange={(event) => setDraft({ ...draft, price: Number(event.target.value) })}
                />
              </Field>
              <Field label="Sort">
                <NumberInput
                  value={draft.sortOrder}
                  onChange={(event) => setDraft({ ...draft, sortOrder: Number(event.target.value) })}
                />
              </Field>
            </div>
            <div className="flex gap-2">
              <Button className="flex-1" loading={saving} onClick={() => void save()} icon={<Save className="size-3.5" />}>
                {editingId ? 'Save' : 'Add'}
              </Button>
              {editingId ? (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setEditingId(null)
                    setDraft({ code: '', label: '', description: '', kind: 'modify', price: 25000, sortOrder: 100 })
                  }}
                >
                  Cancel
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export function AdminFaqPage() {
  const { notify } = useToast()
  const [rows, setRows] = useState<
    Array<{ id: string; question: string; answer: string; sortOrder: number; isPublished: boolean }>
  >([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState({ question: '', answer: '', sortOrder: 100, isPublished: true })
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      const client = requireClient()
      const { data, error: queryError } = await client.from('faqs').select('*').order('sort_order')
      if (queryError) throw toAppError(queryError)
      setRows(
        (data ?? []).map((row) => ({
          id: row.id,
          question: row.question,
          answer: row.answer,
          sortOrder: row.sort_order,
          isPublished: row.is_published,
        })),
      )
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load FAQ entries.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const save = async () => {
    if (draft.question.trim().length < 5 || draft.answer.trim().length < 10) {
      notify('Question and answer are required.', 'error')
      return
    }
    setSaving(true)
    try {
      const client = requireClient()
      const payload = {
        question: draft.question.trim(),
        answer: draft.answer.trim(),
        sort_order: draft.sortOrder,
        is_published: draft.isPublished,
      }
      if (editingId) {
        const { error: updateError } = await client.from('faqs').update(payload).eq('id', editingId)
        if (updateError) throw toAppError(updateError)
        notify('FAQ updated.', 'success')
      } else {
        const { error: insertError } = await client.from('faqs').insert(payload)
        if (insertError) throw toAppError(insertError)
        notify('FAQ added.', 'success')
      }
      setDraft({ question: '', answer: '', sortOrder: 100, isPublished: true })
      setEditingId(null)
      await load()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not save the FAQ entry.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const toggle = async (row: { id: string; isPublished: boolean }) => {
    try {
      const client = requireClient()
      const { error: updateError } = await client.from('faqs').update({ is_published: !row.isPublished }).eq('id', row.id)
      if (updateError) throw toAppError(updateError)
      await load()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not update the entry.', 'error')
    }
  }

  const remove = async (id: string) => {
    if (!window.confirm('Delete this FAQ entry?')) return
    try {
      const client = requireClient()
      const { error: deleteError } = await client.from('faqs').delete().eq('id', id)
      if (deleteError) throw toAppError(deleteError)
      await load()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not delete the entry.', 'error')
    }
  }

  return (
    <>
      <PageHeader title="FAQ" description="Questions shown on the FAQ page and the homepage preview." />

      {error ? (
        <div className="mb-4">
          <Alert tone="danger">{error}</Alert>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div>
          {loading ? (
            <Spinner label="Loading FAQ" />
          ) : (
            <div className="border border-garage-700">
              {rows.map((row) => (
                <div key={row.id} className="border-b border-garage-800 p-3 last:border-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm text-offwhite">{row.question}</p>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-garage-400">{row.answer}</p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => void toggle(row)}
                        className={
                          'border px-1.5 py-0.5 font-mono text-[10px] uppercase ' +
                          (row.isPublished ? 'border-signal-green/40 text-signal-green' : 'border-garage-600 text-garage-400')
                        }
                      >
                        {row.isPublished ? 'Live' : 'Draft'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(row.id)
                          setDraft({
                            question: row.question,
                            answer: row.answer,
                            sortOrder: row.sortOrder,
                            isPublished: row.isPublished,
                          })
                        }}
                        className="border border-garage-600 px-2 py-0.5 text-[11px] text-garage-300 hover:text-offwhite"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(row.id)}
                        className="grid size-6 place-items-center border border-garage-600 text-garage-400 hover:text-signal-red"
                        aria-label="Delete FAQ entry"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border border-garage-700 bg-garage-900 p-4">
          <p className="mb-3 text-sm text-offwhite">{editingId ? 'Edit question' : 'New question'}</p>
          <div className="space-y-3">
            <Field label="Question" required>
              <TextInput value={draft.question} onChange={(event) => setDraft({ ...draft, question: event.target.value })} />
            </Field>
            <Field label="Answer" required>
              <TextArea
                value={draft.answer}
                onChange={(event) => setDraft({ ...draft, answer: event.target.value })}
                className="min-h-32"
              />
            </Field>
            <Field label="Sort order">
              <NumberInput
                value={draft.sortOrder}
                onChange={(event) => setDraft({ ...draft, sortOrder: Number(event.target.value) })}
              />
            </Field>
            <Checkbox
              checked={draft.isPublished}
              onChange={(next) => setDraft({ ...draft, isPublished: next })}
              label="Published"
              description="Show on the public FAQ page immediately."
            />
            <div className="flex gap-2">
              <Button className="flex-1" loading={saving} onClick={() => void save()}>
                {editingId ? 'Save' : 'Add'}
              </Button>
              {editingId ? (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setEditingId(null)
                    setDraft({ question: '', answer: '', sortOrder: 100, isPublished: true })
                  }}
                >
                  Cancel
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <p className="mt-6 text-xs leading-relaxed text-garage-500">
        Entries marked Live appear on the public FAQ in sort order. Drafts stay here until you flip them.
      </p>
    </>
  )
}
