/* 집정산 화면 공통 기능 */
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
    const k = $('[data-kor="' + el.id + '"]'); if (k) k.textContent = raw ? kor(Number(raw) * 1e4) : '';
  }
  function setMoney(id, n) { const el = document.getElementById(id); if (!el) return; el.value = String(Math.max(0, Math.round(n / 1e4))); fmtMoney(el); }

  /* 링크로 공유: 입력값을 ?id=값 형태로 */
  function restore() {
    let n = 0;
    try {
      const sp = new URLSearchParams(location.search), oldWon = !sp.has('u');
      sp.forEach((v, k) => {
        const el = document.getElementById(k); if (!el) return;
        if (oldWon && el.closest('.money')) { el.value = String(Math.round(num(v) / 1e4)); n++; return; }
        if (el.classList.contains('seg')) { if ($('button[data-v="' + CSS.escape(v) + '"]', el)) { U.setSeg(k, v); n++; } }
        else if (el.type === 'checkbox') { el.checked = v === '1'; n++; }
        else if (el.tagName === 'INPUT') { el.value = v.replace(/[^\d.\-]/g, ''); n++; }
      });
    } catch (e) { }
    U.restored = n > 0;
  }
  function shareUrl() {
    const p = new URLSearchParams({ u: 'm' });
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
    $$('.chips[data-for]').forEach(box => box.addEventListener('click', e => {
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

    // ⌘K / Ctrl+K: 어디서든 검색 열기 (맥이 아니면 표시도 Ctrl K)
    const kbd = $('.kbd'); if (kbd && !/Mac|iP/.test(navigator.platform || navigator.userAgent)) kbd.textContent = 'Ctrl K';
    document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); } });

    // 칩 메뉴: 지금 페이지 칩이 보이도록 가로 위치 맞추기, 마우스 휠로 가로 이동
    const chips = $('.cmenu');
    if (chips) {
      const cur = $('[aria-current]', chips);
      if (cur) chips.scrollLeft = cur.offsetLeft - chips.clientWidth / 2 + cur.offsetWidth / 2;
      chips.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && chips.scrollWidth > chips.clientWidth) { const max = chips.scrollWidth - chips.clientWidth; const next = chips.scrollLeft + e.deltaY; if ((e.deltaY < 0 && chips.scrollLeft > 0) || (e.deltaY > 0 && chips.scrollLeft < max)) { e.preventDefault(); chips.scrollLeft = next; } } }, { passive: false });
    }
  }
  function fire(el) { el.dispatchEvent(new Event('change', { bubbles: true })); }

  const U = {
    $, $$, kor, short, won, pct,
    money: id => num((document.getElementById(id) || {}).value) * 1e4,
    num: id => num((document.getElementById(id) || {}).value),
    seg: id => (document.getElementById(id) || {}).dataset.value,
    setSeg(id, v) { const box = document.getElementById(id); if (!box) return; $$('button', box).forEach(b => b.classList.toggle('on', b.dataset.v === String(v))); box.dataset.value = String(v); },
    chk: id => !!(document.getElementById(id) || {}).checked,
    setMoney,
    // 비활성 토글에는 이유(why)를 설명 자리에 보여 줌, 다시 켜지면 원래 설명으로
    enable(id, on, why) {
      const w = document.getElementById('w-' + id) || document.getElementById(id); if (!w) return;
      w.classList.toggle('disabled', !on);
      const sm = $('small', w);
      if (sm) { if (sm.dataset.orig == null) sm.dataset.orig = sm.textContent; sm.textContent = !on && why ? why : sm.dataset.orig; sm.classList.toggle('why', !on && !!why); }
      if (!on) { const c = document.getElementById(id); if (c && c.type === 'checkbox') c.checked = false; }
    },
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
      const go = () => { try { fn(); } catch (e) { console.error(e); } empty(); };
      box.addEventListener('input', go); box.addEventListener('change', go); go();
    }
  };
  // 빈 상태: 보이는 첫 금액 칸이 비었거나 0이면 결과 대신 안내
  function empty() {
    const res = $('.result'); if (!res) return;
    const inp = $$('.calc .money input').find(el => el.offsetParent !== null);
    const isEmpty = !!inp && U.money(inp.id) === 0;
    res.classList.toggle('is-empty', isEmpty);
    if (!isEmpty) return;
    const lab = $('label[for="' + inp.id + '"]');
    const name = lab ? [...lab.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').replace(/\s*\(.*\)\s*$/, '').trim() : '금액';
    const c = name.charCodeAt(name.length - 1), batchim = c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0;
    $('#rb').textContent = '—'; $('#rk').textContent = '';
    U.say($('#rs'), `<b>${name}</b>${batchim ? '을' : '를'} 넣으면 바로 계산됩니다.`);
    U.mini('—');
  }
  window.U = U;
  // 연도 선택: 오늘 날짜의 연도를 기본으로 (선택지 중 오늘 이전 가장 늦은 해). 공유 링크 값이 있으면 restore()가 덮어씀
  function autoYear() {
    const y = new Date().getFullYear();
    $$('.seg[data-auto-year]').forEach(box => {
      const vs = $$('button', box).map(b => +b.dataset.v).filter(v => v <= y);
      if (vs.length) U.setSeg(box.id, String(Math.max(...vs)));
    });
  }
  document.addEventListener('DOMContentLoaded', () => { autoYear(); restore(); init(); const p = document.body.dataset.page; if (p && window.PAGES && PAGES[p]) PAGES[p](); });
})();
