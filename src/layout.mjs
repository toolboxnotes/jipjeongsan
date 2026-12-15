import { SITE, CALCS, GUIDES, GROUPS, FIGS, RATES_MORE, CHANGES } from './site.mjs';
import { ico } from './icons.mjs';

const SVG = (d, w = 2.2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I_SEARCH = SVG('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>');
const I_MENU = SVG('<path d="M4 7h16M4 12h16M4 17h16"/>');
const I_RATE = SVG('<path d="M5 19 19 5"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>');
const I_X = SVG('<path d="M6 6l12 12M18 6 6 18"/>');

// 검색 색인: 계산기 + 제도 안내 (모든 페이지에 인라인)
const SIDX = JSON.stringify([
  ...Object.entries(CALCS).map(([s, c]) => ({ u: `/${s}/`, t: c.title, d: c.short, k: c.k || '', g: '계산기' })),
  ...Object.entries(GUIDES).map(([s, g]) => ({ u: `/law/${s}/`, t: g.title, d: g.short, k: g.short + ' ' + (g.law || ''), g: '제도' }))
]).replace(/</g, '\\u003c');

// 왼쪽 메뉴: 모든 계산기 (그룹별)
function sideNav(cur) {
  const seen = new Set();
  const groups = GROUPS.map(g => ({ title: g.id === 'top' ? '많이 찾는 계산기' : g.title, items: g.items.filter(s => !seen.has(s) && seen.add(s)) }));
  return `<nav class="snav" id="snav" aria-label="전체 계산기"><div class="snav-head"><b>전체 계산기</b><button type="button" class="ibtn" data-close aria-label="닫기">${I_X}</button></div>${groups.map(g => `<p class="snav-t">${g.title}</p>${g.items.map(s => `<a href="/${s}/"${s === cur ? ' aria-current="page"' : ''}>${ico(s)}<span>${CALCS[s].title}</span></a>`).join('')}`).join('')}<p class="snav-t">제도 안내</p><a href="/law/changes-2027/"${cur === 'law:changes-2027' ? ' aria-current="page"' : ''}><span class="ic dot"></span><span>2027년 달라지는 제도</span></a><a href="/law/"${cur === 'law' ? ' aria-current="page"' : ''}><span class="ic dot"></span><span>법률·제도 전체</span></a></nav>`;
}

// 오른쪽 금리 패널
function rail() {
  const rows = [...FIGS, ...RATES_MORE].map(([k, v, s, u]) => `<a href="${u}"><span class="rk">${k}<small>${s}</small></span><b>${v}</b></a>`).join('');
  return `<aside class="rail" id="rail" aria-label="지금 적용되는 금리·숫자"><div class="rail-card"><div class="rail-head"><b>지금 적용되는 숫자</b><button type="button" class="ibtn" data-close aria-label="닫기">${I_X}</button></div><p class="rail-cap">${SITE.updatedKo} 기준</p><div class="rates">${rows}</div></div><div class="rail-card"><b class="rail-sub">최근 바뀐 제도</b>${CHANGES.slice(0, 3).map(([d, t]) => `<a class="chg" href="/law/changes-2026/"><time>${d}</time><span>${t}</span></a>`).join('')}<a class="more" href="/law/changes-2027/">2027년 달라지는 제도 →</a></div></aside>`;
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
<button type="button" class="ibtn menu-btn" data-open="snav" aria-label="전체 계산기 메뉴" aria-controls="snav">${I_MENU}</button>
<a class="logo" href="/">${SITE.name}<i>부동산 계산기</i></a>
<div class="gsearch" role="search"><label class="search">${I_SEARCH}<input id="q" type="search" placeholder="계산기 찾기 — 취득세, 복비, 대출 한도…" aria-label="계산기 찾기" autocomplete="off" aria-controls="q-list" aria-expanded="false"></label><div class="q-list" id="q-list" role="listbox" hidden></div></div>
<nav class="gnav"><a href="/"${nav === 'calc' ? ' class="on"' : ''}>계산기</a><a href="/law/"${nav === 'law' ? ' class="on"' : ''}>법률·제도</a></nav>
<button type="button" class="ibtn search-btn" aria-label="검색 열기">${I_SEARCH}</button>
<button type="button" class="rate-btn" data-open="rail" aria-controls="rail">${I_RATE}<span>금리</span></button>
</div></header>
<div class="scrim" hidden></div>
<div class="shell">
${sideNav(navCur)}
<main>
${crumb}
${h1 ? `<h1>${h1}</h1>` : ''}
${lead ? `<p class="lead">${lead}</p>` : ''}
${body}
</main>
${rail()}
</div>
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
