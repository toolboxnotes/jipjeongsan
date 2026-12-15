// 집셈 정적 사이트 빌드: node build.mjs → dist/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, CALCS, GROUPS, GUIDES } from './src/site.mjs';
import { page, below, faqHtml } from './src/layout.mjs';
import { HOWTO, MORE_FAQ } from './src/pages/extras.mjs';
import { result, sources } from './src/fields.mjs';
import { CALC_PAGES } from './src/pages/calcs.mjs';
import { GUIDE_PAGES } from './src/pages/guides.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'dist');
fs.rmSync(OUT, { recursive: true, force: true });
const write = (rel, html) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };
const urls = [];
const add = (p, html) => { write(p === '/' ? 'index.html' : p.replace(/^\//, '') + 'index.html', html); urls.push(p); };

/* assets */
fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
for (const f of ['css/app.css', 'js/lib.js', 'js/ui.js', 'js/pages.js']) fs.copyFileSync(path.join(ROOT, 'src', f), path.join(OUT, 'assets', path.basename(f)));
write('assets/icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#2b6cf6"/><text x="32" y="44" font-size="34" font-weight="800" text-anchor="middle" fill="#fff" font-family="sans-serif">집</text></svg>`);

/* home */
// 계산기 아이콘 (24×24 선 아이콘, currentColor)
const ICON = {
  'buy-cost': '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  'acquisition-tax': '<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M10 20v-5h4v5"/>',
  'brokerage-fee': '<circle cx="8" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M3 19c0-3 2.2-5 5-5s5 2 5 5M14 14.5c.8-.3 1.6-.5 2.5-.5 2.5 0 4.5 1.8 4.5 4.5"/>',
  'loan-limit': '<path d="M3 9.5 12 4l9 5.5M4 20h16M6 10v7M10 10v7M14 10v7M18 10v7"/>',
  'loan-interest': '<path d="M5 19 19 5"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  'rent-conversion': '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
  'deposit-protection': '<path d="M12 3 5 6v5.5c0 4.3 3 8 7 9.5 4-1.5 7-5.2 7-9.5V6z"/><path d="m9 12 2 2 4-4"/>',
  'gift-tax': '<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11M12 9c-2-4-6-4-6-1.5S10 9 12 9c2 0 6-.5 6-3S14 5 12 9"/>',
  'policy-loan': '<path d="M3 21h18M5 21V10l7-5 7 5v11"/><path d="M9 21v-6h6v6"/><circle cx="12" cy="10" r="1.2"/>',
  'savings-interest': '<path d="M4 10h16v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M4 10l8-6 8 6M9 15h6"/>',
  'inheritance-tax': '<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4M10 12h6M10 16h4"/>',
  'comprehensive-tax': '<path d="M4 21V8l6-4v17M10 21h10V10l-6-2"/><path d="M14 13h2M14 17h2M6 11h2M6 15h2"/>',
  'property-tax': '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  'capital-gains-tax': '<path d="M4 17 10 11l4 4 6-7"/><path d="M15 8h5v5"/>',
  'cheongyak-score': '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>',
  'area': '<rect x="3" y="8" width="18" height="8" rx="1.5"/><path d="M7 8v3M11 8v4M15 8v3M19 8v2"/>'
};
const ico = s => `<span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[s] || ''}</svg></span>`;
const tile = s => { const c = CALCS[s]; return `<a class="tile" href="/${s}/" data-k="${c.title} ${c.k}">${ico(s)}<b>${c.title}</b><p>${c.short}</p><span class="ex">${c.ex}</span></a>`; };
// 홈 첫 화면의 숫자 기둥: [이름, 값, 설명, 링크]
const FIGS = [['한국은행 기준금리', '3.25%', '2026.11.26 인상 · 다음 결정 1.14', '/rent-conversion/'], ['전월세 전환율 상한', '5.25%', '기준금리 + 2%p', '/rent-conversion/'], ['수도권 스트레스 금리', '3.0%p', '지방 0.75%p · 2027.6월까지', '/loan-limit/'], ['규제지역 주담대 상한', '6억', '집값 15억 원 이하 기준', '/loan-limit/'], ['종부세 1주택 공제', '12억', '2027년분 실거주 14억', '/comprehensive-tax/']];
const changes = [['2026.12.10', '지방 주담대 스트레스 DSR 2단계, 2027년 6월까지 유지'], ['2026.12.2', '종부세·양도세 개정안 국회 통과 — 2027년부터 적용'], ['2026.11.26', '기준금리 3.25%로 인상, 전월세 전환율 상한 5.25%'], ['2026.7.1', '동탄·기흥·구리 규제지역 추가 (경기 15곳)']];
add('/', page({
  path: '/', home: true, desc: `취득세, 중개보수(복비), 주택담보대출 한도(LTV·DSR), 대출 이자, 전월세 전환, 보증금 안전 체크, 재산세, 양도세, 청약 가점을 쉽고 빠르게 계산하세요. ${SITE.updatedKo} 기준.`,
  body: `<section class="hero"><h1>집 살 때, 빌릴 때, 팔 때<br><em>얼마인지 바로</em> 계산</h1>
<p class="lead">어려운 용어 없이, 숫자 몇 개만 넣으면 끝. 모든 결과에 법 조문과 계산식을 함께 보여 드립니다.</p>
<label class="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><input id="q" type="search" placeholder="예: 취득세, 복비, 대출 한도, 전세" aria-label="계산기 찾기"></label>
<div class="figs-wrap"><p class="figs-cap">지금 적용되는 숫자 · ${SITE.updatedKo} 기준</p><div class="figs">${FIGS.map(([k, v, s, u]) => `<a href="${u}"><span class="fk">${k}</span><b class="fv">${v}</b><small>${s}</small></a>`).join('')}</div></div></section>
${GROUPS.map(g => `<section class="sec"><div class="sec-title"><h2>${g.title}</h2><p>${g.desc}</p></div><div class="tiles">${g.items.map(tile).join('')}</div></section>`).join('')}
<section><div class="sec-title"><h2>최근 바뀐 제도</h2><p><a href="/law/changes-2027/">2027년 달라지는 제도 →</a></p></div>
<div class="news">${changes.map(([d, t]) => `<a href="/law/changes-2026/"><time>${d}</time><span>${t}</span></a>`).join('')}</div></section>`,
  jsonld: { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url: SITE.url, inLanguage: 'ko' }
}));

/* calculators */
for (const c0 of CALC_PAGES) {
  const howto = HOWTO[c0.slug], faq = [...(c0.faq || []), ...(MORE_FAQ[c0.slug] || [])];
  const c = { ...c0, faq: faq.length ? faq : null, prose: (howto ? `<h2>${c0.title.split(/ \(| · | 20\d\d/)[0]} 사용법</h2><ol class="howto">${howto.map(h => `<li>${h}</li>`).join('')}</ol>` : '') + c0.prose };
  const body = `<div class="calc"><div class="card inputs">${c.inputs}</div>${result(c.res)}</div>${c.after || ''}
${below(c.prose + (c.faq ? faqHtml(c.faq) : ''), c.related, c.guide)}`;
  const ld = [{ '@context': 'https://schema.org', '@type': 'WebApplication', name: c.title, applicationCategory: 'FinanceApplication', operatingSystem: 'All', inLanguage: 'ko', offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' } }];
  // FAQPage 구조화 데이터는 넣지 않음 (Google FAQ 리치 결과 2026-05-07 종료, 블로그 SEO 방침과 동일). FAQ 본문은 그대로 출력
  add(`/${c.slug}/`, page({ path: `/${c.slug}/`, title: c.title, desc: c.desc, h1: c.h1, lead: c.lead, crumbs: [[CALCS[c.slug].title]], body, pageId: c.slug, jsonld: ld }));
}

/* law index */
const order = ['changes-2027', 'changes-2026', 'acquisition-tax', 'loan-rules', 'lease-protection', 'lease-report', 'land-permit', 'brokerage-fee', 'capital-gains-tax', 'gift-tax', 'holding-tax', 'cheongyak'];
add('/law/', page({
  path: '/law/', title: '부동산 법률·제도 안내', nav: 'law', h1: '부동산 법률·제도 쉬운 정리',
  desc: '취득세, 대출 규제, 주택임대차보호법, 임대차 신고, 토지거래허가, 양도세, 재산세·종부세, 청약 가점까지 — 근거 법령 조문과 함께 쉬운 말로 정리했습니다.',
  lead: `모든 내용에 근거 법령 조문 링크를 달았습니다. 기준일 ${SITE.updatedKo}.`, crumbs: [['법률·제도']],
  body: `<div class="lawgrid">${order.map(k => `<a class="lawcard" href="/law/${k}/"><b>${GUIDES[k].title}</b><p>${GUIDES[k].short}</p><small>${GUIDES[k].law}</small></a>`).join('')}</div>`
}));

/* guides */
for (const k of order) {
  const g = GUIDE_PAGES[k], meta = GUIDES[k];
  const calc = meta.calc ? `<a class="rel" href="/${meta.calc}/">${CALCS[meta.calc].title} 계산하기</a>` : '';
  const others = order.filter(x => x !== k).slice(0, 6).map(x => `<a class="rel" href="/law/${x}/">${GUIDES[x].title}</a>`).join('');
  const body = `<div class="guide"><article><div class="tldr"><b>3줄 요약</b><ol>${g.tldr.map(t => `<li>${t}</li>`).join('')}</ol></div>
<div class="card prose"><div class="updated">법령 기준일 ${SITE.updatedKo} · 법령 원문은 국가법령정보센터 링크로 확인할 수 있습니다.</div>${g.body}${sources(g.src)}</div></article>
<aside class="card side">${calc ? `<h3>바로 계산</h3>${calc}<h3 style="margin-top:18px">다른 제도</h3>` : '<h3>다른 제도</h3>'}${others}</aside></div>`;
  add(`/law/${k}/`, page({ path: `/law/${k}/`, title: g.seoTitle || g.h1, nav: 'law', h1: g.h1, desc: g.desc, crumbs: [['법률·제도', '/law/'], [meta.title]], body,
    jsonld: { '@context': 'https://schema.org', '@type': 'Article', headline: g.h1, dateModified: SITE.updated, inLanguage: 'ko', author: { '@type': 'Organization', name: SITE.name } } }));
}

/* about */
add('/about/', page({ path: '/about/', title: '사이트 소개·면책', nav: '', h1: '집셈 소개', desc: '집셈은 대출이자·DSR·양도세·취득세·평수 계산기 등 부동산 계산기를 무료로 제공합니다. 계산 기준 법령과 출처, 결과 이용 시 유의할 점(면책)을 안내합니다.', crumbs: [['소개']],
  body: `<div class="card prose"><h2>누구나 5초 안에</h2><p>집셈은 집을 사고, 빌리고, 파는 사람 누구나 어려운 용어 없이 필요한 금액을 바로 알 수 있도록 만든 무료 계산기입니다. 입력한 값은 내 브라우저 안에서만 계산되고 서버로 보내지 않습니다.</p>
<h2>면책</h2><p>모든 결과는 입력값과 ${SITE.updatedKo} 기준 법령으로 계산한 참고용 추정치이며 법적 효력이 없습니다. 세법과 대출 규제는 자주 바뀌고 개인 상황에 따라 결과가 달라질 수 있으니, 실제 신고·계약 전에는 위택스·홈택스·금융회사·세무사 등 전문가와 확인하세요.</p>
<h2>법령 출처</h2><p>법령 조문은 국가법령정보센터(law.go.kr), 제도 변경은 정부 발표와 이를 정리한 보도를 근거로 했습니다. 각 페이지 아래 "근거"에서 확인할 수 있습니다.</p></div>` }));

/* 404, sitemap, robots */
write('404.html', page({ path: '/404', title: '페이지를 찾을 수 없습니다', h1: '페이지를 찾을 수 없습니다', desc: '요청한 페이지가 없습니다.', body: '<p><a href="/">홈으로 가서 계산기 찾기 →</a></p>' }));
const base = SITE.url.replace(/\/$/, '');
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${base}${encodeURI(u)}</loc><lastmod>${SITE.updated}</lastmod></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
console.log(`built ${urls.length} pages → dist/`);
