/* 계산기별 화면 로직 */
(function () {
  'use strict';
  // 차트 색: CSS 변수(--c1~c4)를 읽어 밝은/어두운 테마 모두 맞춤
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const C = { get c1() { return css('--c1') || '#0b5d63'; }, get c2() { return css('--c2') || '#c47f2c'; }, get c3() { return css('--c3') || '#7fb2b5'; }, get c4() { return css('--c4') || '#14161a'; }, c5: '#c3cad6' };
  const $ = id => document.getElementById(id);
  const show = (id, on) => { const el = $(id); if (el) el.style.display = on ? '' : 'none'; };
  const big = n => { $('rb').textContent = U.short(n); $('rk').textContent = n >= 1e4 ? U.won(n) : ''; U.mini(U.short(n)); };
  const eok = n => (Math.round(n / 1e6) / 100).toLocaleString('ko-KR') + '억';

  /* 취득세 공통 입력 — 취득세 페이지는 adj, 총비용 페이지는 loc 버튼 */
  function acqInput() {
    const houses = +U.seg('houses');
    const adjusted = $('adj') ? U.seg('adj') === '1' : ['seoul', 'gg'].includes(U.seg('loc'));
    U.enable('first', houses === 1, '취득 후 1주택일 때 선택할 수 있습니다'); U.enable('temp2', houses === 2 && adjusted, '조정대상지역 2주택일 때 선택할 수 있습니다'); U.enable('young', houses === 1 && U.chk('first'), '생애최초 주택 구입을 선택하면 고를 수 있습니다'); U.enable('pop', houses === 1 && U.chk('first'), '생애최초 주택 구입을 선택하면 고를 수 있습니다');
    return { price: U.money('price'), houses, adjusted, over85: U.chk('over85'), temp2: U.chk('temp2'), cheap: U.chk('cheap'), firstHome: U.chk('first'), popDecline: U.chk('pop'), young: U.chk('young') };
  }
  function acqBasis(o, a) {
    const mid = !a.heavy && o.price > 6e8 && o.price <= 9e8;
    const out = [];
    if (a.heavy) out.push({ law: '지방세법', art: '제13조의2', t: `다주택 중과 ${a.heavy}%`, f: `${U.kor(o.price)} × ${a.heavy}% = ${U.won(a.acq)}` });
    else if (mid) out.push({ law: '지방세법', art: '제11조', t: '6억~9억 원 구간 세율', f: `${eok(o.price)} × 2 ÷ 3 − 3 = ${U.pct(a.rate, 4)} → ${U.kor(o.price)} × ${U.pct(a.rate, 4)} = ${U.won(a.acq)}` });
    else out.push({ law: '지방세법', art: '제11조', t: '취득세', f: `${U.kor(o.price)} × ${U.pct(a.rate, 4)} = ${U.won(a.acq)}` });
    if (a.relief) out.push({ law: '지방세특례제한법', art: '제36조의3', t: `생애최초 감면 ${U.won(a.relief)} (최대 ${a.reliefCap / 1e4}만 원${a.reliefCap > 2e6 ? (o.popDecline ? ' · 인구감소지역' : ' · 만 40세 미만') : ''})` });
    out.push({ law: '지방세법', art: '제151조', t: '지방교육세' + (a.relief ? ' (취득세 감면 비율만큼 함께 줄여 계산)' : ''), f: a.relief ? `${U.kor(o.price)} × ${U.pct(a.edu, 4)} = ${U.won(Math.floor(o.price * a.edu / 100))} → × 감면 후 취득세 비율 ${U.pct(a.acqNet / a.acq * 100, 1)} = ${U.won(a.eduTax)}` : `${U.kor(o.price)} × ${U.pct(a.edu, 4)} = ${U.won(a.eduTax)}` });
    return out;
  }

  const PAGES = {
    /* ---------------- 집 살 때 총비용 ---------------- */
    'buy-cost'() {
      U.run(() => {
        const o = acqInput(), a = JL.acquisitionTax(o), loc = U.seg('loc');
        const f = JL.brokerageFee({ type: 'sale', price: o.price, vat: U.chk('vat') });
        const std = U.money('std') || o.price, disc = U.num('disc');
        const bond = JL.housingBond(std, loc === 'seoul' || loc === 'metro', disc);
        const self = U.chk('self'); show('w-lawyer', !self);
        const lawyer = self ? 0 : U.money('lawyer'), stamp = JL.stampDuty(o.price), reg = JL.REG_FEE;
        const regTotal = bond.cost + lawyer + stamp + reg;
        const etc = U.money('etc'), loan = U.money('loan');
        const extra = a.total + f.total + regTotal + etc, need = o.price + extra;
        big(extra);
        U.say($('rs'), `<b>${U.kor(o.price)}</b> 집을 사면 집값 외에 <b>${U.short(extra)}</b>이 더 듭니다.<br>잔금일까지 모두 <b>${U.kor(need)}</b>을 준비하세요.` + (loan ? `<br>대출 ${U.short(loan)}을 빼면 <b>내 돈은 ${U.kor(Math.max(0, need - loan))}</b> 필요합니다.` : ''), a.heavy ? 'w' : '');
        U.stack($('rst'), [{ v: a.total, c: C.c1 }, { v: f.total, c: C.c2 }, { v: regTotal, c: C.c3 }, { v: etc, c: C.c4 }]);
        U.lines($('rl'), [
          { k: '취득세 + 지방교육세 + 농특세', sub: `${a.label} ${U.pct(a.rate, 4)}` + (a.relief ? ` · 생애최초 ${U.short(a.relief)} 감면` : ''), v: U.won(a.total), c: C.c1 },
          { k: '중개보수 (최대)', sub: `${U.pct(f.rate)}${f.capped ? ' · 한도 적용' : ''}${f.vat ? ' · 부가세 포함' : ''}`, v: U.won(f.total), c: C.c2 },
          { k: '등기비용', sub: `채권 할인 ${U.short(bond.cost)} · 법무사 ${self ? '0원 (셀프)' : U.short(lawyer)} · 인지세·수수료 ${U.short(stamp + reg)}`, v: U.won(regTotal), c: C.c3 },
          etc ? { k: '기타 비용', v: U.won(etc), c: C.c4 } : null,
          { k: '추가 비용 합계', v: U.won(extra), tot: true },
          { k: '집값 포함 총액', v: U.won(need) },
          loan ? { k: '필요 자기자금', v: U.won(Math.max(0, need - loan)) } : null
        ]);
        U.basis(acqBasis(o, a).slice(0, 1).concat([
          { law: '공인중개사법 시행규칙', art: '제20조', t: '중개보수', f: `${U.kor(o.price)} × ${U.pct(f.rate)} = ${U.won(f.fee)}` },
          { law: '주택도시기금법 시행령', art: '제8조', t: `국민주택채권 (${loc === 'seoul' || loc === 'metro' ? '서울·광역시' : '그 외 지역'}, ${U.money('std') ? '공시가격' : '공시가격 대신 집값'} 기준)`, f: `${U.kor(std)} × ${bond.rate}% = ${U.short(bond.buy)} 매입 → × 할인율 ${disc}% = ${U.won(bond.cost)}` },
          { law: '인지세법', art: '제3조', t: `인지세 ${U.won(stamp)} · 등기 신청 수수료 ${U.won(reg)}` }
        ]));
      });
    },

    /* ---------------- 취득세 ---------------- */
    'acquisition-tax'() {
      U.run(() => {
        const o = acqInput(), a = JL.acquisitionTax(o);
        big(a.total);
        const rateTxt = a.heavy ? `다주택 중과 <b>${a.heavy}%</b>가 적용됩니다.` : `세율은 <b>${U.pct(a.rate, 4)}</b>입니다.`;
        U.say($('rs'), `${rateTxt} 집값의 <b>${U.pct(o.price ? a.total / o.price * 100 : 0, 2)}</b>를 세금으로 냅니다.` + (a.relief ? `<br>생애최초 감면으로 <b>${U.short(a.relief)}</b> 줄었습니다.` : ''), a.heavy ? 'w' : (a.relief ? 'g' : ''));
        U.stack($('rst'), [{ v: a.acqNet, c: C.c1 }, { v: a.eduTax, c: C.c2 }, { v: a.agriTax, c: C.c3 }]);
        U.lines($('rl'), [
          { k: '취득세', sub: U.pct(a.rate, 4), v: U.won(a.acq), c: C.c1 },
          a.relief ? { k: '생애최초 감면', sub: `최대 ${a.reliefCap / 1e4}만 원`, v: '−' + U.won(a.relief) } : null,
          { k: '지방교육세', sub: U.pct(a.edu, 4), v: U.won(a.eduTax), c: C.c2 },
          { k: '농어촌특별세', sub: a.agri ? U.pct(a.agri) : '85㎡ 이하 비과세', v: U.won(a.agriTax), c: C.c3 },
          { k: '합계', v: U.won(a.total), tot: true }
        ]);
        const b = acqBasis(o, a);
        if (a.agri) b.push({ law: '농어촌특별세법', art: '제5조', t: '농어촌특별세 (85㎡ 초과)', f: `${U.kor(o.price)} × ${U.pct(a.agri)} = ${U.won(a.agriTax)}` });
        U.basis(b);
      });
    },

    /* ---------------- 중개보수 ---------------- */
    'brokerage-fee'() {
      U.run(() => {
        const type = U.seg('type'), kind = U.seg('kind');
        show('w-rent', type === 'monthly'); show('w-etc', kind === 'etc');
        document.querySelector('label[for="price"]').lastChild.textContent = type === 'sale' ? '거래 금액' : type === 'jeonse' ? '전세 보증금' : '월세 보증금';
        const dep = U.money('price'), rent = U.money('rent');
        const f = JL.brokerageFee({ type, kind, price: dep, rent, etcRate: U.num('etcRate'), vat: U.chk('vat') });
        big(f.total);
        U.say($('rs'), `${type === 'sale' ? '파는 사람과 사는 사람' : '집주인과 세입자'}이 <b>각각 최대 ${U.short(f.total)}</b>까지 냅니다.<br>이 금액은 상한이라 중개사와 협의해 낮출 수 있습니다.`);
        $('rst').innerHTML = '';
        U.lines($('rl'), [
          type === 'monthly' ? { k: '거래 금액 계산', sub: f.how, v: U.kor(f.amount) } : { k: '거래 금액', v: U.kor(f.amount) },
          { k: '적용 구간', v: f.band },
          { k: '상한 요율', sub: f.cap ? `한도 ${U.won(f.cap)}` : '', v: U.pct(f.rate) },
          { k: '중개보수', sub: f.capped ? '한도액이 적용됐습니다' : '', v: U.won(f.fee) },
          f.vat ? { k: '부가세 10%', v: U.won(f.vat) } : null,
          { k: '한 사람이 낼 최대 금액', v: U.won(f.total), tot: true },
          { k: '양쪽 합계', v: U.won(f.total * 2) }
        ]);
        const b = [];
        if (type === 'monthly') b.push({ t: '<b>월세 거래 금액</b>', f: `${U.kor(dep)} + ${U.won(rent)} × ${f.how.includes('70') ? 70 : 100} = ${U.kor(f.amount)}` });
        b.push({ law: '공인중개사법 시행규칙', art: '제20조', t: f.band, f: `${U.kor(f.amount)} × ${U.pct(f.rate)} = ${U.won(Math.floor(f.amount * f.rate / 100))}` + (f.capped ? ` → 한도 ${U.won(f.cap)}` : '') });
        U.basis(b);
      });
    },

    /* ---------------- 대출 한도 ---------------- */
    'loan-limit'() {
      const sync = () => {
        const region = U.seg('region'), owner = U.seg('owner');
        U.enable('first', owner === 'none', '무주택일 때 선택할 수 있습니다');
        $('ltv').value = JL.defaultLtv(region, owner, U.chk('first'));
        const rt = U.seg('ratetype'); show('w-fixper', rt === 'mixed' || rt === 'periodic');
        $('stress').value = JL.stressFor(region, rt, U.seg('fixper'));
        if (!U.chk('room')) return; U.setMoney('roomded', { reg: 55000000, metro: 48000000, local: 28000000 }[region]); $('roomded').dispatchEvent(new Event('input', { bubbles: true }));
      };
      ['region', 'owner', 'ratetype', 'fixper'].forEach(id => $(id).addEventListener('change', sync));
      $('first').addEventListener('change', sync); $('room').addEventListener('change', sync);
      if (!U.restored) sync(); else { U.enable('first', U.seg('owner') === 'none', '무주택일 때 선택할 수 있습니다'); const rt = U.seg('ratetype'); show('w-fixper', rt === 'mixed' || rt === 'periodic'); }
      U.run(() => {
        const region = U.seg('region'), price = U.money('price'), inc = U.money('income'), ex = U.money('existing');
        const rate = U.num('rate'), st = U.num('stress'), ltv = U.num('ltv'), dsr = +U.seg('dsr'), months = Math.max(12, Math.round(U.num('months'))), years = months / 12;
        show('w-roomded', U.chk('room'));
        const roomDeduct = U.chk('room') ? U.money('roomded') : 0;
        const r = JL.loanLimit({ price, income: inc, existing: ex, rate, years, ltv, stress: st, dsr, cap: JL.REGIONS[region].cap, roomDeduct });
        const lim = Math.floor(r.limit / 1e6) * 1e6;
        big(lim);
        if (lim <= 0) U.say($('rs'), ltv === 0 ? '이 조건에서는 <b>주택담보대출을 받을 수 없습니다</b> (LTV 0%).' : '소득 대비 기존 대출이 많아 <b>추가 대출이 어렵습니다</b>.', 'b');
        else U.say($('rs'), `<b>${r.bind.name}</b>에서 한도가 정해집니다.<br>집값의 <b>${U.pct(r.limit / price * 100, 0)}</b>를 빌릴 수 있고, 나머지 <b>${U.short(Math.max(0, price - lim))}</b>은 내 돈이 필요합니다.`);
        U.stack($('rst'), [{ v: lim, c: C.c1 }, { v: Math.max(0, price - lim), c: C.c5 }]);
        U.lines($('rl'), r.items.map(i => ({ k: (i === r.bind ? '● ' : '') + i.name, sub: i.key === 'ltv' ? `집값 × ${ltv}%${roomDeduct ? ` − 방공제 ${U.short(roomDeduct)}` : ''}` : i.key === 'dsr' ? `심사 금리 ${U.pct(rate + st)} 기준` : (isFinite(i.v) ? '수도권·규제지역 주담대 상한' : '지방은 상한 없음'), v: isFinite(i.v) ? U.short(i.v) : '없음', c: i === r.bind ? C.c1 : null })));
        const mp = JL.pmt(lim, rate, r.months);
        U.lines($('rl2'), [
          { k: '이 한도로 대출 시 월 상환액', sub: `원리금균등 · ${months}개월 · ${U.pct(rate)}`, v: U.won(mp) },
          { k: '실제 DSR', v: inc ? U.pct((mp * 12 + ex) / inc * 100, 1) : '-' }
        ]);
        U.basis([
          { t: '<b>LTV</b> (은행업감독규정 별표 18 · 10.15 대책)', f: `${U.kor(price)} × ${ltv}%${roomDeduct ? ` − 방공제 ${U.short(roomDeduct)}` : ''} = ${U.short(r.items[0].v)}` },
          { t: '<b>스트레스 DSR</b> (금융위원회 행정지도 · 2026 하반기 운영방안)', f: `${U.kor(inc)} × ${dsr}% − ${U.kor(ex)} = 1년 ${U.short(r.room)} → ${U.pct(rate)} + ${st}%p, ${months}개월 원리금균등 = ${U.short(r.items[1].v)}` },
          JL.REGIONS[region].cap ? { t: '<b>한도 상한</b> (10.15 대책)', f: `집값 ${U.short(price)} → 최대 ${U.short(JL.loanCap(price))}` } : null
        ].filter(Boolean));
      });
    },

    /* ---------------- 대출 이자 ---------------- */
    'loan-interest'() {
      const NAME = { annuity: '원리금균등', equal: '원금균등', bullet: '만기일시' };
      U.run(() => {
        const P = U.money('amt'), r = U.num('rate'), n = Math.max(1, Math.round(U.num('months'))), g = U.num('grace'), m = U.seg('method');
        const all = {}; Object.keys(NAME).forEach(k => all[k] = JL.loanSchedule(P, r, n, k, g));
        const cur = all[m], rows = cur.rows, gi = Math.min(rows.length - 1, Math.max(0, Math.floor(g)));
        $('rh').textContent = (g > 0 ? '거치 후 ' : '') + '1회차 납부액 · ' + NAME[m];
        $('rb').textContent = U.won(rows[gi].pay); $('rk').textContent = m === 'equal' ? `마지막 회차 ${U.won(rows[rows.length - 1].pay)}까지 줄어듭니다` : m === 'bullet' ? `마지막 회차에 원금 ${U.short(P)} 상환` : '매달 같은 금액'; U.mini(U.won(rows[gi].pay));
        U.say($('rs'), `${n % 12 ? n + '개월' : n / 12 + '년(' + n + '개월)'} 동안 이자액은 <b>${U.short(cur.totalInterest)}</b>입니다.<br>대출 금액의 <b>${U.pct(P ? cur.totalInterest / P * 100 : 0, 0)}</b>입니다.`);
        U.stack($('rst'), [{ v: P, c: C.c1 }, { v: cur.totalInterest, c: C.c2 }]);
        U.lines($('rl'), [{ k: '대출 금액', v: U.won(P), c: C.c1 }, { k: '총 이자액', v: U.won(cur.totalInterest), c: C.c2 }, { k: '총 납부액', v: U.won(P + cur.totalInterest), tot: true }]);
        const best = Object.keys(all).reduce((a, b) => all[a].totalInterest <= all[b].totalInterest ? a : b);
        $('cmp').innerHTML = '<tr><th>상환 방식</th><th>1회차 납부액</th><th>총 이자액</th></tr>' + Object.keys(NAME).map(k => `<tr${k === m ? ' class="hl"' : ''}><td>${NAME[k]}${k === best ? ' <span class="badge g">이자 최소</span>' : ''}</td><td>${U.won(all[k].rows[gi].pay)}</td><td>${U.short(all[k].totalInterest)}</td></tr>`).join('');
        const pre = Math.min(U.money('pre'), P), pf = JL.prepaymentFee(pre, U.num('prerate'), U.num('elapsed'), U.num('free'));
        U.lines($('rl2'), [{ k: '중도상환수수료', sub: pf.left ? `${U.short(pre)} × ${U.num('prerate')}% × ${pf.left}/${U.num('free')}개월` : '면제 기간이 지났습니다', v: U.won(pf.fee) }]);
        const mo = U.pct(r / 12, 4), mm = n - Math.min(Math.floor(g), n - 1);
        U.basis([
          m === 'annuity' ? { t: '<b>원리금균등</b> 월 납부액', f: `${U.kor(P)} × i ÷ (1 − (1 + i)^−${mm}),  i = ${U.pct(r)} ÷ 12 = ${mo}` }
            : m === 'equal' ? { t: '<b>원금균등</b> 월 납부액', f: `원금 ${U.kor(P)} ÷ ${mm} = ${U.won(P / mm)} + 남은 돈 × ${mo}` }
              : { t: '<b>만기일시</b> 월 이자', f: `${U.kor(P)} × ${mo} = ${U.won(P * r / 1200)}` },
          { law: '금융소비자 보호에 관한 법률 시행령', t: '중도상환수수료 (2025.1.13부터 실비 기준)', f: '미리 갚는 금액 × 수수료율 × 남은 면제 기간 ÷ 면제 기간' }
        ]);
        let h;
        if (U.seg('view') === 'month') h = '<tr><th>회차</th><th>상환원금</th><th>이자액</th><th>납부액</th><th>잔액</th></tr>' + rows.map(x => `<tr><td>${x.k}회</td><td>${U.won(x.pr)}</td><td>${U.won(x.int)}</td><td>${U.won(x.pay)}</td><td>${U.won(x.bal)}</td></tr>`).join('');
        else { h = '<tr><th>연차</th><th>상환원금</th><th>이자액</th><th>납부액</th><th>연말 잔액</th></tr>'; for (let y = 0; y * 12 < rows.length; y++) { const s = rows.slice(y * 12, y * 12 + 12), sum = f => s.reduce((a, b) => a + b[f], 0); h += `<tr><td>${y + 1}년</td><td>${U.won(sum('pr'))}</td><td>${U.won(sum('int'))}</td><td>${U.won(sum('pay'))}</td><td>${U.won(s[s.length - 1].bal)}</td></tr>`; } }
        $('sched').innerHTML = h;
      });
      $('view').addEventListener('click', () => setTimeout(() => $('amt').dispatchEvent(new Event('input', { bubbles: true })), 0));
    },

    /* ---------------- 전월세 전환 ---------------- */
    'rent-conversion'() {
      let touched = U.restored;
      $('conv').addEventListener('input', () => touched = true);
      $('base').addEventListener('input', () => { if (!touched) $('conv').value = Math.min(10, U.num('base') + 2).toFixed(2); });
      U.run(() => {
        const mode = U.seg('mode'); ['w-jeonse', 'w-keep'].forEach(i => show(i, mode === 'j2m')); ['w-dep', 'w-rentm'].forEach(i => show(i, mode === 'm2j'));
        const base = U.num('base'), legal = Math.min(10, base + 2), c = U.num('conv');
        $('convh').innerHTML = c > legal + 1e-9 ? `<span style="color:var(--bad)">법정 상한 ${U.pct(legal)}보다 높습니다 (계약 중·갱신 시 적용)</span>` : `법정 상한 ${U.pct(legal)} (기준금리 + 2%p)`;
        let jeonse, dep, rent, f;
        if (mode === 'j2m') {
          jeonse = U.money('jeonse'); dep = Math.min(U.money('keep'), jeonse); rent = JL.jeonseToMonthly(jeonse, dep, c);
          $('rh').textContent = '바꾼 뒤 월세'; $('rb').textContent = U.won(Math.round(rent / 100) * 100); $('rk').textContent = `보증금 ${U.kor(dep)}`; U.mini('월 ' + U.short(rent));
          U.say($('rs'), `보증금 <b>${U.short(jeonse - dep)}</b>을 월세로 바꾸면<br>전환율 ${U.pct(c)} 기준 <b>매달 ${U.short(rent)}</b>입니다.`);
          U.lines($('rl'), [{ k: '월세 전환 보증금', v: U.kor(jeonse - dep) }, { k: '전월세 전환율', v: U.pct(c) }, { k: '법정 상한일 때 월세', sub: U.pct(legal), v: U.won(JL.jeonseToMonthly(jeonse, dep, legal)) }]);
          f = `(${U.kor(jeonse)} − ${U.kor(dep)}) × ${U.pct(c)} ÷ 12 = ${U.won(rent)}`;
        } else {
          dep = U.money('dep'); rent = U.money('rent'); jeonse = JL.monthlyToJeonse(dep, rent, c);
          $('rh').textContent = '같은 조건의 전세 보증금'; $('rb').textContent = U.short(jeonse); $('rk').textContent = U.won(jeonse); U.mini(U.short(jeonse));
          U.say($('rs'), `보증금 ${U.short(dep)} + 월세 ${U.short(rent)}는<br>전환율 ${U.pct(c)} 기준 <b>전세 ${U.short(jeonse)}</b>과 같습니다.`);
          U.lines($('rl'), [{ k: '월세를 보증금으로 바꾸면', v: U.kor(jeonse - dep) }, { k: '전월세 전환율', v: U.pct(c) }]);
          f = `${U.kor(dep)} + ${U.won(rent)} × 12 ÷ ${U.pct(c)} = ${U.kor(jeonse)}`;
        }
        U.basis([{ t: '<b>전환 금액</b>', f }, { law: '주택임대차보호법 시행령', art: '제9조', t: '전환율 상한 = 연 10%와 기준금리 + 2%p 중 낮은 값', f: `min(10%, ${U.pct(base)} + 2%p) = ${U.pct(legal)}` }]);
        $('rst').innerHTML = '';
        const loan = Math.min(U.money('loan'), jeonse), lr = U.num('loanrate'), dr = U.num('deprate');
        const jc = loan * lr / 1200 + (jeonse - loan) * dr / 1200, mc = rent + dep * dr / 1200, cheap = jc <= mc ? 'j' : 'm';
        U.lines($('cmp'), [
          { k: '전세로 살면' + (cheap === 'j' ? ' <span class="badge g">더 저렴</span>' : ''), sub: `대출이자 ${U.won(loan * lr / 1200)} + 내 돈 기회비용 ${U.won((jeonse - loan) * dr / 1200)}`, v: U.won(jc) },
          { k: '월세로 살면' + (cheap === 'm' ? ' <span class="badge g">더 저렴</span>' : ''), sub: `월세 ${U.won(rent)} + 보증금 기회비용 ${U.won(dep * dr / 1200)}`, v: U.won(mc) },
          { k: '차이', v: `월 ${U.short(Math.abs(jc - mc))}`, tot: true }
        ]);
      });
    },

    /* ---------------- 보증금 안전 체크 ---------------- */
    'deposit-protection'() {
      U.run(() => {
        const dep = U.money('deposit'), rent = U.money('rent'), price = U.money('price'), senior = U.money('senior');
        const ratio = price ? (senior + dep) / price * 100 : 0;
        const tone = !price ? '' : ratio >= 80 ? 'b' : ratio >= 70 ? 'w' : 'g';
        const label = !price ? '시세를 넣어 주세요' : ratio >= 80 ? '위험' : ratio >= 70 ? '주의' : '낮음';
        $('rb').innerHTML = price ? `${label} <small>${U.pct(ratio, 0)}</small>` : '-'; $('rb').style.color = tone === 'b' ? 'var(--bad)' : tone === 'w' ? 'var(--warn)' : tone === 'g' ? 'var(--good)' : '';
        $('rk').textContent = price ? '(선순위 채권 + 내 보증금) ÷ 매매 시세' : ''; U.mini(price ? `${label} ${U.pct(ratio, 0)}` : '-');
        U.say($('rs'), !price ? '집 시세를 넣으면 위험도를 계산합니다.' : ratio >= 80 ? `집값의 <b>${U.pct(ratio, 0)}</b>가 이미 빚과 보증금입니다.<br>경매로 넘어가면 보증금을 <b>다 돌려받지 못할 수 있습니다</b>. 전세보증보험 가입이 되는지 꼭 확인하세요.` : ratio >= 70 ? `집값의 <b>${U.pct(ratio, 0)}</b>가 빚과 보증금입니다. 집값이 조금만 떨어져도 위험해질 수 있습니다.` : `집값 대비 빚과 보증금이 <b>${U.pct(ratio, 0)}</b>로 여유가 있습니다.`, tone);
        U.stack($('rst'), [{ v: senior, c: C.c2 }, { v: dep, c: C.c1 }, { v: Math.max(0, price - senior - dep), c: C.c5 }]);
        const st = JL.smallTenant(U.seg('region'), dep), rep = JL.leaseReport(dep, rent);
        U.lines($('rl'), [{ k: '선순위 채권', v: U.short(senior), c: C.c2 }, { k: '내 보증금', v: U.short(dep), c: C.c1 }, { k: '시세 대비 여유분', v: U.short(Math.max(0, price - senior - dep)), c: C.c5 }]);
        U.lines($('chk'), [
          { k: '소액임차인 최우선변제', sub: st.ok ? `경매 때 은행보다 먼저 최대 ${U.short(st.protect)}` : `보증금이 ${U.short(st.limit)}를 넘어 해당 없음`, v: st.ok ? U.short(st.protect) : '해당 없음' },
          { k: '임대차 신고', sub: rep ? '계약일부터 30일 이내에 신고 (확정일자 자동)' : '보증금 6천만·월세 30만 원 이하라 의무 아님', v: rep ? '신고 대상' : '대상 아님' },
          { k: '전입신고 + 확정일자', sub: '이삿날 바로 — 다음 날 0시부터 대항력', v: '필수' },
          { k: '등기부등본 확인', sub: '계약 당일·잔금 당일 두 번, 을구 근저당 확인', v: '필수' },
          { k: '전세보증보험', sub: 'HUG·HF·SGI 가입 가능 여부 확인', v: '권장' }
        ]);
        U.basis([
          price ? { t: '<b>깡통전세 위험도</b> (참고 기준: 70% 주의 · 80% 위험)', f: `(${U.kor(senior)} + ${U.kor(dep)}) ÷ ${U.kor(price)} = ${U.pct(ratio, 1)}` } : null,
          { law: '주택임대차보호법 시행령', art: '제11조', t: `${st.name}: 보증금 ${U.short(st.limit)} 이하면 최대 ${U.short(st.maxProtect)} 우선변제` },
          { law: '부동산 거래신고 등에 관한 법률', art: '제6조의2', t: '보증금 6천만 원 초과 또는 월세 30만 원 초과 → 30일 이내에 신고' }
        ].filter(Boolean));
      });
    },

    /* ---------------- 증여세 ---------------- */
    'gift-tax'() {
      const REL = { adult: '성인 자녀', minor: '미성년 자녀', spouse: '배우자', parent: '부모', relative: '기타 친족', other: '남' };
      U.run(() => {
        const rel = U.seg('relation');
        U.enable('marriage', rel === 'adult' || rel === 'minor', '자녀·손주에게 줄 때 선택할 수 있습니다'); U.enable('skip', rel === 'adult' || rel === 'minor', '자녀·손주에게 줄 때 선택할 수 있습니다');
        const amt = U.money('amount'), prior = U.money('prior');
        const r = JL.giftTax({ amount: amt, prior, relation: rel, marriage: U.chk('marriage'), skip: U.chk('skip'), report: U.chk('report') });
        big(r.tax);
        if (!r.tax) U.say($('rs'), `${REL[rel]}에게 <b>${U.short(r.deduct)}</b>까지는 세금이 없습니다.` + (r.freeLeft > amt ? `<br>10년 이내에 <b>${U.short(r.freeLeft - amt)}</b> 더 줘도 세금이 없습니다.` : ''), 'g');
        else U.say($('rs'), `${REL[rel]}에게 ${U.short(amt)}을 주면 <b>${U.short(r.tax)}</b>을 세금으로 냅니다 (받는 사람이 냅니다).<br>세금 없이 줄 수 있는 한도는 10년에 <b>${U.short(JL.GIFT_DEDUCT[rel] + r.marriage)}</b>입니다.`, r.surRate ? 'w' : '');
        U.stack($('rst'), [{ v: r.tax, c: C.c2 }, { v: Math.max(0, amt - r.tax), c: C.c3 }]);
        U.lines($('rl'), [
          prior ? { k: '10년 합산 증여액', sub: `이번 ${U.short(amt)} + 이전 ${U.short(prior)}`, v: U.won(r.total) } : { k: '증여 금액', v: U.won(r.total) },
          { k: '증여재산공제', sub: `${REL[rel]}${r.marriage ? ' + 혼인·출산 1억' : ''}`, v: '−' + U.won(r.deduct) },
          { k: '과세표준', v: U.won(r.base) },
          { k: '산출세액', sub: r.bracket ? `${r.bracket[1]}% 구간` : '', v: U.won(r.calc) },
          r.surcharge ? { k: '세대생략 할증', sub: `${r.surRate}%`, v: '+' + U.won(r.surcharge) } : null,
          r.paid ? { k: '이전에 낸 증여세 (추정)', v: '−' + U.won(r.paid) } : null,
          r.credit ? { k: '신고세액공제', sub: '3%', v: '−' + U.won(r.credit) } : null,
          { k: '내야 할 증여세', v: U.won(r.tax), tot: true },
          { k: '세후 수령액', v: U.short(Math.max(0, amt - r.tax)), c: C.c3 }
        ]);
        const b = [{ law: '상속세 및 증여세법', art: '제53조', t: `증여재산공제 (${REL[rel]}, 10년 합산)`, f: `${U.kor(r.total)} − ${U.kor(r.deduct)} = ${U.won(r.base)}` }];
        if (r.marriage) b.push({ law: '상속세 및 증여세법', art: '제53조의2', t: '혼인·출산 증여재산공제 1억 원' });
        if (r.bracket) b.push({ law: '상속세 및 증여세법', art: '제26조', t: '세율', f: `${U.won(r.base)} × ${r.bracket[1]}% − 누진공제 ${U.won(r.bracket[2])} = ${U.won(r.calc)}` });
        if (r.surcharge) b.push({ law: '상속세 및 증여세법', art: '제57조', t: `세대생략 할증 ${r.surRate}%`, f: `${U.won(r.calc)} × ${r.surRate}% = ${U.won(r.surcharge)}` });
        if (r.credit) b.push({ law: '상속세 및 증여세법', art: '제69조', t: '신고세액공제 3% (받은 달 말일부터 3개월 이내 신고)' });
        U.basis(b);
      });
    },

    /* ---------------- 정책대출 ---------------- */
    'policy-loan'() {
      let touched = U.restored;
      $('rate').addEventListener('input', () => touched = true);
      let last = '';
      // 보금자리론: 유형·기간·우대 → 금리 자동, 한도 = min(유형 한도, LTV, DTI 60%)
      const bogeumView = gtype => {
        ['dual', 'single', 'under25', 'married'].forEach(id => U.enable(id, false, '보금자리론에는 해당하지 않습니다'));
        const key = ['bogeum', gtype, U.seg('gyears')].join('/'); if (key !== last) { if (last) touched = false; last = key; }
        const o = { type: gtype, income: U.money('income'), price: U.money('price'), region: U.seg('region'), years: +U.seg('gyears'), kids: +U.seg('kids'), extra: U.num('extra') };
        if (!touched) $('rate').value = JL.bogeumjari(o).autoRate.toFixed(2);
        const r = JL.bogeumjari({ ...o, rate: U.num('rate') });
        big(r.limit);
        if (!r.ok) U.say($('rs'), `<b>보금자리론 ${r.name}</b> 조건에 맞지 않습니다.<br>${r.issues.join('<br>')}`, 'w');
        else U.say($('rs'), `<b>보금자리론 ${r.name}</b>${/[최초]$|가구$|\)$/.test(r.name) ? '로' : '으로'} 최대 <b>${U.short(r.limit)}</b>을 연 ${r.rate.toFixed(2)}% 고정금리로 받을 수 있습니다.<br>${r.years}년 원리금균등으로 갚으면 매달 <b>${U.short(r.monthly)}</b>입니다.`, 'g');
        const rows = r.items.map(i => ({ k: i.name, v: U.won(i.v), c: i.key === r.bind.key && r.ok ? C.c1 : null, sub: i.key === r.bind.key && r.ok ? '이 기준이 한도를 정합니다' : '' }));
        rows.push({ k: '적용 금리', sub: `${r.years}년 ${r.base.toFixed(2)}%${r.pref ? ` − 우대 ${r.pref.toFixed(1)}` : ''} (전 기간 고정)`, v: r.rate.toFixed(2) + '%' });
        rows.push({ k: '매달 갚는 돈', v: U.won(r.monthly), tot: true });
        U.lines($('rl'), rows);
        const whole = U.money('price');
        U.stack($('rst'), [{ v: r.limit, c: C.c1 }, { v: Math.max(0, whole - r.limit), c: C.c3 }]);
        if (r.ok && whole > r.limit) $('rs').innerHTML += `<br>나머지 <b>${U.short(whole - r.limit)}</b>은 내 돈으로 마련해야 합니다.`;
        U.basis([
          { t: `보금자리론 ${r.name}: 부부합산 소득 ${U.short(r.incCap)} 이하 · 주택 가격 6억 원 이하 · 한도 ${U.short(r.cap)} · 무주택(또는 1주택 처분 조건)` },
          { t: '한도', f: `min(${U.short(r.cap)}, 집값 × ${r.ltv}%, DTI 60% → ${U.short(r.items[2].v)})` },
          { t: '금리', f: `아낌e-보금자리론 ${r.years}년 ${r.base.toFixed(2)}% − 우대 ${r.pref.toFixed(1)}%p (최대 1.0%p · 저소득청년·신혼·사회적 배려층 등)` },
          { t: '출처: 한국주택금융공사 보금자리론 (금리 2026년 12월 보도, 한도·소득 기준은 2차 자료) — 신청 전 주택금융공사에서 확인하세요' }
        ]);
      };
      U.run(() => {
        const mode = U.seg('mode'), buy = mode === 'buy', bg = mode === 'bogeum';
        ['w-dtype', 'w-years'].forEach(i => show(i, buy)); ['w-gtype', 'w-gyears'].forEach(i => show(i, bg)); ['w-price', 'w-kids'].forEach(i => show(i, buy || bg)); ['w-btype', 'w-deposit'].forEach(i => show(i, mode === 'jeonse'));
        const dtype = U.seg('dtype'), btype = U.seg('btype'), gtype = U.seg('gtype');
        show('w-kids', buy || (bg && gtype === 'general'));
        if (bg) return bogeumView(gtype);
        U.enable('dual', buy ? dtype === 'newborn' : btype === 'newborn', '신생아 특례일 때 선택할 수 있습니다'); U.enable('single', buy && !['newborn', 'newlywed'].includes(dtype), '디딤돌 일반·생애최초·2자녀 이상일 때 선택할 수 있습니다');
        U.enable('under25', !buy && btype === 'youth', '버팀목 청년일 때 선택할 수 있습니다'); U.enable('married', !buy && btype === 'youth', '버팀목 청년일 때 선택할 수 있습니다');
        const key = [mode, dtype, btype].join('/'); if (key !== last) { if (last) touched = false; last = key; }
        const base = { income: U.money('income'), region: U.seg('region'), dual: U.chk('dual') };
        let r;
        if (buy) {
          const o = { ...base, type: dtype, price: U.money('price'), years: +U.seg('years'), kids: +U.seg('kids'), extra: U.num('extra'), single: U.chk('single') };
          if (!touched) $('rate').value = JL.didimRate(o).rate.toFixed(2);
          r = JL.didimdol({ ...o, rate: U.num('rate') });
        } else {
          const o = { ...base, type: btype, deposit: U.money('deposit'), under25: U.chk('under25'), married: U.chk('married') };
          const auto = JL.beotimmok(o).tableRate;
          if (!touched) $('rate').value = (auto || (btype === 'newborn' ? 2.5 : 3.0)).toFixed(2);
          r = JL.beotimmok({ ...o, rate: U.num('rate') });
        }
        big(r.limit);
        const prod = (buy ? '디딤돌 ' : '버팀목 ') + r.name.replace(/ \(.*\)/, '');
        const ro = w => { const c = w.charCodeAt(w.length - 1), j = (c - 0xAC00) % 28; return w + (c < 0xAC00 || c > 0xD7A3 || (j && j !== 8) ? '으로' : '로'); };
        if (!r.ok) U.say($('rs'), `<b>${prod}</b> 조건에 맞지 않습니다.<br>${r.issues.join('<br>')}`, 'w');
        else U.say($('rs'), `<b>${ro(prod)}</b> 최대 <b>${U.short(r.limit)}</b>을 연 ${r.rate.toFixed(2)}%에 받을 수 있습니다.<br>` + (buy ? `${r.years}년 원리금균등으로 갚으면 매달 <b>${U.short(r.monthly)}</b>입니다.` : `매달 이자 <b>${U.short(r.monthly)}</b>을 냅니다 (2년 만기, 연장 가능).`) + (buy ? '' : !r.tableRate && !touched ? '<br>이 유형은 금리 구간이 여러 개라 은행에서 안내받은 금리를 넣어 주세요.' : ''), 'g');
        const rows = r.items.map(i => ({ k: i.name, v: U.won(i.v), c: i.key === r.bind.key && r.ok ? C.c1 : null, sub: i.key === r.bind.key && r.ok ? '이 기준이 한도를 정합니다' : '' }));
        rows.push({ k: '적용 금리', sub: buy ? `기준 ${r.rateInfo.base}%${r.rateInfo.local ? ' − 지방 0.2' : ''}${r.rateInfo.pref ? ` − 우대 ${r.rateInfo.pref.toFixed(1)}` : ''}` : r.tableRate ? '소득·보증금 구간 기준' : '직접 입력', v: r.rate.toFixed(2) + '%' });
        rows.push({ k: buy ? '매달 갚는 돈' : '매달 내는 이자', v: U.won(r.monthly), tot: true });
        U.lines($('rl'), rows);
        const whole = buy ? U.money('price') : U.money('deposit');
        U.stack($('rst'), [{ v: r.limit, c: C.c1 }, { v: Math.max(0, whole - r.limit), c: C.c3 }]);
        if (r.ok && whole > r.limit) $('rs').innerHTML += `<br>나머지 <b>${U.short(whole - r.limit)}</b>은 내 돈으로 마련해야 합니다.`;
        U.basis(buy ? [
          { t: `디딤돌 ${r.name}: 부부합산 소득 ${U.short(r.incCap)} 이하 · 집값 ${U.short(r.priceCap)} 이하 · 한도 ${U.short(r.cap)}` },
          { t: '한도', f: `min(${U.short(r.cap)}, 집값 × ${r.ltv}%, DTI 60% → ${U.short(r.items[2].v)})` },
          { t: '금리', f: `소득·기간 구간 ${r.rateInfo.base}%${r.rateInfo.local ? ' − 지방 0.2%p' : ''} − 우대 ${r.rateInfo.pref.toFixed(1)}%p (상한 ${r.rateInfo.prefCap}%p, 하한 ${r.rateInfo.floorRate}%)` },
          { t: '출처: 주택도시기금 상품 안내 (2025.6.28 한도 · 2025.3.24 금리, 2026년 12월 2차 자료로 확인)' }
        ] : [
          { t: `버팀목 ${r.name}: 소득 ${U.short(r.incCap)} 이하 · 보증금 ${U.short(r.depCap)} 이하 · 한도 ${U.short(r.cap)}` },
          { t: '한도', f: `min(${U.short(r.cap)}, 보증금 × ${r.ratio}%)` },
          { t: '출처: 주택도시기금 상품 안내 (2025.6.28 한도, 2026년 12월 2차 자료로 확인)' }
        ]);
      });
    },

    /* ---------------- 예금·적금 이자 ---------------- */
    'savings-interest'() {
      U.run(() => {
        const type = U.seg('type');
        const lab = document.querySelector('label[for="amount"]'); if (lab) lab.lastChild.textContent = type === 'install' ? '월 납입액' : '맡기는 금액';
        const r = JL.savingsInterest({ type, amount: U.money('amount'), rate: U.num('rate'), months: U.num('months'), compound: U.seg('compound'), tax: U.seg('tax') });
        big(r.total);
        U.say($('rs'), `${r.months}개월 뒤 <b>${U.short(r.total)}</b>을 받습니다. 원금 ${U.short(r.principal)}에 이자 <b>${U.short(r.net)}</b>(세후)이 붙습니다.` + (type === 'install' ? `<br>넣은 원금 대비 세후 <b>${(r.net / r.principal * 100).toFixed(2)}%</b> · 매달 넣은 돈 기준 세후 연 ${r.effective.toFixed(2)}%입니다.` : `<br>세후 연 수익률 <b>${r.effective.toFixed(2)}%</b>입니다.`), 'g');
        U.stack($('rst'), [{ v: r.principal, c: C.c3 }, { v: r.net, c: C.c1 }, { v: r.tax, c: C.c2 }]);
        U.lines($('rl'), [
          { k: '납입 원금', sub: type === 'install' ? `${U.short(r.principal / r.months)} × ${r.months}개월` : '', v: U.won(r.principal), c: C.c3 },
          { k: '세전 이자', sub: U.seg('compound') === 'monthly' ? '월복리' : '단리', v: U.won(r.interest) },
          { k: '세금', sub: `${r.taxRate}%`, v: '−' + U.won(r.tax), c: C.c2 },
          { k: '세후 이자', v: U.won(r.net), c: C.c1 },
          { k: '만기 수령액', v: U.won(r.total), tot: true }
        ]);
        const b = [{ t: type === 'install' ? '적금 이자' : '예금 이자', f: type === 'install' ? (U.seg('compound') === 'monthly' ? '월 납입액 × ((1+i)((1+i)ⁿ−1)/i − n), i = 연이율/12' : '월 납입액 × 연이율/12 × n(n+1)/2') : (U.seg('compound') === 'monthly' ? '원금 × ((1+연이율/12)ⁿ − 1)' : '원금 × 연이율 × 개월/12') }];
        if (r.taxRate === 15.4) b.push({ law: '소득세법', art: '제129조', t: '이자소득세 14% + 지방소득세 1.4% (각각 10원 미만 버림)' });
        if (r.taxRate === 1.4) b.push({ law: '조세특례제한법', art: '제89조의3', t: '조합 예탁금 이자 — 농어촌특별세 1.4%만' });
        if (!r.taxRate) b.push({ law: '조세특례제한법', art: '제88조의2', t: '비과세종합저축 — 세금 없음' });
        U.basis(b);
      });
    },

    /* ---------------- 상속세 ---------------- */
    'inheritance-tax'() {
      U.run(() => {
        const spouse = U.seg('spouse') === '1', children = +U.seg('children'), estate = U.money('estate');
        show('w-parents', children === 0); show('w-spouseget', spouse); show('w-house', U.chk('cohabit'));
        const r = JL.inheritanceTax({ estate, spouse, children, parents: children ? 0 : +U.seg('parents'), debt: U.money('debt'), funeral: U.money('funeral'), financial: U.money('financial'), spouseGet: U.money('spouseGet'), cohabit: U.chk('cohabit'), house: U.money('house'), prior: U.money('prior'), paidGift: U.money('paidGift'), report: U.chk('report'), minorYears: U.num('minorYears'), elders: U.num('elders'), disabledYears: U.num('disabledYears'), skipShare: U.num('skipShare'), skipMinor40: U.chk('skipMinor40') });
        U.enable('skipMinor40', U.num('skipShare') > 0, '손주 등이 받는 금액을 넣으면 선택할 수 있습니다');
        big(r.tax);
        const free = r.personal + r.spouseDed + r.finDed + r.houseDed;
        if (!r.tax) U.say($('rs'), `공제가 <b>${U.short(r.sum)}</b>이라 <b>상속세가 없습니다</b>.` + (r.base > 0 ? '<br>과세표준이 아주 적어 내지 않아도 됩니다(과세최저한 50만 원).' : ''), 'g');
        else U.say($('rs'), `${U.short(estate)}을 물려받으면 <b>${U.short(r.tax)}</b>을 상속세로 냅니다.<br>공제 <b>${U.short(r.deduct)}</b>을 빼고 남은 ${U.short(r.base)}에 세금이 붙습니다.` + (r.capped && r.prior ? '<br>사전증여가 있어 공제가 한도만큼 줄었습니다.' : ''), r.capped && r.prior ? 'w' : '');
        U.stack($('rst'), [{ v: r.tax, c: C.c2 }, { v: Math.max(0, r.value - r.tax), c: C.c3 }]);
        U.lines($('rl'), [
          { k: '상속재산', v: U.won(r.estate) },
          (r.estate - r.net) ? { k: '채무·장례비용', sub: `장례비용 ${U.short(r.funeral)} 포함`, v: '−' + U.won(r.estate - r.net) } : null,
          r.prior ? { k: '사전증여 합산', sub: '10년 이내에 미리 준 재산', v: '+' + U.won(r.prior) } : null,
          { k: '상속세 과세가액', v: U.won(r.value) },
          { k: r.lump ? '일괄공제' : r.spouseAlone ? '기초 + 인적공제 (배우자 단독)' : '기초 + 인적공제', sub: r.lump ? `기초 2억 + 인적공제 ${U.short(r.otherPersonal)}보다 커서 5억` : [children ? `자녀 ${U.short(children * 5e7)}` : '', r.minorDed ? `미성년 ${U.short(r.minorDed)}` : '', r.elderDed ? `연로 ${U.short(r.elderDed)}` : '', r.disDed ? `장애인 ${U.short(r.disDed)}` : ''].filter(Boolean).join(' · '), v: '−' + U.won(r.personal), c: C.c1 },
          r.spouseDed ? { k: '배우자 상속공제', sub: `법정상속분 ${Math.round(r.share * 100)}% · 최소 5억, 최대 30억`, v: '−' + U.won(r.spouseDed), c: C.c1 } : null,
          r.finDed ? { k: '금융재산 공제', v: '−' + U.won(r.finDed), c: C.c1 } : null,
          r.houseDed ? { k: '동거주택 공제', sub: '최대 6억', v: '−' + U.won(r.houseDed), c: C.c1 } : null,
          r.capped && r.prior ? { k: '공제 한도 적용', sub: '과세가액 − 사전증여', v: U.won(r.deduct) } : null,
          { k: '과세표준', v: U.won(r.base) },
          r.calc ? { k: '산출세액', sub: r.bracket ? `${r.bracket[1]}% 구간` : '', v: U.won(r.calc) } : null,
          r.surcharge ? { k: '세대생략 할증', sub: `손자녀 몫 ${Math.round(r.skipShare * 100)}% × ${r.surRate}%`, v: '+' + U.won(r.surcharge) } : null,
          r.giftCredit ? { k: '이미 낸 증여세', v: '−' + U.won(r.giftCredit) } : null,
          r.credit ? { k: '신고세액공제', sub: '3%', v: '−' + U.won(r.credit) } : null,
          { k: '내야 할 상속세', v: U.won(r.tax), tot: true }
        ]);
        const b = [{ law: '상속세 및 증여세법', art: '제13조', t: '상속세 과세가액', f: `${U.kor(r.estate)} − 채무·장례비용 ${U.kor(r.estate - r.net)}${r.prior ? ` + 사전증여 ${U.kor(r.prior)}` : ''} = ${U.won(r.value)}` },
          { law: '상속세 및 증여세법', art: r.lump ? '제21조' : '제18조', t: r.lump ? '일괄공제 5억 원' : `기초공제 2억 원 + 인적공제 ${U.won(r.otherPersonal)}`, f: r.lump ? '' : '자녀 1인당 5천만 · 미성년 1년 1천만 · 65세 이상 5천만 · 장애인 기대여명 1년 1천만 (제20조)' }];
        if (r.spouseDed) b.push({ law: '상속세 및 증여세법', art: '제19조', t: '배우자 상속공제', f: `min(${U.kor(r.net)} × ${(r.share * 100).toFixed(1)}%, 30억) → 최소 5억 = ${U.won(r.spouseDed)}` });
        if (r.finDed) b.push({ law: '상속세 및 증여세법', art: '제22조', t: `금융재산 상속공제 ${U.won(r.finDed)}` });
        if (r.houseDed) b.push({ law: '상속세 및 증여세법', art: '제23조의2', t: `동거주택 상속공제 ${U.won(r.houseDed)}` });
        if (r.capped && r.prior) b.push({ law: '상속세 및 증여세법', art: '제24조', t: '공제 적용 한도', f: `${U.won(r.value)} − 사전증여 ${U.won(r.prior)} = ${U.won(r.limit)}` });
        if (r.bracket) b.push({ law: '상속세 및 증여세법', art: '제26조', t: '세율', f: `${U.won(r.base)} × ${r.bracket[1]}% − 누진공제 ${U.won(r.bracket[2])} = ${U.won(r.calc)}` });
        if (r.surcharge) b.push({ law: '상속세 및 증여세법', art: '제27조', t: '세대생략 할증', f: `${U.won(r.calc)} × ${Math.round(r.skipShare * 100)}% × ${r.surRate}% = ${U.won(r.surcharge)}` });
        if (r.credit) b.push({ law: '상속세 및 증여세법', art: '제69조', t: '신고세액공제 3% (돌아가신 달 말일부터 6개월 이내 신고)' });
        U.basis(b);
      });
    },

    /* ---------------- 종부세 ---------------- */
    'comprehensive-tax'() {
      U.run(() => {
        const type = U.seg('type'), pub = U.money('official'), year = +U.seg('year');
        show('w-age', type === 'one'); show('w-hold', type === 'one'); show('w-live', type === 'one' && year === 2027);
        const r = JL.comprehensiveTax({ official: pub, type, age: U.seg('age'), hold: U.seg('hold'), year, live: U.chk('live'), lastTotal: U.money('lastTotal') });
        big(r.total);
        if (!r.base) U.say($('rs'), `공시가격 합계가 <b>${U.short(r.deductBase)}</b> 이하라 <b>종부세 대상이 아닙니다</b>.`, 'g');
        else U.say($('rs'), `${r.year}년 12월 1~15일에 <b>${U.short(r.total)}</b>을 냅니다 (농어촌특별세 포함).` + (r.year === 2027 ? '<br>2027년분은 개정 내용을 반영한 추정치입니다.' : '') + (r.creditPct ? `<br>1주택 세액공제 <b>${r.creditPct}%</b>로 ${U.short(r.credit)} 줄었습니다.` : ''), type === 'three' ? 'w' : '');
        U.stack($('rst'), r.base ? [{ v: r.tax, c: C.c1 }, { v: r.agri, c: C.c2 }] : []);
        U.lines($('rl'), !r.base ? [{ k: '공제 금액', v: U.short(r.deductBase) }, { k: '종부세', v: '0원', tot: true }] : [
          { k: '과세표준', sub: `(공시가격 − ${U.short(r.deductBase)}) × ${r.ratio}%`, v: U.won(r.base) },
          { k: '산출세액', sub: `${r.bracket.rate}% 구간`, v: U.won(r.calc) },
          { k: '재산세 공제 (추정)', sub: '같은 부분에 낸 재산세', v: '−' + U.won(r.propCredit) },
          r.creditPct ? { k: '1주택 세액공제', sub: `나이 ${r.ageCredit}% + 보유 ${r.holdCredit}% (최대 80%)`, v: '−' + U.won(r.credit) } : null,
          r.capped ? { k: '세부담 상한', sub: `작년 ${U.short(U.money('lastTotal'))} × 150% − 올해 재산세 ${U.short(r.prop)}`, v: '−' + U.won(r.rawTax - r.tax) } : null,
          { k: '종부세', v: U.won(r.tax), c: C.c1 },
          { k: '농어촌특별세', sub: '종부세 × 20%', v: U.won(r.agri), c: C.c2 },
          { k: '합계', v: U.won(r.total), tot: true }
        ]);
        const bk = r.bracket;
        U.basis(!r.base ? [{ law: '종합부동산세법', art: '제8조', t: `공제 금액 ${U.short(r.deductBase)} 이하는 과세하지 않습니다` }] : [
          { law: '종합부동산세법', art: '제8조', t: '과세표준', f: `(${U.kor(pub)} − ${U.kor(r.deductBase)}) × ${r.ratio}% = ${U.won(r.base)}` },
          { law: '종합부동산세법', art: '제9조', t: type === 'three' ? '세율 (3주택 이상)' : '세율', f: bk.from ? `${U.won(bk.fixed)} + (${U.won(r.base)} − ${U.won(bk.from)}) × ${bk.rate}% = ${U.won(r.calc)}` : `${U.won(r.base)} × ${bk.rate}% = ${U.won(r.calc)}` },
          { law: '종합부동산세법 시행령', art: '제4조의3', t: '재산세 공제 (표준세율로 추정)', f: `${U.won(r.base)} × ${type === 'one' ? 45 : 60}% × 0.4% = ${U.won(r.propCredit)}` },
          r.capped ? { law: '종합부동산세법', art: '제10조', t: '세부담 상한 150%', f: `${U.won(U.money('lastTotal'))} × 150% − 재산세 ${U.won(r.prop)} = ${U.won(r.capTax)}` } : null,
          { law: '농어촌특별세법', art: '제5조', t: '종부세의 20%' }
        ].filter(Boolean));
      });
    },

    /* ---------------- 재산세 ---------------- */
    'property-tax'() {
      U.run(() => {
        const pub = U.money('official'), r = JL.propertyTax({ official: pub, oneHouse: U.chk('one'), urban: U.chk('urban'), lastBase: U.money('lastBase') });
        big(r.total);
        U.say($('rs'), r.split ? `<b>7월에 ${U.short(r.total / 2)}</b>, <b>9월에 ${U.short(r.total / 2)}</b>씩 나눠 냅니다.` : `20만 원 이하라 <b>7월에 한 번</b> 냅니다.`, r.special ? 'g' : '');
        U.stack($('rst'), [{ v: r.tax, c: C.c1 }, { v: r.urban, c: C.c2 }, { v: r.edu, c: C.c3 }]);
        U.lines($('rl'), [
          { k: '과세표준', sub: r.baseCapped ? `상한 적용: 작년 × 105% (원래 ${U.short(r.rawBase)})` : `공시가격 × ${r.ratio}%`, v: U.won(r.base) },
          { k: '재산세', sub: r.special ? '1세대 1주택 특례세율' : '일반 세율', v: U.won(r.tax), c: C.c1 },
          { k: '도시지역분', sub: '과세표준 × 0.14%', v: U.won(r.urban), c: C.c2 },
          { k: '지방교육세', sub: '재산세 × 20%', v: U.won(r.edu), c: C.c3 },
          { k: '합계', v: U.won(r.total), tot: true }
        ]);
        const bk = r.bracket;
        U.basis([
          { law: '지방세법 시행령', art: '제109조', t: '공정시장가액비율', f: `${U.kor(pub)} × ${r.ratio}% = ${U.won(r.rawBase)}` },
          r.baseCapped ? { law: '지방세법', art: '제110조', t: '과세표준상한제', f: `작년 ${U.won(U.money('lastBase'))} × 105% = ${U.won(r.capBase)}` } : null,
          bk ? { law: '지방세법', art: r.special ? '제111조의2' : '제111조', t: r.special ? '1세대 1주택 특례세율' : '세율', f: bk.from ? `${U.won(bk.fixed)} + (${U.won(r.base)} − ${U.won(bk.from)}) × ${bk.rate}% = ${U.won(r.tax)}` : `${U.won(r.base)} × ${bk.rate}% = ${U.won(r.tax)}` } : null,
          { law: '지방세법', art: '제112조', t: '도시지역분 0.14% · 지방교육세 20% (제151조)' }
        ].filter(Boolean));
      });
    },

    /* ---------------- 양도세 ---------------- */
    'capital-gains-tax'() {
      U.run(() => {
        const mode = U.seg('mode'), sell = U.money('sell'), hold = U.num('hold');
        U.enable('adjBuy', mode === 'one', '1세대 1주택일 때만 해당합니다');
        const year = +U.seg('year'); show('w-year', mode.startsWith('heavy'));
        const r = JL.capitalGainsTax({ sell, buy: U.money('buy'), cost: U.money('cost'), hold, live: U.num('live'), mode, boughtInAdjusted: U.chk('adjBuy'), year });
        big(r.total);
        if (r.gain <= 0) U.say($('rs'), '양도가액이 취득가액보다 낮아 <b>양도차익이 없습니다</b>. 세금이 없습니다.', 'g');
        else if (r.exempt) U.say($('rs'), '1세대 1주택 요건을 채웠고 12억 원 이하라 <b>세금이 없습니다</b> (비과세).', 'g');
        else U.say($('rs'), `양도차익 ${U.short(r.gain)} 중 <b>${U.short(r.total)}</b>을 세금으로 냅니다.` + (r.notes.length ? `<br>${r.notes.join(' ')}` : '') + (mode.startsWith('heavy') ? `<br>${year}년 양도 기준 중과 +${r.heavyAdd}%p · 장기보유특별공제는 받을 수 없습니다.` : ''), mode.startsWith('heavy') ? 'w' : '');
        U.stack($('rst'), r.gain > 0 ? [{ v: r.total, c: C.c2 }, { v: r.gain - r.total, c: C.c3 }] : []);
        U.lines($('rl'), r.gain <= 0 || r.exempt ? [{ k: '양도차익', v: U.won(Math.max(0, r.gain)) }, { k: '세금', v: '0원', tot: true }] : [
          { k: '양도차익', sub: '양도가액 − 취득가액 − 필요경비', v: U.won(r.gain) },
          r.taxableGain !== r.gain ? { k: '과세 대상 양도차익', sub: '12억 원 넘는 비율만', v: U.won(r.taxableGain) } : null,
          { k: '장기보유특별공제', sub: r.ltRate ? `${r.ltRate}%` : '해당 없음', v: '−' + U.won(r.ltDeduct) },
          { k: '기본공제', v: '−2,500,000원' },
          { k: '과세표준', v: U.won(r.base) },
          { k: '양도소득세', sub: r.rateText, v: U.won(r.tax), c: C.c2 },
          { k: '지방소득세', sub: '양도세 × 10%', v: U.won(r.local), c: C.c2 },
          { k: '합계', v: U.won(r.total), tot: true },
          { k: '세후 양도차익', v: U.short(r.gain - r.total), c: C.c3 }
        ]);
        const b = [];
        if (r.exempt) b.push({ law: '소득세법', art: '제89조', t: '1세대 1주택 · 양도가액 12억 원 이하 비과세' });
        else if (r.gain > 0) {
          if (r.taxableGain !== r.gain) b.push({ law: '소득세법', art: '제89조', t: '12억 원 초과 고가주택', f: `${U.short(r.gain)} × (${U.kor(sell)} − 12억) ÷ ${U.kor(sell)} = ${U.won(r.taxableGain)}` });
          b.push({ law: '소득세법', art: '제95조', t: `장기보유특별공제 ${r.ltRate}%` + (mode.startsWith('heavy') ? ' (중과 대상 배제)' : '') });
          const row = JL.BASIC.find(t => r.base <= t[0]), add = r.heavyAdd;
          b.push(hold < 2 && !add ? { law: '소득세법', art: '제104조', t: '단기 양도 세율', f: `${U.won(r.base)} × ${hold < 1 ? 70 : 60}% = ${U.won(r.tax)}` }
            : { law: '소득세법', art: '제104조', t: '세율', f: `${U.won(r.base)} × ${row[1] + add}% − 누진공제 ${U.won(row[2])} = ${U.won(r.tax)}` });
        }
        U.basis(b);
      });
    },

    /* ---------------- 청약 가점 ---------------- */
    'cheongyak-score'() {
      U.run(() => {
        const h = JL.scoreHome(U.num('home'), U.chk('owner')), f = JL.scoreFamily(+U.seg('fam'));
        const a = JL.scoreAccount(U.num('acc')), sp = U.num('spouse') > 0 ? Math.min(3, Math.floor(JL.scoreAccount(U.num('spouse')) / 2)) : 0;
        const acc = Math.min(17, a + sp), tot = h + f + acc;
        $('rb').innerHTML = `${tot}<small>점 / 84</small>`; $('rk').textContent = ''; U.mini(tot + '점');
        const left = [[32 - h, '무주택 기간'], [35 - f, '부양가족'], [17 - acc, '통장 기간']].sort((x, y) => y[0] - x[0])[0];
        U.say($('rs'), left[0] > 0 ? `가장 많이 올릴 수 있는 항목은 <b>${left[1]}</b>(최대 +${left[0]}점)입니다.` : '모든 항목이 만점입니다!', tot >= 60 ? 'g' : '');
        U.stack($('rst'), [{ v: h, c: C.c1 }, { v: f, c: C.c3 }, { v: acc, c: C.c2 }, { v: 84 - tot, c: '#edf0f5' }]);
        U.lines($('rl'), [{ k: '무주택 기간', v: `${h} / 32점`, c: C.c1 }, { k: '부양가족 수', v: `${f} / 35점`, c: C.c3 }, { k: '청약통장 가입 기간', sub: sp ? `배우자 +${sp}점 포함` : '', v: `${acc} / 17점`, c: C.c2 }, { k: '합계', v: `${tot} / 84점`, tot: true }]);
        U.basis([{ law: '주택공급에 관한 규칙', art: '제28조', t: '[별표 1] 가점제 적용기준', f: `무주택 ${h} + 부양가족 ${f} + 통장 ${acc} = ${tot}점` }]);
      });
    },

    /* ---------------- 평수 ---------------- */
    'area'() {
      const m = $('m2'), p = $('py');
      m.addEventListener('input', () => { p.value = m.value === '' ? '' : (U.num('m2') / JL.PY).toFixed(2); });
      p.addEventListener('input', () => { m.value = p.value === '' ? '' : (U.num('py') * JL.PY).toFixed(2); });
      $('areas').innerHTML = '<tr><th>전용면적</th><th>전용 평수</th><th>흔히 부르는 평형</th></tr>' + [[39, '15~17평형'], [49, '19~21평형'], [59, '24~26평형'], [74, '29~31평형'], [84, '33~35평형'], [101, '39~41평형'], [114, '43~46평형'], [135, '50~53평형']].map(([a, s]) => `<tr><td>${a}㎡</td><td>${(a / JL.PY).toFixed(1)}평</td><td>${s}</td></tr>`).join('');
      U.run(() => {
        const a = U.num('m2'), py = a / JL.PY;
        $('rb').innerHTML = `${py.toFixed(2)}<small>평</small>`; $('rk').textContent = `${a.toLocaleString('ko-KR')}㎡`; U.mini(py.toFixed(1) + '평');
        U.say($('rs'), `${a.toLocaleString('ko-KR')}㎡는 약 <b>${py.toFixed(1)}평</b>입니다.`);
        $('rst').innerHTML = ''; $('rl').innerHTML = '';
        U.basis([{ law: '계량에 관한 법률', art: '제6조', t: '법정 단위는 ㎡ · 1평 = 400/121㎡', f: `${a.toLocaleString('ko-KR')}㎡ ÷ 3.3058 = ${py.toFixed(2)}평` }]);
      });
    }
  };
  window.PAGES = PAGES;
})();
