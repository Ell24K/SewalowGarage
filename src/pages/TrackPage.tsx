import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PackageSearch, Search } from 'lucide-react'
import { Section } from '../components/ui/Layout'
import { Button, LinkButton } from '../components/ui/Button'
import { TextInput, Field } from '../components/ui/Field'
import { supabase, toAppError } from '../lib/supabase'

export default function TrackPage() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const value = code.trim().toUpperCase()
    if (value.length < 6) {
      setError('Order codes are longer than that. Check the message from the admin.')
      return
    }
    setError(null)
    setChecking(true)
    try {
      if (!supabase) throw toAppError('Supabase is not configured.')
      const { data, error: queryError } = await supabase.rpc('public_order_lookup', { p_order_code: value })
      if (queryError) throw toAppError(queryError)
      const found = Array.isArray(data) && data.length > 0
      if (!found) {
        setError('No order uses that code. Check for a typo.')
        return
      }
      navigate(`/order/${value}`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not check that code.')
    } finally {
      setChecking(false)
    }
  }

  return (
    <Section>
      <div className="mx-auto max-w-lg">
        <div className="mb-6 text-center">
          <PackageSearch className="mx-auto size-8 text-orange" strokeWidth={1.5} />
          <h1 className="mt-3 text-3xl sm:text-4xl">Track an order</h1>
          <p className="mt-2 text-sm leading-relaxed text-garage-300">
            Enter the order code from your WhatsApp confirmation. Codes look like SG-260101-AB12C.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 border border-garage-700 bg-garage-900 p-5">
          <Field label="Order code" required error={error}>
            <TextInput
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="SG-260101-AB12C"
              className="font-mono uppercase"
              autoComplete="off"
              spellCheck={false}
            />
          </Field>
          <Button type="submit" className="w-full" loading={checking} icon={<Search className="size-4" />}>
            Find order
          </Button>
        </form>

        <p className="mt-4 text-center text-xs text-garage-500">
          Do not have a code?{' '}
          <LinkButton to="/contact" variant="quiet" size="sm">
            Contact an admin
          </LinkButton>
        </p>
      </div>
    </Section>
  )
}
