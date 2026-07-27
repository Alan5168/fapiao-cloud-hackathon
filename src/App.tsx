import { startTransition, useDeferredValue, useState } from 'react'
import {
  Download,
  Eraser,
  FileDown,
  LockKeyhole,
  Paperclip,
  Printer,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { AuditDetail } from './components/AuditDetail'
import { InvoiceList } from './components/InvoiceList'
import { PrintReport } from './components/PrintReport'
import { SummaryStrip } from './components/SummaryStrip'
import { UploadZone } from './components/UploadZone'
import { DEMO_EXPECTED_BUYER, DEMO_INVOICES } from './data/demoInvoices'
import { exportAuditWorkbook, printAuditReport } from './lib/exporters'
import { parseInvoiceFile } from './lib/parsers'
import { auditBatch } from './lib/riskRules'
import type { InvoiceFields } from './types'

function App() {
  const [invoices, setInvoices] = useState<InvoiceFields[]>([])
  const [expectedBuyer, setExpectedBuyer] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [processing, setProcessing] = useState(false)
  const [elapsedMs, setElapsedMs] = useState<number | null>(null)
  const [messages, setMessages] = useState<string[]>([])
  const [exporting, setExporting] = useState(false)
  const deferredBuyer = useDeferredValue(expectedBuyer)
  const auditedInvoices = auditBatch(invoices, deferredBuyer)
  const selectedInvoice =
    auditedInvoices.find((invoice) => invoice.id === selectedId) ?? auditedInvoices[0]
  const hasInvoices = auditedInvoices.length > 0

  const loadDemo = () => {
    const started = performance.now()
    const demo = DEMO_INVOICES.map((invoice) => ({ ...invoice }))
    startTransition(() => {
      setExpectedBuyer(DEMO_EXPECTED_BUYER)
      setInvoices(demo)
      setSelectedId(demo[0].id)
      setMessages([])
      setElapsedMs(performance.now() - started)
    })
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
  }

  const addFiles = async (files: File[]) => {
    if (!files.length) return
    const started = performance.now()
    setProcessing(true)
    setMessages([])
    const results = await Promise.all(files.map(parseInvoiceFile))
    const parsed = results.flatMap((result) => (result.invoice ? [result.invoice] : []))
    const nextMessages = results.flatMap((result) => (result.error ? [result.error] : []))

    startTransition(() => {
      const isFirstBatch = invoices.length === 0
      setInvoices((current) => [...current, ...parsed])
      if (!selectedId && parsed[0]) setSelectedId(parsed[0].id)
      if (!expectedBuyer) {
        const businessBuyer = parsed.find(
          (invoice) => invoice.buyer && !invoice.buyer.includes('个人'),
        )?.buyer
        if (businessBuyer) setExpectedBuyer(businessBuyer)
      }
      setMessages(nextMessages)
      setElapsedMs(performance.now() - started)
      setProcessing(false)
      if (isFirstBatch && parsed.length) {
        requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
      }
    })
  }

  const clearBatch = () => {
    setInvoices([])
    setSelectedId('')
    setExpectedBuyer('')
    setElapsedMs(null)
    setMessages([])
  }

  const exportExcel = async () => {
    setExporting(true)
    try {
      await exportAuditWorkbook(auditedInvoices)
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      <div className="app-shell">
        <header className="topbar">
          <a className="wordmark" href="#top" aria-label="发票夹子·云版首页">
            <span className="wordmark__mark">
              <Paperclip />
            </span>
            <span>
              发票夹子
              <small>云版</small>
            </span>
          </a>
          <div className="topbar__privacy">
            <LockKeyhole size={15} />
            零上传 · 零留存
          </div>
        </header>

        <main id="top">
          {!hasInvoices ? (
            <section className="hero">
              <div className="hero__story">
                <span className="eyebrow hero__eyebrow">A former auditor’s field tool</span>
                <h1>
                  发票夹子
                  <span>·云版</span>
                </h1>
                <p className="hero__headline">把一摞发票，变成一张能签字的报告。</p>
                <p className="hero__description">
                  前普华永道审计员把自己的报销痛点做成工具：
                  PDF / OFD 在浏览器本地解析，8 项内控规则逐张验真。
                </p>
                <div className="hero__assurance">
                  <ShieldCheck />
                  <span>
                    <strong>文件不会上传</strong>
                    关闭页面，票据与结果即从当前会话消失
                  </span>
                </div>
              </div>

              <div className="hero__interaction">
                <div className="invoice-visual" aria-hidden="true">
                  <span className="invoice-visual__stub">¥</span>
                  <span className="invoice-visual__number">08</span>
                  <span className="invoice-visual__label">AUDIT CHECKS</span>
                  <span className="invoice-visual__line invoice-visual__line--a" />
                  <span className="invoice-visual__line invoice-visual__line--b" />
                  <span className="invoice-visual__seal">LOCAL</span>
                </div>
                <UploadZone processing={processing} onFiles={addFiles} onDemo={loadDemo} />
              </div>
            </section>
          ) : (
            <section className="workspace">
              <div className="workspace__heading">
                <div>
                  <span className="eyebrow">报销批次 / Local audit</span>
                  <h1>这批票，哪里不能签？</h1>
                </div>
                <div className="workspace__actions">
                  <button
                    className="button button--secondary"
                    type="button"
                    onClick={exportExcel}
                    disabled={exporting}
                  >
                    {exporting ? <Download className="animate-pulse" /> : <FileDown />}
                    {exporting ? '生成中' : '导出 Excel'}
                  </button>
                  <button className="button button--secondary" type="button" onClick={printAuditReport}>
                    <Printer />
                    汇总 PDF
                  </button>
                  <button className="icon-button" type="button" onClick={clearBatch} aria-label="清空批次">
                    <Eraser />
                  </button>
                </div>
              </div>

              <div className="entity-field">
                <label htmlFor="expected-buyer">报销主体</label>
                <input
                  id="expected-buyer"
                  value={expectedBuyer}
                  onChange={(event) => setExpectedBuyer(event.target.value)}
                  placeholder="输入公司完整抬头，用于一致性校验"
                />
                <span>更改后 8 项规则即时重跑</span>
              </div>

              <SummaryStrip invoices={auditedInvoices} elapsedMs={elapsedMs} />

              {messages.length > 0 && (
                <div className="message-panel" role="status" aria-live="polite">
                  <strong>有 {messages.length} 个文件未加入批次</strong>
                  {messages.map((message) => (
                    <p key={message}>{message}</p>
                  ))}
                </div>
              )}

              <div className="workspace__grid">
                <div className="workspace__rail">
                  <UploadZone compact processing={processing} onFiles={addFiles} onDemo={loadDemo} />
                  <InvoiceList
                    invoices={auditedInvoices}
                    selectedId={selectedInvoice?.id ?? ''}
                    onSelect={setSelectedId}
                  />
                </div>
                {selectedInvoice && <AuditDetail invoice={selectedInvoice} />}
              </div>
            </section>
          )}

          <section className="privacy-proof">
            <div className="privacy-proof__mark">
              <Sparkles />
              <span>Privacy by architecture</span>
            </div>
            <div>
              <h2>不是“承诺不看”，是架构上看不到。</h2>
              <p>
                PDF 文本层由 pdf.js 读取，OFD 由 JSZip 解包 XML；解析、验真、汇总都在当前浏览器完成。
                没有后端、数据库、账号或 API key。
              </p>
            </div>
          </section>
        </main>

        <footer className="site-footer">
          <span>发票夹子·云版 v0.1</span>
          <p>本工具执行本地内控预审，不替代国家税务总局发票查验或企业财税专业判断。</p>
        </footer>
      </div>
      <PrintReport invoices={auditedInvoices} expectedBuyer={expectedBuyer} />
    </>
  )
}

export default App
