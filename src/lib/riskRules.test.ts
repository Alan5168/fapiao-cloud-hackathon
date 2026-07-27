import { describe, expect, it } from 'vitest'
import type { AuditContext, InvoiceFields, RiskCode } from '../types'
import { auditInvoice, RISK_RULES } from './riskRules'

const base: InvoiceFields = {
  id: 'base',
  fileName: '合成测试票.pdf',
  source: 'demo',
  invoiceNumber: '25000000000000000001',
  date: '2026-06-18',
  seller: '云舟办公服务有限公司',
  buyer: '澄明创新科技有限公司',
  category: '办公服务',
  invoiceType: '数电普通发票',
  amountWithoutTax: 100,
  tax: 6,
  amountWithTax: 106,
  parseConfidence: 1,
}

const context = (batch = [base], expectedBuyer = base.buyer): AuditContext => ({
  expectedBuyer,
  batch,
  currentDate: new Date('2026-07-27T12:00:00'),
})

function risk(invoice: InvoiceFields, code: RiskCode, ctx = context()): string {
  return auditInvoice(invoice, ctx).risks.find((item) => item.code === code)!.level
}

describe('审计级 8 项验真规则', () => {
  it('恰好注册 8 条纯函数规则', () => {
    expect(RISK_RULES).toHaveLength(8)
  })

  it('1 内控禁止项：命中烟酒关键词', () => {
    expect(risk({ ...base, category: '高端白酒礼盒' }, 'BANNED_ITEM')).toBe('block')
  })

  it('1 内控禁止项：办公服务不命中', () => {
    expect(risk(base, 'BANNED_ITEM')).toBe('pass')
  })

  it('2 个人抬头：非例外场景阻断', () => {
    expect(risk({ ...base, buyer: '个人' }, 'PERSONAL_RECEIPT')).toBe('block')
  })

  it('2 个人抬头：交通例外提示复核', () => {
    expect(risk({ ...base, buyer: '个人', category: '交通出行' }, 'PERSONAL_RECEIPT')).toBe('warn')
  })

  it('2 个人抬头：企业抬头通过', () => {
    expect(risk(base, 'PERSONAL_RECEIPT')).toBe('pass')
  })

  it('3 抬头一致性：与报销主体不同则阻断', () => {
    expect(risk({ ...base, buyer: '另一家合成公司有限公司' }, 'WRONG_TITLE')).toBe('block')
  })

  it('3 抬头一致性：完整一致则通过', () => {
    expect(risk(base, 'WRONG_TITLE')).toBe('pass')
  })

  it('4 会计期间：跨年票提示复核', () => {
    expect(risk({ ...base, date: '2025-12-31' }, 'DATE_COMPLIANCE')).toBe('warn')
  })

  it('4 会计期间：本年票通过', () => {
    expect(risk(base, 'DATE_COMPLIANCE')).toBe('pass')
  })

  it('5 重复报销：相同号码与金额成对阻断', () => {
    const duplicate = { ...base, id: 'duplicate' }
    expect(risk(base, 'DUPLICATE', context([base, duplicate]))).toBe('block')
  })

  it('5 重复报销：号码相同但金额不同不命中', () => {
    const changed = { ...base, id: 'changed', amountWithTax: 107 }
    expect(risk(base, 'DUPLICATE', context([base, changed]))).toBe('pass')
  })

  it('6 价税勾稽：金额不一致阻断', () => {
    expect(risk({ ...base, amountWithTax: 120 }, 'AMOUNT_MISMATCH')).toBe('block')
  })

  it('6 价税勾稽：允许一分钱舍入误差', () => {
    expect(risk({ ...base, amountWithTax: 106.01 }, 'AMOUNT_MISMATCH')).toBe('pass')
  })

  it('7 税额异常：税额等于价税合计阻断', () => {
    expect(risk({ ...base, amountWithoutTax: 0, tax: 106 }, 'IMPOSSIBLE_TAX')).toBe('block')
  })

  it('7 税额异常：正常税额通过', () => {
    expect(risk(base, 'IMPOSSIBLE_TAX')).toBe('pass')
  })

  it('8 异常小额：小于一元且有税额提示', () => {
    expect(
      risk(
        { ...base, amountWithoutTax: 0.47, tax: 0.03, amountWithTax: 0.5 },
        'SUSPICIOUS_AMOUNT',
      ),
    ).toBe('warn')
  })

  it('8 异常小额：正常金额通过', () => {
    expect(risk(base, 'SUSPICIOUS_AMOUNT')).toBe('pass')
  })
})
