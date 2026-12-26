import { Link } from 'react-router-dom'
import { Compass, Home } from 'lucide-react'
import { Section } from '../components/ui/Layout'
import { LinkButton } from '../components/ui/Button'

export default function NotFoundPage() {
  return (
    <Section>
      <div className="mx-auto flex max-w-md flex-col items-center py-10 text-center">
        <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-orange">Error 404</span>
        <h1 className="mt-3 text-4xl">Nothing parked here.</h1>
        <p className="mt-2 text-sm leading-relaxed text-garage-300">
          The page moved or never existed. The store and the request form are both one click away.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <LinkButton to="/" icon={<Home className="size-4" />}>
            Home
          </LinkButton>
          <LinkButton to="/store" variant="secondary" icon={<Compass className="size-4" />}>
            Store
          </LinkButton>
        </div>
        <p className="mt-6 text-xs text-garage-500">
          Looking for an order?{' '}
          <Link to="/track" className="text-amber hover:text-orange">
            Track it
          </Link>
        </p>
      </div>
    </Section>
  )
}
