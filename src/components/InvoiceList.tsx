import { ChevronRight, FileText } from 'lucide-react'
import type { AuditedInvoice } from '../types'

interface InvoiceListProps {
  invoices: AuditedInvoice[]
  selectedId: string
  onSelect: (id: string) => void
}

const money = new Intl.NumberFormat('zh-CN', {
  style: 'currency',
  currency: 'CNY',
  minimumFractionDigits: 2,
})

const statusLabel = {
  blocked: '阻断',
  warning: '复核',
  clean: '通过',
} as const

export function InvoiceList({ invoices, selectedId, onSelect }: InvoiceListProps) {
  return (
    <section className="invoice-list" aria-label="发票批次列表">
      <header>
        <div>
          <span className="eyebrow">批次清单</span>
          <h2>逐张过票</h2>
        </div>
        <span className="invoice-list__count">{invoices.length}</span>
      </header>

      <div className="invoice-list__items">
        {invoices.map((invoice, index) => (
          <button
            type="button"
            key={invoice.id}
            className={`invoice-row ${selectedId === invoice.id ? 'is-selected' : ''}`}
            onClick={() => onSelect(invoice.id)}
          >
            <span className={`invoice-row__status status--${invoice.status}`} aria-hidden="true" />
            <span className="invoice-row__file">
              <FileText size={17} />
              <span>
                <strong>{invoice.seller || `未识别销售方 #${index + 1}`}</strong>
                <small>
                  {invoice.date || '日期待核'} · {invoice.invoiceNumber.slice(-8) || '号码待核'}
                </small>
              </span>
            </span>
            <span className="invoice-row__amount">
              <strong>{money.format(invoice.amountWithTax)}</strong>
              <small className={`text--${invoice.status}`}>{statusLabel[invoice.status]}</small>
            </span>
            <ChevronRight size={17} className="invoice-row__chevron" />
          </button>
        ))}
      </div>
    </section>
  )
}
