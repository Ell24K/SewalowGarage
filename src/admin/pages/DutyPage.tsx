import { useCallback, useEffect, useState } from 'react'
import { Moon, Sun, Timer } from 'lucide-react'
import { PageHeader } from '../components/AdminUI'
import { Alert, Spinner } from '../../components/ui/Layout'
import { Field, TextArea } from '../../components/ui/Field'
import { DutyToggle } from '../components/DutyToggle'
import { requireClient, toAppError } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { displayPhone } from '../../lib/phone'
import { formatDateTime } from '../../lib/format'
import { Button } from '../../components/ui/Button'

interface DutyRow {
  admin_id: string
  status: 'online' | 'busy' | 'offline'
  note: string | null
  last_active_at: string
  updated_at: string
  display_name: string
  role: 'owner' | 'admin'
  phone: string
}

export function DutyPage() {
  const { profile } = useAuth()
  const { notify } = useToast()
  const [rows, setRows] = useState<DutyRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      const client = requireClient()
      const { data, error: queryError } = await client
        .from('admin_duty')
        .select('admin_id, status, note, last_active_at, updated_at, profiles ( display_name, role, phone )')
        .order('updated_at', { ascending: false })
      if (queryError) throw toAppError(queryError)
      const mapped = (data ?? []).map((row) => {
        const record = row as typeof row & { profiles: { display_name: string; role: 'owner' | 'admin'; phone: string } | null }
        return {
          admin_id: record.admin_id,
          status: record.status,
          note: record.note,
          last_active_at: record.last_active_at,
          updated_at: record.updated_at,
          display_name: record.profiles?.display_name ?? 'Staff',
          role: record.profiles?.role ?? 'admin',
          phone: record.profiles?.phone ?? '',
        }
      })
      setRows(mapped)
      const own = mapped.find((row) => row.admin_id === profile?.id)
      if (own?.note) setNote(own.note)
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load duty status.')
    } finally {
      setLoading(false)
    }
  }, [profile?.id])

  useEffect(() => {
    void load()
  }, [load])

  const saveNote = async () => {
    if (!profile) return
    setSaving(true)
    try {
      const client = requireClient()
      const { error: upsertError } = await client.from('admin_duty').upsert(
        {
          admin_id: profile.id,
          note: note.trim() || null,
          last_active_at: new Date().toISOString(),
        },
        { onConflict: 'admin_id' },
      )
      if (upsertError) throw toAppError(upsertError)
      notify('Duty note saved.', 'success')
      await load()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not save the note.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Duty board"
        description="Status drives WhatsApp routing. A live owner takes every new order, then the admin."
      />

      {error ? (
        <div className="mb-4">
          <Alert tone="danger">{error}</Alert>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <div className="border border-garage-700 bg-garage-900 p-5">
          <div className="mb-3 flex items-center gap-2">
            <Sun className="size-4 text-orange" />
            <h2 className="font-display text-xl">Your status</h2>
          </div>
          <DutyToggle />
          <p className="mt-3 text-xs leading-relaxed text-garage-400">
            Status goes stale after 15 minutes without activity. The header button updates the timestamp, and opening
            this page refreshes it. While the owner is offline, new orders route to the admin instead.
          </p>

          <div className="mt-5 border-t border-garage-700 pt-4">
            <Field label="Duty note" hint="Shown on the homepage duty card">
              <TextArea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Working on the January queue. Reply time is under an hour."
                className="min-h-20"
                maxLength={300}
              />
            </Field>
            <Button className="mt-2" size="sm" loading={saving} onClick={() => void saveNote()}>
              Save note
            </Button>
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center gap-2">
            <Timer className="size-4 text-garage-400" />
            <p className="label-eyebrow">Live board</p>
          </div>
          {loading ? (
            <Spinner label="Loading board" />
          ) : (
            <div className="border border-garage-700">
              {rows.map((row) => {
                const stale = Date.now() - new Date(row.last_active_at).getTime() > 15 * 60 * 1000
                return (
                  <div key={row.admin_id} className="border-b border-garage-800 p-4 last:border-0">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm text-offwhite">{row.display_name}</p>
                        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-garage-500">
                          {row.role} · {displayPhone(row.phone)}
                        </p>
                      </div>
                      <span
                        className={
                          'border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] ' +
                          (row.status === 'online' && !stale
                            ? 'border-signal-green/40 bg-signal-green/10 text-signal-green'
                            : row.status === 'busy' && !stale
                              ? 'border-amber/40 bg-amber/10 text-amber'
                              : 'border-garage-600 text-garage-300')
                        }
                      >
                        {stale ? 'stale' : row.status}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-garage-300">
                      {row.note || 'No note posted.'}
                    </p>
                    <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-garage-600">
                      Last active {formatDateTime(row.last_active_at)}
                    </p>
                  </div>
                )
              })}
              {rows.length === 0 ? (
                <p className="px-4 py-6 text-center text-xs text-garage-400">
                  No duty rows yet. Setting a status creates one.
                </p>
              ) : null}
            </div>
          )}

          <div className="mt-3 flex items-start gap-2 border border-garage-800 bg-garage-900/50 p-3">
            <Moon className="mt-0.5 size-3.5 shrink-0 text-garage-500" />
            <p className="text-[11px] leading-relaxed text-garage-400">
              Off-duty staff still see orders in the dashboard. Routing only changes who receives the WhatsApp message
              first.
            </p>
          </div>
        </div>
      </div>
    </>
  )
}
