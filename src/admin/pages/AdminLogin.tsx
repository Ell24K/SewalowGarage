import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Lock } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { Button } from '../../components/ui/Button'
import { Field, TextInput } from '../../components/ui/Field'
import { Alert } from '../../components/ui/Layout'

export function AdminLogin() {
  const { signIn } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    if (username.trim().length < 2) {
      setError('Enter your staff username (e.g. admin).')
      return
    }
    if (password.length < 6) {
      setError('Password is too short.')
      return
    }
    setSubmitting(true)
    try {
      await signIn(username.trim(), password)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Sign-in failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-dvh place-items-center bg-garage-950 px-5 py-12">
      <div className="w-full max-w-sm animate-fade-up">
        <Link to="/" className="mb-8 flex items-center gap-2.5">
          <video
            src={`${import.meta.env.BASE_URL}logo.mp4`}
            autoPlay
            loop
            muted
            playsInline
            className="size-9 shrink-0 object-cover"
          />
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
              <Field label="Username" required hint="e.g. admin">
                <TextInput
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="admin"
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
              Staff accounts are managed by Owner (Dika) and Admin (Pierre).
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
