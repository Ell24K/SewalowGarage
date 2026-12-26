import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PackageSearch } from 'lucide-react'
import { Section } from '../components/ui/Layout'
import { Button, LinkButton } from '../components/ui/Button'
import { Field, TextInput } from '../components/ui/Field'
import { supabase, toAppError } from '../lib/supabase'

export default function TrackRequestPage() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [token, setToken] = useState('')
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const trimmedCode = code.trim().toUpperCase()
    const trimmedToken = token.trim()
    if (!trimmedCode || !trimmedToken) {
      setError('Enter both the request code and the tracking token.')
      return
    }
    setError(null)
    setChecking(true)
    try {
      if (!supabase) throw toAppError('Supabase is not configured.')
      const { data, error: queryError } = await supabase.rpc('buyer_request_status', {
        p_request_code: trimmedCode,
        p_token: trimmedToken,
      })
      if (queryError) throw toAppError(queryError)
      if (!Array.isArray(data) || data.length === 0) {
        setError('No request matches that code and token.')
        return
      }
      navigate(`/request/${trimmedCode}?token=${encodeURIComponent(trimmedToken)}`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not check that request.')
    } finally {
      setChecking(false)
    }
  }

  return (
    <Section>
      <div className="mx-auto max-w-lg">
        <div className="mb-6 text-center">
          <PackageSearch className="mx-auto size-8 text-orange" strokeWidth={1.5} />
          <h1 className="mt-3 text-3xl sm:text-4xl">Track a custom request</h1>
          <p className="mt-2 text-sm leading-relaxed text-garage-300">
            Use the code and tracking token from the confirmation page. Both are needed.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 border border-garage-700 bg-garage-900 p-5">
          <Field label="Request code" required>
            <TextInput
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="REQ-260101-AB12C"
              className="font-mono uppercase"
              autoComplete="off"
              spellCheck={false}
            />
          </Field>
          <Field label="Tracking token" required hint="Long string from the confirmation link">
            <TextInput
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder="00000000-0000-0000-0000-000000000000"
              className="font-mono text-xs"
              autoComplete="off"
              spellCheck={false}
            />
          </Field>
          {error ? <p className="text-xs text-signal-red">{error}</p> : null}
          <Button type="submit" className="w-full" loading={checking}>
            Find request
          </Button>
        </form>

        <p className="mt-4 text-center text-xs text-garage-500">
          Lost the token?{' '}
          <LinkButton to="/contact" variant="quiet" size="sm">
            Ask an admin
          </LinkButton>
        </p>
      </div>
    </Section>
  )
}
