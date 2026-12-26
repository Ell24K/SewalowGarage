import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Download, FileSpreadsheet, FileText, RefreshCw, ShieldAlert } from 'lucide-react'
import { PageHeader } from '../components/AdminUI'
import { Alert, Spinner } from '../../components/ui/Layout'
import { Button } from '../../components/ui/Button'
import { Field, Select } from '../../components/ui/Field'
import { requireClient, toAppError } from '../../lib/supabase'
import { fetchMonthlyReports } from '../lib/adminApi'
import { uploadReportFile } from '../../lib/storage'
import { formatDateTime, formatPrice } from '../../lib/format'
import { useToast } from '../../context/ToastContext'
import { useAuth } from '../../context/AuthContext'
import type { MonthlyReport, ReportOrderLine } from '../../types/domain'

function periodLabel(period: string): string {
  const [year, month] = period.split('-').map(Number)
  return new Date(year, month - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
}

function monthStart(period: string): string {
  return `${period}-01T00:00:00.000Z`
}

function nextMonthStart(period: string): string {
  const [year, month] = period.split('-').map(Number)
  const next = new Date(Date.UTC(month === 12 ? year + 1 : year, month === 12 ? 0 : month, 1))
  return next.toISOString()
}

function toCsv(lines: ReportOrderLine[]): string {
  const header = ['order_code', 'created_at', 'product', 'sku', 'quantity', 'total', 'status', 'buyer', 'whatsapp', 'routed_to']
  const escape = (value: string | number | null) => {
    const text = value === null ? '' : String(value)
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  const rows = lines.map((line) =>
    [line.orderCode, line.createdAt, line.productName, line.productSku, line.quantity, line.totalPrice, line.status, line.buyerName, line.buyerWhatsapp, line.routeTarget ?? '']
      .map(escape)
      .join(','),
  )
  return [header.join(','), ...rows].join('\n')
}

export function ReportsPage() {
  const { profile } = useAuth()
  const { notify } = useToast()
  const [reports, setReports] = useState<MonthlyReport[]>([])
  const [period, setPeriod] = useState(() => new Date().toISOString().slice(0, 7))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const [lines, setLines] = useState<ReportOrderLine[]>([])
  const [preview, setPreview] = useState<MonthlyReport | null>(null)
  const [cleanupPeriod, setCleanupPeriod] = useState('')
  const [cleaning, setCleaning] = useState(false)

  const load = useCallback(async () => {
    try {
      const rows = await fetchMonthlyReports()
      setReports(rows)
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load reports.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const computeReport = useCallback(
    async (targetPeriod: string): Promise<{ report: MonthlyReport; orderLines: ReportOrderLine[] }> => {
      const client = requireClient()
      const from = monthStart(targetPeriod)
      const to = nextMonthStart(targetPeriod)
      const [orderResult, requestResult] = await Promise.all([
        client
          .from('orders')
          .select('order_code, created_at, product_name, product_sku, quantity, total_price, status, buyer_name, buyer_whatsapp, route_target')
          .gte('created_at', from)
          .lt('created_at', to)
          .order('created_at'),
        client
          .from('custom_requests')
          .select('quoted_price, status')
          .gte('created_at', from)
          .lt('created_at', to),
      ])
      if (orderResult.error) throw toAppError(orderResult.error)
      if (requestResult.error) throw toAppError(requestResult.error)

      const orderLines = (orderResult.data ?? []).map((row) => ({
        orderCode: row.order_code,
        createdAt: row.created_at,
        productName: row.product_name,
        productSku: row.product_sku,
        quantity: row.quantity,
        totalPrice: row.total_price,
        status: row.status,
        buyerName: row.buyer_name,
        buyerWhatsapp: row.buyer_whatsapp,
        routeTarget: row.route_target,
      }))

      const paid = orderLines.filter((line) => line.status === 'paid' || line.status === 'delivered')
      const revenue = paid.reduce((sum, line) => sum + line.totalPrice, 0)
      const requestRows = requestResult.data ?? []
      const requestRevenue = requestRows
        .filter((row) => row.status === 'delivered' || row.status === 'accepted' || row.status === 'in_progress')
        .reduce((sum, row) => sum + (row.quoted_price ?? 0), 0)

      const byProduct = new Map<string, { name: string; sku: string; quantity: number; revenue: number }>()
      for (const line of paid) {
        const current = byProduct.get(line.productSku) ?? { name: line.productName, sku: line.productSku, quantity: 0, revenue: 0 }
        current.quantity += line.quantity
        current.revenue += line.totalPrice
        byProduct.set(line.productSku, current)
      }

      const report: MonthlyReport = {
        period: targetPeriod,
        revenue,
        orderCount: orderLines.length,
        deliveredCount: orderLines.filter((line) => line.status === 'delivered').length,
        cancelledCount: orderLines.filter((line) => line.status === 'cancelled' || line.status === 'expired').length,
        requestCount: requestRows.length,
        requestRevenue,
        averageOrder: paid.length > 0 ? Math.round(revenue / paid.length) : 0,
        bestSellers: [...byProduct.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
        storagePath: null,
        createdAt: new Date().toISOString(),
      }
      return { report, orderLines }
    },
    [],
  )

  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const { report, orderLines } = await computeReport(period)
        if (!active) return
        setPreview(report)
        setLines(orderLines)
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not compute the report.')
      }
    })()
    return () => {
      active = false
    }
  }, [period, computeReport])

  const exportCsv = () => {
    const csv = toCsv(lines)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `sewalow-${period}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const exportXlsx = async () => {
    try {
      const XLSX = await import('xlsx')
      const sheet = XLSX.utils.json_to_sheet(
        lines.map((line) => ({
          'Order code': line.orderCode,
          Date: line.createdAt,
          Product: line.productName,
          SKU: line.productSku,
          Quantity: line.quantity,
          Total: line.totalPrice,
          Status: line.status,
          Buyer: line.buyerName,
          WhatsApp: line.buyerWhatsapp,
          Routed: line.routeTarget ?? '',
        })),
      )
      const book = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(book, sheet, 'Orders')
      XLSX.writeFile(book, `sewalow-${period}.xlsx`)
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not build the spreadsheet.', 'error')
    }
  }

  const exportPdf = async () => {
    try {
      const { default: jsPDF } = await import('jspdf')
      const { default: autoTable } = await import('jspdf-autotable')
      const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' })
      doc.setFontSize(16)
      doc.text('Sewalow Garage', 40, 42)
      doc.setFontSize(10)
      doc.text(`Monthly report — ${periodLabel(period)}`, 40, 60)
      if (preview) {
        doc.text(
          `Revenue ${formatPrice(preview.revenue)} · ${preview.orderCount} orders · ${preview.deliveredCount} delivered · ${preview.requestCount} requests`,
          40,
          76,
        )
      }
      autoTable(doc, {
        startY: 96,
        head: [['Code', 'Date', 'Product', 'Qty', 'Total', 'Status', 'Buyer']],
        body: lines.map((line) => [
          line.orderCode,
          new Date(line.createdAt).toLocaleDateString('en-GB'),
          `${line.productName} (${line.productSku})`,
          String(line.quantity),
          formatPrice(line.totalPrice),
          line.status,
          line.buyerName,
        ]),
        styles: { fontSize: 8, cellPadding: 4 },
        headStyles: { fillColor: [242, 140, 40], textColor: [23, 23, 23] },
      })
      doc.save(`sewalow-${period}.pdf`)
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not build the PDF.', 'error')
    }
  }

  const archive = async () => {
    if (!preview) return
    setGenerating(true)
    try {
      const csv = toCsv(lines)
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const path = `${period}/sewalow-${period}.csv`
      await uploadReportFile(path, blob)

      const client = requireClient()
      const { error: upsertError } = await client.from('monthly_reports').upsert(
        {
          period,
          revenue: preview.revenue,
          order_count: preview.orderCount,
          delivered_count: preview.deliveredCount,
          cancelled_count: preview.cancelledCount,
          request_count: preview.requestCount,
          request_revenue: preview.requestRevenue,
          best_sellers: preview.bestSellers,
          storage_path: path,
          generated_by: profile?.id ?? null,
        },
        { onConflict: 'period' },
      )
      if (upsertError) throw toAppError(upsertError)
      notify(`Report for ${periodLabel(period)} archived.`, 'success')
      await load()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not archive the report.', 'error')
    } finally {
      setGenerating(false)
    }
  }

  const runCleanup = async () => {
    if (!cleanupPeriod) {
      notify('Pick a report period to purge.', 'error')
      return
    }
    if (profile?.role !== 'owner') {
      notify('Only the owner can purge archived data.', 'error')
      return
    }
    const record = reports.find((report) => report.period === cleanupPeriod)
    if (!record) {
      notify('Archive that report before purging its data.', 'error')
      return
    }
    if (!window.confirm(`Delete stored order rows for ${periodLabel(cleanupPeriod)}? The archived totals and CSV stay.`)) {
      return
    }
    setCleaning(true)
    try {
      const client = requireClient()
      const { error: purgeError } = await client.rpc('purge_archived_orders', { p_period: cleanupPeriod })
      if (purgeError) throw toAppError(purgeError)
      notify('Archived order rows purged.', 'success')
      await load()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Could not purge rows.', 'error')
    } finally {
      setCleaning(false)
    }
  }

  const totals = useMemo(() => {
    const allRequests = reports.reduce((sum, report) => sum + report.requestCount, 0)
    return { reports: reports.length, requests: allRequests }
  }, [reports])

  return (
    <>
      <PageHeader
        title="Reports"
        description="Monthly totals, CSV and spreadsheet export, storage archive, and a guarded cleanup step."
      />

      {error ? (
        <div className="mb-4">
          <Alert tone="danger">{error}</Alert>
        </div>
      ) : null}

      <div className="mb-4 flex flex-wrap items-end gap-3 border border-garage-700 bg-garage-900 p-4">
        <Field label="Month">
          <input
            type="month"
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
            className="h-10 border border-garage-600 bg-garage-950 px-3 text-sm text-offwhite"
          />
        </Field>
        <Button variant="secondary" icon={<FileText className="size-4" />} onClick={exportCsv} disabled={lines.length === 0}>
          CSV
        </Button>
        <Button variant="secondary" icon={<FileSpreadsheet className="size-4" />} onClick={() => void exportXlsx()} disabled={lines.length === 0}>
          XLSX
        </Button>
        <Button variant="secondary" icon={<Download className="size-4" />} onClick={() => void exportPdf()} disabled={lines.length === 0}>
          PDF
        </Button>
        <Button icon={<RefreshCw className="size-4" />} loading={generating} onClick={() => void archive()}>
          Archive month
        </Button>
      </div>

      {preview ? (
        <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {[
            { label: 'Revenue', value: formatPrice(preview.revenue) },
            { label: 'Orders', value: preview.orderCount },
            { label: 'Delivered', value: preview.deliveredCount },
            { label: 'Closed', value: preview.cancelledCount },
            { label: 'Requests', value: preview.requestCount },
            { label: 'Request value', value: formatPrice(preview.requestRevenue) },
          ].map((item) => (
            <div key={item.label} className="border border-garage-700 bg-garage-900 p-3">
              <p className="label-eyebrow">{item.label}</p>
              <p className="mt-1 font-display text-lg text-offwhite">{item.value}</p>
            </div>
          ))}
        </div>
      ) : null}

      {preview && preview.bestSellers.length > 0 ? (
        <div className="mt-4 border border-garage-700">
          <div className="border-b border-garage-700 px-3 py-2">
            <p className="label-eyebrow">Best sellers this month</p>
          </div>
          <div className="divide-y divide-garage-800">
            {preview.bestSellers.map((row) => (
              <div key={row.sku} className="flex items-center justify-between px-3 py-2 text-xs">
                <span className="text-garage-200">
                  {row.name} <span className="font-mono text-[10px] text-garage-500">{row.sku}</span>
                </span>
                <span className="font-mono text-garage-300">
                  {row.quantity} sold · {formatPrice(row.revenue)}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <p className="label-eyebrow mb-2">Archive</p>
          {loading ? (
            <Spinner label="Loading reports" />
          ) : (
            <div className="border border-garage-700">
              <div className="grid grid-cols-[1fr_auto_auto_auto] gap-3 border-b border-garage-700 bg-garage-900 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-garage-400">
                <span>Period</span>
                <span>Revenue</span>
                <span>Orders</span>
                <span>Archived</span>
              </div>
              {reports.map((report) => (
                <div key={report.period} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 border-b border-garage-800 px-3 py-2 text-xs last:border-0">
                  <span className="text-garage-200">{periodLabel(report.period)}</span>
                  <span className="font-mono text-garage-300">{formatPrice(report.revenue)}</span>
                  <span className="font-mono text-garage-400">{report.orderCount}</span>
                  <span className="font-mono text-[10px] text-garage-500">{formatDateTime(report.createdAt)}</span>
                </div>
              ))}
              {reports.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-garage-400">
                  No archived months yet. {totals.reports} stored, {totals.requests} requests tracked.
                </p>
              ) : null}
            </div>
          )}
        </div>

        <div className="border border-signal-red/30 bg-signal-red/5 p-4">
          <div className="mb-2 flex items-center gap-2">
            <ShieldAlert className="size-4 text-signal-red" />
            <p className="text-sm text-offwhite">Cleanup</p>
          </div>
          <p className="text-xs leading-relaxed text-garage-300">
            Purging deletes stored order rows for a month after its totals were archived. Files and receipts are not
            removed. Owner only.
          </p>
          <div className="mt-3">
            <Field label="Archived period">
              <Select value={cleanupPeriod} onChange={(event) => setCleanupPeriod(event.target.value)}>
                <option value="">Choose a month</option>
                {reports.map((report) => (
                  <option key={report.period} value={report.period}>
                    {periodLabel(report.period)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Button
            variant="danger"
            className="mt-3 w-full"
            icon={<AlertTriangle className="size-4" />}
            loading={cleaning}
            onClick={() => void runCleanup()}
            disabled={profile?.role !== 'owner'}
          >
            Purge archived rows
          </Button>
          {profile?.role !== 'owner' ? (
            <p className="mt-2 text-[11px] text-garage-400">Signed in as admin. Cleanup needs the owner account.</p>
          ) : null}
        </div>
      </div>
    </>
  )
}
