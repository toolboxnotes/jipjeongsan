// 입력 필드 HTML 조각
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const CHIP = { 1e9: '+10억', 1e8: '+1억', 5e7: '+5천만', 1e7: '+1천만', 5e6: '+500만', 1e6: '+100만', 1e5: '+10만', 1e4: '+1만' };
const head = (id, label, n, help, tag = 'label') =>
  `<${tag}${tag === 'label' ? ` for="${id}"` : ' class="label"'}>${n ? `<span class="num">${n}</span>` : ''}${label}${help ? `<span class="help">${help}</span>` : ''}</${tag}>`;

export function money(id, label, { value = 0, n, help = '', chips = [1e8, 1e7, 1e6], wrap = '' } = {}) {
  return `<div class="step"${wrap ? ` id="${wrap}"` : ''}>${head(id, label, n, help)}
<div class="money"><input id="${id}" inputmode="numeric" autocomplete="off" value="${Math.round(value / 1e4)}"><span class="u">만원</span></div>
<div class="kor" data-kor="${id}"></div>
${chips.length ? `<div class="chips" data-for="${id}">${chips.map(c => `<button type="button" data-add="${c}">${CHIP[c]}</button>`).join('')}<button type="button" data-add="0">지우기</button></div>` : ''}</div>`;
}
export function numf(id, label, value, unit, { n, help = '', step = 'any', min = 0, max = '', wrap = '' } = {}) {
  return `<div class="step"${wrap ? ` id="${wrap}"` : ''}>${head(id, label, n, help)}
<div class="numf"><input id="${id}" type="number" inputmode="decimal" step="${step}" min="${min}"${max !== '' ? ` max="${max}"` : ''} value="${value}"><span class="u">${unit}</span></div></div>`;
}
export function seg(id, label, opts, value, { n, help = '', wrap = '', autoYear = false } = {}) {
  return `<div class="step"${wrap ? ` id="${wrap}"` : ''}>${head(id, label, n, help, 'div')}
<div class="seg" id="${id}" data-value="${esc(value)}"${autoYear ? ' data-auto-year' : ''} role="group" aria-label="${esc(label)}">${opts.map(([v, t, s]) => `<button type="button" data-v="${esc(v)}"${String(v) === String(value) ? ' class="on"' : ''}>${t}${s ? `<small>${s}</small>` : ''}</button>`).join('')}</div></div>`;
}
export function tog(id, text, small = '', checked = false) {
  return `<label class="tog" id="w-${id}"><input type="checkbox" id="${id}"${checked ? ' checked' : ''}><span>${text}${small ? `<small>${small}</small>` : ''}</span></label>`;
}
export function toggles(label, items, { n, help = '' } = {}) {
  return `<div class="step">${head('', label, n, help, 'div')}<div class="toggles">${items.join('')}</div></div>`;
}
export function more(title, inner) { return `<details class="more"><summary>${title}</summary><div>${inner}</div></details>`; }

// 결과 카드 기본 틀
export function result({ head: h = '', mini = '결과', extra = '' } = {}) {
  return `<div class="card result" aria-live="polite">
<div class="res-head" id="rh">${h}</div>
<div class="res-big" id="rb">-</div>
<div class="res-kor" id="rk"></div>
<div class="res-say" id="rs"></div>
<div class="stack" id="rst"></div>
<div class="lines" id="rl"></div>
<div class="basis" id="rbasis" hidden></div>
${extra}
<div class="actions"><button type="button" class="btn-share" id="share">계산 결과 링크 복사</button><span class="toast" id="toast" role="status"></span></div>
</div>
<div class="mini" role="button" tabindex="0"><span>${mini}</span><b>-</b></div>`;
}
export const table = (headRow, rows) => `<div class="tbl-wrap"><table><tr>${headRow.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
export const sources = list => `<div class="src"><b>근거</b><ol>${list.map(([t, u]) => `<li>${u ? `<a href="${u}" target="_blank" rel="noopener">${t}</a>` : t}</li>`).join('')}</ol></div>`;
