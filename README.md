# 发票夹子·云版

一个 mobile-first、纯浏览器运行的发票内控预审工具。数电票 PDF 与 OFD
在当前浏览器内完成解析，随后执行 8 项风控规则，生成报告卡、Excel 报销批次与
可打印的 PDF 汇总页。

> 前普华永道审计员把自己的报销痛点做成工具：8 张发票，1 分钟内完成内控预审。

## 本地运行

```bash
npm install
npm run dev
```

浏览器打开 Vite 输出的本地地址。无需后端、数据库、账号或 API key。

## 验证

```bash
npm test
npm run lint
npm run build
```

## 支持范围

- 数电票 PDF：pdf.js 提取文本层。
- OFD：JSZip 解包，浏览器 `DOMParser` 读取 XML 文本。
- 图片与扫描型 PDF：v1 只保留入口并明确提示，尚不做 OCR。
- 导出：SheetJS 生成三工作表 Excel；浏览器打印样式生成汇总 PDF。

## 隐私架构

文件不上传服务器。应用没有后端、数据库、登录或遥测；关闭页面后，当前会话数据
随页面状态一起消失。合成演示数据全部为虚构名称、虚构号码和 `DEMO-*` 标识，
仓库中不包含任何真实票据或真实税号。

## 项目边界

本工具执行本地内控预审，不替代国家税务总局发票查验、企业报销制度或财税专业判断。

- [评委向用户手册](docs/user-manual.md)
- [提交材料草稿](docs/submission-draft.md)
- [接力状态](PROJECT_STATE.md)
