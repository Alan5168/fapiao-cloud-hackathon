# PROJECT_STATE — 发票夹子·云版

> Canonical handoff for `projects/fapiao-cloud/`
> Last writeback: 2026-07-27（Codex Desktop）

## Status

**BUILD_READY_FOR_COO_VALIDATION**

本地 v0.1 已完成：mobile-first 静态应用、PDF/OFD 浏览器解析、8 项风控、合成演示、
Excel/打印导出、单测、用户手册与提交草稿。未部署、未建远端、未提交比赛、未发帖。

## Completed

- Vite + React + TypeScript + Tailwind 工程，独立本地 git 仓；
- pdf.js 读取数电票 PDF 文本层；
- JSZip + DOMParser 解包 OFD XML；
- 8 条 TypeScript 纯函数规则与逐条命中/不命中单测；
- 8 张虚构合成演示票，结果：1 通过 / 1 复核 / 6 阻断；
- 报销主体即时重算；
- 逐票报告卡与审计依据；
- SheetJS 三工作表 Excel；公式注入防护；
- A4 横向打印/PDF 汇总；
- 375px 与桌面浏览器实测；
- `docs/user-manual.md` 与 `docs/submission-draft.md`。

## Verification evidence

执行时间：2026-07-27

```text
$ npm test
Test Files  3 passed (3)
Tests       23 passed (23)

$ npm run lint
eslint .  → exit 0

$ npm run build
vite v6.4.3
✓ 1596 modules transformed.
dist/index.html                              0.64 kB │ gzip:   0.44 kB
dist/assets/pdf.worker.min-yatZIOMy.mjs  1,375.84 kB
dist/assets/index-DBmNcZTF.css              22.98 kB │ gzip:   6.08 kB
dist/assets/jszip.min-DvbXqdIg.js           97.75 kB │ gzip:  30.27 kB
dist/assets/index-DNPXDO_7.js              234.17 kB │ gzip:  73.90 kB
dist/assets/pdf-CcZYcL52.js                365.16 kB │ gzip: 107.44 kB
dist/assets/xlsx-BGhuli8m.js               500.10 kB │ gzip: 161.74 kB
✓ built in 1.46s

$ npm audit --omit=dev --audit-level=high
found 0 vulnerabilities
```

浏览器实测：

- 桌面首屏无控制台 error/warn；
- 一键演示生成 8 张批次，计数 8 / 1 / 1 / 6；
- 375×812 首屏及工作台无横向溢出；
- 演示切换后 `scrollY = 0`（已修复首轮保留滚动位置问题）；
- 更改报销主体后，整批从 1 / 1 / 6 即时重算为 0 / 0 / 8；
- 通过页面文件选择器上传仓内合成 OFD，解析出合成销售方与 ¥106.00，结论
  1 通过 / 0 复核 / 0 阻断；
- Excel 生产代码生成 3 工作表、可序列化 xlsx > 10 KB；内置浏览器未暴露 Blob
  下载事件，但控制台无错误，下载实现为标准 `<a download>` Blob 链路。
- npm registry 的 `xlsx@0.18.5` 存在 high 且无 registry 修复；已按 SheetJS 官方安装
  口径改用其 `0.20.3` 官方 tarball，生产依赖审计回到 0 vulnerabilities。

## Known limitations

1. 图片票与扫描型 PDF 暂无 OCR；只显示开发中提示，绝不上传第三方。
2. PDF 字段规则覆盖常见数电票文本层，但尚未用去标识的多版式样本做兼容性回归。
3. OFD 已实现 XML 解包与字段解析，但未在本仓保存任何真实 OFD；上线前需由 CEO/COO
   用本地真实票只做人工验证，票据不得进 git。
4. 本地 8 项为内控预审，不含税局官方作废/红冲/失控状态与失信主体联网查询。
5. 用户手册截图位待选定部署平台、获得公开 URL 后补。

## Next gates

1. **COO validation**：在本机运行 `npm test && npm run build`，走一键演示与两种导出。
2. **Private real-file check**：CEO/COO 用 2–3 张本地真实 PDF/OFD 验证解析；禁止复制进仓库。
3. **Qoder iteration (8/2–8/5)**：CEO 在 Qoder 内做真实收尾，保留赛道归属证据。
4. **Deployment decision**：仅 CEO 选平台并部署；部署后补 4 张用户手册截图。
5. **Submission**：CEO 8/7 前完成官网与小红书双端提交。

## Changed files

应用与测试：`src/**`
工程配置：`package.json`、`package-lock.json`、`vite.config.ts`、`tsconfig*.json`、
`eslint.config.js`、`index.html`
文档：`README.md`、`docs/user-manual.md`、`docs/submission-draft.md`、本文件

writeback: [`projects/fapiao-cloud/PROJECT_STATE.md`]
