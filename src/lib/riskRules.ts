import type {
  AuditContext,
  AuditedInvoice,
  InvoiceFields,
  RiskCode,
  RiskResult,
} from '../types'

const BANNED_KEYWORDS = [
  '礼品',
  '购物卡',
  '预付卡',
  '储值卡',
  '会员卡',
  '兑换卡',
  '蛋糕卡',
  '蟹卡',
  '粽子卡',
  '烟',
  '烟草',
  '白酒',
  '红酒',
  '葡萄酒',
  '洋酒',
  '啤酒',
  '茅台',
  '五粮液',
  '泸州老窖',
  '洋河',
  '剑南春',
  '水井坊',
  '郎酒',
  '奢侈品',
  '爱马仕',
  'LV',
  'GUCCI',
  '香奈儿',
  '迪奥',
  '普拉达',
  '卡地亚',
  '劳力士',
  '百达翡丽',
  '欧米茄',
  '劳斯莱斯',
  '高尔夫',
  '美容',
  'SPA',
  '按摩',
  '足疗',
  '健身',
  '体检',
  '游乐',
  '门票',
]

const PERSONAL_EXCEPTIONS = [
  '差旅',
  '交通',
  '住宿',
  '通讯',
  '手机费',
  '火车票',
  '机票',
  '滴滴',
  '高德',
  '地铁',
  '公交',
  '打车',
  '出租车',
  '出行',
  '过路',
  '过桥',
  '停车',
]

const BASIS = {
  BANNED_ITEM: '企业费用内控：礼品卡、烟酒、奢侈消费等通常属于禁止或需特批项目。',
  PERSONAL_RECEIPT: '企业所得税税前扣除与公司报销制度通常要求凭证抬头与费用承担主体一致；差旅等场景按制度例外复核。',
  WRONG_TITLE: '发票购买方名称应与报销主体完整一致，简称、错字或主体不一致会影响凭证合规。',
  DATE_COMPLIANCE: '企业报销通常按会计期间归集；跨年票与未来日期需人工复核或排除。',
  DUPLICATE: '同一发票号码与价税合计重复出现，属于重复报销的高风险特征。',
  AMOUNT_MISMATCH: '票面不含税金额与税额之和应等于价税合计，允许 0.01 元舍入差。',
  IMPOSSIBLE_TAX: '税额不得为负，也不应等于或超过价税合计；异常常意味着票面或解析数据错误。',
  SUSPICIOUS_AMOUNT: '价税合计小于 1 元且仍有税额属于异常金额组合，需要核对是否发生大头小尾或提取错位。',
} satisfies Record<RiskCode, string>

function result(
  code: RiskCode,
  title: string,
  level: RiskResult['level'],
  message: string,
): RiskResult {
  return { code, title, level, message, basis: BASIS[code] }
}

function normalized(value: string): string {
  return value.replace(/[\s（）()]/g, '').toLocaleLowerCase('zh-CN')
}

function checkBannedItem(invoice: InvoiceFields): RiskResult {
  // Ported from production verifier.py: seller + buyer + category + invoice type.
  const haystack = normalized(
    `${invoice.seller} ${invoice.buyer} ${invoice.category} ${invoice.invoiceType}`,
  )
  const keyword = BANNED_KEYWORDS.find((item) => haystack.includes(normalized(item)))
  return keyword
    ? result('BANNED_ITEM', '内控禁止项', 'block', `检测到「${keyword}」，需停止报销并申请特批。`)
    : result('BANNED_ITEM', '内控禁止项', 'pass', '未命中禁止报销关键词。')
}

function checkPersonalReceipt(invoice: InvoiceFields): RiskResult {
  // The production implementation contains a guard typo; this follows its documented intent.
  const text = `${invoice.seller} ${invoice.category} ${invoice.invoiceType}`
  const personal =
    !invoice.buyer.trim() || ['个人', '无', '—', '-'].some((item) => invoice.buyer.includes(item))
  const exception = PERSONAL_EXCEPTIONS.some((item) => text.includes(item))

  if (!personal) {
    return result('PERSONAL_RECEIPT', '个人抬头', 'pass', '购买方为企业主体。')
  }
  if (exception) {
    return result(
      'PERSONAL_RECEIPT',
      '个人抬头',
      'warn',
      '个人抬头但疑似差旅、交通或通讯例外，请按公司制度复核。',
    )
  }
  return result(
    'PERSONAL_RECEIPT',
    '个人抬头',
    'block',
    '个人抬头且不属于已知例外场景，不能直接进入企业报销。',
  )
}

function checkWrongTitle(invoice: InvoiceFields, context: AuditContext): RiskResult {
  const buyer = normalized(invoice.buyer)
  const expected = normalized(context.expectedBuyer)
  const personal = !buyer || ['个人', '无', '—', '-'].some((item) => buyer.includes(normalized(item)))
  const suspiciousTypo = /股份有公司|股份限/.test(invoice.buyer.replace(/\s/g, ''))

  if (personal) {
    return result('WRONG_TITLE', '抬头一致性', 'pass', '个人抬头已由独立规则处理。')
  }
  if (expected && buyer !== expected) {
    return result(
      'WRONG_TITLE',
      '抬头一致性',
      'block',
      `购买方「${invoice.buyer}」与报销主体「${context.expectedBuyer}」不一致。`,
    )
  }
  if (suspiciousTypo) {
    return result('WRONG_TITLE', '抬头一致性', 'warn', `购买方「${invoice.buyer}」疑似存在错字或空格。`)
  }
  return result('WRONG_TITLE', '抬头一致性', 'pass', expected ? '购买方与报销主体一致。' : '未发现常见抬头错字。')
}

function checkDateCompliance(invoice: InvoiceFields, context: AuditContext): RiskResult {
  const invoiceDate = new Date(`${invoice.date}T00:00:00`)
  if (Number.isNaN(invoiceDate.getTime())) {
    return result('DATE_COMPLIANCE', '会计期间', 'warn', '开票日期无法识别，请人工核对。')
  }
  if (invoiceDate > context.currentDate) {
    return result('DATE_COMPLIANCE', '会计期间', 'block', `开票日期 ${invoice.date} 晚于今天。`)
  }
  if (invoiceDate.getFullYear() !== context.currentDate.getFullYear()) {
    return result('DATE_COMPLIANCE', '会计期间', 'warn', `开票年份非 ${context.currentDate.getFullYear()} 年，请复核跨年报销政策。`)
  }
  return result('DATE_COMPLIANCE', '会计期间', 'pass', '开票日期处于本会计年度。')
}

function checkDuplicate(invoice: InvoiceFields, context: AuditContext): RiskResult {
  const duplicates = context.batch.filter(
    (item) =>
      item.invoiceNumber === invoice.invoiceNumber &&
      Math.abs(item.amountWithTax - invoice.amountWithTax) < 0.01,
  )
  return duplicates.length > 1
    ? result(
        'DUPLICATE',
        '重复报销',
        'block',
        `发票号码 ${invoice.invoiceNumber} 与相同金额在本批次出现 ${duplicates.length} 次。`,
      )
    : result('DUPLICATE', '重复报销', 'pass', '本批次未发现相同号码与金额。')
}

function checkAmountMismatch(invoice: InvoiceFields): RiskResult {
  const calculated = invoice.amountWithoutTax + invoice.tax
  const delta = Math.abs(calculated - invoice.amountWithTax)
  return delta > 0.011
    ? result(
        'AMOUNT_MISMATCH',
        '价税勾稽',
        'block',
        `不含税金额 + 税额为 ¥${calculated.toFixed(2)}，与价税合计相差 ¥${delta.toFixed(2)}。`,
      )
    : result('AMOUNT_MISMATCH', '价税勾稽', 'pass', '不含税金额、税额与价税合计勾稽一致。')
}

function checkImpossibleTax(invoice: InvoiceFields): RiskResult {
  const impossible =
    invoice.tax < 0 ||
    (invoice.amountWithTax > 0 && invoice.tax >= invoice.amountWithTax - 0.001)
  return impossible
    ? result(
        'IMPOSSIBLE_TAX',
        '税额异常',
        'block',
        `税额 ¥${invoice.tax.toFixed(2)} 与价税合计 ¥${invoice.amountWithTax.toFixed(2)} 构成不可能税率。`,
      )
    : result('IMPOSSIBLE_TAX', '税额异常', 'pass', '税额处于可解释范围。')
}

function checkSuspiciousAmount(invoice: InvoiceFields): RiskResult {
  return invoice.amountWithTax > 0 && invoice.amountWithTax < 1 && invoice.tax > 0
    ? result(
        'SUSPICIOUS_AMOUNT',
        '异常小额',
        'warn',
        `价税合计仅 ¥${invoice.amountWithTax.toFixed(2)} 且含税额，请核对票面与解析位置。`,
      )
    : result('SUSPICIOUS_AMOUNT', '异常小额', 'pass', '票面金额未触发异常小额组合。')
}

export const RISK_RULES = [
  checkBannedItem,
  checkPersonalReceipt,
  checkWrongTitle,
  checkDateCompliance,
  checkDuplicate,
  checkAmountMismatch,
  checkImpossibleTax,
  checkSuspiciousAmount,
] as const

export function auditInvoice(invoice: InvoiceFields, context: AuditContext): AuditedInvoice {
  const risks = RISK_RULES.map((rule) => rule(invoice, context))
  const status = risks.some((item) => item.level === 'block')
    ? 'blocked'
    : risks.some((item) => item.level === 'warn')
      ? 'warning'
      : 'clean'
  return { ...invoice, risks, status }
}

export function auditBatch(
  invoices: InvoiceFields[],
  expectedBuyer: string,
  currentDate = new Date(),
): AuditedInvoice[] {
  const context = { expectedBuyer, batch: invoices, currentDate }
  return invoices.map((invoice) => auditInvoice(invoice, context))
}
