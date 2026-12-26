import { useResolvedSettings } from '../context/SiteContext'
import { Section } from '../components/ui/Layout'
import { formatDate } from '../lib/format'
import { Link } from 'react-router-dom'

function TextBlock({ text, fallback }: { text: string; fallback: string }) {
  const trimmed = text.trim()
  if (!trimmed) return <p>{fallback}</p>
  return (
    <>
      {trimmed.split('\n').filter(Boolean).map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}
    </>
  )
}

export function TermsPage() {
  const settings = useResolvedSettings()
  return (
    <Section>
      <div className="mx-auto max-w-2xl">
        <p className="label-eyebrow mb-2">Legal</p>
        <h1 className="text-4xl">Terms of service</h1>
        <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-garage-500">
          Last updated {formatDate(settings.updatedAt)}
        </p>
        <div className="prose-garage mt-8">
          <TextBlock
            text={settings.termsText}
            fallback="Terms have not been published yet. Contact an admin before ordering."
          />
          <h2>License</h2>
          <p>
            A purchase covers one server unless the listing states otherwise. Files may not be reuploaded, resold, or
            redistributed. Modified copies stay under the same license.
          </p>
          <h2>Payment</h2>
          <p>
            Orders hold slots while the payment countdown runs. An admin confirms each transfer by hand. Expired orders
            release their slots automatically, and any transfer that arrives late is refunded or restored at the
            admin's discretion.
          </p>
          <h2>Refunds</h2>
          <p>
            Digital files cannot be returned once delivered. Refunds cover orders that were never delivered and files
            that do not match their listing. Report a broken file within 48 hours.
          </p>
        </div>
        <p className="mt-8 text-sm text-garage-400">
          Questions about these terms?{' '}
          <Link to="/contact" className="text-amber hover:text-orange">
            Contact an admin
          </Link>
          .
        </p>
      </div>
    </Section>
  )
}

export function PrivacyPage() {
  const settings = useResolvedSettings()
  return (
    <Section>
      <div className="mx-auto max-w-2xl">
        <p className="label-eyebrow mb-2">Legal</p>
        <h1 className="text-4xl">Privacy</h1>
        <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-garage-500">
          Last updated {formatDate(settings.updatedAt)}
        </p>
        <div className="prose-garage mt-8">
          <TextBlock
            text={settings.privacyText}
            fallback="Privacy details have not been published yet. Contact an admin for how your data is handled."
          />
          <h2>What is stored</h2>
          <ul>
            <li>The name and WhatsApp number you submit with an order or request.</li>
            <li>Product and order details needed to process a purchase.</li>
            <li>Payment receipts, stored in a private bucket that only the two admins can open.</li>
            <li>Reference files you upload for a custom request.</li>
          </ul>
          <h2>Who can see it</h2>
          <p>
            The two admin accounts, and nobody else. Row level security in the database blocks public reads on orders,
            requests, receipts, and staff accounts.
          </p>
          <h2>Deletion</h2>
          <p>
            Ask an admin to delete your order history. Deleting an order does not undo a completed delivery, and
            receipts tied to archived monthly reports may be retained until the report retention window ends.
          </p>
        </div>
        <p className="mt-8 text-sm text-garage-400">
          Request deletion from the{' '}
          <Link to="/contact" className="text-amber hover:text-orange">
            contact page
          </Link>
          .
        </p>
      </div>
    </Section>
  )
}
