# WordCounter 字数统计工具 · 网站功能需求文档 v1.0

> 目标网站：wordcounter.net 类（月访问约 150 万，同类 SEO 常青工具）
> 项目目录：`04-wordcounter-字数统计工具`，产物目录：`site/`
> 技术基线：纯静态 HTML + 原生 CSS + 原生 JS，零构建，零后端，localStorage 存储，Cloudflare Pages 直接部署；CSS 采用 `tokens.css` / `site.css` / `tools.css`，暗色主题、JSON-LD SEO、纯文本正文、`sitemap.xml` / `robots.txt` / `llms.txt` / `ads.txt`
> 制定日期：2026-12-10

---

## 1. 项目定位与复刻边界

### 1.1 一句话定位
一个在浏览器本地运行的实时字数统计（Word Count）工具：在大文本框中输入或粘贴内容，即时得到字数、字符数（含/不含空格）、句子数、段落数、阅读时长、朗读时长与关键词密度 Top 10；配套选中文本高亮统计、简化语法提示与多个长尾 SEO 工具页。

### 1.2 复刻目标（与参考站一致的功能点）
| 参考站功能 | 是否复刻 | 实现方式 |
|---|---|---|
| 大文本实时统计 | ✅ | `input` 事件 + `requestAnimationFrame` 合并，8 项指标同步更新 |
| 字数 / 字符数（含空格、不含空格） | ✅ | Unicode 码点计数 + 中英混合分词 |
| 句子 / 段落 / 阅读时长 / 朗读时长 | ✅ | 规则化分割 + WPM / CPM 换算 |
| 关键词密度 Top 10（Keyword Density） | ✅ | 停用词过滤 + 词频 / 有效词数百分比 |
| 选中文本高亮统计 | ✅ | textarea 镜像层 + `<mark>` 高亮 + 浮动统计条 |
| 导出文本 / 复制 | ✅ | Blob `.txt` + Clipboard API（`execCommand` 回退） |
| 语法提示简化版 | ✅ | 本地规则库，不调用后端 NLP |
| 长尾工具页 `keyword-density` / `reading-time` / `char-count` | ✅ | 独立页复用同一统计内核，预置示例文本 |
| 账号同步 / 云端语法检查 | ❌ | 后端依赖，改为 localStorage 草稿 + 本地规则 |
| 广告位 | ✅ | 统计面板下方容器占位，`adsense.enabled=false` 时不注入脚本 |

### 1.3 合理补充的需求（参考站未明确但本站增强）
- **中英混合计数**：中文按字计 1 词，英文按词计 1 词，避免纯英文正则在中文文本下失效。
- **离线可用**：所有统计与语法规则本地运行，无网络请求；断网仍可完整使用。
- **深浅双主题**：对齐 qrcode-ai 主题系统，跟随系统 + 手动切换并持久化。
- **可访问性**：统计卡片可聚焦并复制数值，高亮层 `aria-hidden='true'`，读屏只读 textarea 原文。
- **隐私优先**：草稿只存本机 localStorage，不上传、不分析、不埋点。
- **SEO 静态化**：每个长尾页有独立 title / description / JSON-LD，正文为纯文本，AdSense 爬虫可读。

---

## 2. 页面结构（Sitemap）

| 路径 | 页面 | 职责 |
|---|---|---|
| `/index.html` | 首页（统计器） | 首屏即大编辑器 + 右侧统计面板，核心工具 |
| `/keyword-density.html` | 关键词密度 | 长尾页：Top 10 密度表 + 停用词说明 + 示例 |
| `/reading-time.html` | 阅读时长 | 长尾页：WPM 换算说明 + 可调速演示 |
| `/char-count.html` | 字符统计 | 长尾页：含/不含空格、Unicode 码点说明 |
| `/about.html` | 关于 | 站点故事、统计口径说明 |
| `/faq.html` | FAQ | 常见问题 + FAQPage JSON-LD |
| `/contact.html` | 联系 | 站内表单，`mailto` 使用站内路由，不使用 `example.com` |
| `/privacy.html` | 隐私政策 | 说明草稿仅存本机、不上传 |
| `/terms.html` | 服务条款 | 统计口径免责声明与使用边界 |
| `/404.html` | 404 | 自定义错误页，返回统计器入口 |

配套静态文件：`robots.txt`、`sitemap.xml`、`llms.txt`、`ads.txt`（未开通广告时为注释占位）、`site.config.json`、`assets/css/tokens.css`、`assets/css/site.css`、`assets/css/tools.css`、`assets/js/*.js`、`assets/img/*`。

---

## 3. 核心功能详细需求

### 3.1 编辑器与实时统计（F-01）
**输入**：`<textarea id='editor'>` 中的任意文本，上限 200,000 字符（超出提示但不截断）。
**输出**：8 项指标：字数、字符数（含空格）、字符数（不含空格）、句子数、段落数、阅读时长、朗读时长、有效词数。

**统计算法（按序执行）**：
1. `input` / `paste` / `cut` 事件用 `requestAnimationFrame` 合并；文本 > 50,000 字符时先显示“统计中…”再计算。
2. 字符数（含空格）= `Array.from(text).length`，按 Unicode 码点计，避免 emoji 被拆成 2。
3. 字符数（不含空格）= `Array.from(text.replace(/\s/g, '')).length`，`\s` 覆盖空格、制表符、换行、回车。
4. 分词正则：`/[一-龥]|[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g`；中文每字 1 词，英文/数字按词，`don't` 与 `well-known` 计 1 词。
5. 句子数：按终止符 `[.!?。！？]+` 切分并过滤空白片段；无终止符但文本非空时记 1；纯空白记 0。
6. 段落数：`text.split(/\n\s*\n/)` 过滤空段；仅一行非空时记 1；纯空白记 0。
7. 阅读时长（分钟）= `Math.ceil(enWords / readingWpm + zhChars / 300)`，空文本为 0，非空最少 1。
8. 朗读时长（分钟）= `Math.ceil(enWords / speakingWpm + zhChars / 180)`，空文本为 0，非空最少 1。
9. 所有数字用千分位格式化（如 `12,480`），时长显示为 `X 分钟`。

**交互流程**：输入 → 面板卡片数字滚动更新（减少动画偏好时直接替换）→ 点击任一卡片复制该数值 → 出现 `Copied!` 提示 1.5 秒消失。
**快捷键**：`Ctrl/⌘+Enter` 聚焦编辑器；`Ctrl/⌘+Shift+C` 复制全部文本；`Esc` 清除高亮。

### 3.2 关键词密度 Top 10（F-02）
- 停用词（Stop Words）：英文内置 `the, a, an, and, or, but, of, to, in, on, for, with, is, are, was, were, be, been, it, this, that`；中文内置 `的, 了, 和, 是, 在, 我, 你, 他, 这, 那, 有, 就, 不, 也`。
- 复用 F-01 分词结果：英文词长度 ≥ 2，中文单字保留；停用词不计入有效词数。
- 密度公式：`density = count / totalKept * 100`，保留 1 位小数；`totalKept` 为过滤后总词数，为 0 时密度全为 0。
- 排序：词频降序 → 同频按 `localeCompare` 升序；取前 10 名。
- 展示：词条 + 次数 + 百分比 + 横向条形图，条宽 = `density / maxDensity * 100%`。
- 点击词条：在镜像层中高亮该词全部出现位置，并滚动到第一次出现处；再次点击取消。
- `/keyword-density.html` 预置一段 300 字示例，便于 SEO 抓取与用户理解。

### 3.3 选中文本高亮统计（F-03）
- 监听 `selectionchange`、`mouseup`、`keyup`；从 `textarea.selectionStart` / `selectionEnd` 取子串，而非 `window.getSelection()`。
- 在 textarea 背后放置 `<div class='mirror' aria-hidden='true'>`，复制 textarea 的字体、行高、内边距、宽度与滚动位置。
- 镜像层将 `[start, end)` 区间的文本包进 `<mark>`，其余作为纯文本节点；`scrollTop` 与 textarea 同步。
- 浮动统计条显示：`选中：X 词 · Y 字符 · Z 句`，按钮「复制选中」与「清除高亮」。
- 选区长度为 0 时隐藏统计条并移除 `<mark>`；中文选区同样按 F-01 口径计数。
- 镜像层 `pointer-events: none`，不影响 textarea 输入与光标定位。

### 3.4 导出与复制（F-04）
- 「复制全部」：Clipboard API `navigator.clipboard.writeText(text)`，失败时回退隐藏 textarea + `document.execCommand('copy')`。
- 「复制选中」：仅复制 `[start, end)` 子串；无选区时按钮禁用。
- 「下载 .txt」：`new Blob([text], { type: 'text/plain;charset=utf-8' })`，文件名 `wordcounter-draft-YYYYMMDD.txt`，日期取本地时间。
- 「清空」：二次确认后清空 textarea、镜像层与草稿 key（主题与偏好保留）。
- 所有操作成功提示统一为 1.5 秒淡出的 toast，位于工具栏下方。

### 3.5 简化语法提示（F-05）
**输入**：当前全文；**输出**：警告列表（规则编号 + 说明 + 定位按钮）。

| 规则 | 触发条件 | 提示文案 |
|---|---|---|
| G1 连续空格 | 出现 2 个及以上连续半角空格 | 建议合并为一个空格 |
| G2 重复标点 | 出现 `..` / `！！` / `？？` 等连续标点 | 标点重复，建议保留一个 |
| G3 句点后缺空格 | 英文句点后紧跟大写字母（如 `Hello.World`） | 句点后建议加空格 |
| G4 重复词 | 相邻两个完全相同的英文单词（忽略大小写） | 检测到重复单词 |
| G5 小写 i | 独立的小写 `i` 未大写 | 第一人称 `I` 建议大写 |
| G6 超长句 | 单句英文词数 > 40 或中文字符 > 80 | 句子较长，建议拆分 |
| G7 中英混排 | 中文字符与英文字母直接相邻 | 中英文之间建议加空格 |

- 规则全部本地实现，不调用任何语法检查 API；提示为“建议”而非强制纠错。
- 点击警告：textarea 聚焦并 `setSelectionRange(index, index + length)`，滚动到对应位置。
- 警告数 > 99 时显示 `99+`，避免徽章撑破布局。

### 3.6 统计偏好（F-06）
- 可调整阅读速度（100–400 WPM，默认 200）、朗读速度（80–220 WPM，默认 130）。
- 开关：`countCJKAsWords`（默认开）、`showSelectedBar`（默认开）、`enableGrammar`（默认开）。
- 修改后即时重算并写入 `wordcounter-prefs`；提供“恢复默认”按钮。
- 长尾页 `/reading-time.html` 直接暴露速度滑块，其他页复用同一偏好。

---

## 4. 数据存储设计

| 存储项 | Key | 结构 | 上限 |
|---|---|---|---|
| 主题 | `wordcounter-theme` | `'auto' | 'light' | 'dark'` | — |
| 最近文本草稿 | `wordcounter-draft` | `{text,updatedAt,caret}` | text ≤ 100KB |
| 统计偏好 | `wordcounter-prefs` | `{readingWpm,speakingWpm,countCJKAsWords,showSelectedBar,enableGrammar}` | — |
| 最近选中片段 | `wordcounter-recent-selection` | `[{text,createdAt}]` | 5 条，每条 ≤ 500 字 |

- 所有 `localStorage` 读写包在 `try/catch` 中；隐私模式或配额不足时降级为内存对象，界面不报错。
- 草稿使用 `input` 事件 800ms 防抖写入，避免长文本频繁序列化。
- 序列化后超过 110KB 时丢弃 `recent-selection` 并提示“草稿较大，未保存选中片段”。
- `site.config.json` 中的 `brand`、`baseUrl`、`adsense.enabled` 由各页静态读取，不作为用户数据存储。

---

## 5. 响应式体验

| 断点 | 布局 |
|---|---|
| ≥1024px | 左右双栏：编辑区约 60%，统计面板约 40%；关键词表与语法列表在面板内滚动 |
| 768–1023px | 左右双栏但列宽 55% / 45%，统计卡片两列网格，工具栏换行 |
| <768px | 上下堆叠：编辑器高度 45vh，统计面板放入 `<details>` 折叠块；顶部 sticky 摘要条显示“字数 / 字符 / 阅读时长” |

- 镜像层必须与 textarea 使用同一 `font-family` / `font-size` / `line-height` / `padding` / `letter-spacing`，否则高亮错位。
- 触屏：选中文本后浮动统计条出现在选区上方，最小点击区域 44×44px。
- 键盘：全站 Tab 可达，`focus-visible` 2px 主题色描边；`prefers-reduced-motion: reduce` 时关闭数字滚动与 toast 动画。
- 深色主题下 `<mark>` 使用低饱和强调色，保证文字对比度 ≥ 4.5:1。

---

## 6. SEO 与变现结构

- 每页 `<title>`、`<meta name='description'>`、`canonical`、OG / Twitter 卡片齐全，域名使用 Cloudflare 分配的 `*.pages.dev`。
- JSON-LD：首页 `WebSite` + `WebApplication`；三个长尾页用 `HowTo`；`faq.html` 用 `FAQPage`；全站加 `BreadcrumbList`。
- 每页正文含 ≥300 词纯文本说明（中文按字符计 ≥500 字），覆盖 “字数统计 / 字符数 / 阅读时长 / 关键词密度” 等语义，不依赖 JS 渲染。
- `sitemap.xml` 收录全部 10 个页面；`robots.txt` 用绝对 URL 指向 sitemap；`llms.txt` / `llms-full.txt` 提供 GEO 摘要。
- AdSense 位：统计面板下方、FAQ 页侧栏各一个容器，`site.config.json` 中 `adsense.enabled=false` 时不注入脚本。
- Affiliate 位：FAQ 页底部“写作辅助工具”区块（占位链接，待提供真实链接），不伪造外链。

---

## 7. 验收标准（Definition of Done）

| 编号 | 检查项 | 通过条件 |
|---|---|---|
| A1 | 已知文本统计 | 输入 `Hello world. 你好！` → 字数 4、含空格字符 16、不含空格 14、句子 2、段落 1、阅读/朗读各 1 分钟 |
| A2 | 分词口径 | 输入 `don't well-known` → 字数 2，连字符与撇号不拆词 |
| A3 | 关键词密度 | 输入 `test test test alpha beta` → Top 1 为 `test`，次数 3，密度 60.0% |
| A4 | 选中高亮 | 框选一段文字后镜像层出现 `<mark>`，浮动条显示选中词数/字符数 |
| A5 | 语法提示 | 输入 `Hello  world.. i am am here.` → G1 / G2 / G4 / G5 中至少 3 条被命中 |
| A6 | 复制与下载 | 复制全部得到原文；下载的 `.txt` 用 UTF-8 打开无乱码 |
| A7 | 草稿 | 输入后刷新，文本与光标位置恢复；清空后草稿 key 被移除 |
| A8 | 偏好 | 把阅读速度改为 100，刷新后仍为 100，统计时长随之变化 |
| A9 | 响应式 | 375px 与 1440px 下无横向溢出，移动端可展开折叠面板查看全部指标 |
| A10 | SEO | 10 页均有 JSON-LD，sitemap 收录 10 条，`ads.txt` 存在 |
| A11 | 占位符 | 全站 `__XXX__` 命中数 = 0，`example.com` 命中数 = 0 |
| A12 | 线上验证 | Cloudflare Pages 部署后首页 200，核心功能浏览器实测通过 |

---

## 8. 交付物清单

- `site/index.html` 及 `keyword-density.html` / `reading-time.html` / `char-count.html` / `about.html` / `faq.html` / `contact.html` / `privacy.html` / `terms.html` / `404.html`
- `site/assets/css/`：`tokens.css` / `site.css` / `tools.css`
- `site/assets/js/`：`counter.js` / `keywords.js` / `selection.js` / `grammar.js` / `export.js` / `theme.js` / `storage.js`
- `site/sitemap.xml`、`site/robots.txt`、`site/llms.txt`、`site/ads.txt`
- `site.config.json`（品牌 / URL / 广告配置）
- 部署后的 Cloudflare Pages 线上 URL
