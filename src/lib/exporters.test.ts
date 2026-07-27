import { describe, expect, it } from 'vitest'
import { DEMO_EXPECTED_BUYER, DEMO_INVOICES } from '../data/demoInvoices'
import { auditBatch } from './riskRules'
import { buildExportRows, createAuditWorkbook } from './exporters'

const audited = auditBatch(
  DEMO_INVOICES,
  DEMO_EXPECTED_BUYER,
  new Date('2026-07-27T12:00:00'),
)

describe('报销批次导出', () => {
  it('生成汇总、明细与风险三组结构化数据', () => {
    const rows = buildExportRows(audited)
    expect(rows.totals[0].批次发票数).toBe(8)
    expect(rows.details).toHaveLength(8)
    expect(rows.risks.length).toBeGreaterThanOrEqual(8)
    expect(rows.details.some((row) => row.结论 === '阻断')).toBe(true)
  })

  it('生成可序列化的三工作表 xlsx', async () => {
    const { workbook, XLSX } = await createAuditWorkbook(audited)
    expect(workbook.SheetNames).toEqual(['批次汇总', '发票明细', '风险清单'])
    const bytes = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer
    expect(bytes.byteLength).toBeGreaterThan(10_000)
  })

  it('防止单元格公式注入', () => {
    const injected = audited.map((invoice, index) =>
      index === 0 ? { ...invoice, seller: '=HYPERLINK("https://example.invalid")' } : invoice,
    )
    const rows = buildExportRows(injected)
    expect(rows.details[0].销售方.startsWith("'=")).toBe(true)
  })
})
