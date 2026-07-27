import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { InvoiceFields, InvoiceSource, ParseResult } from '../types'

const MAX_FILE_BYTES = 20 * 1024 * 1024
const MAX_OFD_XML_BYTES = 30 * 1024 * 1024

function firstMatch(text: string, patterns: RegExp[]): string {
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match?.[1]) return match[1].trim()
  }
  return ''
}

function normalizeDate(value: string): string {
  const match = value.match(/(\d{4})[-年/.](\d{1,2})[-月/.](\d{1,2})/)
  return match
    ? `${match[1]}-${Number(match[2]).toString().padStart(2, '0')}-${Number(match[3]).toString().padStart(2, '0')}`
    : value
}

function toAmount(value: string): number {
  const amount = Number(value.replace(/[¥￥,\s]/g, ''))
  return Number.isFinite(amount) ? amount : 0
}

function extractNamedAmount(text: string, labels: string[]): number {
  const escaped = labels.join('|')
  return toAmount(
    firstMatch(text, [
      new RegExp(`(?:${escaped})[^\\d¥￥-]{0,36}[¥￥]?\\s*(-?[\\d,]+(?:\\.\\d{1,2})?)`, 'i'),
    ]),
  )
}

function inferCompanyNames(text: string): string[] {
  const matches = text.match(
    /[\u3400-\u9fffA-Za-z0-9（）()·]{2,42}(?:有限责任公司|股份有限公司|有限公司|事务所|研究院|中心|商行|经营部)/g,
  )
  return [...new Set(matches ?? [])]
}

export function parseInvoiceText(
  text: string,
  fileName: string,
  source: InvoiceSource,
): InvoiceFields | undefined {
  if (text.trim().length < 10) return undefined

  const compact = text.replace(/\u00a0/g, ' ')
  const invoiceNumber = firstMatch(compact, [
    /发票号码[：:\s]*([0-9]{20})/,
    /\b([0-9]{20})\b/,
  ])
  const invoiceCode = firstMatch(compact, [
    /发票代码[：:\s]*([0-9A-Z]{8,20})/i,
    /\b([0-9]{12})\b/,
  ])
  const date = normalizeDate(
    firstMatch(compact, [
      /开票日期[：:\s]*(\d{4}[-年/.]\d{1,2}[-月/.]\d{1,2}日?)/,
      /(\d{4}年\d{1,2}月\d{1,2}日)/,
    ]),
  )

  let buyer = firstMatch(compact, [
    /(?:购买方|购方)(?:名称)?[：:\s]*([^\n|]{2,60})/,
    /购买方信息[\s\S]{0,30}?名称[：:\s]*([^\n|]{2,60})/,
  ])
  let seller = firstMatch(compact, [
    /(?:销售方|销方)(?:名称)?[：:\s]*([^\n|]{2,60})/,
    /销售方信息[\s\S]{0,30}?名称[：:\s]*([^\n|]{2,60})/,
  ])
  const companies = inferCompanyNames(compact)
  if (!buyer && companies[0]) buyer = companies[0]
  if (!seller && companies[1]) seller = companies[1]

  const buyerTaxId = firstMatch(compact, [
    /(?:购买方|购方)[\s\S]{0,100}?(?:统一社会信用代码|纳税人识别号)[：:\s]*([0-9A-Z-]{8,24})/i,
  ])
  const sellerTaxId = firstMatch(compact, [
    /(?:销售方|销方)[\s\S]{0,100}?(?:统一社会信用代码|纳税人识别号)[：:\s]*([0-9A-Z-]{8,24})/i,
  ])
  const category = firstMatch(compact, [
    /(?:项目名称|货物或应税劳务、服务名称)[：:\s]*([^\n|]{2,60})/,
  ])
  const invoiceType = firstMatch(compact, [
    /发票类型[：:\s]*([^\n|]{2,40})/,
    /((?:电子|数电)?(?:增值税)?(?:专用|普通)发票)/,
  ])

  let amountWithoutTax = extractNamedAmount(compact, ['不含税金额', '金额合计', '合计金额'])
  let tax = extractNamedAmount(compact, ['税额合计', '合计税额', '税额'])
  let amountWithTax = extractNamedAmount(compact, ['价税合计', '小写'])

  const currencyAmounts = [...compact.matchAll(/[¥￥]\s*(-?[\d,]+(?:\.\d{1,2})?)/g)]
    .map((match) => toAmount(match[1]))
    .filter((amount) => amount >= 0)
    .sort((a, b) => a - b)

  if (!amountWithTax && currencyAmounts.length) amountWithTax = currencyAmounts.at(-1) ?? 0
  if (!tax && currencyAmounts.length > 1) {
    const candidate = currencyAmounts[0]
    if (candidate < amountWithTax * 0.3) tax = candidate
  }
  if (!amountWithoutTax && amountWithTax > 0) amountWithoutTax = Math.max(0, amountWithTax - tax)

  const required = [invoiceNumber, date, seller, amountWithTax > 0]
  const parseConfidence = required.filter(Boolean).length / required.length

  return {
    id: crypto.randomUUID(),
    fileName,
    source,
    invoiceNumber,
    invoiceCode: invoiceCode || undefined,
    date,
    seller,
    sellerTaxId: sellerTaxId || undefined,
    buyer,
    buyerTaxId: buyerTaxId || undefined,
    category: category || '未分类',
    invoiceType: invoiceType || (source === 'ofd' ? 'OFD 电子发票' : '电子发票'),
    amountWithoutTax,
    tax,
    amountWithTax,
    parseConfidence,
  }
}

async function extractPdfText(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl
  const data = new Uint8Array(await file.arrayBuffer())
  const document = await pdfjs.getDocument({ data }).promise
  const pages: string[] = []
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber)
    const content = await page.getTextContent()
    pages.push(
      content.items
        .map((item) => ('str' in item ? item.str : ''))
        .filter(Boolean)
        .join('\n'),
    )
  }
  return pages.join('\n')
}

async function extractOfdText(file: File): Promise<string> {
  const { default: JSZip } = await import('jszip')
  const archive = await JSZip.loadAsync(await file.arrayBuffer())
  const xmlEntries = Object.values(archive.files).filter(
    (entry) => !entry.dir && entry.name.toLowerCase().endsWith('.xml'),
  )
  if (!xmlEntries.length) throw new Error('OFD 内未找到 XML 文档')

  let totalBytes = 0
  const fragments: string[] = []
  for (const entry of xmlEntries) {
    const xmlText = await entry.async('text')
    totalBytes += new Blob([xmlText]).size
    if (totalBytes > MAX_OFD_XML_BYTES) throw new Error('OFD 解包内容超过 30 MB 安全上限')

    const document = new DOMParser().parseFromString(xmlText, 'application/xml')
    const parseError = document.querySelector('parsererror')
    if (parseError) continue
    const nodes = Array.from(document.getElementsByTagName('*')).filter((node) =>
      ['TextCode', 'Text'].includes(node.localName),
    )
    for (const node of nodes) {
      const value = node.getAttribute('Content') ?? node.textContent ?? ''
      if (value.trim()) fragments.push(value.trim())
    }
  }
  return fragments.join('\n')
}

export async function parseInvoiceFile(file: File): Promise<ParseResult> {
  if (file.size > MAX_FILE_BYTES) {
    return { error: `${file.name} 超过 20 MB 本地解析上限。` }
  }

  const extension = file.name.split('.').pop()?.toLowerCase()
  if (['png', 'jpg', 'jpeg', 'webp', 'heic'].includes(extension ?? '')) {
    return {
      unsupported: true,
      error: `${file.name} 是图片票。v1 不上传云端，图片 OCR 入口已预留。`,
    }
  }

  try {
    if (extension === 'pdf') {
      const invoice = parseInvoiceText(await extractPdfText(file), file.name, 'pdf')
      return invoice
        ? { invoice }
        : { error: `${file.name} 没有可搜索文本；扫描型 PDF 暂不支持。` }
    }
    if (extension === 'ofd') {
      const invoice = parseInvoiceText(await extractOfdText(file), file.name, 'ofd')
      return invoice ? { invoice } : { error: `${file.name} 未提取到可识别的发票字段。` }
    }
    return { unsupported: true, error: `${file.name} 不是支持的 PDF/OFD 格式。` }
  } catch (error) {
    return {
      error: `${file.name} 解析失败：${error instanceof Error ? error.message : '未知错误'}`,
    }
  }
}
