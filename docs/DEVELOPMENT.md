# 집셈 开发文档

韩国不动产金融计算器网站。目标：**普通人 5 秒内看懂、马上能用**。
基准日：2026-11-17（法规）· 文档更新：2026-11-23 · 版本 v0.3.0

---

## 1. 设计原则

| 原则 | 做法 |
|---|---|
| 5 秒看懂 | 标题就是问题（“집 살 때 취득세 얼마?”）；输入按 ①②③ 编号；选项用大按钮，不用下拉框 |
| 不用点“계산” | 任何输入变化立即重新计算（`U.run`） |
| 结论先行 | 结果卡：大号数字 → 一句白话（`res-say`）→ 比例条 → 明细 → 计算依据 |
| 少即是多 | 只做搜索量高的计算器（见 `docs/keyword-research.md`），不复刻参考站的 80 个 |
| 有依据 | 每个结果下都有“📜 계산 근거”：条文链接 + 代入数字的算式；每个法律页结尾有“근거”列表 |
| 手机优先 | 390px 无横向溢出；手机上结果卡滚出画面时底部显示结果条（`.mini`） |
| 隐私 | 全部在浏览器里计算，不发送任何数据；没有后端 |

参考站：부동산계산기.com（功能多，但需要先懂“시가표준액”等术语、点按钮才出结果、结果是表格）。本站保留了它的好点子：条文解说、分享链接、“다음 계산” 推荐（本站为右侧“함께 쓰면 좋은 계산기”）。

---

## 2. 技术结构

纯静态站，Node.js 18+，**没有任何依赖包**。

```
build.mjs              生成 dist/（全部页面 + sitemap.xml + robots.txt + 404）
serve.mjs              本地预览服务器（http://localhost:8080）
src/
  site.mjs             站名、域名、计算器列表(CALCS)、首页分组(GROUPS)、法律页列表(GUIDES)、law() 链接函数
  layout.mjs           页面框架：<head>/SEO/OG/JSON-LD、头部导航、页脚；below() 说明+相关链接；FAQ
  fields.mjs           输入组件 HTML：money / numf / seg / tog / toggles / more / result / table / sources
  pages/calcs.mjs      每个计算器：slug、title、desc、h1、lead、inputs、res、prose、related、guide、faq
  pages/guides.mjs     每个法律页：h1、desc、tldr(3줄 요약)、body、src(근거)
  js/lib.js            计算引擎（纯函数，无 DOM）— 税率表都在这里；浏览器 window.JL，Node globalThis.JL
  js/ui.js             通用界面：金额格式化、韩文读法、按钮选项、底部结果条、首页搜索、分享链接、计算依据 U.basis
  js/pages.js          每个计算器的结果渲染（PAGES[slug]）
  css/app.css          样式（CSS 变量在 :root）
test/calc.test.mjs     计算引擎单元测试（npm test）
docs/
  DEVELOPMENT.md       本文件
  keyword-research.md  搜索热度调研
```

### 2.1 构建流程

`node build.mjs`：
1. 清空 `dist/`，复制 `app.css`、`lib.js`、`ui.js`、`pages.js` 到 `dist/assets/`，生成 `icon.svg`
2. 首页：`GROUPS` 每组生成卡片（`CALCS` 的 icon/title/short/ex），加“최근 바뀐 제도”
3. 计算器页：`CALC_PAGES` 每项 → `/slug/index.html`（`<body data-page="slug">`）
4. 法律页：`/law/` 索引 + `GUIDES` 每项 → `/law/key/index.html`
5. `/about/`、`404.html`、`sitemap.xml`（用 `SITE.url`）、`robots.txt`

### 2.2 页面运行流程

`ui.js` 在 `DOMContentLoaded` 时：
1. `restore()`：读取网址 `?id=값`，恢复输入（分享链接）
2. `init()`：金额框格式化、快捷按钮、按钮选项、底部结果条、首页搜索、分享按钮
3. 调用 `PAGES[body.dataset.page]()`

每个 `PAGES[slug]` 用 `U.run(fn)` 注册：`.calc` 内任何 `input`/`change` 都重新执行 `fn`。

---

## 3. 计算器一览（13 个）

| slug | 名称 | 引擎函数 | 主要依据 |
|---|---|---|---|
| `buy-cost` | 집 살 때 총비용 | acquisitionTax + brokerageFee + housingBond + stampDuty + REG_FEE | 지방세법 §11、공인중개사법 시행규칙 §20、주택도시기금법 시행령 §8 별표1、인지세법 §3·§6、등기사항증명서 등 수수료규칙 §5의2 |
| `acquisition-tax` | 취득세 | acquisitionTax | 지방세법 §11·§13의2·§151、농특세법 §5、지특법 §36의3 |
| `brokerage-fee` | 중개보수(복비) | brokerageFee | 공인중개사법 §32、시행규칙 §20 |
| `loan-limit` | 대출 한도(DSR) | loanLimit、defaultLtv、loanCap | 은행업감독규정 별표18、10.15 대책、2026 하반기 스트레스 DSR |
| `loan-interest` | 대출이자 | loanSchedule、pmt、prepaymentFee | 금융소비자보호법 시행령(2025.1.13) |
| `rent-conversion` | 전월세 전환 | jeonseToMonthly、monthlyToJeonse | 주택임대차보호법 §7의2、시행령 §9 |
| `deposit-protection` | 보증금 안전 체크 | smallTenant、leaseReport | 주임법 §3·§8、시행령 §10·§11、부동산거래신고법 §6의2 |
| `property-tax` | 재산세 | propertyTax | 지방세법 §110·§111·§111의2·§112、시행령 §109 |
| `comprehensive-tax` | 종부세 | comprehensiveTax | 종부세법 §8·§9、시행령 §2의4·§4의3 |
| `capital-gains-tax` | 양도세(간편) | capitalGainsTax、BASIC | 소득세법 §89·§95·§103·§104 |
| `gift-tax` | 증여세 | giftTax | 상증세법 §26·§47·§53·§53의2·§57·§69 |
| `cheongyak-score` | 청약 가점 | scoreHome/Family/Account | 주택공급에 관한 규칙 §28、별표1 |
| `area` | 평수 계산 | PY = 400/121 | 계량에 관한 법률 §6 |

### 3.1 引擎细节（`src/js/lib.js`）

**취득세 `acquisitionTax(o)`**
- 中重税判断：`cheap`（公示 1억 以下）不加重；调整地区 2채(非临时 2 套)=8%、3채+=12%；非调整 3채=8%、4채+=12%
- 一般税率：≤6억 1%；6~9억 `(价×2/3억−3)%`（小数第 5 位四舍五入）；>9억 3%
- 地方教育税：一般 = 税率/10；加重 0.4%。农特税：>85㎡ 0.2%（8% → 0.6%，12% → 1.0%）
- 生涯首次：1채、非加重、≤12억 → 减免 min(取得税, 200만)；教育税按同比例减少（近似）

**중개보수 `brokerageFee(o)`**
- 表 `SALE`/`LEASE`：[上限(不含), 比率%, 限额, 区间名]
- 月租：保证金 + 月租×100；<5천만 → 保证金 + 月租×70
- 住宅用 officetel 买卖 0.5% / 租赁 0.4%；其他 ≤0.9% 协商；VAT 10% 可选

**국민주택채권 `housingBond(std, metro, disc)`**
- `BOND_HOUSE`：[时价标准额上限(不含), 首尔·广域市%, 其他%]；<2천만 免
- 购买额四舍五入到万元；贴现费 = 购买额 × 贴现率%
- 时价标准额没填时用房价（会偏高，页面已说明）

**대출 한도 `loanLimit(o)`**
- 结果 = min(LTV 额度, DSR 额度, 上限)
- DSR 额度 = PV(年偿还余力/12, 实际利率 + 压力利率, 月数)，余力 = 年收入×DSR% − 既有贷款年本息
- 地区默认（`REGIONS` + `defaultLtv`）：

| 地区 | 无房 LTV | 生涯首次 | 1 套(处分条件) | 2 套+ | 压力利率 | 上限 |
|---|---|---|---|---|---|---|
| reg 首尔·京畿规制 | 40 | 70 | 40 | 0 | 3.0 | 6/4/2억 |
| metro 其他首都圈 | 70 | 70 | 70 | 0 | 3.0 | 6/4/2억 |
| local 地方 | 70 | 80 | 70 | 60 | 0.75 | 无 |

- 上限：房价 ≤15억 6억、≤25억 4억、>25억 2억。“全期间固定” → 压力 0

**대출 이자 `loanSchedule(P, rate, months, method, grace)`**
- annuity / equal / bullet；宽限期内只付利息；最后一期清零余额
- 提前还款费 = 金额 × 费率 × (免除期 − 已过) / 免除期

**양도세 `capitalGainsTax(o)`**
- mode：one / general / heavy2 / heavy3
- 1 户 1 宅：持有 ≥2 年（取得时调整地区还需居住 ≥2 年）；卖价 ≤12억 免税；>12억 课税差额 = 差额 × (卖价−12억)/卖价
- 长期持有扣除：1 宅(居住≥2) 持有 4%/年(≤40) + 居住 4%/年(≤40)；一般 6% + 2%/年(≤30)；加重 0
- 基本扣除 250만；<1 年 70%、<2 年 60%、否则 `BASIC` 累进（加重 +20/+30%p）；地方所得税 10%
- 未反映：临时 2 套、继承、租赁住宅特例、分让权、负担附赠与

**재산세 `propertyTax(o)`**
- 公正市场价额比率：1 宅 ≤3억 43% / ≤6억 44% / 其他 45%；非 1 宅 60%
- 1 宅且公示 ≤9억 → 特例税率；返回 `bracket` 供计算依据显示
- 城市地区分 0.14%、地方教育税 20%；>20만 分 7/9 月两次。未反映：课税标准上限

**종부세 `comprehensiveTax(o)`**
- 扣除 1 宅 12억 / 其他 9억 × 60%；`JB_GENERAL`、`JB_HEAVY`（3 套+，12억 超过区间加重）
- 扣除已交财产税（近似）= 课税标准 × (1 宅 45% / 其他 60%) × 0.4%
- 1 宅税额扣除：年龄 20/30/40 + 持有 20/40/50，合计 ≤80%；农特税 20%
- 未反映：税负上限 150%、合算排除

**증여세 `giftTax(o)`**
- 扣除 `GIFT_DEDUCT`：配偶 6억、成年子女 5천만、未成年 2천만、父母 5천만、其他亲属 1천만、外人 0
- 婚姻·生育 +1억（仅子女）；10 年合算（`prior`），已交税额按 prior 单独计算近似
- 税率 `GIFT_RATE`；隔代 +30%（未成年且 >20억 +40%）；申报扣除 3%；结果按 10 元取整

**其他**：`smallTenant`（2023.2.21 标准表 `SMALL_TENANT`）、`leaseReport`（>6천만 或 月租 >30만）、请约加分三项、坪数。

---

## 4. 界面组件

| 组件 | 生成 | JS 读取 |
|---|---|---|
| 金额框 | `money(id, label, {value, n, help, chips, wrap})` | `U.money(id)`；下方 `[data-kor]` 显示“7억 5,000만 원” |
| 数字框 | `numf(id, label, value, unit, {...})` | `U.num(id)` |
| 按钮选项 | `seg(id, label, [[v, 文字, 小字]], value)` | `U.seg(id)` / `U.setSeg` |
| 勾选 | `tog(id, 文字, 小字, checked)` 放进 `toggles()` | `U.chk(id)` / `U.enable(id, on)` |
| 折叠 | `more(标题, 内部HTML)` | — |
| 结果卡 | `result({head, mini, extra})` | `#rh #rb #rk #rs #rst #rl #rbasis #share` |

结果辅助：`U.say(el, html, tone)`（tone: g 绿 / w 橙 / b 红）、`U.stack(el, parts)`、`U.lines(el, rows)`（`{k, sub, v, c, tot}`）、`U.basis([{law, art, t, f}])`、`U.short(n)`（“1,650만 원”）、`U.kor(n)`（“7억 5,000만 원”）、`U.won(n)`。

分享：`#share` 把 `main` 内所有 `input[id]` 和 `.seg[id]` 写进 `?query`，复制到剪贴板（失败时显示可选中的输入框）；打开时 `restore()` 恢复，并设 `U.restored = true`（大出额度页据此不覆盖分享来的 LTV/压力利率）。

---

## 5. 新增计算器（步骤）

1. `lib.js`：写纯函数，加到文件末尾的 `api` 导出
2. `test/calc.test.mjs`：至少 3 个已知案例（用官方或第三方计算器核对）
3. `site.mjs`：`CALCS` 加一项（icon、title、short、ex 示例要和实际结果一致、k 搜索关键词），放进 `GROUPS`
4. `pages/calcs.mjs`：加页面定义（inputs 用 fields 组件；prose 写“怎么算”+表格+`sources([...])`；faq）
5. `pages.js`：加 `PAGES[slug]`，最后调用 `U.basis([...])`
6. 需要法律页时：`site.mjs` 的 `GUIDES` + `pages/guides.mjs` + `build.mjs` 的 `order`
7. `npm test && npm run build`，手机宽度检查（无横向溢出）

文案规则：韩文用“해요체”；不用术语或第一次出现时用括号解释；金额用“억/만 원”。

---

## 6. 规定更新表（基准 2026-11-17）

| 项目 | 当前值 | 代码位置 | 检查时间 |
|---|---|---|---|
| 国民住宅债券贴现率 | 14.3% | `calcs.mjs` buy-cost `disc` | 每月（주택도시기금 nhuf.molit.go.kr） |
| 韩国银行基准利率 | 3.00%（10-22） | `calcs.mjs` rent-conversion `base` | 每次金通委（下次 2026-11-26） |
| 压力 DSR | 首都圈·规制 3.0%、地方 0.75%（到 2026-12-31） | `lib.js` `REGIONS` | 2027 年初 |
| 规制地区 / 土地交易许可 | 首尔全域 + 京畿 12 处（许可到 2026-12-31） | `guides.mjs` changes-2026、land-permit；calcs buy-cost `loc` | 2027 年初 |
| 1 宅财产税公正市场价额比率 | 43/44/45%（2026 年分） | `lib.js` `propertyTax` | 每年 5–6 月 |
| 综不税扣除·比率 | 9억/12억、60% | `lib.js` `comprehensiveTax` | 2026 税制改编案国会通过时 |
| 转让税长期持有扣除 | 现行 | `lib.js` `capitalGainsTax` | 同上 |
| 生涯首次取得税减免 | 12억以下 200만 | `lib.js` `acquisitionTax` | 2026 地方税制改编案通过时 |
| 赠与税 | 10~50%、子女 5천만 | `lib.js` `giftTax` | 每年 12 月税法改正 |
| 最优先清偿 | 2023-02-21 标准 | `lib.js` `SMALL_TENANT` | 施行令修改时 |
| 法务士费用估算 | 100만 | `calcs.mjs` buy-cost `lawyer` | 视需要 |

改完后同时更新 `site.mjs` 的 `SITE.updated / updatedKo`，以及首页“최근 바뀐 제도”（`build.mjs` 的 `changes`）。

---

## 7. 搜索热度与优先级

详见 `docs/keyword-research.md`（Google Trends，韩国，2025-11 ~ 2026-11）。

- 第 1 梯队：부동산 계산기(统称) > 대출이자 > 평수 > DSR > 양도세 > 취득세 → 首页“많이 찾는 계산기”
- 第 2 梯队：증여세、종부세、재산세 → v0.3 已加
- 接近 0：전월세 전환、청약 가점、등기비용、임대수익률、국민주택채권 → 不单独做（登记费用并入买房总费用）
- 下一批候选：상속세、예금·적금 이자（热度低一档）
- TODO：用 Naver DataLab / 검색광고 키워드 도구 再核对（韩国以 Naver 为主）

---

## 8. 测试

```bash
npm test          # 34 个单元测试
npm run build
npm run serve     # http://localhost:8080
```

手动检查清单：
- 每个计算器默认值有结果、无 console 错误
- 按钮切换后结果和计算依据同步变化
- 分享链接：复制 → 新标签打开 → 输入和结果一致
- 390px 宽度无横向滚动；底部结果条出现/消失正常

核对过的外部数值：7.5억 1 宅取得税 1,650만（부동산계산기.com 相同）；首尔 7.5억 债券购买 2,325만（同上）；1 宅公示 18억 综不税计算税额 192만（与 glasswallet 一致，本站另扣财产税）。

---

## 9. 部署（未做）

**决定（2026-11-18）：用独立域名上线**（如 jipsem.com / jipsem.kr），不放在 toolboxnotes.com 下。理由：品牌和用户群不同；不动产属于 YMYL，主题集中的站更容易获得信任。缺点：从零开始，AdSense 要单独审核 → 内容够了再申请。

1. 查 KIPRIS → 买域名 → `src/site.mjs` 的 `url` 改成正式域名（canonical、sitemap 用）
2. Cloudflare Pages：连接本仓库，构建命令 `npm run build`，输出目录 `dist`，Node 18+
3. Google Search Console / Naver 서치어드바이저 提交 `sitemap.xml`
4. AdSense 申请前先补充内容（法律页、使用说明）
5. AdSense：结果卡下方、说明区之间预留位置（目前没有广告代码）

`dist/` 不进仓库（`.gitignore`），由 Cloudflare 构建。

---

## 10. 已知限制

- 所有结果是估算，页面页脚和 `/about/` 有免责声明
- Pretendard 字体从 jsDelivr 加载，加载失败时用系统字体
- 贷款额度没有反映：KB 시세 vs 감정가、방공제、银行内部标准、混合/周期型的压力利率比例
- 综不税、财产税没有反映税负上限；转让税、赠与税是简易版（见 §3.1）

---

## 11. 变更记录

| 版本 | 日期 | 内容 |
|---|---|---|
| v0.1.0 | 2026-11-17 | 计算器 11 个、法律页 10 个、单元测试 19 个 |
| v0.2.0 | 2026-11-17 | 买房总费用加登记费用（债券·法务士·印花税·手续费）；全部计算器加“계산 근거”；分享链接；首页按搜索热度重排，标题改用搜索词；测试 24 个 |
| v0.3.0 | 2026-11-17 | 新增 증여세、종부세 计算器和“증여세 제도”法律页；测试 34 个 |
| — | 2026-11-23 | 上传到 GitHub 私有仓库，补充本开发文档 |
