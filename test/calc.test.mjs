// 계산 엔진 검증: npm test
import assert from 'node:assert/strict';
import '../src/js/lib.js';
const J = globalThis.JL;
const t = (name, fn) => { try { fn(); console.log('✓', name); } catch (e) { console.error('✗', name, e.message); process.exitCode = 1; } };

t('취득세 7.5억 1주택 = 1,650만', () => assert.equal(J.acquisitionTax({ price: 7.5e8, houses: 1 }).total, 16500000));
t('취득세 6억 이하 85㎡ 초과 = 1.3%', () => assert.equal(J.acquisitionTax({ price: 5e8, houses: 1, over85: true }).total, 6500000));
t('취득세 조정 3주택 12% + 교육 0.4%', () => assert.equal(J.acquisitionTax({ price: 7.5e8, houses: 3, adjusted: true }).total, 93000000));
t('취득세 조정 일시적 2주택은 일반세율', () => assert.equal(J.acquisitionTax({ price: 5e8, houses: 2, adjusted: true, temp2: true }).heavy, 0));
t('생애최초 3억: 300만→100만 + 교육세 10만', () => assert.equal(J.acquisitionTax({ price: 3e8, houses: 1, firstHome: true }).total, 1100000));
t('중개보수 매매 8억 = 320만', () => assert.equal(J.brokerageFee({ type: 'sale', price: 8e8 }).fee, 3200000));
t('중개보수 매매 1억 한도 80만', () => assert.equal(J.brokerageFee({ type: 'sale', price: 1.9e8 }).fee, 800000));
t('중개보수 월세 1천/50만 → 6천만×0.4% = 24만', () => assert.equal(J.brokerageFee({ type: 'monthly', price: 1e7, rent: 5e5 }).fee, 240000));
t('중개보수 월세 ×70 재계산', () => assert.equal(J.brokerageFee({ type: 'monthly', price: 5e6, rent: 3e5 }).amount, 26000000));
t('인지세 8억 = 15만, 1억 이하 주택 0', () => { assert.equal(J.stampDuty(8e8), 150000); assert.equal(J.stampDuty(1e8), 0); });
t('원리금균등 3억 4.2% 30년 월 1,467,052', () => assert.equal(Math.round(J.pmt(3e8, 4.2, 360)), 1467052));
t('한도 상한 6/4/2억', () => { assert.equal(J.loanCap(15e8), 6e8); assert.equal(J.loanCap(20e8), 4e8); assert.equal(J.loanCap(30e8), 2e8); });
t('양도세 1주택 12억 이하 비과세', () => assert.ok(J.capitalGainsTax({ sell: 11e8, buy: 5e8, hold: 5, live: 5, mode: 'one', boughtInAdjusted: true }).exempt));
t('양도세 1주택 15억/10억 10년 거주 = 1,501,500', () => assert.equal(J.capitalGainsTax({ sell: 15e8, buy: 10e8, hold: 10, live: 10, mode: 'one' }).total, 1501500));
t('양도세 기본세율 누진공제', () => assert.equal(J.basicTax(1e8), 1e8 * 0.35 - 15440000));
t('재산세 공시 5억 1주택 = 638,000', () => assert.equal(J.propertyTax({ official: 5e8, oneHouse: true }).total, 638000));
t('최우선변제 서울 1.5억 → 5,500만', () => assert.equal(J.smallTenant('seoul', 1.5e8).protect, 55000000));
t('임대차 신고 기준', () => { assert.ok(J.leaseReport(6.1e7, 0)); assert.ok(J.leaseReport(1e7, 31e4)); assert.ok(!J.leaseReport(6e7, 3e5)); });
t('청약 가점', () => { assert.equal(J.scoreHome(5), 12); assert.equal(J.scoreFamily(2), 15); assert.equal(J.scoreAccount(8), 10); assert.equal(J.scoreHome(20), 32); });
t('국민주택채권 서울 7.5억 3.1% = 2,325만 매입 (참고 사이트와 동일)', () => assert.equal(J.housingBond(7.5e8, true, 14.29001).buy, 23250000));
t('국민주택채권 할인 비용 (할인율 14.29001%) ≈ 3,322,427', () => assert.ok(Math.abs(J.housingBond(7.5e8, true, 14.29001).cost - 3322427) <= 1));
t('국민주택채권 그 밖의 지역 3억 2.1%', () => assert.equal(J.housingBond(3e8, false, 0).buy, 6300000));
t('국민주택채권 2천만 미만 면제', () => assert.equal(J.housingBond(1.5e7, true, 14).buy, 0));
t('재산세 구간 정보', () => assert.deepEqual(J.propertyTax({ official: 5e8, oneHouse: true }).bracket, { from: 1.5e8, rate: 0.2, fixed: 13.5e4 }));
t('증여세 성인 자녀 1억 = 485만 (신고공제 3%)', () => assert.equal(J.giftTax({ amount: 1e8, relation: 'adult' }).tax, 4850000));
t('증여세 성인 자녀 3억 = 3,880만', () => assert.equal(J.giftTax({ amount: 3e8, relation: 'adult' }).tax, 38800000));
t('증여세 배우자 6억 이하 0원', () => assert.equal(J.giftTax({ amount: 6e8, relation: 'spouse' }).tax, 0));
t('증여세 혼인 공제 1.5억 0원', () => assert.equal(J.giftTax({ amount: 1.5e8, relation: 'adult', marriage: true }).tax, 0));
t('증여세 손주 할증 30%', () => assert.equal(J.giftTax({ amount: 1e8, relation: 'adult', skip: true }).tax, 6305000));
t('증여세 10년 합산', () => assert.equal(J.giftTax({ amount: 1e8, prior: 5e7, relation: 'adult' }).tax, 9700000));
t('종부세 1주택 공시 12억 이하 0원', () => assert.equal(J.comprehensiveTax({ official: 12e8, type: 'one' }).total, 0));
t('종부세 1주택 18억 산출세액 192만', () => assert.equal(J.comprehensiveTax({ official: 18e8, type: 'one' }).calc, 1920000));
t('종부세 세액공제 최대 80%', () => assert.equal(J.comprehensiveTax({ official: 18e8, type: 'one', age: 'a70', hold: 'h15' }).creditPct, 80));
t('종부세 3주택 30억 과표 12.6억 → 1,080만', () => assert.equal(J.comprehensiveTax({ official: 30e8, type: 'three' }).calc, 10800000));

// 2026-12 개정 반영
t('생애최초 인구감소지역 한도 300만', () => assert.equal(J.acquisitionTax({ price: 4e8, houses: 1, firstHome: true, popDecline: true }).relief, 3000000));
t('생애최초 일반 한도 200만 유지', () => assert.equal(J.acquisitionTax({ price: 4e8, houses: 1, firstHome: true }).relief, 2000000));
t('생애최초 만 40세 미만 한도 300만 (2027 취득분)', () => assert.equal(J.acquisitionTax({ price: 4e8, houses: 1, firstHome: true, young: true }).relief, 3000000));
t('양도세 중과 가산 연도별 (2026 +20, 2027 +5, 2028 +10, 2029 +20)', () => { assert.equal(J.heavyAddFor('heavy2', 2026), 20); assert.equal(J.heavyAddFor('heavy2', 2027), 5); assert.equal(J.heavyAddFor('heavy3', 2027), 10); assert.equal(J.heavyAddFor('heavy3', 2028), 15); assert.equal(J.heavyAddFor('heavy2', 2029), 20); });
t('양도세 2주택 2027 양도 세금이 2026보다 적음', () => { const o = { sell: 10e8, buy: 6e8, hold: 5, live: 0, mode: 'heavy2' }; assert.ok(J.capitalGainsTax({ ...o, year: 2027 }).total < J.capitalGainsTax({ ...o, year: 2026 }).total); });
t('양도세 2주택 2027: 과표 3.975억 × (40+5)% − 2,594만', () => assert.equal(J.capitalGainsTax({ sell: 10e8, buy: 6e8, hold: 5, live: 0, mode: 'heavy2', year: 2027 }).tax, Math.floor(397500000 * 0.45 - 25940000)));
t('종부세 2026년분 기본값 = 현행 (60%)', () => assert.equal(J.comprehensiveTax({ official: 18e8, type: 'one' }).ratio, 60));
t('종부세 2027년분 실거주 1주택 14억 공제·70%', () => { const r = J.comprehensiveTax({ official: 18e8, type: 'one', year: 2027 }); assert.equal(r.deductBase, 14e8); assert.equal(r.base, 2.8e8); });
t('종부세 2027년분 비거주 1주택 12억', () => assert.equal(J.comprehensiveTax({ official: 18e8, type: 'one', year: 2027, live: false }).deductBase, 12e8));
t('종부세 2027년분 1주택 14억 이하 0원', () => assert.equal(J.comprehensiveTax({ official: 14e8, type: 'one', year: 2027 }).total, 0));

// 상속세
t('상속세 배우자+자녀 2, 10억 = 0원 (일괄 5억 + 배우자 최소 5억)', () => assert.equal(J.inheritanceTax({ estate: 10e8, spouse: true, children: 2 }).tax, 0));
t('상속세 자녀 2만, 10억 = 과표 5억 → 9천만 × 97% = 8,730만', () => assert.equal(J.inheritanceTax({ estate: 10e8, children: 2 }).tax, 87300000));
t('상속세 배우자+자녀 2, 20억: 배우자 법정상속분 1.5/3.5', () => { const r = J.inheritanceTax({ estate: 20e8, spouse: true, children: 2 }); assert.equal(r.spouseDed, Math.floor(20e8 * 1.5 / 3.5)); assert.equal(r.base, 20e8 - 5e8 - r.spouseDed); });
t('상속세 배우자 공제 최대 30억', () => assert.equal(J.inheritanceTax({ estate: 100e8, spouse: true, children: 1 }).spouseDed, 30e8));
t('상속세 자녀 5명이면 기초+인적 4.5억 < 일괄 5억, 7명이면 5.5억', () => { assert.equal(J.inheritanceTax({ estate: 10e8, children: 5 }).personal, 5e8); assert.equal(J.inheritanceTax({ estate: 10e8, children: 7 }).personal, 5.5e8); });
t('상속세 배우자 단독 상속은 일괄공제 불가 (기초 2억)', () => assert.equal(J.inheritanceTax({ estate: 10e8, spouse: true }).personal, 2e8));
t('금융재산 공제 구간', () => { assert.equal(J.financialDeduct(1.5e7), 1.5e7); assert.equal(J.financialDeduct(8e7), 2e7); assert.equal(J.financialDeduct(3e8), 6e7); assert.equal(J.financialDeduct(20e8), 2e8); });
t('장례비 최소 500만·최대 1천만', () => { assert.equal(J.inheritanceTax({ estate: 10e8, children: 1, funeral: 0 }).funeral, 5e6); assert.equal(J.inheritanceTax({ estate: 10e8, children: 1, funeral: 3e7 }).funeral, 1e7); });
t('상속세 공제 종합한도: 사전증여분은 공제 못 받음', () => { const r = J.inheritanceTax({ estate: 3e8, children: 1, prior: 4e8 }); assert.equal(r.limit, 3e8); assert.equal(r.base, 4e8); });
t('상속세 인적공제: 자녀 2 + 미성년 13년 + 연로 1 → 2억+1억+1.3억+0.5억=4.8억 < 일괄 5억, 장애인 20년 더하면 6.8억', () => {
  assert.equal(J.inheritanceTax({ estate: 20e8, children: 2, minorYears: 13, elders: 1 }).personal, 5e8);
  const r = J.inheritanceTax({ estate: 20e8, children: 2, minorYears: 13, elders: 1, disabledYears: 20 }); assert.equal(r.personal, 6.8e8); assert.equal(r.lump, false);
});
t('상속세 세대생략 할증: 손자녀 몫 50% × 30%', () => {
  const a = J.inheritanceTax({ estate: 20e8, children: 2, report: false }), b = J.inheritanceTax({ estate: 20e8, children: 2, report: false, skipShare: 50 });
  assert.equal(b.surcharge, Math.floor(a.calc * 0.5 * 0.3)); assert.ok(Math.abs(b.tax - (a.calc + b.surcharge)) <= 10);
  assert.equal(J.inheritanceTax({ estate: 50e8, children: 1, skipShare: 100, skipMinor40: true }).surRate, 40);
});
t('예금 1천만 원 연 3% 12개월 단리: 이자 30만, 세금 4.62만', () => { const r = J.savingsInterest({ type: 'deposit', amount: 1e7, rate: 3, months: 12 }); assert.equal(r.interest, 300000); assert.equal(r.tax, 46200); assert.equal(r.net, 253800); });
t('적금 월 100만 원 연 3.6% 12개월 단리: 이자 23.4만 (100만×0.3%×78)', () => { const r = J.savingsInterest({ type: 'install', amount: 1e6, rate: 3.6, months: 12 }); assert.equal(r.principal, 12e6); assert.equal(r.interest, 234000); assert.equal(r.tax, 36030); assert.ok(Math.abs(r.effective - 3.6 * 0.846) < 0.01); });
t('월복리 예금은 단리보다 많고, 비과세·농특세 1.4%', () => {
  const a = J.savingsInterest({ amount: 1e7, rate: 3, months: 12, compound: 'monthly' }); assert.equal(a.interest, Math.floor(1e7 * (Math.pow(1.0025, 12) - 1))); assert.ok(a.interest > 300000);
  assert.equal(J.savingsInterest({ amount: 1e7, rate: 3, months: 12, tax: 'free' }).tax, 0); assert.equal(J.savingsInterest({ amount: 1e7, rate: 3, months: 12, tax: 'farm' }).tax, 4200);
});
t('디딤돌 생애최초 수도권 5억, 소득 5천만, 30년: 한도 2.4억, 금리 3.80−0.2=3.60%', () => {
  const r = J.didimdol({ type: 'first', income: 5e7, price: 5e8, years: 30, region: 'metro' });
  assert.equal(r.ltv, 70); assert.equal(r.limit, 2.4e8); assert.equal(r.rate, 3.6); assert.equal(r.bind.key, 'cap');
});
t('디딤돌 생애최초 지방 LTV 80%, 지방 금리 −0.2, 자녀 3명 우대 상한 0.7', () => {
  const r = J.didimdol({ type: 'first', income: 3e7, price: 2.5e8, years: 20, region: 'local', kids: 3 });
  assert.equal(r.ltv, 80); assert.equal(r.limit, 2e8); assert.equal(r.rate, Math.round((3.40 - 0.2 - 0.7) * 100) / 100);
});
t('디딤돌 소득·집값 초과면 0원, 신생아 맞벌이 2억까지', () => {
  assert.equal(J.didimdol({ type: 'general', income: 6.5e7, price: 4e8 }).limit, 0);
  assert.equal(J.didimdol({ type: 'general', income: 5e7, price: 5.5e8 }).ok, false);
  const n = J.didimdol({ type: 'newborn', income: 1.6e8, dual: true, price: 8e8, years: 30 }); assert.equal(n.ok, true); assert.equal(n.limit, 4e8); assert.equal(n.rate, 4.15);
});
t('버팀목 신혼 수도권 보증금 3억, 소득 5천만: 한도 2.4억(80%), 금리 2.9%', () => {
  const r = J.beotimmok({ type: 'newlywed', income: 5e7, deposit: 3e8 }); assert.equal(r.limit, 2.4e8); assert.equal(r.rate, 2.9); assert.equal(r.monthly, 580000);
  assert.equal(J.beotimmok({ type: 'newlywed', income: 5e7, deposit: 3.5e8, region: 'local' }).ok, false);
});
t('버팀목 일반 수도권 한도 1.2억, 청년 25세 미만 1.2억', () => {
  assert.equal(J.beotimmok({ type: 'general', income: 4e7, deposit: 2e8, rate: 3 }).limit, 1.2e8);
  assert.equal(J.beotimmok({ type: 'youth', income: 3e7, deposit: 2e8, under25: true }).limit, 1.2e8);
});
t('스트레스 금리 비율: 수도권 혼합형 3.0×80%=2.4, 주기형 1.2, 지방 혼합형 0.75×60%=0.45, 고정 0', () => {
  assert.equal(J.stressFor('reg', 'mixed'), 2.4); assert.equal(J.stressFor('metro', 'periodic'), 1.2); assert.equal(J.stressFor('local', 'mixed'), 0.45); assert.equal(J.stressFor('reg', 'fixed'), 0); assert.equal(J.stressFor('reg', 'var'), 3);
  assert.equal(J.stressFor('reg', 'mixed', 'p9'), 1.8); assert.equal(J.stressFor('reg', 'periodic', 'p15'), 0.6); assert.equal(J.stressFor('local', 'mixed', 'p15'), 0.15); assert.equal(J.stressFor('reg', 'mixed', 'p5'), 2.4);
});
t('방공제: LTV 한도에서 최우선변제금 차감', () => {
  const a = J.loanLimit({ price: 5e8, income: 2e8, ltv: 70, stress: 0, rate: 4, years: 30 }), b = J.loanLimit({ price: 5e8, income: 2e8, ltv: 70, stress: 0, rate: 4, years: 30, roomDeduct: 5.5e7 });
  assert.equal(a.items[0].v - b.items[0].v, 5.5e7);
});
t('재산세 과세표준상한: 작년 과표 × 105%', () => {
  const r = J.propertyTax({ official: 10e8, oneHouse: true, lastBase: 3.5e8 }); assert.equal(r.rawBase, 4.5e8); assert.equal(r.base, 3.675e8); assert.ok(r.baseCapped);
});
t('종부세 세부담 상한 150%', () => {
  const a = J.comprehensiveTax({ official: 30e8, type: 'two' }); const p = J.propertyTax({ official: 30e8 });
  const b = J.comprehensiveTax({ official: 30e8, type: 'two', lastTotal: 1e7 });
  assert.ok(b.capped); assert.equal(b.tax, Math.max(0, Math.floor(1e7 * 1.5 - (p.tax + p.urban)))); assert.ok(b.tax < a.tax);
  assert.equal(J.comprehensiveTax({ official: 30e8, type: 'two', lastTotal: 1e9 }).capped, false);
});

t('보금자리론: 한도·LTV·소득 기준', () => {
  const a = J.bogeumjari({ type: 'general', income: 6e7, price: 5e8, years: 30 });
  assert.equal(a.ok, true); assert.equal(a.rate, 5.2); assert.equal(a.limit, 3.5e8);
  const f = J.bogeumjari({ type: 'first', income: 6e7, price: 6e8, years: 30, region: 'local' });
  assert.equal(f.ltv, 80); assert.equal(f.limit, Math.min(4.2e8, f.items[2].v));
  assert.equal(J.bogeumjari({ type: 'general', income: 7.5e7, price: 5e8 }).ok, false);
  assert.equal(J.bogeumjari({ type: 'general', income: 7.5e7, price: 5e8, kids: 1 }).ok, true);
  assert.equal(J.bogeumjari({ type: 'newlywed', income: 8e7, price: 7e8 }).issues.length, 1);
  assert.equal(J.bogeumjari({ type: 'general', income: 5e7, price: 4e8, years: 50, extra: 1.5 }).rate, 4.3);
});
