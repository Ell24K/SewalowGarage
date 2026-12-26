import { useEffect, useState } from 'react'
import { Save, RotateCcw } from 'lucide-react'
import { PageHeader } from '../components/AdminUI'
import { Alert, Spinner } from '../../components/ui/Layout'
import { Button } from '../../components/ui/Button'
import { Checkbox, Field, NumberInput, TextArea, TextInput } from '../../components/ui/Field'
import { useSite } from '../../context/SiteContext'
import { saveSettings } from '../../lib/data'
import { logAudit } from '../lib/adminApi'
import { useToast } from '../../context/ToastContext'
import type { SiteSettings } from '../../types/domain'
import { isValidPhone } from '../../lib/phone'
import { updateOwnPassword } from '../../lib/auth'

export function SettingsPage() {
  const { settings, refreshSettings } = useSite()
  const { notify } = useToast()
  const [draft, setDraft] = useState<SiteSettings | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)

  useEffect(() => {
    if (settings) setDraft(settings)
  }, [settings])

  if (!draft) return <Spinner label="Loading settings" />

  const set = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => {
    setDraft({ ...draft, [key]: value })
  }

  const save = async () => {
    setError(null)
    if (!isValidPhone(draft.ownerWhatsapp) || !isValidPhone(draft.adminWhatsapp)) {
      setError('Both WhatsApp numbers must be valid international numbers.')
      return
    }
    if (draft.orderExpiryMinutes < 15 || draft.orderExpiryMinutes > 10080) {
      setError('Payment window must be between 15 and 10080 minutes.')
      return
    }
    setSaving(true)
    try {
      const next = await saveSettings(draft)
      setDraft(next)
      await refreshSettings()
      await logAudit({ action: 'settings.update', entity: 'site_settings', entityId: '1' })
      notify('Settings saved.', 'success')
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Could not save settings.'
      setError(message)
      notify(message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const changePassword = async () => {
    if (password !== passwordConfirm) {
      notify('Passwords do not match.', 'error')
      return
    }
    setChangingPassword(true)
    try {
      await updateOwnPassword(password)
      setPassword('')
      setPasswordConfirm('')
      notify('Password updated.', 'success')
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not update the password.', 'error')
    } finally {
      setChangingPassword(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Settings"
        description="Store identity, contact numbers, payment rules, and the text behind the legal pages."
        action={
          <>
            <Button
              variant="secondary"
              size="sm"
              icon={<RotateCcw className="size-3.5" />}
              onClick={() => settings && setDraft(settings)}
            >
              Reset
            </Button>
            <Button size="sm" icon={<Save className="size-3.5" />} loading={saving} onClick={() => void save()}>
              Save
            </Button>
          </>
        }
      />

      {error ? (
        <div className="mb-4">
          <Alert tone="danger">{error}</Alert>
        </div>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="border border-garage-700 bg-garage-900 p-4">
          <p className="label-eyebrow mb-3">Identity</p>
          <div className="space-y-3">
            <Field label="Business name" required>
              <TextInput value={draft.businessName} onChange={(event) => set('businessName', event.target.value)} />
            </Field>
            <Field label="Tagline">
              <TextInput value={draft.tagline} onChange={(event) => set('tagline', event.target.value)} />
            </Field>
            <Field label="Hero headline" required>
              <TextArea value={draft.heroHeadline} onChange={(event) => set('heroHeadline', event.target.value)} />
            </Field>
            <Field label="Hero subheadline">
              <TextArea value={draft.heroSubheadline} onChange={(event) => set('heroSubheadline', event.target.value)} />
            </Field>
            <Field label="Short about" hint="Footer and About header">
              <TextArea value={draft.aboutShort} onChange={(event) => set('aboutShort', event.target.value)} />
            </Field>
            <Field label="Long about" hint="One paragraph per line">
              <TextArea
                value={draft.aboutLong}
                onChange={(event) => set('aboutLong', event.target.value)}
                className="min-h-40"
              />
            </Field>
          </div>
        </section>

        <section className="border border-garage-700 bg-garage-900 p-4">
          <p className="label-eyebrow mb-3">Staff and contact</p>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Owner name">
                <TextInput value={draft.ownerName} onChange={(event) => set('ownerName', event.target.value)} />
              </Field>
              <Field label="Owner WhatsApp" required>
                <TextInput
                  value={draft.ownerWhatsapp}
                  onChange={(event) => set('ownerWhatsapp', event.target.value.replace(/\D/g, ''))}
                  className="font-mono"
                />
              </Field>
              <Field label="Admin name">
                <TextInput value={draft.adminName} onChange={(event) => set('adminName', event.target.value)} />
              </Field>
              <Field label="Admin WhatsApp" required>
                <TextInput
                  value={draft.adminWhatsapp}
                  onChange={(event) => set('adminWhatsapp', event.target.value.replace(/\D/g, ''))}
                  className="font-mono"
                />
              </Field>
            </div>
            <Field label="Discord invite">
              <TextInput value={draft.discordUrl} onChange={(event) => set('discordUrl', event.target.value)} />
            </Field>
            <Field label="WhatsApp channel">
              <TextInput
                value={draft.whatsappChannelUrl}
                onChange={(event) => set('whatsappChannelUrl', event.target.value)}
              />
            </Field>
          </div>

          <p className="label-eyebrow mb-3 mt-6">Ordering</p>
          <div className="space-y-3">
            <Checkbox
              checked={draft.shopOpen}
              onChange={(next) => set('shopOpen', next)}
              label="Accept new orders and requests"
              description="Turning this off pauses checkout without unpublishing products."
            />
            <Field label="Payment window (minutes)" hint="15 to 10080">
              <NumberInput
                value={draft.orderExpiryMinutes}
                min={15}
                max={10080}
                onChange={(event) => set('orderExpiryMinutes', Number(event.target.value))}
              />
            </Field>
            <Field label="Payment instructions" hint="Shown on every order page">
              <TextArea
                value={draft.paymentInstructions}
                onChange={(event) => set('paymentInstructions', event.target.value)}
                className="min-h-24"
              />
            </Field>
          </div>
        </section>

        <section className="border border-garage-700 bg-garage-900 p-4">
          <p className="label-eyebrow mb-3">Legal text</p>
          <div className="space-y-3">
            <Field label="Terms of service">
              <TextArea
                value={draft.termsText}
                onChange={(event) => set('termsText', event.target.value)}
                className="min-h-40"
              />
            </Field>
            <Field label="Privacy">
              <TextArea
                value={draft.privacyText}
                onChange={(event) => set('privacyText', event.target.value)}
                className="min-h-32"
              />
            </Field>
          </div>
        </section>

        <section className="border border-garage-700 bg-garage-900 p-4">
          <p className="label-eyebrow mb-3">Your password</p>
          <div className="space-y-3">
            <Field label="New password" hint="At least 8 characters">
              <TextInput
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
              />
            </Field>
            <Field label="Confirm password">
              <TextInput
                type="password"
                value={passwordConfirm}
                onChange={(event) => setPasswordConfirm(event.target.value)}
                autoComplete="new-password"
              />
            </Field>
            <Button
              variant="secondary"
              loading={changingPassword}
              onClick={() => void changePassword()}
              disabled={password.length < 8}
            >
              Update password
            </Button>
            <p className="text-[11px] leading-relaxed text-garage-500">
              Sign-in uses your WhatsApp number plus this password. Ask the owner if you need a new staff account.
            </p>
          </div>
        </section>
      </div>
    </>
  )
}
