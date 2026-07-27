import { Ban, CircleCheck, ReceiptText, TriangleAlert } from 'lucide-react'
import type { AuditedInvoice } from '../types'

interface SummaryStripProps {
  invoices: AuditedInvoice[]
  elapsedMs: number | null
}

const money = new Intl.NumberFormat('zh-CN', {
  style: 'currency',
  currency: 'CNY',
  minimumFractionDigits: 2,
})

export function SummaryStrip({ invoices, elapsedMs }: SummaryStripProps) {
  const total = invoices.reduce((sum, invoice) => sum + invoice.amountWithTax, 0)
  const blocked = invoices.filter((invoice) => invoice.status === 'blocked').length
  const warning = invoices.filter((invoice) => invoice.status === 'warning').length
  const clean = invoices.filter((invoice) => invoice.status === 'clean').length

  return (
    <section className="summary-strip" aria-label="批次验真摘要">
      <div className="summary-strip__lead">
        <span className="eyebrow">本批结论</span>
        <strong>{money.format(total)}</strong>
        <span>
          {invoices.length} 张 · {elapsedMs === null ? '即时复核' : elapsedMs < 1000 ? '< 1 秒' : `${(elapsedMs / 1000).toFixed(1)} 秒`}
        </span>
      </div>
      <div className="summary-metric">
        <ReceiptText />
        <span>已解析</span>
        <strong>{invoices.length}</strong>
      </div>
      <div className="summary-metric summary-metric--good">
        <CircleCheck />
        <span>通过</span>
        <strong>{clean}</strong>
      </div>
      <div className="summary-metric summary-metric--warn">
        <TriangleAlert />
        <span>复核</span>
        <strong>{warning}</strong>
      </div>
      <div className="summary-metric summary-metric--block">
        <Ban />
        <span>阻断</span>
        <strong>{blocked}</strong>
      </div>
    </section>
  )
}
