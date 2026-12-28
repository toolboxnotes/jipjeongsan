// 사이트 기본 설정 — 도메인을 바꿀 때는 url만 바꾸면 됩니다.
export const SITE = {
  name: '집정산',
  tagline: '집 살 때·빌릴 때·팔 때, 얼마인지 바로 계산',
  homeTitle: '부동산 계산기 — 대출이자·DSR·양도세·취득세',
  url: 'https://jipsem.toolboxnotes.com', // TODO(이름 변경): Cloudflare에 jipjeongsan.toolboxnotes.com 연결 후 'https://jipjeongsan.toolboxnotes.com'으로 바꾸고 functions/_middleware.js의 ENABLED를 true로 // canonical·sitemap에 사용 (2026-12-12 하위 도메인으로 결정)
  updated: '2026-12-15',
  updatedKo: '2026년 12월 15일',
  modified: '2026-12-22', // 페이지 내용을 마지막으로 고친 날 (sitemap lastmod·구조화 데이터 dateModified). 법령 기준일(updated)과 별개
  // Cloudflare Web Analytics 토큰. DNS 전용(회색 구름)이라 자동 삽입이 안 되므로 직접 넣는다.
  // Cloudflare Pages 환경 변수 CF_BEACON_TOKEN 으로 넣거나 여기에 적는다. 비어 있으면 스크립트를 넣지 않는다.
  // Google Analytics 4 측정 ID. 블로그(toolboxnotes.com)와 같은 속성을 써서 한곳에서 본다. 보고서에서 호스트 이름으로 나눠 본다.
  gaId: (typeof process !== 'undefined' && process.env.GA_MEASUREMENT_ID) || 'G-SGKRRGT6TX',
  cfBeacon: (typeof process !== 'undefined' && process.env.CF_BEACON_TOKEN) || '',
  // 공유 미리보기 이미지 (1200×630, src/assets/og.png → dist/assets/og.png)
  ogImage: '/assets/og.png',
  // 검색엔진 소유 확인 태그 값 (content="..." 안의 값만). 환경 변수가 있으면 그것을 씁니다. 비어 있으면 태그를 넣지 않습니다.
  naverVerify: (typeof process !== 'undefined' && process.env.NAVER_SITE_VERIFICATION) || 'daf6042a4ecec6262e4c03058a6db7c5e07b7085', // 네이버 서치어드바이저 소유확인 (공개 값)
  bingVerify: (typeof process !== 'undefined' && process.env.BING_SITE_VERIFICATION) || '22BD03982F7392738427B4281C2FF676', // Bing Webmaster 계정 공통 값 (Site Lens와 같음, 공개 값)
  // IndexNow 키 — dist/<키>.txt 로 출력. Bing·네이버 등에 새·변경 URL을 알릴 때 사용 (비밀 값 아님)
  indexNowKey: 'b7e4c2a91f3d4e8a9c6b5d2e1f0a7c3b',
  // 운영자 (구조화 데이터 publisher, 소개 페이지)
  operator: { name: 'Toolbox Notes', url: 'https://toolboxnotes.com/ko/', email: 'toolbox@toolboxnotes.com', contact: 'https://toolboxnotes.com/ko/contact/' }
};

// 계산기 목록 — 홈 화면 타일과 관련 링크에 사용
export const CALCS = {
  'buy-cost':          { icon: '🧾', title: '집 살 때 총비용', short: '취득세·복비·등기비용까지 한 번에', ex: '서울 7.5억 집 → 약 2,400만 원 더 필요', k: '집 살 때 총비용 매수 비용 잔금 부대비용 취득세 복비 인지세 등기비용 법무사 국민주택채권' },
  'acquisition-tax':   { icon: '🏠', title: '취득세', short: '주택 수·지역별 취득세와 부가세', ex: '7.5억 1주택 → 1,650만 원', k: '취득세 생애최초 감면 다주택 중과 지방교육세 농특세' },
  'brokerage-fee':     { icon: '🤝', title: '중개보수 (복비)', short: '매매·전세·월세 중개수수료 상한', ex: '8억 매매 → 320만 원', k: '중개보수 복비 중개수수료 부동산 수수료 전세 월세' },
  'loan-limit':        { icon: '🏦', title: '대출 한도 (DSR)', short: 'LTV·스트레스 DSR로 얼마까지?', ex: '9억 집·연봉 7천 → 약 3.4억', k: '대출 한도 주담대 LTV DSR 스트레스 생애최초' },
  'loan-interest':     { icon: '📉', title: '대출이자', short: '상환 방식별 월 납입액·총 이자', ex: '3억·4.2%·30년 → 월 147만 원', k: '대출 이자 원리금균등 원금균등 만기일시 중도상환수수료 상환' },
  'rent-conversion':   { icon: '🔄', title: '전월세 전환', short: '전세 ↔ 월세 바꾸면 얼마?', ex: '전세 4억 → 보증금 1억 + 월 125만', k: '전월세 전환 전환율 월세 전세 비교 반전세' },
  'deposit-protection':{ icon: '🛡️', title: '내 보증금 안전 체크', short: '깡통전세·최우선변제·신고 대상', ex: '서울 1.5억 → 5,500만 원 우선 보호', k: '보증금 전세사기 전입신고 깡통전세 최우선변제 소액임차인 확정일자 임대차 신고' },
  'gift-tax':          { icon: '🎁', title: '증여세', short: '자녀·배우자에게 줄 때 세금', ex: '성인 자녀 1억 → 485만 원', k: '증여세 증여 자녀 배우자 혼인 출산 공제 세대생략 손주' },
  'policy-loan':       { icon: '', title: '정책대출 (디딤돌·보금자리론·버팀목)', short: '디딤돌·보금자리론·버팀목, 나는 얼마?', ex: '신혼 전세 3억 → 버팀목 2.4억 · 2.9%', k: '정책대출 디딤돌 보금자리론 아낌e 고정금리 버팀목 신생아 특례 신혼부부 전세자금대출 청년 전세대출 생애최초 주택구입자금 주택도시기금 한도 금리' },
  'savings-interest':  { icon: '', title: '예금·적금 이자', short: '내 집 마련 저축, 만기에 얼마?', ex: '월 100만 원 12개월 3.6% → 세후 19.8만 원', k: '예금 적금 이자 계산기 단리 월복리 이자소득세 15.4% 비과세 세금우대 만기 저축 목돈' },
  'inheritance-tax':   { icon: '📜', title: '상속세', short: '부모님 재산 물려받을 때 세금', ex: '배우자·자녀 2명 10억 → 0원', k: '상속세 상속 유산 일괄공제 배우자공제 금융재산 동거주택 장례비 부모님 돌아가시면' },
  'comprehensive-tax': { icon: '🏛️', title: '종부세', short: '공시가격 합계로 12월 종부세', ex: '1주택 공시 18억 → 약 153만 원', k: '종부세 종합부동산세 보유세 공시가격 고령자 장기보유 세액공제' },
  'property-tax':      { icon: '📅', title: '재산세', short: '공시가격으로 7·9월 재산세', ex: '공시 5억 1주택 → 약 64만 원', k: '재산세 보유세 공시가격 공정시장가액비율 1주택 특례' },
  'capital-gains-tax': { icon: '💰', title: '양도세', short: '팔 때 세금 · 1주택 비과세 확인', ex: '15억 매도·10년 거주 → 약 150만 원', k: '양도세 양도소득세 비과세 12억 장기보유특별공제 중과' },
  'cheongyak-score':   { icon: '🎯', title: '청약 가점', short: '84점 만점 내 점수는?', ex: '무주택 5년·가족 2명·통장 8년 → 37점', k: '청약 가점 무주택 부양가족 통장' },
  'area':              { icon: '📐', title: '평수 계산', short: '84㎡는 몇 평?', ex: '84㎡ → 25.4평', k: '평수 제곱미터 면적 변환 평형' }
};

export const GROUPS = [
  { id: 'top', title: '많이 찾는 계산기', desc: '검색이 많은 순서입니다', items: ['loan-interest', 'loan-limit', 'capital-gains-tax', 'acquisition-tax', 'area', 'buy-cost'] },
  { id: 'deal', title: '계약할 때', desc: '복비·전세·월세', items: ['brokerage-fee', 'deposit-protection', 'rent-conversion'] },
  { id: 'fund', title: '대출 · 저축', desc: '정책대출·예적금', items: ['policy-loan', 'savings-interest'] },
  { id: 'etc', title: '세금 · 청약', desc: '증여·상속·보유세·청약', items: ['gift-tax', 'inheritance-tax', 'comprehensive-tax', 'property-tax', 'cheongyak-score'] }
];

// 법률·제도 안내 목록
export const GUIDES = {
  'changes-2027':      { title: '2027년 달라지는 부동산 제도', short: '종부세 14억 공제, 양도세 중과 한시 인하, 전세대출 보증까지', law: '종합부동산세법·소득세법 등' },
  'changes-2026':      { title: '2026년 달라진 부동산 제도', short: '규제지역 확대, 양도세 중과 재개, 대출 규제까지 날짜순 정리', law: '여러 법령' },
  'acquisition-tax':   { title: '취득세 제도', short: '세율 1~3%, 다주택 중과 8·12%, 생애최초 감면', law: '지방세법 제11조·제13조의2', calc: 'acquisition-tax' },
  'brokerage-fee':     { title: '중개보수 제도', short: '거래 금액별 상한 요율과 한도액', law: '공인중개사법 제32조', calc: 'brokerage-fee' },
  'loan-rules':        { title: '주택담보대출 규제 (LTV·DSR)', short: '규제지역 LTV 40%, 스트레스 금리, 한도 상한 6억', law: '금융위원회 행정지도·10.15 대책', calc: 'loan-limit' },
  'lease-protection':  { title: '주택임대차보호법', short: '대항력·확정일자·최우선변제·계약갱신·5% 상한', law: '주택임대차보호법', calc: 'deposit-protection' },
  'lease-report':      { title: '임대차 신고제·거래 신고', short: '보증금 6천만 원 또는 월세 30만 원 초과면 30일 이내에 신고', law: '부동산 거래신고 등에 관한 법률', calc: 'deposit-protection' },
  'land-permit':       { title: '규제지역·토지거래허가구역', short: '서울 전역·경기 15곳, 실거주 2년 의무', law: '부동산 거래신고 등에 관한 법률 제10·11조' },
  'capital-gains-tax': { title: '양도소득세 제도', short: '1주택 12억 비과세, 장기보유공제, 다주택 중과', law: '소득세법 제89·95·104조', calc: 'capital-gains-tax' },
  'gift-tax':          { title: '증여세 제도', short: '배우자 6억·자녀 5천만 공제, 10~50% 세율, 10년 합산', law: '상속세 및 증여세법 제53조', calc: 'gift-tax' },
  'holding-tax':       { title: '재산세·종합부동산세', short: '6월 1일 기준, 공정시장가액비율, 1주택 특례', law: '지방세법 제110·111조, 종합부동산세법', calc: 'property-tax' },
  'cheongyak':         { title: '청약 가점제', short: '무주택 32 + 부양가족 35 + 통장 17 = 84점', law: '주택공급에 관한 규칙 별표1', calc: 'cheongyak-score' }
};

// 국가법령정보센터 조문 링크
export const law = (name, art) => `https://www.law.go.kr/법령/${encodeURIComponent(name.replace(/\s/g, ''))}${art ? '/' + encodeURIComponent(art) : ''}`;

// 홈 첫 화면의 숫자 기둥: [이름, 값, 설명, 링크]
export const FIGS = [['한국은행 기준금리', '3.25%', '2026.11.26 인상 · 다음 결정 1.14', '/rent-conversion/'], ['전월세 전환율 상한', '5.25%', '기준금리 + 2%p', '/rent-conversion/'], ['수도권 스트레스 금리', '3.0%p', '지방 0.75%p · 2027.6월까지', '/loan-limit/'], ['규제지역 주담대 상한', '6억', '집값 15억 원 이하 기준', '/loan-limit/'], ['종부세 1주택 공제', '12억', '2027년분 실거주 14억', '/comprehensive-tax/']];
export const CHANGES = [['2026.12.10', '지방 주담대 스트레스 DSR 2단계, 2027년 6월까지 유지'], ['2026.12.2', '종부세·양도세 개정안 국회 통과 — 2027년부터 적용'], ['2026.11.26', '기준금리 3.25%로 인상, 전월세 전환율 상한 5.25%'], ['2026.7.1', '동탄·기흥·구리 규제지역 추가 (경기 15곳)']];
// 오른쪽 금리 패널에만 더 보여 주는 숫자 (정책대출 등)
export const RATES_MORE = [['보금자리론 금리', '5.00~5.30%', '2026년 12월 · 우대 시 최저 4.00%', '/policy-loan/'], ['디딤돌 금리 (우대 전)', '2.85~4.15%', '소득·기간별 · 지방 −0.2%p', '/policy-loan/'], ['최우선변제 (서울)', '5,500만', '보증금 1.65억 원 이하', '/deposit-protection/']];
