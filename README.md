# 집셈 (Jipsem) — 韩国不动产金融计算器

普通人 5 秒内能看懂、马上能用的韩国不动产计算器 + 有法律依据的制度介绍页。纯静态网站，所有计算都在浏览器里完成，不需要服务器。

详细的开发说明（架构、计算引擎、组件、新增计算器步骤、规定更新表、变更记录）见 [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md)。

## 命令

```bash
npm run build   # 生成 dist/（27 个页面 + sitemap.xml + robots.txt）
npm run serve   # 本地预览 http://localhost:8080
npm test        # 计算引擎单元测试（34 个已知案例）
```

只需要 Node.js 18+，没有任何依赖包。

## 页面

| 计算器 | 路径 |
|---|---|
| 买房总费用（取得税 + 中介费 + 登记费用：国民住宅债券・法务士・印花税・登记手续费） | `/buy-cost/` |
| 取得税 | `/acquisition-tax/` |
| 中介费（복비） | `/brokerage-fee/` |
| 房贷额度（LTV・压力 DSR・上限） | `/loan-limit/` |
| 贷款利息 + 提前还款手续费 | `/loan-interest/` |
| 全租↔月租转换 + 费用比较 | `/rent-conversion/` |
| 押金安全检查（깡통전세・最优先清偿・租赁申报） | `/deposit-protection/` |
| 财产税 | `/property-tax/` |
| 转让所得税（简易） | `/capital-gains-tax/` |
| 赠与税（关系扣除、婚姻・生育扣除、10 年合算、隔代加成） | `/gift-tax/` |
| 综合不动产税（扣除财产税（估算）、1 住宅税额扣除） | `/comprehensive-tax/` |
| 请约加分 | `/cheongyak-score/` |
| 坪数换算 | `/area/` |

法律・制度介绍：`/law/`（2026 年变化、取得税、贷款规制、租赁保护法、租赁申报、规制地区・土地交易许可、中介费、转让税、财产税・综不税、请约加分），每页都有“3줄 요약”和国家法令信息中心条文链接。

## 功能

- 所有计算器结果下面都有“📜 계산 근거”：条文链接 + 代入数字的算式
- “🔗 이 계산 링크 복사”：把输入值放进网址（`?price=…`），打开链接自动恢复
- 首页顺序按搜索热度（见 `docs/keyword-research.md`）

## 结构

```
src/site.mjs         站名、域名、计算器和指南列表
src/layout.mjs       页面框架（head、导航、页脚、SEO）
src/fields.mjs       输入组件（金额输入、按钮选项、勾选）
src/pages/calcs.mjs  各计算器的输入项和说明文字
src/pages/guides.mjs 法律介绍内容
src/js/lib.js        计算引擎（纯函数，税率表都在这里）
src/js/ui.js         通用界面功能
src/js/pages.js      各计算器的结果显示
src/css/app.css      样式
build.mjs            生成 dist/
```

## 上线前要做

1. `src/site.mjs` 的 `url` 改成真实域名（canonical 和 sitemap 用）。
2. 部署 `dist/` 到 Cloudflare Pages（构建命令 `npm run build`，输出目录 `dist`）。
3. 正式使用“집셈”前到 KIPRIS（kipris.or.kr）查一次商标。

## 需要定期更新的规定（基准日 2026-11-17）

| 规定 | 位置 | 何时检查 |
|---|---|---|
| 国民住宅债券贴现率（默认 14.3%，每天变） | `calcs.mjs` 的 `disc` 默认值 | 每月 |
| 韩国银行基准利率（现 3.00%） | `calcs.mjs` 的 `base` 默认值 | 每次金通委（下一次 2026-11-26） |
| 地方房贷压力利率 0.75%（到 2026-12-31） | `lib.js` `REGIONS` | 2027 年初 |
| 土地交易许可区域（到 2026-12-31） | `guides.mjs` | 2027 年初 |
| 1 户 1 住宅财产税公正市场价额比率（2026 年分） | `lib.js` `propertyTax` | 每年 5–6 月 |
| 2026 税制改编案（综不税扣除额・比率） | `lib.js` `comprehensiveTax`、`guides.mjs` | 国会通过时 |
| 2026 税制改编案（转让税长期持有扣除） | `guides.mjs` `capital-gains-tax`、`holding-tax` | 国会通过时 |
| 2026 地方税制改编案（生涯首次减免扩大） | `lib.js` `acquisitionTax` | 国会通过时 |
