import { useEffect, useState } from 'react'
import { Circle, CircleDot } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { requireClient, toAppError } from '../../lib/supabase'
import type { DutyStatus } from '../../types/domain'
import { cn } from '../../lib/format'
import { useToast } from '../../context/ToastContext'

const options: Array<{ value: DutyStatus; label: string }> = [
  { value: 'online', label: 'On duty' },
  { value: 'busy', label: 'Busy' },
  { value: 'offline', label: 'Off duty' },
]

export function DutyToggle({ compact = false }: { compact?: boolean }) {
  const { profile } = useAuth()
  const { notify } = useToast()
  const [status, setStatus] = useState<DutyStatus>('offline')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    if (!profile) return
    void (async () => {
      try {
        const client = requireClient()
        const { data } = await client.from('admin_duty').select('status').eq('admin_id', profile.id).maybeSingle()
        if (active && data) setStatus(data.status)
      } catch {
        if (active) setStatus('offline')
      }
    })()
    return () => {
      active = false
    }
  }, [profile])

  const update = async (next: DutyStatus) => {
    if (!profile) return
    setSaving(true)
    const previous = status
    setStatus(next)
    try {
      const client = requireClient()
      const { error } = await client.from('admin_duty').upsert(
        {
          admin_id: profile.id,
          status: next,
          last_active_at: new Date().toISOString(),
        },
        { onConflict: 'admin_id' },
      )
      if (error) throw toAppError(error)
      if (!compact) notify(`Duty status set to ${next}.`, 'success')
    } catch (cause) {
      setStatus(previous)
      notify(cause instanceof Error ? cause.message : 'Could not update duty status.', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (compact) {
    return (
      <button
        type="button"
        disabled={saving}
        onClick={() => {
          const order: DutyStatus[] = ['online', 'busy', 'offline']
          const index = order.indexOf(status)
          void update(order[(index + 1) % order.length])
        }}
        className={cn(
          'inline-flex items-center gap-1.5 border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em]',
          status === 'online'
            ? 'border-signal-green/40 bg-signal-green/10 text-signal-green'
            : status === 'busy'
              ? 'border-amber/40 bg-amber/10 text-amber'
              : 'border-garage-600 bg-garage-850 text-garage-300',
        )}
        title="Click to cycle duty status"
      >
        {status === 'online' ? <CircleDot className="size-3" /> : <Circle className="size-3" />}
        {status === 'online' ? 'On duty' : status === 'busy' ? 'Busy' : 'Off duty'}
      </button>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            disabled={saving}
            onClick={() => void update(option.value)}
            className={cn(
              'flex-1 border px-4 py-3 text-sm transition-colors disabled:opacity-60',
              status === option.value
                ? 'border-orange bg-orange/10 text-offwhite'
                : 'border-garage-700 bg-garage-900 text-garage-300 hover:border-garage-500',
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
