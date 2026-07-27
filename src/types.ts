export type InvoiceSource = 'pdf' | 'ofd' | 'image' | 'demo'

export interface InvoiceFields {
  id: string
  fileName: string
  source: InvoiceSource
  invoiceNumber: string
  invoiceCode?: string
  date: string
  seller: string
  sellerTaxId?: string
  buyer: string
  buyerTaxId?: string
  category: string
  invoiceType: string
  amountWithoutTax: number
  tax: number
  amountWithTax: number
  parseConfidence: number
  note?: string
}

export type RiskLevel = 'block' | 'warn' | 'pass'

export type RiskCode =
  | 'BANNED_ITEM'
  | 'PERSONAL_RECEIPT'
  | 'WRONG_TITLE'
  | 'DATE_COMPLIANCE'
  | 'DUPLICATE'
  | 'AMOUNT_MISMATCH'
  | 'IMPOSSIBLE_TAX'
  | 'SUSPICIOUS_AMOUNT'

export interface RiskResult {
  code: RiskCode
  title: string
  level: RiskLevel
  message: string
  basis: string
}

export interface AuditedInvoice extends InvoiceFields {
  risks: RiskResult[]
  status: 'blocked' | 'warning' | 'clean'
}

export interface AuditContext {
  expectedBuyer: string
  batch: InvoiceFields[]
  currentDate: Date
}

export interface ParseResult {
  invoice?: InvoiceFields
  error?: string
  unsupported?: boolean
}
