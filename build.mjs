// 집정산 정적 사이트 빌드: node build.mjs → dist/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, CALCS, GROUPS, GUIDES, FIGS, CHANGES } from './src/site.mjs';
import { ico } from './src/icons.mjs';
import { page, below, faqHtml } from './src/layout.mjs';
import { HOWTO, MORE_FAQ, POSTS } from './src/pages/extras.mjs';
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
if (fs.existsSync(path.join(ROOT, 'src/assets/og.png'))) fs.copyFileSync(path.join(ROOT, 'src/assets/og.png'), path.join(OUT, 'assets/og.png'));
// /favicon.ico: 브라우저·검색엔진 크롤러가 주소를 정해 놓고 요청함. 없으면 404 HTML이 가서 네이버가 「소프트 404」로 분류 (2026-12-30)
fs.copyFileSync(path.join(ROOT, 'src/assets/favicon.ico'), path.join(OUT, 'favicon.ico'));
// 아이콘(PNG): Google 검색 결과 파비콘(48의 배수), iOS 홈 화면(/apple-touch-icon.png를 주소로 직접 요청), 안드로이드·manifest (2026-12-30)
for (const f of ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png']) fs.copyFileSync(path.join(ROOT, 'src/assets', f), path.join(OUT, 'assets', f));
for (const f of ['apple-touch-icon.png', 'apple-touch-icon-precomposed.png']) fs.copyFileSync(path.join(ROOT, 'src/assets/apple-touch-icon.png'), path.join(OUT, f));
write('site.webmanifest', JSON.stringify({ name: `${SITE.name} 부동산 계산기`, short_name: SITE.name, description: '취득세·양도세·대출이자·DSR 등 부동산 계산기', lang: 'ko', start_url: '/', scope: '/', display: 'browser', background_color: '#f4f7fb', theme_color: '#16325c',
  icons: [{ src: '/assets/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/assets/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/assets/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }, null, 2) + '\n');
// Cloudflare Pages 응답 헤더: 파일 이름에 해시가 없어서 CSS·JS는 짧게(1시간), 아이콘·이미지는 길게(7일) 캐시
write('_headers', `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n/assets/*.css\n  Cache-Control: public, max-age=3600\n/assets/*.js\n  Cache-Control: public, max-age=3600\n/assets/*.png\n  Cache-Control: public, max-age=604800\n/assets/*.svg\n  Cache-Control: public, max-age=604800\n/favicon.ico\n  Cache-Control: public, max-age=604800\n/apple-touch-icon*.png\n  Cache-Control: public, max-age=604800\n/llms.txt\n  Content-Type: text/plain; charset=utf-8\n/site.webmanifest\n  Content-Type: application/manifest+json\n  Cache-Control: public, max-age=86400\n`);
const PUB = { '@type': 'Organization', name: SITE.operator.name, url: SITE.operator.url, email: SITE.operator.email };
write('assets/icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#16325c"/><circle cx="32" cy="32" r="22" fill="#ffe27a"/><text x="32" y="43" font-size="30" font-weight="800" text-anchor="middle" fill="#16325c" font-family="sans-serif">정</text></svg>`);

/* home */
const tile = s => { const c = CALCS[s]; return `<a class="tile" href="/${s}/" data-k="${c.title} ${c.k}">${ico(s)}<b>${c.title}</b><p>${c.short}</p><span class="ex">${c.ex}</span></a>`; };
add('/', page({
  path: '/', home: true, desc: `무료 부동산 계산기. 취득세·양도세·복비(중개수수료)·대출이자·DSR 한도·재산세·종부세·증여세·상속세를 근거 법령과 함께 쉽고 빠르게 계산하세요. ${SITE.updatedKo} 기준.`,
  body: `<section class="hero"><h1><span class="h1-kw">부동산 계산기</span>집 살 때, 빌릴 때, 팔 때<br><em>얼마인지 바로</em> 계산</h1>
<p class="lead">어려운 용어 없이, 숫자 몇 개만 넣으면 끝. 모든 결과에 법 조문과 계산식을 함께 보여 드립니다.</p>
<div class="figs-wrap" id="figs"><p class="figs-cap">지금 적용되는 숫자 · ${SITE.updatedKo} 기준</p><div class="figs">${FIGS.map(([k, v, s, u]) => `<a href="${u}"><span class="fk">${k}</span><b class="fv">${v}</b><small>${s}</small></a>`).join('')}</div></div></section>
${GROUPS.map(g => `<section class="sec"><div class="sec-title"><h2>${g.title}</h2><p>${g.desc}</p></div><div class="tiles">${g.items.map(tile).join('')}</div></section>`).join('')}
<section><div class="sec-title"><h2>최근 바뀐 제도</h2><p><a href="/law/changes-2027/">2027년 달라지는 제도 →</a></p></div>
<div class="news">${CHANGES.map(([d, t]) => `<a href="/law/changes-2026/"><time>${d}</time><span>${t}</span></a>`).join('')}</div></section>`,
  jsonld: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, alternateName: '집정산 부동산 계산기', url: SITE.url + '/', inLanguage: 'ko', description: '취득세·양도세·대출이자·DSR 등 부동산 계산기와 법률·제도 안내', publisher: PUB }]
}));

/* calculators */
for (const c0 of CALC_PAGES) {
  const howto = HOWTO[c0.slug], faq = [...(c0.faq || []), ...(MORE_FAQ[c0.slug] || [])];
  const c = { ...c0, faq: faq.length ? faq : null, prose: (howto ? `<h2>${c0.title.split(/ \(| · | 20\d\d/)[0]} 사용법</h2><ol class="howto">${howto.map(h => `<li>${h}</li>`).join('')}</ol>` : '') + c0.prose };
  const body = `<div class="calc"><div class="card inputs">${c.inputs}</div>${result(c.res)}</div>${c.after || ''}
${below(c.prose + (POSTS[c.slug] ? `<h2>함께 읽으면 좋은 글</h2><ul class="posts">${POSTS[c.slug].map(([t, u, d]) => `<li><a href="${u}">${t}</a> — ${d}</li>`).join('')}</ul>` : '') + (c.faq ? faqHtml(c.faq) : ''), c.related, c.guide)}`;
  const ld = [{ '@context': 'https://schema.org', '@type': 'WebApplication', name: c.title, url: `${SITE.url}/${c.slug}/`, description: c.desc, applicationCategory: 'FinanceApplication', operatingSystem: 'All', browserRequirements: 'JavaScript', inLanguage: 'ko', isAccessibleForFree: true, dateModified: SITE.modified, publisher: PUB, offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' } }];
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
<div class="card prose"><div class="updated">법령 기준일 ${SITE.updatedKo} · 법령 원문은 국가법령정보센터 링크로 확인할 수 있습니다.</div>${g.body}${g.faq ? faqHtml(g.faq) : ''}${sources(g.src)}</div></article>
<aside class="card side">${calc ? `<h3>바로 계산</h3>${calc}<h3 style="margin-top:18px">다른 제도</h3>` : '<h3>다른 제도</h3>'}${others}</aside></div>`;
  add(`/law/${k}/`, page({ path: `/law/${k}/`, title: g.seoTitle || g.h1, nav: 'law', h1: g.h1, desc: g.desc, crumbs: [['법률·제도', '/law/'], [meta.title]], body,
    jsonld: { '@context': 'https://schema.org', '@type': 'Article', headline: g.h1, description: g.desc, mainEntityOfPage: `${SITE.url}/law/${k}/`, image: SITE.url + SITE.ogImage, dateModified: SITE.modified, inLanguage: 'ko', author: PUB, publisher: PUB } }));
}

/* about */
add('/about/', page({ path: '/about/', title: '집정산 소개·계산 기준·면책', nav: '', h1: '집정산 소개', desc: '집정산은 취득세·양도세·대출이자·DSR·복비 등 부동산 계산기를 무료로 제공합니다. 운영자, 계산 기준 법령과 업데이트 방식, 오류 제보 방법, 결과 이용 시 유의할 점(면책)을 안내합니다.', crumbs: [['소개']],
  body: `<div class="card prose"><h2>누구나 5초 안에 쓰는 부동산 계산기</h2><p>집정산은 집을 사고, 빌리고, 파는 사람 누구나 어려운 용어 없이 필요한 금액을 바로 알 수 있도록 만든 무료 부동산 계산기입니다. 취득세·양도세·증여세·상속세·재산세·종부세 같은 세금, 중개보수(복비), 주택담보대출 한도(LTV·DSR)와 대출이자, 전월세 전환, 청약 가점, 평수까지 ${Object.keys(CALCS).length}개 계산기와 ${Object.keys(GUIDES).length}개 법률·제도 안내를 제공합니다.</p>
<p>입력한 값은 내 브라우저 안에서만 계산되고 서버로 보내지 않습니다. 회원 가입이나 개인정보 입력도 필요 없습니다. 방문 통계를 위해 Google Analytics를 사용하며, 이 도구는 쿠키로 방문 페이지·기기 같은 익명 정보만 모으고 계산기에 넣은 값은 모으지 않습니다.</p>
${SITE.url.includes('jipjeongsan') ? '<p>집정산은 2026년 12월까지 "집셈"이라는 이름을 썼습니다. 같은 이름의 다른 서비스와 헷갈리지 않도록 이름과 주소(jipjeongsan.toolboxnotes.com)를 바꿨으며, 예전 주소로 들어와도 새 주소로 자동 연결됩니다.</p>' : '<p>집정산은 2026년 12월까지 "집셈"이라는 이름을 썼습니다. 같은 이름의 다른 서비스와 헷갈리지 않도록 이름을 바꿨습니다.</p>'}
<h2>운영자</h2><p>집정산은 작은 웹 도구를 만들어 공개하는 <a href="${SITE.operator.url}">${SITE.operator.name}</a>(toolboxnotes.com)에서 운영합니다. 세무사·공인중개사가 운영하는 사이트가 아니므로, 계산 결과는 신고·계약 전에 참고하는 용도로 써 주세요.</p>
<h2>계산 기준과 업데이트 방식</h2><ul><li><b>법령 원문 기준</b>: 세율·공제·요율은 국가법령정보센터(law.go.kr)의 법률·시행령·시행규칙 조문을 기준으로 하고, 각 계산기 아래 "근거"에 조문 링크를 달았습니다.</li>
<li><b>제도 변경</b>: 국회 본회의 통과, 정부·금융위원회·한국은행 발표처럼 날짜가 확인되는 변경만 반영합니다. 국회 심의 중인 안은 "심의 중"으로 따로 표시합니다.</li>
<li><b>정기 점검</b>: 매년 1월 1일 세법 시행, 한국은행 기준금리 결정, 6월 1일 보유세 기준일, 정책대출 금리 고시 때 숫자를 다시 확인합니다. 화면 아래 "법령 기준일"이 마지막으로 확인한 날입니다.</li>
<li><b>계산 검증</b>: 계산식마다 자동 테스트를 두고, 바꿀 때마다 예시 값으로 다시 확인합니다.</li></ul>
<h2>오류 제보</h2><p>계산이 실제와 다르거나 바뀐 제도가 반영되지 않았다면 <a href="mailto:${SITE.operator.email}">${SITE.operator.email}</a>로 알려 주세요. 어떤 계산기에 어떤 값을 넣었는지 함께 보내 주시면 빨리 확인할 수 있습니다. (<a href="${SITE.operator.contact}">문의 안내</a>)</p>
<h2>면책</h2><p>모든 결과는 입력값과 ${SITE.updatedKo} 기준 법령으로 계산한 참고용 추정치이며 법적 효력이 없습니다. 세법과 대출 규제는 자주 바뀌고 개인 상황(주택 수 산정, 감면 요건, 은행 심사 등)에 따라 결과가 달라질 수 있으니, 실제 신고·계약 전에는 위택스·홈택스·금융회사·세무사 등 전문가와 확인하세요.</p>
<h2>법령 출처</h2><p>법령 조문은 국가법령정보센터(law.go.kr), 제도 변경은 정부 발표와 이를 정리한 보도를 근거로 했습니다. 각 페이지 아래 "근거"에서 확인할 수 있습니다.</p></div>` }));

/* 404, sitemap, robots */
write('404.html', page({ noindex: true, path: '/404', title: '페이지를 찾을 수 없습니다', h1: '페이지를 찾을 수 없습니다', desc: '요청한 페이지가 없습니다.', body: '<p><a href="/">홈으로 가서 계산기 찾기 →</a></p>' }));
const base = SITE.url.replace(/\/$/, '');
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${base}${encodeURI(u)}</loc><lastmod>${SITE.modified || SITE.updated}</lastmod></url>`).join('\n')}\n</urlset>\n`);
write(`${SITE.indexNowKey}.txt`, SITE.indexNowKey);
// llms.txt: AI 검색·챗봇이 사이트 구성을 한 번에 읽도록 계산기·안내 목록을 평문으로
write('llms.txt', `# ${SITE.name} — 무료 한국 부동산 계산기\n\n> 취득세·양도세·증여세·상속세·재산세·종부세, 중개보수(복비), 주택담보대출 한도(LTV·DSR)와 대출이자, 전월세 전환, 정책대출을 법령 기준으로 계산합니다. 입력값은 브라우저 안에서만 계산되며, 결과마다 근거 조문과 계산식을 함께 보여 줍니다. 법령 기준일 ${SITE.updated}.\n\n## 계산기\n${Object.entries(CALCS).map(([s, c]) => `- [${c.title}](${base}/${s}/): ${c.short}`).join('\n')}\n\n## 법률·제도 안내\n${Object.entries(GUIDES).map(([k, g]) => `- [${g.title}](${base}/law/${k}/)`).join('\n')}\n\n## 기타\n- [소개·계산 기준·면책](${base}/about/)\n- 운영: ${SITE.operator.name} (${SITE.operator.url})\n`);
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
console.log(`built ${urls.length} pages → dist/`);
