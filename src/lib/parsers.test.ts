import { describe, expect, it } from 'vitest'
import { parseInvoiceText } from './parsers'

const sample = `
电子发票（普通发票）
发票号码：25000000000000000999
开票日期：2026年07月18日
购买方名称：澄明创新科技有限公司（合成）
销售方名称：云舟办公服务有限公司（合成）
项目名称：办公协作服务
不含税金额：￥100.00
税额：￥6.00
价税合计（小写）：￥106.00
`

describe('浏览器文本解析', () => {
  it('从数电票文本层提取核心字段', () => {
    const invoice = parseInvoiceText(sample, '合成票.pdf', 'pdf')
    expect(invoice?.invoiceNumber).toBe('25000000000000000999')
    expect(invoice?.date).toBe('2026-07-18')
    expect(invoice?.buyer).toContain('澄明创新科技')
    expect(invoice?.seller).toContain('云舟办公服务')
    expect(invoice?.amountWithoutTax).toBe(100)
    expect(invoice?.tax).toBe(6)
    expect(invoice?.amountWithTax).toBe(106)
    expect(invoice?.parseConfidence).toBe(1)
  })

  it('文本不足时返回 undefined', () => {
    expect(parseInvoiceText('空票', '空票.pdf', 'pdf')).toBeUndefined()
  })
})
