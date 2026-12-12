import { SITE, CALCS, GUIDES } from './site.mjs';

export function page({ path, title, desc, h1, lead = '', crumbs = [], body, pageId = '', nav = 'calc', jsonld = null, home = false }) {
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
<meta name="theme-color" content="#0b5d63">
<link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Libre+Caslon+Text:wght@400;700&family=Noto+Serif+KR:wght@400;700&display=swap">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="/assets/app.css">
${ld}
</head>
<body${pageId ? ` data-page="${pageId}"` : ''}>
<header class="top"><div class="wrap">
<a class="logo" href="/">${SITE.name}<i>부동산 계산기</i></a>
<nav><a href="/"${nav === 'calc' ? ' class="on"' : ''}>계산기</a><a href="/law/"${nav === 'law' ? ' class="on"' : ''}>법률·제도</a></nav>
</div></header>
<main class="wrap">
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
<script src="/assets/lib.js"></script>
<script src="/assets/ui.js"></script>
<script src="/assets/pages.js"></script>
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
