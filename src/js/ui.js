/* 집셈 화면 공통 기능 */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const num = v => { const s = String(v == null ? '' : v).replace(/[^\d.\-]/g, ''); return s === '' ? 0 : (parseFloat(s) || 0); };

  function kor(n) {
    n = Math.round(n || 0); if (!n) return '0원';
    const neg = n < 0; n = Math.abs(n);
    const eok = Math.floor(n / 1e8), man = Math.floor((n % 1e8) / 1e4), rest = n % 1e4, out = [];
    if (eok) out.push(eok.toLocaleString('ko-KR') + '억');
    if (man) out.push(man.toLocaleString('ko-KR') + '만');
    if (!eok && !man) out.push(rest.toLocaleString('ko-KR'));
    else if (!eok && rest) out[out.length - 1] = man.toLocaleString('ko-KR') + '만 ' + rest.toLocaleString('ko-KR');
    return (neg ? '-' : '') + out.join(' ') + (eok || man ? ' 원' : '원');
  }
  // 큰 숫자를 짧게: 1,650만 원 / 3.4억 원
  function short(n) {
    n = Math.round(n || 0); const a = Math.abs(n);
    if (a >= 1e8) { const e = a / 1e8; return (n < 0 ? '-' : '') + (e >= 100 ? Math.round(e).toLocaleString('ko-KR') : (Math.round(e * 100) / 100).toLocaleString('ko-KR')) + '억 원'; }
    if (a >= 1e4) return (n < 0 ? '-' : '') + Math.round(a / 1e4).toLocaleString('ko-KR') + '만 원';
    return n.toLocaleString('ko-KR') + '원';
  }
  const won = n => Math.round(n || 0).toLocaleString('ko-KR') + '원';
  const pct = (n, d) => (Math.round(n * Math.pow(10, d == null ? 2 : d)) / Math.pow(10, d == null ? 2 : d)).toLocaleString('ko-KR') + '%';

  /* 금액 입력 */
  function fmtMoney(el) {
    const raw = el.value.replace(/[^\d]/g, '').replace(/^0+(?=\d)/, '');
    const fromEnd = el.value.length - (el.selectionStart == null ? el.value.length : el.selectionStart);
    el.value = raw ? Number(raw).toLocaleString('ko-KR') : '';
    if (document.activeElement === el) { const p = Math.max(0, el.value.length - fromEnd); try { el.setSelectionRange(p, p); } catch (e) { } }
    const k = $('[data-kor="' + el.id + '"]'); if (k) k.textContent = raw ? kor(Number(raw)) : '';
  }
  function setMoney(id, n) { const el = document.getElementById(id); if (!el) return; el.value = String(Math.max(0, Math.round(n))); fmtMoney(el); }

  /* 링크로 공유: 입력값을 ?id=값 형태로 */
  function restore() {
    let n = 0;
    try {
      new URLSearchParams(location.search).forEach((v, k) => {
        const el = document.getElementById(k); if (!el) return;
        if (el.classList.contains('seg')) { if ($('button[data-v="' + CSS.escape(v) + '"]', el)) { U.setSeg(k, v); n++; } }
        else if (el.type === 'checkbox') { el.checked = v === '1'; n++; }
        else if (el.tagName === 'INPUT') { el.value = v.replace(/[^\d.\-]/g, ''); n++; }
      });
    } catch (e) { }
    U.restored = n > 0;
  }
  function shareUrl() {
    const p = new URLSearchParams();
    $$('main input[id]').forEach(el => { if (el.id === 'q') return; if (el.type === 'checkbox') p.set(el.id, el.checked ? '1' : '0'); else p.set(el.id, el.value.replace(/[^\d.\-]/g, '')); });
    $$('main .seg[id]').forEach(el => p.set(el.id, el.dataset.value));
    return location.origin + location.pathname + '?' + p.toString();
  }
  function initShare() {
    const b = $('#share'), t = $('#toast'); if (!b) return;
    const done = msg => { t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2500); };
    b.addEventListener('click', async () => {
      const url = shareUrl();
      try { history.replaceState(null, '', url); } catch (e) { }
      try { await navigator.clipboard.writeText(url); done('링크를 복사했습니다. 카톡·문자에 붙여 넣으세요.'); }
      catch (e) {
        let f = $('.share-fallback'); if (!f) { f = document.createElement('input'); f.className = 'share-fallback'; f.readOnly = true; b.parentNode.appendChild(f); }
        f.value = url; f.focus(); f.select(); done('아래 주소를 길게 눌러 복사하세요.');
      }
    });
  }

  function init() {
    initShare();
    $$('.money input').forEach(el => { fmtMoney(el); el.addEventListener('input', () => fmtMoney(el)); el.addEventListener('focus', () => setTimeout(() => el.select(), 0)); });
    $$('.chips').forEach(box => box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const id = box.dataset.for, add = +b.dataset.add;
      setMoney(id, add ? U.money(id) + add : 0); fire(box);
    }));
    $$('.seg').forEach(box => box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      $$('button', box).forEach(x => x.classList.toggle('on', x === b)); box.dataset.value = b.dataset.v; fire(box);
    }));
    // 모바일 하단 결과 바
    const mini = $('.mini'), res = $('.result');
    if (mini && res && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(en => mini.classList.toggle('show', !en.isIntersecting && en.boundingClientRect.top > 0)), { threshold: 0.05 });
      io.observe(res); mini.addEventListener('click', () => res.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
    // 전체 검색 (모든 페이지 위쪽): 계산기·제도 안내 목록에서 찾기, 홈에서는 타일도 걸러 줌
    const q = $('#q'), list = $('#q-list');
    let idx = []; try { idx = JSON.parse(($('#sidx') || {}).textContent || '[]'); } catch (e) {}
    const norm = t => String(t || '').toLowerCase().replace(/[\s·()\-,]+/g, '');
    let hits = [], sel = 0;
    const draw = () => {
      if (!list) return;
      if (!q.value.trim()) { list.hidden = true; q.setAttribute('aria-expanded', 'false'); return; }
      list.innerHTML = hits.length ? hits.map((h, i) => `<a href="${h.u}" role="option"${i === sel ? ' class="on" aria-selected="true"' : ''}><span class="tag">${h.g}</span><b>${h.t}</b><small>${h.d}</small></a>`).join('') : '<div class="q-empty">찾는 계산기가 없습니다. 다른 말로 검색해 보세요.</div>';
      list.hidden = false; q.setAttribute('aria-expanded', 'true');
    };
    const search = () => {
      const words = q.value.trim().split(/\s+/).map(norm).filter(Boolean);
      hits = !words.length ? [] : idx.map(it => {
        const t = norm(it.t), all = t + norm(it.k) + norm(it.d);
        if (!words.every(w => all.includes(w))) return null;
        const sc = words.reduce((a, w) => a + (t.startsWith(w) ? 4 : t.includes(w) ? 3 : 1), 0) + (it.g === '계산기' ? .5 : 0);
        return { ...it, sc };
      }).filter(Boolean).sort((a, b) => b.sc - a.sc).slice(0, 8);
      sel = 0; draw();
      const t = norm(q.value);
      $$('.tile').forEach(x => x.classList.toggle('hide', !!t && !norm(x.dataset.k).includes(t)));
      $$('.sec').forEach(sec => { if ($$('.tile', sec).length) sec.style.display = $$('.tile:not(.hide)', sec).length ? '' : 'none'; });
    };
    if (q) {
      q.addEventListener('input', search);
      q.addEventListener('focus', () => { if (q.value.trim()) search(); });
      q.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (hits.length) { sel = (sel + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; draw(); } }
        else if (e.key === 'Enter') { if (hits[sel]) { e.preventDefault(); location.href = hits[sel].u; } }
        else if (e.key === 'Escape') { list.hidden = true; q.blur(); }
      });
      q.addEventListener('blur', () => setTimeout(() => { if (list) list.hidden = true; q.setAttribute('aria-expanded', 'false'); }, 150));
      document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName)) { e.preventDefault(); openSearch(); } });
    }
    const top = $('.top');
    const openSearch = () => { if (top) top.classList.add('sopen'); if (q) q.focus(); };
    const sb = $('.search-btn'); if (sb) sb.addEventListener('click', () => top.classList.contains('sopen') && !q.value ? top.classList.remove('sopen') : openSearch());

    // 전체 계산기 서랍(왼쪽) · 금리 패널(오른쪽 창 / 휴대폰은 아래 시트)
    const scrim = $('.scrim');
    const closeAll = () => { $$('.snav.open, .rail.open').forEach(el => el.classList.remove('open')); $$('[data-open]').forEach(b => b.setAttribute('aria-expanded', 'false')); if (scrim) scrim.hidden = true; document.body.classList.remove('lock'); };
    $$('[data-open]').forEach(b => b.addEventListener('click', () => {
      const el = document.getElementById(b.dataset.open); if (!el) return;
      const was = el.classList.contains('open'); closeAll(); if (was) return;
      el.classList.add('open'); b.setAttribute('aria-expanded', 'true'); if (scrim) scrim.hidden = false;
      if (matchMedia('(max-width:1023px)').matches) document.body.classList.add('lock');
      const f = $('a, button', el); if (f && b.dataset.open === 'snav') { const cur = $('[aria-current]', el); (cur || f).focus({ preventScroll: true }); if (cur) cur.scrollIntoView({ block: 'center' }); }
    }));
    $$('[data-close]').forEach(b => b.addEventListener('click', closeAll));
    if (scrim) scrim.addEventListener('click', closeAll);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });
  }
  function fire(el) { el.dispatchEvent(new Event('change', { bubbles: true })); }

  const U = {
    $, $$, kor, short, won, pct,
    money: id => num((document.getElementById(id) || {}).value),
    num: id => num((document.getElementById(id) || {}).value),
    seg: id => (document.getElementById(id) || {}).dataset.value,
    setSeg(id, v) { const box = document.getElementById(id); if (!box) return; $$('button', box).forEach(b => b.classList.toggle('on', b.dataset.v === String(v))); box.dataset.value = String(v); },
    chk: id => !!(document.getElementById(id) || {}).checked,
    setMoney,
    enable(id, on) { const w = document.getElementById('w-' + id) || document.getElementById(id); if (w) w.classList.toggle('disabled', !on); if (!on) { const c = document.getElementById(id); if (c && c.type === 'checkbox') c.checked = false; } },
    lines(el, rows) {
      el.innerHTML = rows.filter(Boolean).map(r => `<div class="ln${r.tot ? ' tot' : ''}"><span class="k">${r.c ? `<i style="background:${r.c}"></i>` : ''}<span>${r.k}${r.sub ? `<span class="sub">${r.sub}</span>` : ''}</span></span><span class="v">${r.v}</span></div>`).join('');
    },
    stack(el, parts) { const t = parts.reduce((a, p) => a + Math.max(0, p.v), 0) || 1; el.innerHTML = parts.map(p => `<span style="width:${Math.max(0, p.v) / t * 100}%;background:${p.c}"></span>`).join(''); },
    law: (name, art) => 'https://www.law.go.kr/법령/' + encodeURIComponent(name.replace(/\s/g, '')) + (art ? '/' + encodeURIComponent(art) : ''),
    // 계산 근거: [법령 이름, 조문, 설명] + 식
    basis(items) {
      const el = $('#rbasis'); if (!el) return;
      el.hidden = !items.length;
      el.innerHTML = '<b>계산 근거</b>' + items.map(i => `<div style="margin-top:6px">${i.law ? `<a href="${U.law(i.law, i.art)}" target="_blank" rel="noopener">${i.law}${i.art ? ' ' + i.art : ''}</a>` : ''}${i.t ? ' ' + i.t : ''}${i.f ? `<span class="f">${i.f}</span>` : ''}</div>`).join('');
    },
    say(el, html, tone) { el.className = 'res-say' + (tone ? ' ' + tone : ''); el.innerHTML = html; },
    mini(text) { const m = $('.mini b'); if (m) m.textContent = text; },
    run(fn) {
      const box = $('.calc') || document.body;
      const go = () => { try { fn(); } catch (e) { console.error(e); } };
      box.addEventListener('input', go); box.addEventListener('change', go); go();
    }
  };
  window.U = U;
  document.addEventListener('DOMContentLoaded', () => { restore(); init(); const p = document.body.dataset.page; if (p && window.PAGES && PAGES[p]) PAGES[p](); });
})();
