/* 집정산 계산 엔진 — DOM 없이 순수 함수만. 브라우저(window.JL)와 Node(module.exports) 모두에서 사용 */
(function (root) {
  'use strict';
  const EOK = 1e8, MAN = 1e4;
  const floor = Math.floor, pow = Math.pow, round = Math.round, min = Math.min, max = Math.max;

  /* ---------- 취득세 (지방세법 제11조·제13조의2, 지방세특례제한법 제36조의3) ---------- */
  function acquisitionTax(o) {
    const p = +o.price || 0, n = +o.houses || 1;
    let heavy = 0;
    if (!o.cheap) {
      if (o.adjusted) { if (n === 2 && !o.temp2) heavy = 8; else if (n >= 3) heavy = 12; }
      else { if (n === 3) heavy = 8; else if (n >= 4) heavy = 12; }
    }
    let rate, edu, agri, label;
    if (heavy) {
      rate = heavy; edu = 0.4; agri = o.over85 ? (heavy === 8 ? 0.6 : 1.0) : 0;
      label = `중과세율 ${heavy}%`;
    } else {
      if (p <= 6 * EOK) rate = 1;
      else if (p <= 9 * EOK) rate = round((p * 2 / (3 * EOK) - 3) * 1e4) / 1e4; // 소수점 다섯째 자리 반올림
      else rate = 3;
      edu = rate / 10; agri = o.over85 ? 0.2 : 0; label = '일반세율';
    }
    const acq = floor(p * rate / 100);
    // 생애최초 감면 한도: 200만 원, 인구감소지역(2026.1.1~)·만 40세 미만(2027.1.1 취득분~, 지특법 2026.12.29 국회 통과) 300만 원, 특례 기한 2028.12.31
    const reliefCap = (o.popDecline || o.young ? 300 : 200) * MAN;
    const relief = (o.firstHome && n === 1 && !heavy && p <= 12 * EOK) ? min(acq, reliefCap) : 0;
    const acqNet = acq - relief;
    const eduTax = floor(p * edu / 100 * (acq ? acqNet / acq : 1));
    const agriTax = floor(p * agri / 100);
    return { rate, edu, agri, heavy, label, acq, relief, reliefCap, acqNet, eduTax, agriTax, total: acqNet + eduTax + agriTax };
  }

  /* ---------- 중개보수 (공인중개사법 제32조, 시행규칙 제20조 / 2021.10.19 개정 요율) ---------- */
  const SALE = [[5e7, 0.6, 25e4, '5천만 원 미만'], [2e8, 0.5, 80e4, '5천만~2억 원 미만'], [9e8, 0.4, 0, '2억~9억 원 미만'], [12e8, 0.5, 0, '9억~12억 원 미만'], [15e8, 0.6, 0, '12억~15억 원 미만'], [Infinity, 0.7, 0, '15억 원 이상']];
  const LEASE = [[5e7, 0.5, 20e4, '5천만 원 미만'], [1e8, 0.4, 30e4, '5천만~1억 원 미만'], [6e8, 0.3, 0, '1억~6억 원 미만'], [12e8, 0.4, 0, '6억~12억 원 미만'], [15e8, 0.5, 0, '12억~15억 원 미만'], [Infinity, 0.6, 0, '15억 원 이상']];
  function brokerageFee(o) {
    const type = o.type || 'sale', kind = o.kind || 'house';
    const dep = +o.price || 0, rent = +o.rent || 0;
    let amount = dep, how = '거래 금액';
    if (type === 'monthly') {
      amount = dep + rent * 100; how = '보증금 + 월세 × 100';
      if (amount < 5e7) { amount = dep + rent * 70; how = '보증금 + 월세 × 70 (5천만 원 미만이라서)'; }
    }
    const table = type === 'sale' ? SALE : LEASE;
    let rate, cap = 0, band;
    if (kind === 'house') { const b = table.find(t => amount < t[0]); rate = b[1]; cap = b[2]; band = b[3]; }
    else if (kind === 'officetel') { rate = type === 'sale' ? 0.5 : 0.4; band = '주거용 오피스텔'; }
    else { rate = min(0.9, +o.etcRate || 0.9); band = '토지·상가 등 (0.9% 이내 협의)'; }
    let fee = amount * rate / 100; const capped = !!cap && fee > cap; if (capped) fee = cap; fee = floor(fee);
    const vat = o.vat ? floor(fee * 0.1) : 0;
    return { amount, how, rate, cap, band, capped, fee, vat, total: fee + vat };
  }

  /* ---------- 인지세 (인지세법 제3조, 제6조: 주택 1억 이하 비과세) ---------- */
  function stampDuty(price, isHouse) {
    const p = +price || 0;
    if (isHouse !== false && p <= 1 * EOK) return 0;
    if (p <= 1e7) return 0; if (p <= 3e7) return 2e4; if (p <= 5e7) return 4e4;
    if (p <= 1 * EOK) return 7e4; if (p <= 10 * EOK) return 15e4; return 35e4;
  }

  /* ---------- 등기 비용: 국민주택채권 (주택도시기금법 시행령 제8조 [별표 1]) ---------- */
  // [시가표준액 미만 상한, 서울·광역시 %, 그 외 지역 %] — 주택, 시가표준액 2천만 원 미만은 매입 의무 없음
  const BOND_HOUSE = [[2e7, 0, 0], [5e7, 1.3, 1.3], [1e8, 1.9, 1.4], [1.6e8, 2.1, 1.6], [2.6e8, 2.3, 1.8], [6e8, 2.6, 2.1], [Infinity, 3.1, 2.6]];
  function housingBond(std, metro, discountPct) {
    const s = +std || 0, b = BOND_HOUSE.find(t => s < t[0]);
    const rate = metro ? b[1] : b[2];
    const buy = round(s * rate / 100 / MAN) * MAN;           // 만 원 단위로 반올림
    return { rate, buy, cost: round(buy * (+discountPct || 0) / 100) };
  }
  const REG_FEE = 15000; // 소유권이전등기 신청수수료 (등기사항증명서 등 수수료규칙 제5조의2, 서면 신청)

  /* ---------- 대출 ---------- */
  function pmt(P, ratePct, months) { const i = ratePct / 100 / 12; return months <= 0 ? 0 : (i ? P * i / (1 - Math.pow(1 + i, -months)) : P / months); }
  function pv(monthly, ratePct, months) { const i = ratePct / 100 / 12; return i ? monthly * (1 - Math.pow(1 + i, -months)) / i : monthly * months; }
  function loanSchedule(P, ratePct, months, method, grace) {
    months = max(1, round(months)); const g = max(0, min(floor(grace || 0), months - 1));
    const i = ratePct / 100 / 12, m = months - g, pay = pmt(P, ratePct, m);
    let bal = P, totI = 0; const rows = [];
    for (let k = 1; k <= months; k++) {
      const int = bal * i; let pr = 0;
      if (k > g) pr = method === 'equal' ? P / m : method === 'bullet' ? 0 : pay - int;
      if (k === months) pr = bal; pr = min(pr, bal); bal -= pr; totI += int;
      rows.push({ k, pay: pr + int, pr, int, bal: max(0, bal) });
    }
    return { rows, totalInterest: totI };
  }
  function prepaymentFee(amount, ratePct, elapsedM, freeM) {
    const left = max(0, freeM - elapsedM);
    return { left, fee: freeM > 0 ? floor(amount * ratePct / 100 * left / freeM) : 0 };
  }

  /* 주담대 한도: 지역·보유 주택 수 → LTV / 스트레스 금리 / 한도 상한
     (2026.12 기준 · 지방 주담대 2단계 스트레스 DSR은 금융위 2026.12.10 결정으로 2027.6.30까지 유지) */
  const REGIONS = {
    reg:   { name: '서울·경기 규제지역', stress: 3.0, cap: true },
    metro: { name: '그 외 수도권', stress: 3.0, cap: true },
    local: { name: '지방(비수도권)', stress: 0.75, cap: false }
  };
  function defaultLtv(region, owner, first) {
    if (owner === 'multi') return region === 'local' ? 60 : 0;
    if (region === 'reg') return first && owner === 'none' ? 70 : 40;
    if (region === 'metro') return 70;
    return first && owner === 'none' ? 80 : 70;
  }
  // 스트레스 금리 적용 비율 (3단계 2025.7.1~, 지방 주담대는 2단계 비율): 혼합형·주기형은 고정 기간이 길수록 낮아짐 — 대표값(5년 고정)
  /* 스트레스 금리 적용 비율 [수도권·규제지역(3단계), 지방(2단계)] — 혼합형은 고정 기간, 주기형은 금리 변동 주기 기준 (30년 만기 예시)
     구간: p5 = 5~9년, p9 = 9~15년, p15 = 15~21년. 5년 미만은 변동형과 같음.
     2023.12.27 금융위 보도자료(2단계 이전 설계: 혼합 60/40/20, 주기 30/20/10)와 3단계 상향 보도(혼합 80/60/40, 주기 40/30/20)를 바탕으로 한 값 — 2025.5.20 3단계 원문 표 확인 필요 */
  const STRESS_RATIO = { var: [100, 100], mixed: [80, 60], periodic: [40, 30], fixed: [0, 0] };
  const STRESS_TIER = { mixed: { p5: [80, 60], p9: [60, 40], p15: [40, 20] }, periodic: { p5: [40, 30], p9: [30, 20], p15: [20, 10] } };
  function stressFor(region, type, tier) {
    const r = (STRESS_TIER[type] && STRESS_TIER[type][tier]) || STRESS_RATIO[type] || STRESS_RATIO.var, reg = REGIONS[region] || REGIONS.reg;
    return round(reg.stress * r[region === 'local' ? 1 : 0]) / 100;
  }
  function loanCap(price) { return price <= 15 * EOK ? 6 * EOK : price <= 25 * EOK ? 4 * EOK : 2 * EOK; }
  function loanLimit(o) {
    const price = +o.price || 0, inc = +o.income || 0, ex = +o.existing || 0, r = +o.rate || 0, months = max(12, round((+o.years || 30) * 12));
    const ltv = +o.ltv, stress = +o.stress, dsr = +o.dsr || 40;
    const roomDed = max(0, +o.roomDeduct || 0);                 // 방공제: 소액임차보증금 최우선변제액 차감
    const ltvLimit = max(0, price * ltv / 100 - roomDed);
    const room = max(0, inc * dsr / 100 - ex);
    const dsrLimit = pv(room / 12, r + stress, months);
    const cap = o.cap ? loanCap(price) : Infinity;
    const items = [
      { key: 'ltv', name: '집값 기준 (LTV)', v: ltvLimit },
      { key: 'dsr', name: '소득 기준 (DSR)', v: dsrLimit },
      { key: 'cap', name: '정부 한도 상한', v: cap }
    ];
    const limit = max(0, min(ltvLimit, dsrLimit, cap));
    const bind = items.reduce((a, b) => (b.v < a.v ? b : a));
    const monthly = pmt(limit, r, months);
    return { limit, bind, items, room, monthly, months, realDsr: inc ? (monthly * 12 + ex) / inc * 100 : 0 };
  }

  /* ---------- 정책대출 (주택도시기금 디딤돌·버팀목) ----------
     기준: 2025.6.28 한도 축소(6·27 대책) 이후, 금리는 2025.3.24 고시 기준 (2차 자료로 확인, 기금 원문 확인 필요)
     디딤돌 한도 = min(유형별 호당 한도, 집값 × LTV 70%(생애최초·지방 80%), DTI 60% 원리금 기준)
     버팀목 한도 = min(유형별 호당 한도, 보증금 × 70%(일반) / 80%(청년·신혼·신생아)) */
  const DIDIM = {
    general:  { name: '일반', inc: 6e7, price: 5e8, cap: 2e8 },
    first:    { name: '생애최초', inc: 7e7, price: 5e8, cap: 2.4e8, pref: 0.2 },
    newlywed: { name: '신혼', inc: 8.5e7, price: 6e8, cap: 3.2e8, pref: 0.2 },
    kids2:    { name: '2자녀 이상', inc: 7e7, price: 6e8, cap: 3.2e8 },
    newborn:  { name: '신생아 특례', inc: 1.3e8, incDual: 2e8, price: 9e8, cap: 4e8 }
  };
  const DIDIM_RATE = [[2e7, [2.85, 2.95, 3.05, 3.10]], [4e7, [3.20, 3.30, 3.40, 3.45]], [7e7, [3.55, 3.65, 3.75, 3.80]], [8.5e7, [3.90, 4.00, 4.10, 4.15]]];
  const NEWBORN_RATE = [[2e7, [1.80, 1.90, 2.00, 2.05]], [4e7, [2.15, 2.25, 2.35, 2.40]], [6e7, [2.40, 2.50, 2.60, 2.65]], [8.5e7, [2.65, 2.75, 2.85, 2.90]], [1e8, [2.90, 3.00, 3.10, 3.20]], [1.3e8, [3.20, 3.30, 3.40, 3.50]], [1.5e8, [3.50, 3.60, 3.70, 3.80]], [1.7e8, [3.85, 3.95, 4.05, 4.15]], [2e8, [4.20, 4.30, 4.40, 4.50]]];
  const TERMS = [10, 15, 20, 30];
  function didimRate(o) {
    const type = DIDIM[o.type] ? o.type : 'general', inc = +o.income || 0, term = TERMS.includes(+o.years) ? +o.years : 30;
    const table = type === 'newborn' ? NEWBORN_RATE : DIDIM_RATE;
    const row = table.find(t => inc <= t[0]) || table[table.length - 1];
    const base = row[1][TERMS.indexOf(term)];
    const local = o.region === 'local' ? 0.2 : 0;
    const kids = max(0, floor(+o.kids || 0));
    const kidPref = type === 'newborn' ? 0 : kids >= 3 ? 0.7 : kids === 2 ? 0.5 : kids === 1 ? 0.3 : 0;
    const prefCap = kids >= 3 ? 0.7 : 0.5;
    const pref = min(prefCap, kidPref + (DIDIM[type].pref || 0) + max(0, +o.extra || 0));
    const floorRate = type === 'newborn' ? 1.2 : 1.5;
    const rate = max(floorRate, round((base - local - pref) * 100) / 100);
    return { base, local, kidPref, pref, prefCap, floorRate, rate };
  }
  function didimdol(o) {
    const type = DIDIM[o.type] ? o.type : 'general', d = DIDIM[type];
    const inc = +o.income || 0, price = +o.price || 0, years = TERMS.includes(+o.years) ? +o.years : 30, local = o.region === 'local';
    const single = !!o.single && type !== 'newborn' && type !== 'newlywed';
    const incCap = type === 'newborn' && o.dual ? d.incDual : d.inc;
    const priceCap = single ? 3e8 : d.price;
    const cap = single ? (type === 'first' ? 2e8 : 1.5e8) : d.cap;
    const ltv = type === 'first' && local ? 80 : 70;
    const r = didimRate(o), rate = o.rate !== undefined && o.rate !== '' && +o.rate > 0 ? +o.rate : r.rate;
    const months = years * 12;
    const dtiLimit = inc > 0 ? pv(inc * 0.6 / 12, rate, months) : 0;
    const items = [
      { key: 'cap', name: `${d.name} 한도`, v: cap },
      { key: 'ltv', name: `집값 × LTV ${ltv}%`, v: floor(price * ltv / 100) },
      { key: 'dti', name: '소득 기준 (DTI 60%)', v: floor(dtiLimit) }
    ];
    const issues = [];
    if (inc > incCap) issues.push(`부부합산 연소득 ${(incCap / 1e4).toLocaleString('ko-KR')}만 원 이하만 받을 수 있습니다`);
    if (price > priceCap) issues.push(`집값(평가액) ${priceCap / 1e8}억 원 이하만 받을 수 있습니다`);
    const ok = !issues.length;
    const limit = ok ? max(0, min(...items.map(i => i.v))) : 0;
    const bind = items.reduce((a, b) => (b.v < a.v ? b : a));
    return { type, name: d.name, ok, issues, incCap, priceCap, cap, ltv, years, months, rateInfo: r, rate, items, bind, limit, monthly: pmt(limit, rate, months) };
  }
  /* ---------- 보금자리론 (한국주택금융공사) ----------
     기준(2차 자료 확인, HF 원문 확인 필요): 무주택 또는 1주택(처분 조건), 주택가격 6억 원 이하,
     부부합산 연소득 7천만 원 이하 (신혼 8,500만 · 미성년 자녀 1명 8천만 · 2명 9천만 · 3명 이상 1억),
     한도 3.6억 원 (생애최초 4.2억 · 3자녀 이상 4억), LTV 70% (생애최초 지방 80%), DTI 60%.
     금리 2026년 12월 아낌e-보금자리론: 10년 5.00 · 15년 5.10 · 20년 5.15 · 30년 5.20 · 40년 5.25 · 50년 5.30%, 우대 최대 1.0%p */
  const BOGEUM = {
    general:  { name: '일반', cap: 3.6e8 },
    first:    { name: '생애최초', cap: 4.2e8 },
    newlywed: { name: '신혼가구', cap: 3.6e8, inc: 8.5e7 },
    kids3:    { name: '다자녀 (3명 이상)', cap: 4e8 }
  };
  const BOGEUM_RATE = { 10: 5.00, 15: 5.10, 20: 5.15, 30: 5.20, 40: 5.25, 50: 5.30 };
  function bogeumjari(o) {
    const type = BOGEUM[o.type] ? o.type : 'general', d = BOGEUM[type];
    const inc = +o.income || 0, price = +o.price || 0, local = o.region === 'local';
    const years = BOGEUM_RATE[+o.years] ? +o.years : 30, months = years * 12;
    const kids = type === 'kids3' ? 3 : max(0, floor(+o.kids || 0));
    const incCap = max(d.inc || 7e7, [7e7, 8e7, 9e7, 1e8][min(3, kids)]);
    const ltv = type === 'first' && local ? 80 : 70;
    const base = BOGEUM_RATE[years], pref = min(1, max(0, +o.extra || 0));
    const autoRate = round((base - pref) * 100) / 100;
    const rate = +o.rate > 0 ? +o.rate : autoRate;
    const items = [
      { key: 'cap', name: `보금자리론 ${d.name} 한도`, v: d.cap },
      { key: 'ltv', name: `집값 × LTV ${ltv}%`, v: floor(price * ltv / 100) },
      { key: 'dti', name: '소득 기준 (DTI 60%)', v: inc > 0 ? floor(pv(inc * 0.6 / 12, rate, months)) : 0 }
    ];
    const issues = [];
    if (inc > incCap) issues.push(`부부합산 연소득 ${(incCap / 1e4).toLocaleString('ko-KR')}만 원 이하만 받을 수 있습니다`);
    if (price > 6e8) issues.push('주택 가격 6억 원 이하만 받을 수 있습니다');
    const ok = !issues.length, limit = ok ? max(0, min(...items.map(i => i.v))) : 0;
    const bind = items.reduce((a, b) => (b.v < a.v ? b : a));
    return { type, name: d.name, ok, issues, incCap, priceCap: 6e8, cap: d.cap, ltv, years, months, base, pref, autoRate, rate, items, bind, limit, monthly: pmt(limit, rate, months) };
  }
  const BEOTIM = {
    general:  { name: '일반', inc: 5e7, dep: [3e8, 2e8], cap: [1.2e8, 0.8e8], ratio: 70 },
    youth:    { name: '청년 (19~34세)', inc: 5e7, dep: [3e8, 3e8], cap: [1.5e8, 1.5e8], ratio: 80, rate: [[2e7, 2.2], [4e7, 2.5], [6e7, 2.9], [7.5e7, 3.3]] },
    newlywed: { name: '신혼부부', inc: 7.5e7, dep: [4e8, 3e8], cap: [2.5e8, 1.6e8], ratio: 80, rate: [[2e7, [1.9, 2.0, 2.1, 2.2]], [4e7, [2.2, 2.3, 2.4, 2.5]], [6e7, [2.6, 2.7, 2.8, 2.9]], [7.5e7, [3.0, 3.1, 3.2, 3.3]]] },
    newborn:  { name: '신생아 특례', inc: 1.3e8, incDual: 2e8, dep: [5e8, 4e8], cap: [2.4e8, 2.4e8], ratio: 80 }
  };
  function beotimmok(o) {
    const type = BEOTIM[o.type] ? o.type : 'general', b = BEOTIM[type], ri = o.region === 'local' ? 1 : 0;
    const inc = +o.income || 0, dep = +o.deposit || 0;
    const incCap = type === 'newborn' && o.dual ? b.incDual : type === 'youth' && o.married ? 7.5e7 : b.inc;
    let cap = b.cap[ri]; if (type === 'youth' && o.under25) cap = 1.2e8;
    let tableRate = null;
    if (type === 'newlywed') { const row = b.rate.find(t => inc <= t[0]) || b.rate[3]; const di = dep <= 5e7 ? 0 : dep <= 1e8 ? 1 : dep <= 1.5e8 ? 2 : 3; tableRate = row[1][di]; }
    if (type === 'youth') tableRate = (b.rate.find(t => inc <= t[0]) || b.rate[3])[1];
    if (tableRate !== null && ri) tableRate = round((tableRate - 0.2) * 100) / 100;
    const rate = +o.rate > 0 ? +o.rate : tableRate || 0;
    const issues = [];
    if (inc > incCap) issues.push(`연소득 ${(incCap / 1e4).toLocaleString('ko-KR')}만 원 이하만 받을 수 있습니다`);
    if (dep > b.dep[ri]) issues.push(`보증금 ${b.dep[ri] / 1e8}억 원 이하 집만 받을 수 있습니다`);
    const items = [{ key: 'cap', name: `${b.name} 한도`, v: cap }, { key: 'ratio', name: `보증금 × ${b.ratio}%`, v: floor(dep * b.ratio / 100) }];
    const ok = !issues.length, limit = ok ? min(...items.map(i => i.v)) : 0;
    const bind = items.reduce((a, c) => (c.v < a.v ? c : a));
    return { type, name: b.name, ok, issues, incCap, depCap: b.dep[ri], cap, ratio: b.ratio, tableRate, rate, items, bind, limit, monthly: floor(limit * rate / 100 / 12) };
  }

  /* ---------- 양도소득세 (소득세법 제89·95·103·104조) ---------- */
  const BASIC = [[14e6, 6, 0], [5e7, 15, 126e4], [8.8e7, 24, 576e4], [1.5e8, 35, 1544e4], [3e8, 38, 1994e4], [5e8, 40, 2594e4], [10e8, 42, 3594e4], [Infinity, 45, 6594e4]];
  function basicTax(base, add) { if (base <= 0) return 0; const b = BASIC.find(t => base <= t[0]); return base * (b[1] + (add || 0)) / 100 - b[2]; }
  function bracketRate(base) { return base <= 0 ? 0 : BASIC.find(t => base <= t[0])[1]; }
  // 다주택 중과 가산세율 (양도 연도별, 2026.12.2 소득세법 개정): [2주택, 3주택 이상]
  // 2026.5.10~12.31 +20/+30%p → 2027년 +5/+10%p (한시 인하) → 2028년 +10/+15%p → 2029년~ +20/+30%p
  const HEAVY_ADD = { 2026: [20, 30], 2027: [5, 10], 2028: [10, 15], 2029: [20, 30] };
  function heavyAddFor(mode, year) {
    const y = HEAVY_ADD[+year] || HEAVY_ADD[2026];
    return mode === 'heavy2' ? y[0] : mode === 'heavy3' ? y[1] : 0;
  }
  function capitalGainsTax(o) {
    const sell = +o.sell || 0, buy = +o.buy || 0, cost = +o.cost || 0;
    const hold = +o.hold || 0, live = +o.live || 0, mode = o.mode || 'one';
    const gain = sell - buy - cost; const notes = [];
    const res = { gain, taxableGain: 0, ltDeduct: 0, ltRate: 0, base: 0, tax: 0, local: 0, total: 0, exempt: false, rateText: '', notes, heavyAdd: 0 };
    if (gain <= 0) { res.rateText = '양도차익 없음'; return res; }
    let taxable = gain;
    let oneOk = false;
    if (mode === 'one') {
      oneOk = hold >= 2 && (!o.boughtInAdjusted || live >= 2);
      if (!oneOk) notes.push(hold < 2 ? '2년 이상 보유해야 비과세가 됩니다.' : '취득 당시 조정대상지역이면 2년 이상 살아야 비과세가 됩니다.');
      if (oneOk && sell <= 12 * EOK) { res.exempt = true; res.rateText = '1세대 1주택 비과세'; return res; }
      if (oneOk) taxable = gain * (sell - 12 * EOK) / sell;
    }
    res.taxableGain = taxable;
    const heavyAdd = heavyAddFor(mode, o.year); res.heavyAdd = heavyAdd;
    let lt = 0; const h = floor(hold), l = floor(live);
    if (!heavyAdd && h >= 3) {
      if (oneOk && live >= 2) lt = min(40, 4 * h) + min(40, 4 * l);
      else lt = min(30, 6 + 2 * (h - 3));
    }
    res.ltRate = lt; res.ltDeduct = taxable * lt / 100;
    const base = max(0, taxable - res.ltDeduct - 250 * MAN); res.base = base;
    let tax;
    if (hold < 1) { tax = base * 0.7; res.rateText = '단기 양도 70%'; }
    else if (hold < 2) { tax = base * 0.6; res.rateText = '단기 양도 60%'; }
    else { tax = basicTax(base, heavyAdd); res.rateText = `기본세율 ${bracketRate(base)}%` + (heavyAdd ? ` + 중과 ${heavyAdd}%p` : ''); }
    if (heavyAdd && hold < 2) { const t2 = basicTax(base, heavyAdd); if (t2 > tax) { tax = t2; res.rateText = `기본세율 + 중과 ${heavyAdd}%p`; } }
    res.tax = floor(max(0, tax)); res.local = floor(res.tax * 0.1); res.total = res.tax + res.local;
    return res;
  }

  /* ---------- 재산세 (지방세법 제110·111·111조의2, 시행령 제109조 / 2026년분) ---------- */
  function propertyTax(o) {
    const pub = +o.official || 0, one = !!o.oneHouse;
    const ratio = one ? (pub <= 3 * EOK ? 43 : pub <= 6 * EOK ? 44 : 45) : 60;
    const rawBase = floor(pub * ratio / 100), last = +o.lastBase || 0;
    // 과세표준상한제 (지방세법 제110조③, 2024년~): 직전 연도 과세표준 × (1 + 5%) 를 넘지 못함
    const capBase = last > 0 ? floor(last * 1.05) : Infinity;
    const base = min(rawBase, capBase), baseCapped = base < rawBase;
    const special = one && pub <= 9 * EOK;
    const T = special
      ? [[6e7, 0.05, 0], [1.5e8, 0.1, 3e4], [3e8, 0.2, 13.5e4], [Infinity, 0.35, 43.5e4]]
      : [[6e7, 0.1, 0], [1.5e8, 0.15, 6e4], [3e8, 0.25, 19.5e4], [Infinity, 0.4, 57e4]];
    let prev = 0, tax = 0, bracket = null;
    for (const [lim, r, fixed] of T) { if (base <= lim) { tax = fixed + (base - prev) * r / 100; bracket = { from: prev, rate: r, fixed }; break; } prev = lim; }
    tax = floor(tax);
    const urban = o.urban === false ? 0 : floor(base * 0.14 / 100);
    const edu = floor(tax * 0.2);
    const total = tax + urban + edu;
    return { ratio, rawBase, base, baseCapped, capBase, special, bracket, tax, urban, edu, total, split: total > 20 * MAN };
  }

  /* ---------- 증여세 (상속세 및 증여세법 제26·47·53·53조의2·57·69조) ---------- */
  const GIFT_RATE = [[1e8, 10, 0], [5e8, 20, 1e7], [10e8, 30, 6e7], [30e8, 40, 1.6e8], [Infinity, 50, 4.6e8]];
  const GIFT_DEDUCT = { spouse: 6e8, adult: 5e7, minor: 2e7, parent: 5e7, relative: 1e7, other: 0 };
  function giftRateTax(base) { if (base <= 0) return 0; const b = GIFT_RATE.find(t => base <= t[0]); return base * b[1] / 100 - b[2]; }
  function giftTax(o) {
    const amt = +o.amount || 0, prior = +o.prior || 0, rel = o.relation || 'adult';
    const total = amt + prior;                                   // 10년 이내 같은 사람에게 받은 재산 합산
    const marriage = o.marriage && ['adult', 'minor'].includes(rel) ? 1e8 : 0; // 혼인·출산 공제 (직계존속 → 직계비속)
    const deduct = min(total, GIFT_DEDUCT[rel] + marriage);
    const base = max(0, total - deduct);
    const calc = giftRateTax(base);
    const surRate = o.skip ? (rel === 'minor' && total > 20e8 ? 40 : 30) : 0;  // 세대생략 할증
    const surcharge = calc * surRate / 100;
    // 이미 낸 세금(추정): 이전 증여분만으로 계산한 세액
    const priorDeduct = min(prior, GIFT_DEDUCT[rel] + marriage);
    const paid = prior ? giftRateTax(max(0, prior - priorDeduct)) * (1 + surRate / 100) * (o.report !== false ? 0.97 : 1) : 0;
    const before = max(0, calc + surcharge - paid);
    const credit = o.report !== false ? before * 0.03 : 0;      // 신고세액공제 3%
    const tax = floor(max(0, before - credit) / 10) * 10;
    const bracket = base > 0 ? GIFT_RATE.find(t => base <= t[0]) : null;
    return { total, deduct, marriage, base, calc: floor(calc), surRate, surcharge: floor(surcharge), paid: floor(paid), credit: floor(credit), tax, bracket, freeLeft: max(0, GIFT_DEDUCT[rel] + marriage - prior) };
  }

  /* ---------- 예금·적금 이자 (소득세법 제129조 14%, 지방소득세 1.4% / 조특법 제88조의2 비과세종합저축, 제89조의3 조합 예탁금(농특세 1.4%)) ----------
     예금 단리 P·r·n/12, 월복리 P((1+i)^n − 1)
     적금(매월 같은 금액) 단리 m·i·n(n+1)/2, 월복리 m·((1+i)((1+i)^n − 1)/i − n)   (i = 연이율/12) */
  const SAVE_TAX = { normal: 15.4, free: 0, farm: 1.4 };
  function savingsInterest(o) {
    const type = o.type === 'install' ? 'install' : 'deposit', amt = max(0, +o.amount || 0), n = max(1, round(+o.months || 12));
    const i = max(0, +o.rate || 0) / 100 / 12, comp = o.compound === 'monthly';
    const principal = type === 'deposit' ? amt : amt * n;
    let interest;
    if (type === 'deposit') interest = comp ? amt * (pow(1 + i, n) - 1) : amt * i * n;
    else interest = comp ? (i ? amt * ((1 + i) * (pow(1 + i, n) - 1) / i - n) : 0) : amt * i * n * (n + 1) / 2;
    interest = floor(interest);
    const kind = SAVE_TAX[o.tax] !== undefined ? o.tax : 'normal';
    const tax = kind === 'normal' ? floor(interest * 0.14 / 10) * 10 + floor(interest * 0.014 / 10) * 10 : kind === 'farm' ? floor(interest * 0.014 / 10) * 10 : 0;
    const net = interest - tax, total = principal + net;
    const effective = !amt ? 0 : type === 'deposit' ? net / principal * 12 / n * 100 : net / (amt * n * (n + 1) / 2 / 12) * 100; // 세후, 연 환산(적금은 평균 잔액 기준)
    return { type, principal, months: n, interest, tax, taxRate: SAVE_TAX[kind], net, total, effective };
  }

  /* ---------- 상속세 (상속세 및 증여세법 제13·14·18~24·26·69조 / 2026년 현행) ----------
     과세가액 = 상속재산 − 채무 − 장례비(500만~1,000만) + 10년(상속인)·5년(그 외) 안 사전증여
     공제 = max(일괄 5억, 기초 2억 + 자녀 1인당 5천만) + 배우자(실제 받은 금액, 최소 5억·최대 min(법정상속분, 30억))
          + 금융재산(2천만 이하 전액 / 1억 이하 2천만 / 초과 20%, 최대 2억) + 동거주택(최대 6억)
     공제 종합한도 = 과세가액 − 사전증여재산. 세율은 증여세와 같은 10~50%, 신고세액공제 3% */
  function financialDeduct(fin) {
    const f = max(0, +fin || 0);
    return f <= 2e7 ? f : f <= 1e8 ? 2e7 : min(2e8, floor(f * 0.2));
  }
  function inheritanceTax(o) {
    const estate = +o.estate || 0, debt = +o.debt || 0, prior = +o.prior || 0, paidGift = +o.paidGift || 0;
    const kids = max(0, floor(+o.children || 0)), parents = max(0, floor(+o.parents || 0)), spouse = !!o.spouse;
    const funeral = o.funeral === undefined ? 0 : min(1e7, max(5e6, +o.funeral || 0));
    const net = max(0, estate - debt - funeral);
    const value = net + prior;                                         // 상속세 과세가액
    // 인적공제: 배우자 혼자 상속하면 일괄공제 불가 (기초공제 2억 + 그 밖의 인적공제만)
    const spouseAlone = spouse && kids === 0 && parents === 0;
    const minorDed = max(0, floor(+o.minorYears || 0)) * 1e7;          // 미성년자: 19세까지 남은 햇수 × 1천만 (제20조①2)
    const elderDed = max(0, floor(+o.elders || 0)) * 5e7;             // 65세 이상 동거가족·상속인(배우자 제외) × 5천만 (제20조①3)
    const disDed = max(0, floor(+o.disabledYears || 0)) * 1e7;        // 장애인: 기대여명 햇수 × 1천만 (제20조①4)
    const otherPersonal = kids * 5e7 + minorDed + elderDed + disDed;
    const basic = 2e8 + otherPersonal;
    const personal = spouseAlone ? basic : max(5e8, basic);
    const lump = !spouseAlone && personal === 5e8;
    // 배우자 법정상속분: 배우자 1.5 : 자녀(없으면 부모) 각 1
    const others = kids || parents;
    const share = spouse ? 1.5 / (1.5 + others) : 0;
    const spouseCap = spouse ? max(5e8, min(floor(net * share), 30e8)) : 0;
    const spouseGet = +o.spouseGet || 0;
    const spouseDed = !spouse ? 0 : spouseGet > 0 ? min(spouseCap, max(5e8, spouseGet)) : spouseCap;
    const finDed = financialDeduct(o.financial);
    const houseDed = o.cohabit ? min(6e8, max(0, +o.house || 0)) : 0;
    const sum = personal + spouseDed + finDed + houseDed;
    const limit = max(0, value - prior);                               // 공제 종합한도
    const deduct = min(sum, limit);
    const base = max(0, value - deduct);
    const calc = base > 0 ? giftRateTax(base) : 0;
    const bracket = base > 0 ? GIFT_RATE.find(t => base <= t[0]) : null;
    const skipShare = min(100, max(0, +o.skipShare || 0)) / 100;      // 세대생략 할증 (제27조): 손자녀 등이 받는 몫
    const surRate = skipShare ? (o.skipMinor40 ? 40 : 30) : 0;
    const surcharge = calc * skipShare * surRate / 100;
    const giftCredit = min(calc + surcharge, paidGift);                            // 이미 낸 증여세 공제
    const before = max(0, calc + surcharge - giftCredit);
    const credit = o.report !== false ? before * 0.03 : 0;
    let tax = floor(max(0, before - credit) / 10) * 10;
    if (tax < 5e5 && calc < 5e5) tax = 0;                              // 과세최저한 50만 원
    return { minorDed, elderDed, disDed, otherPersonal, skipShare, surRate, surcharge: floor(surcharge), estate, net, funeral, value, prior, personal, lump, spouseAlone, share, spouseCap, spouseDed, finDed, houseDed, sum, limit, deduct, capped: sum > limit, base, calc: floor(calc), bracket, giftCredit, credit: floor(credit), tax };
  }

  /* ---------- 종합부동산세 (종합부동산세법 제8·9조, 시행령 제2조의4) ----------
     2026년분: 현행 (공제 12억/9억, 공정시장가액비율 60%)
     2027년분: 2026.12.2 개정 — 1세대 1주택 실거주 14억 / 비거주 12억, 공정시장가액비율 하한 70%(시행령 확정 전, 최소값으로 계산).
               세액공제 개편(보유→거주, 금액 한도)은 시행령 확정 후 반영. 3주택 중과 세율은 2027년분까지 유지 */
  const JB_GENERAL = [[3e8, 0.5, 0], [6e8, 0.7, 150e4], [12e8, 1.0, 360e4], [25e8, 1.3, 960e4], [50e8, 1.5, 2650e4], [94e8, 2.0, 6400e4], [Infinity, 2.7, 15200e4]];
  const JB_HEAVY = [[3e8, 0.5, 0], [6e8, 0.7, 150e4], [12e8, 1.0, 360e4], [25e8, 2.0, 960e4], [50e8, 3.0, 3560e4], [94e8, 4.0, 11060e4], [Infinity, 5.0, 28660e4]];
  function comprehensiveTax(o) {
    const pub = +o.official || 0, type = o.type || 'one', year = +o.year === 2027 ? 2027 : 2026;
    const deductBase = type === 'one' ? (year === 2027 && o.live !== false ? 14e8 : 12e8) : 9e8;
    const ratio = year === 2027 ? 70 : 60;
    const base = floor(max(0, pub - deductBase) * ratio / 100);
    if (!base) return { year, ratio, base: 0, deductBase, calc: 0, propCredit: 0, ageCredit: 0, holdCredit: 0, credit: 0, tax: 0, agri: 0, total: 0, bracket: null };
    const T = type === 'three' ? JB_HEAVY : JB_GENERAL;
    let prev = 0, calc = 0, bracket = null;
    for (const [lim, r, fixed] of T) { if (base <= lim) { calc = fixed + (base - prev) * r / 100; bracket = { from: prev, rate: r, fixed }; break; } prev = lim; }
    // 재산세 공제(추정): 종부세 과세표준에 해당하는 재산세 상당액 = 과세표준 × 재산세 공정시장가액비율 × 0.4%
    const propRatio = type === 'one' ? 0.45 : 0.6;
    const propCredit = min(calc, base * propRatio * 0.004);
    const afterProp = calc - propCredit;
    let ageC = 0, holdC = 0;
    if (type === 'one') {
      ageC = { u60: 0, a60: 20, a65: 30, a70: 40 }[o.age || 'u60'];
      holdC = { h0: 0, h5: 20, h10: 40, h15: 50 }[o.hold || 'h0'];
    }
    const pctC = min(80, ageC + holdC);
    const credit = afterProp * pctC / 100;
    const rawTax = floor(afterProp - credit);
    // 세부담 상한 (종부세법 제10조): 올해 (재산세 + 종부세) ≤ 작년 (재산세 + 종부세) × 150%
    const last = +o.lastTotal || 0, prop = last > 0 ? (p => p.tax + p.urban)(propertyTax({ official: pub, oneHouse: type === 'one' })) : 0;
    const capTax = last > 0 ? max(0, floor(last * 1.5 - prop)) : Infinity;
    const tax = min(rawTax, capTax), capped = tax < rawTax;
    const agri = floor(tax * 0.2);
    return { year, ratio, base, deductBase, calc: floor(calc), bracket, propCredit: floor(propCredit), ageCredit: ageC, holdCredit: holdC, creditPct: pctC, credit: floor(credit), rawTax, prop, capTax, capped, tax, agri, total: tax + agri };
  }

  /* ---------- 소액임차인 최우선변제 (주택임대차보호법 시행령 제10·11조, 2023.2.21 시행) ---------- */
  const SMALL_TENANT = {
    seoul: { name: '서울특별시', limit: 16500 * MAN, protect: 5500 * MAN },
    dense: { name: '수도권 과밀억제권역 · 세종 · 용인 · 화성 · 김포', limit: 14500 * MAN, protect: 4800 * MAN },
    metro: { name: '광역시 · 안산 · 광주(경기) · 파주 · 이천 · 평택', limit: 8500 * MAN, protect: 2800 * MAN },
    other: { name: '그 외 지역', limit: 7500 * MAN, protect: 2500 * MAN }
  };
  function smallTenant(region, deposit) {
    const r = SMALL_TENANT[region]; const d = +deposit || 0; const ok = d > 0 && d <= r.limit;
    return { ok, limit: r.limit, protect: ok ? min(d, r.protect) : 0, maxProtect: r.protect, name: r.name };
  }
  /* 임대차 신고 대상 (부동산거래신고법 제6조의2, 시행령 제4조의3) */
  function leaseReport(deposit, rent) { return (+deposit || 0) > 6000 * MAN || (+rent || 0) > 30 * MAN; }

  /* ---------- 청약 가점 (주택공급에 관한 규칙 별표1) ---------- */
  function scoreHome(years, owner) { if (owner) return 0; if (years < 1) return 2; return min(32, 2 * (floor(years) + 1)); }
  function scoreFamily(n) { return min(35, 5 + 5 * max(0, floor(n))); }
  function scoreAccount(years) { if (years < 0.5) return 1; if (years < 1) return 2; return min(17, floor(years) + 2); }

  /* ---------- 전월세 ---------- */
  function jeonseToMonthly(jeonse, keep, convPct) { return max(0, jeonse - keep) * convPct / 100 / 12; }
  function monthlyToJeonse(deposit, rent, convPct) { return convPct ? deposit + rent * 12 / (convPct / 100) : deposit; }

  const PY = 400 / 121;

  const api = { EOK, MAN, acquisitionTax, brokerageFee, SALE, LEASE, stampDuty, BOND_HOUSE, housingBond, REG_FEE, pmt, pv, loanSchedule, prepaymentFee, REGIONS, defaultLtv, loanCap, loanLimit, BASIC, basicTax, HEAVY_ADD, heavyAddFor, capitalGainsTax, propertyTax, GIFT_RATE, GIFT_DEDUCT, giftTax, financialDeduct, inheritanceTax, SAVE_TAX, savingsInterest, STRESS_RATIO, STRESS_TIER, stressFor, DIDIM, DIDIM_RATE, NEWBORN_RATE, didimRate, didimdol, BOGEUM, BOGEUM_RATE, bogeumjari, BEOTIM, beotimmok, JB_GENERAL, JB_HEAVY, comprehensiveTax, SMALL_TENANT, smallTenant, leaseReport, scoreHome, scoreFamily, scoreAccount, jeonseToMonthly, monthlyToJeonse, PY };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.JL = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
