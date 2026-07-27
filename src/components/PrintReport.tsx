import type { AuditedInvoice } from '../types'

interface PrintReportProps {
  invoices: AuditedInvoice[]
  expectedBuyer: string
}

const money = new Intl.NumberFormat('zh-CN', {
  style: 'currency',
  currency: 'CNY',
  minimumFractionDigits: 2,
})

export function PrintReport({ invoices, expectedBuyer }: PrintReportProps) {
  const total = invoices.reduce((sum, invoice) => sum + invoice.amountWithTax, 0)

  return (
    <section className="print-report">
      <header>
        <span>发票夹子·云版</span>
        <h1>报销批次内控验真汇总</h1>
        <p>
          报销主体：{expectedBuyer || '未设置'} · 生成时间：
          {new Date().toLocaleString('zh-CN')}
        </p>
      </header>
      <div className="print-report__summary">
        <strong>{invoices.length} 张发票</strong>
        <strong>{money.format(total)}</strong>
        <span>阻断 {invoices.filter((item) => item.status === 'blocked').length} 张</span>
      </div>
      <table>
        <thead>
          <tr>
            <th>日期</th>
            <th>销售方</th>
            <th>发票号码</th>
            <th>价税合计</th>
            <th>结论</th>
            <th>发现</th>
          </tr>
        </thead>
        <tbody>
          {invoices.map((invoice) => (
            <tr key={invoice.id}>
              <td>{invoice.date}</td>
              <td>{invoice.seller}</td>
              <td>{invoice.invoiceNumber}</td>
              <td>{money.format(invoice.amountWithTax)}</td>
              <td>{invoice.status === 'clean' ? '通过' : invoice.status === 'warning' ? '复核' : '阻断'}</td>
              <td>
                {invoice.risks
                  .filter((risk) => risk.level !== 'pass')
                  .map((risk) => risk.title)
                  .join('、') || '无'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <footer>本报告为浏览器本地内控预审结果，不替代国家税务总局发票查验。</footer>
    </section>
  )
}
