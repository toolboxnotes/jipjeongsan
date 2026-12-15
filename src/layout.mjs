import { SITE, CALCS, GUIDES, GROUPS, FIGS, RATES_MORE } from './site.mjs';

const SVG = (d, w = 2.2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I_SEARCH = SVG('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>');

// 검색 색인: 계산기 + 제도 안내 (모든 페이지에 인라인)
const SIDX = JSON.stringify([
  ...Object.entries(CALCS).map(([s, c]) => ({ u: `/${s}/`, t: c.title, d: c.short, k: c.k || '', g: '계산기' })),
  ...Object.entries(GUIDES).map(([s, g]) => ({ u: `/law/${s}/`, t: g.title, d: g.short, k: g.short + ' ' + (g.law || ''), g: '제도' }))
]).replace(/</g, '\\u003c');

// 금리 띠: 헤더 아래 한 줄 (가로 스크롤)
const TICK_LABEL = { '한국은행 기준금리': '기준금리', '전월세 전환율 상한': '전환율 상한', '수도권 스트레스 금리': '스트레스 금리', '규제지역 주담대 상한': '주담대 상한', '종부세 1주택 공제': '종부세 공제', '보금자리론 금리': '보금자리론', '디딤돌 금리 (우대 전)': '디딤돌', '최우선변제 (서울)': '최우선변제' };
function ticker() {
  const items = [...FIGS, ...RATES_MORE].map(([k, v, s, u]) => `<a href="${u}" title="${k} · ${s}">${TICK_LABEL[k] || k} <b>${v}</b></a>`).join('');
  return `<div class="rbar" aria-label="지금 적용되는 금리·숫자"><div class="wrap"><div class="rbar-in">${items}</div><a class="rbar-all" href="/#figs">${SITE.updatedKo.replace(/^\d+년 /, '')} 기준 →</a></div></div>`;
}

// 칩 메뉴: 계산기 페이지는 모든 계산기, 제도 페이지는 모든 안내
const CHIP_CALCS = [...new Set(GROUPS.flatMap(g => g.items))];
const CHIP_SHORT = { 'brokerage-fee': '복비', 'loan-limit': 'DSR 한도', 'policy-loan': '정책대출', 'deposit-protection': '보증금 체크', 'savings-interest': '예금·적금', 'buy-cost': '집 살 때 총비용' };
const CHIP_NAME = s => CHIP_SHORT[s] || CALCS[s].title;
const GUIDE_SHORT = t => t.replace('2027년 달라지는 부동산 제도', '2027 변경').replace('2026년 달라진 부동산 제도', '2026 변경').replace(/ \(.+\)$/, '').replace(/ 제도$/, '');
function chips(cur) {
  if (CALCS[cur]) return `<nav class="cmenu" aria-label="다른 계산기">${CHIP_CALCS.map(s => `<a href="/${s}/"${s === cur ? ' aria-current="page"' : ''}>${CHIP_NAME(s)}</a>`).join('')}<a class="chip-all" href="/">전체 보기</a></nav>`;
  if (cur.startsWith('law')) return `<nav class="cmenu" aria-label="다른 제도 안내"><a href="/law/"${cur === 'law' ? ' aria-current="page"' : ''}>전체</a>${Object.entries(GUIDES).map(([s, g]) => `<a href="/law/${s}/"${cur === 'law:' + s ? ' aria-current="page"' : ''}>${GUIDE_SHORT(g.title)}</a>`).join('')}</nav>`;
  return '';
}

export function page({ path, title, desc, h1, lead = '', crumbs = [], body, pageId = '', nav = 'calc', jsonld = null, home = false }) {
  const navCur = CALCS[pageId] ? pageId : path === '/law/' ? 'law' : path.startsWith('/law/') ? 'law:' + path.split('/')[2] : '';
  const url = SITE.url.replace(/\/$/, '') + path;
  const fullTitle = home ? `${SITE.homeTitle} | ${SITE.name}` : `${title} | ${SITE.name}`;
  const crumb = crumbs.length ? `<div class="crumb"><a href="/">홈</a>${crumbs.map(([t, u]) => ` › ${u ? `<a href="${u}">${t}</a>` : t}`).join('')}</div>` : '';
  const ld = jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : '';
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${fullTitle}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:title" content="${fullTitle}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${url}">
<meta name="theme-color" content="#f3f5f7">
<link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="/assets/app.css">
${ld}
</head>
<body${pageId ? ` data-page="${pageId}"` : ''}${home ? ' class="is-home"' : ''}>
<header class="top"><div class="wrap">
<a class="logo" href="/">${SITE.name}<i>부동산 계산기</i></a>
<div class="gsearch" role="search"><label class="search">${I_SEARCH}<input id="q" type="search" placeholder="계산기 찾기 — 취득세, 복비, 대출 한도…" aria-label="계산기 찾기" autocomplete="off" aria-controls="q-list" aria-expanded="false"><kbd class="kbd">⌘K</kbd></label><div class="q-list" id="q-list" role="listbox" hidden></div></div>
<nav class="gnav"><a href="/"${nav === 'calc' ? ' class="on"' : ''}>계산기</a><a href="/law/"${nav === 'law' ? ' class="on"' : ''}>법률·제도</a></nav>
<button type="button" class="ibtn search-btn" aria-label="검색 열기">${I_SEARCH}</button>
</div></header>
${home ? '' : ticker()}
<main class="wrap">
${chips(navCur)}
${crumb}
${h1 ? `<h1>${h1}</h1>` : ''}
${lead ? `<p class="lead">${lead}</p>` : ''}
${body}
</main>
<footer><div class="wrap">
<p><b>${SITE.name}</b> · 법령 기준일 ${SITE.updatedKo}</p>
<p>모든 결과는 입력값으로 계산한 참고용 추정치입니다. 법적 효력이 없으며, 세금·대출 규정은 수시로 바뀝니다. 실제 금액은 위택스·홈택스·금융회사·청약홈에서 확인하세요.</p>
<p><a href="/law/">법률·제도 안내</a> · <a href="/about/">사이트 소개·면책</a></p>
</div></footer>
<script id="sidx" type="application/json">${SIDX}</script>
<script src="/assets/lib.js"></script>
<script src="/assets/ui.js"></script>
<script src="/assets/pages.js"></script>
${SITE.cfBeacon ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${String(SITE.cfBeacon).replace(/[^\w-]/g, '')}"}'></script>` : ''}
</body>
</html>
`;
}

// 계산기 페이지 아래쪽: 설명(왼쪽) + 관련 링크(오른쪽)
export function below(prose, related = [], guide = '') {
  const rel = related.map(s => `<a class="rel" href="/${s}/">${CALCS[s].title}</a>`).join('');
  const g = guide ? `<a class="rel" href="/law/${guide}/">${GUIDES[guide].title} 자세히</a>` : '';
  return `<div class="below"><article class="card prose">${prose}</article><aside class="card side"><h3>함께 쓰면 좋은 계산기</h3>${g}${rel}</aside></div>`;
}

export function faqLd(qas) {
  return { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qas.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
}
export const faqHtml = qas => `<h3>자주 묻는 질문</h3>${qas.map(([q, a]) => `<p><b>Q. ${q}</b><br>${a}</p>`).join('')}`;
