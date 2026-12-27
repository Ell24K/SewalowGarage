import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { fetchDuty, fetchSettings } from '../lib/data'
import type { DutyRow, SiteSettings } from '../types/domain'
import { adminWhatsapp as fallbackAdmin, ownerWhatsapp as fallbackOwner } from '../lib/env'

interface SiteState {
  settings: SiteSettings | null
  duty: DutyRow[]
  loading: boolean
  error: string | null
  refreshSettings: () => Promise<void>
  refreshDuty: () => Promise<void>
}

const SiteContext = createContext<SiteState | null>(null)

export const fallbackSettings: SiteSettings = {
  businessName: 'Sewalow Garage',
  tagline: 'SA-MP skins, built in the garage',
  aboutShort: '',
  aboutLong: '',
  ownerWhatsapp: fallbackOwner,
  adminWhatsapp: fallbackAdmin,
  ownerName: 'Dika',
  adminName: 'Pierre',
  discordUrl: 'https://discord.gg/sewalowgarage',
  whatsappChannelUrl: 'https://whatsapp.com/channel/sewalowgarage',
  heroHeadline: 'Skins and tools for people who still play SA-MP.',
  heroSubheadline:
    'Two admins, one workshop. Character skins, modding tools, and custom commissions built to order.',
  shopOpen: true,
  orderExpiryMinutes: 120,
  paymentInstructions: '',
  termsText: '',
  privacyText: '',
  updatedAt: new Date(0).toISOString(),
}

export function SiteProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings | null>(null)
  const [duty, setDuty] = useState<DutyRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refreshSettings = useCallback(async () => {
    try {
      const next = await fetchSettings()
      setSettings(next)
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load site settings.')
    }
  }, [])

  const refreshDuty = useCallback(async () => {
    try {
      const next = await fetchDuty()
      setDuty(next)
    } catch {
      setDuty([])
    }
  }, [])

  useEffect(() => {
    let active = true
    void (async () => {
      await Promise.all([refreshSettings(), refreshDuty()])
      if (active) setLoading(false)
    })()
    return () => {
      active = false
    }
  }, [refreshSettings, refreshDuty])

  useEffect(() => {
    const timer = window.setInterval(() => {
      void refreshDuty()
    }, 120000)
    return () => window.clearInterval(timer)
  }, [refreshDuty])

  const value = useMemo<SiteState>(
    () => ({ settings, duty, loading, error, refreshSettings, refreshDuty }),
    [settings, duty, loading, error, refreshSettings, refreshDuty],
  )

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>
}

export function useSite(): SiteState {
  const context = useContext(SiteContext)
  if (!context) throw new Error('useSite must be used inside SiteProvider')
  return context
}

export function useResolvedSettings(): SiteSettings {
  const { settings } = useSite()
  return settings ?? fallbackSettings
}
