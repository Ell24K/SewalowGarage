import { useCallback, useEffect, useState } from 'react'
import { Trash2, Plus, Megaphone } from 'lucide-react'
import { PageHeader } from '../components/AdminUI'
import { Alert, Spinner } from '../../components/ui/Layout'
import { Button } from '../../components/ui/Button'
import { Field, Select, TextArea, TextInput } from '../../components/ui/Field'
import { requireClient, toAppError } from '../../lib/supabase'
import { formatDateTime } from '../../lib/format'
import { useToast } from '../../context/ToastContext'
import type { Announcement } from '../../types/domain'

export function AnnouncementsPage() {
  const { notify } = useToast()
  const [rows, setRows] = useState<Announcement[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState({ title: '', body: '', level: 'info' as Announcement['level'] })
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      const client = requireClient()
      const { data, error: queryError } = await client
        .from('announcements')
        .select('*')
        .order('created_at', { ascending: false })
      if (queryError) throw toAppError(queryError)
      setRows(
        (data ?? []).map((row) => ({
          id: row.id,
          title: row.title,
          body: row.body,
          level: row.level,
          isPublished: row.is_published,
          publishedAt: row.published_at,
          createdAt: row.created_at,
        })),
      )
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load announcements.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const publish = async () => {
    if (draft.title.trim().length < 3 || draft.body.trim().length < 10) {
      notify('Title and body are required.', 'error')
      return
    }
    setSaving(true)
    try {
      const client = requireClient()
      const { error: insertError } = await client.from('announcements').insert({
        title: draft.title.trim(),
        body: draft.body.trim(),
        level: draft.level,
        is_published: true,
        published_at: new Date().toISOString(),
      })
      if (insertError) throw toAppError(insertError)
      notify('Announcement published.', 'success')
      setDraft({ title: '', body: '', level: 'info' })
      await load()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not publish the announcement.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const toggle = async (row: Announcement) => {
    try {
      const client = requireClient()
      const { error: updateError } = await client
        .from('announcements')
        .update({ is_published: !row.isPublished })
        .eq('id', row.id)
      if (updateError) throw toAppError(updateError)
      await load()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not update the announcement.', 'error')
    }
  }

  const remove = async (id: string) => {
    if (!window.confirm('Delete this announcement?')) return
    try {
      const client = requireClient()
      const { error: deleteError } = await client.from('announcements').delete().eq('id', id)
      if (deleteError) throw toAppError(deleteError)
      await load()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not delete the announcement.', 'error')
    }
  }

  return (
    <>
      <PageHeader title="Announcements" description="The bulletin strip on the homepage. Published items show in order of publish date." />

      {error ? (
        <div className="mb-4">
          <Alert tone="danger">{error}</Alert>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div>
          {loading ? (
            <Spinner label="Loading announcements" />
          ) : (
            <div className="border border-garage-700">
              {rows.map((row) => (
                <div key={row.id} className="border-b border-garage-800 p-4 last:border-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm text-offwhite">{row.title}</p>
                        <span
                          className={
                            'border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] ' +
                            (row.level === 'warning'
                              ? 'border-amber/40 text-amber'
                              : row.level === 'success'
                                ? 'border-signal-green/40 text-signal-green'
                                : 'border-garage-600 text-garage-400')
                          }
                        >
                          {row.level}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-garage-400">{row.body}</p>
                      <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-garage-600">
                        {formatDateTime(row.publishedAt ?? row.createdAt)}
                      </p>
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
                        {row.isPublished ? 'Live' : 'Hidden'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(row.id)}
                        className="grid size-6 place-items-center border border-garage-600 text-garage-400 hover:text-signal-red"
                        aria-label="Delete announcement"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {rows.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-garage-400">No announcements yet.</p>
              ) : null}
            </div>
          )}
        </div>

        <div className="border border-garage-700 bg-garage-900 p-4">
          <div className="mb-3 flex items-center gap-2">
            <Megaphone className="size-4 text-orange" />
            <p className="text-sm text-offwhite">New announcement</p>
          </div>
          <div className="space-y-3">
            <Field label="Title" required>
              <TextInput value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
            </Field>
            <Field label="Body" required>
              <TextArea
                value={draft.body}
                onChange={(event) => setDraft({ ...draft, body: event.target.value })}
                className="min-h-28"
              />
            </Field>
            <Field label="Level">
              <Select
                value={draft.level}
                onChange={(event) => setDraft({ ...draft, level: event.target.value as Announcement['level'] })}
              >
                <option value="info">Info</option>
                <option value="success">Success</option>
                <option value="warning">Warning</option>
              </Select>
            </Field>
            <Button className="w-full" loading={saving} onClick={() => void publish()} icon={<Plus className="size-3.5" />}>
              Publish
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}
