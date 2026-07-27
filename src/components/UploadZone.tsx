import { useRef, useState } from 'react'
import { FileUp, Image, LockKeyhole, Play, ScanLine } from 'lucide-react'

interface UploadZoneProps {
  compact?: boolean
  processing: boolean
  onFiles: (files: File[]) => void
  onDemo: () => void
}

export function UploadZone({
  compact = false,
  processing,
  onFiles,
  onDemo,
}: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const pickFiles = (files: FileList | null) => {
    if (files?.length) onFiles(Array.from(files))
  }

  return (
    <section
      className={`upload-zone ${compact ? 'upload-zone--compact' : ''} ${dragging ? 'is-dragging' : ''}`}
      onDragEnter={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={(event) => {
        if (event.currentTarget === event.target) setDragging(false)
      }}
      onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        pickFiles(event.dataTransfer.files)
      }}
      aria-label="发票文件上传区"
    >
      <input
        ref={inputRef}
        className="sr-only"
        type="file"
        accept=".pdf,.ofd,.png,.jpg,.jpeg,.webp,.heic"
        multiple
        onChange={(event) => {
          pickFiles(event.target.files)
          event.target.value = ''
        }}
      />

      <div className="upload-zone__scan" aria-hidden="true" />
      <div className="upload-zone__top">
        <span className="upload-zone__icon">
          {processing ? <ScanLine className="animate-pulse" /> : <FileUp />}
        </span>
        <span className="privacy-mark">
          <LockKeyhole size={14} />
          仅在此浏览器
        </span>
      </div>

      <div className="upload-zone__copy">
        <h2>{processing ? '正在本地拆票…' : compact ? '继续加入发票' : '把发票放到这里'}</h2>
        <p>
          {compact
            ? 'PDF / OFD 会加入当前批次重新验真'
            : '拖入数电票 PDF 或 OFD；文件不会离开你的设备。'}
        </p>
      </div>

      <div className="upload-zone__actions">
        <button
          className="button button--primary"
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={processing}
        >
          <FileUp size={17} />
          {processing ? '解析中' : '选择发票'}
        </button>
        <button className="button button--ghost" type="button" onClick={onDemo} disabled={processing}>
          <Play size={16} fill="currentColor" />
          一键演示
        </button>
      </div>

      <div className="upload-zone__formats">
        <span>PDF 文本层</span>
        <span>OFD 原生 XML</span>
        <span className="is-muted">
          <Image size={13} />
          图片 OCR 开发中
        </span>
      </div>
    </section>
  )
}
