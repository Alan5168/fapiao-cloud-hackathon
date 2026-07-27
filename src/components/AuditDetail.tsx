import {
  Ban,
  Check,
  ChevronDown,
  FileCheck2,
  ShieldAlert,
  TriangleAlert,
} from 'lucide-react'
import type { AuditedInvoice, RiskResult } from '../types'

interface AuditDetailProps {
  invoice: AuditedInvoice
}

const money = new Intl.NumberFormat('zh-CN', {
  style: 'currency',
  currency: 'CNY',
  minimumFractionDigits: 2,
})

function RuleIcon({ risk }: { risk: RiskResult }) {
  if (risk.level === 'block') return <Ban />
  if (risk.level === 'warn') return <TriangleAlert />
  return <Check />
}

export function AuditDetail({ invoice }: AuditDetailProps) {
  const findings = invoice.risks.filter((risk) => risk.level !== 'pass')

  return (
    <article className="audit-detail">
      <header className="audit-detail__header">
        <div>
          <span className="eyebrow">验真报告卡</span>
          <h2>{invoice.seller || '销售方待核'}</h2>
          <p>{invoice.fileName}</p>
        </div>
        <span className={`verdict verdict--${invoice.status}`}>
          {invoice.status === 'clean' ? <FileCheck2 /> : <ShieldAlert />}
          {invoice.status === 'clean'
            ? '可以报销'
            : invoice.status === 'warning'
              ? '人工复核'
              : '暂缓报销'}
        </span>
      </header>

      <section className="invoice-facts" aria-label="票面字段">
        <div>
          <span>价税合计</span>
          <strong>{money.format(invoice.amountWithTax)}</strong>
        </div>
        <div>
          <span>开票日期</span>
          <strong>{invoice.date || '未识别'}</strong>
        </div>
        <div>
          <span>发票号码</span>
          <strong>{invoice.invoiceNumber || '未识别'}</strong>
        </div>
        <div>
          <span>购买方</span>
          <strong>{invoice.buyer || '未识别'}</strong>
        </div>
        <div>
          <span>不含税金额</span>
          <strong>{money.format(invoice.amountWithoutTax)}</strong>
        </div>
        <div>
          <span>税额</span>
          <strong>{money.format(invoice.tax)}</strong>
        </div>
      </section>

      <section className="finding-summary">
        <span className={`finding-summary__number status--${invoice.status}`}>
          {findings.length}
        </span>
        <div>
          <strong>{findings.length ? '项发现需要处理' : '8 项规则全部通过'}</strong>
          <p>
            {findings.length
              ? '先处理阻断项，再决定是否纳入报销批次。'
              : '未发现本地内控异常，仍应按需完成税局官方查验。'}
          </p>
        </div>
      </section>

      <section className="risk-rules" aria-label="八项验真规则">
        {invoice.risks.map((risk) => (
          <details
            className={`risk-rule risk-rule--${risk.level}`}
            key={risk.code}
            open={risk.level !== 'pass'}
          >
            <summary>
              <span className="risk-rule__icon">
                <RuleIcon risk={risk} />
              </span>
              <span className="risk-rule__title">
                <strong>{risk.title}</strong>
                <small>{risk.message}</small>
              </span>
              <span className={`risk-rule__label risk-rule__label--${risk.level}`}>
                {risk.level === 'pass' ? '通过' : risk.level === 'warn' ? '复核' : '阻断'}
              </span>
              <ChevronDown className="risk-rule__chevron" />
            </summary>
            <p>
              <span>审计依据</span>
              {risk.basis}
            </p>
          </details>
        ))}
      </section>
    </article>
  )
}
