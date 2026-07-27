import type { AuditedInvoice } from '../types'
import type { WorkBook } from 'xlsx'

function protectCell(value: string): string {
  return /^[=+\-@]/.test(value) ? `'${value}` : value
}

function dateStamp(): string {
  return new Date().toISOString().slice(0, 10)
}

export function buildExportRows(invoices: AuditedInvoice[]) {
  const details = invoices.map((invoice) => ({
    文件名: protectCell(invoice.fileName),
    发票号码: protectCell(invoice.invoiceNumber),
    开票日期: invoice.date,
    销售方: protectCell(invoice.seller),
    购买方: protectCell(invoice.buyer),
    费用类型: protectCell(invoice.category),
    不含税金额: invoice.amountWithoutTax,
    税额: invoice.tax,
    价税合计: invoice.amountWithTax,
    结论: invoice.status === 'blocked' ? '阻断' : invoice.status === 'warning' ? '复核' : '通过',
    风险项: protectCell(
      invoice.risks
        .filter((risk) => risk.level !== 'pass')
        .map((risk) => risk.title)
        .join('；'),
    ),
  }))
  const risks = invoices.flatMap((invoice) =>
    invoice.risks
      .filter((risk) => risk.level !== 'pass')
      .map((risk) => ({
        发票号码: protectCell(invoice.invoiceNumber),
        文件名: protectCell(invoice.fileName),
        级别: risk.level === 'block' ? '阻断' : '复核',
        规则: risk.title,
        发现: protectCell(risk.message),
        审计依据: protectCell(risk.basis),
      })),
  )
  const totals = [
    {
      批次发票数: invoices.length,
      价税合计: invoices.reduce((sum, invoice) => sum + invoice.amountWithTax, 0),
      通过: invoices.filter((invoice) => invoice.status === 'clean').length,
      待复核: invoices.filter((invoice) => invoice.status === 'warning').length,
      已阻断: invoices.filter((invoice) => invoice.status === 'blocked').length,
      生成时间: new Date().toLocaleString('zh-CN'),
    },
  ]
  return { details, risks, totals }
}

export async function createAuditWorkbook(
  invoices: AuditedInvoice[],
): Promise<{ workbook: WorkBook; XLSX: typeof import('xlsx') }> {
  const XLSX = await import('xlsx')
  const { details, risks, totals } = buildExportRows(invoices)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(totals), '批次汇总')
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(details), '发票明细')
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(risks), '风险清单')
  return { workbook, XLSX }
}

export async function exportAuditWorkbook(invoices: AuditedInvoice[]): Promise<void> {
  const { workbook, XLSX } = await createAuditWorkbook(invoices)
  const fileName = `发票夹子_报销批次_${dateStamp()}.xlsx`
  const bytes = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer
  const url = URL.createObjectURL(
    new Blob([bytes], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
  )
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000)
}

export function printAuditReport(): void {
  window.print()
}
