import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Lock, Wrench } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { Button } from '../../components/ui/Button'
import { Field, TextInput } from '../../components/ui/Field'
import { Alert } from '../../components/ui/Layout'
import { isValidPhone } from '../../lib/phone'

export function AdminLogin() {
  const { signIn } = useAuth()
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    if (!isValidPhone(phone)) {
      setError('Enter the staff WhatsApp number used for sign-in.')
      return
    }
    if (password.length < 6) {
      setError('Password is too short.')
      return
    }
    setSubmitting(true)
    try {
      await signIn(phone, password)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Sign-in failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-dvh place-items-center bg-garage-950 px-5 py-12">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-8 flex items-center gap-2.5">
          <span className="grid size-8 place-items-center bg-orange text-garage-950">
            <Wrench className="size-4" strokeWidth={2.5} />
          </span>
          <span className="leading-none">
            <span className="block font-display text-lg uppercase tracking-[0.06em]">Sewalow</span>
            <span className="block font-mono text-[9px] uppercase tracking-[0.34em] text-garage-500">Garage</span>
          </span>
        </Link>

        <div className="border border-garage-700 bg-garage-900">
          <div className="hazard-rule" />
          <div className="p-6">
            <div className="mb-5 flex items-center gap-2">
              <Lock className="size-4 text-orange" />
              <h1 className="font-display text-2xl">Staff sign in</h1>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Field label="WhatsApp number" required hint="Owner or admin">
                <TextInput
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="6281234567890"
                  inputMode="tel"
                  autoComplete="username"
                />
              </Field>
              <Field label="Password" required>
                <TextInput
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                />
              </Field>
              {error ? <Alert tone="danger">{error}</Alert> : null}
              <Button type="submit" className="w-full" loading={submitting}>
                Sign in
              </Button>
            </form>
            <p className="mt-4 text-[11px] leading-relaxed text-garage-500">
              Staff accounts are created by the owner in Supabase. There is no public sign-up.
            </p>
          </div>
        </div>

        <Link to="/" className="mt-4 inline-flex items-center gap-1.5 text-xs text-garage-400 hover:text-offwhite">
          <ArrowLeft className="size-3.5" /> Back to the store
        </Link>
      </div>
    </div>
  )
}
