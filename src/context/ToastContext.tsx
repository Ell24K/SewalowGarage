import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

interface Toast {
  id: number
  title: string
  tone: 'info' | 'success' | 'error'
}

interface ToastState {
  notify: (title: string, tone?: Toast['tone']) => void
}

const ToastContext = createContext<ToastState | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const notify = (title: string, tone: Toast['tone'] = 'info') => {
    const id = Date.now() + Math.random()
    setToasts((prev) => [...prev, { id, title, tone }])
  }

  useEffect(() => {
    if (toasts.length === 0) return
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.slice(1))
    }, 4200)
    return () => window.clearTimeout(timer)
  }, [toasts])

  const value = useMemo(() => ({ notify }), [])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={
              'pointer-events-auto border px-4 py-3 text-sm shadow-lg ' +
              (toast.tone === 'error'
                ? 'border-signal-red/50 bg-garage-900 text-signal-red'
                : toast.tone === 'success'
                  ? 'border-signal-green/45 bg-garage-900 text-signal-green'
                  : 'border-garage-600 bg-garage-900 text-offwhite')
            }
          >
            {toast.title}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastState {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider')
  return context
}
