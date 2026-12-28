# 집정산 (Jipjeongsan) — 한국 부동산 금융 계산기

누구나 5초 안에 이해하고 바로 쓸 수 있는 한국 부동산 계산기와, 근거 법령을 단 제도 안내 페이지입니다. 순수 정적 사이트로, 모든 계산은 브라우저 안에서 이루어지며 서버가 필요 없습니다.

자세한 개발 설명(구조, 계산 엔진, 컴포넌트, 계산기 추가 방법, 규정 업데이트 표, 변경 기록)은 [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md)를 참고하세요.

## 명령어

```bash
npm run build   # dist/ 생성 (31개 페이지 + sitemap.xml + robots.txt)
npm run serve   # 로컬 미리보기 http://localhost:8080
npm test        # 계산 엔진 단위 테스트 (검증 사례 66개)
```

Node.js 18 이상만 있으면 되고, 설치할 패키지는 없습니다.

## 페이지

| 계산기 | 경로 |
|---|---|
| 집 살 때 총비용 (취득세 + 중개보수 + 등기비용: 국민주택채권·법무사·인지세·등기 수수료) | `/buy-cost/` |
| 취득세 | `/acquisition-tax/` |
| 중개보수 (복비) | `/brokerage-fee/` |
| 주택담보대출 한도 (LTV·스트레스 DSR·한도 상한) | `/loan-limit/` |
| 대출이자 + 중도상환수수료 | `/loan-interest/` |
| 전월세 전환 + 비용 비교 | `/rent-conversion/` |
| 보증금 안전 체크 (깡통전세·최우선변제·임대차 신고) | `/deposit-protection/` |
| 재산세 | `/property-tax/` |
| 양도소득세 (간편) | `/capital-gains-tax/` |
| 증여세 (관계별 공제, 혼인·출산 공제, 10년 합산, 세대생략 할증) | `/gift-tax/` |
| 상속세 (일괄·배우자·금융재산·동거주택 공제, 사전증여 합산, 신고세액공제) | `/inheritance-tax/` |
| 예금·적금 이자 (단리·월복리, 15.4%·1.4%·비과세) | `/savings-interest/` |
| 정책대출 (디딤돌·버팀목·신생아 특례 조건·한도·금리) | `/policy-loan/` |
| 종합부동산세 (재산세 공제 어림, 1주택 세액공제) | `/comprehensive-tax/` |
| 청약 가점 | `/cheongyak-score/` |
| 평수 계산 | `/area/` |

법률·제도 안내: `/law/` (2026년 달라진 제도, 취득세, 대출 규제, 주택임대차보호법, 임대차 신고, 규제지역·토지거래허가, 중개보수, 양도세, 증여세, 재산세·종부세, 청약 가점). 모든 페이지에 "3줄 요약"과 국가법령정보센터 조문 링크가 있습니다.

## 주요 기능

- 모든 계산 결과 아래 "📜 계산 근거": 조문 링크 + 숫자를 대입한 계산식
- "🔗 이 계산 링크 복사": 입력값을 주소(`?price=…`)에 담아 공유, 링크를 열면 자동 복원
- 홈 화면 순서는 검색량 순 (`docs/keyword-research.md` 참고)

## 구조

```
src/site.mjs         사이트 이름, 도메인, 계산기·안내 페이지 목록
src/layout.mjs       페이지 틀 (head, 헤더 검색 ⌘K, 금리 띠, 칩 메뉴, 푸터, SEO)
src/icons.mjs        선 아이콘
src/fields.mjs       입력 컴포넌트 (금액 입력, 버튼 선택, 체크)
src/pages/calcs.mjs  계산기별 입력 항목과 설명 문구
src/pages/guides.mjs 법률·제도 안내 내용
src/js/lib.js        계산 엔진 (순수 함수, 세율표는 모두 여기)
src/js/ui.js         공통 화면 기능
src/js/pages.js      계산기별 결과 표시
src/css/app.css      스타일
build.mjs            dist/ 생성
```

## 배포

하위 도메인 **`jipjeongsan.toolboxnotes.com`** (Cloudflare Pages 별도 프로젝트, 빌드 명령 `npm run build`, 출력 폴더 `dist`, CNAME은 DNS 전용, 통계는 환경 변수 `CF_BEACON_TOKEN`). 자세한 순서는 `docs/DEVELOPMENT.md` §9, 남은 작업 전체는 §12.

## 정기적으로 확인할 규정 (기준일 2026-11-17)

| 규정 | 위치 | 확인 시기 |
|---|---|---|
| 국민주택채권 할인율 (기본 14.3%, 매일 변동) | `calcs.mjs`의 `disc` 기본값 | 매월 |
| 한국은행 기준금리 (현재 3.00%) | `calcs.mjs`의 `base` 기본값 | 금통위마다 (다음 2026-11-26) |
| 지방 주담대 스트레스 금리 0.75% (2026-12-31까지) | `lib.js` `REGIONS` | 2027년 초 |
| 토지거래허가구역 (2026-12-31까지) | `guides.mjs` | 2027년 초 |
| 1세대 1주택 재산세 공정시장가액비율 (2026년분) | `lib.js` `propertyTax` | 매년 5~6월 |
| 2026년 세제개편안 (종부세 공제액·비율) | `lib.js` `comprehensiveTax`, `guides.mjs` | 국회 통과 시 |
| 2026년 세제개편안 (양도세 장기보유특별공제) | `guides.mjs` `capital-gains-tax`, `holding-tax` | 국회 통과 시 |
| 2026년 지방세제 개편안 (생애최초 감면 확대) | `lib.js` `acquisitionTax` | 국회 통과 시 |

## 계산 결과에 대해

집정산의 계산 결과는 공개된 법령·고시와 위 기준일을 바탕으로 한 **참고용 추정치**입니다. 실제 세액·대출 한도는 개인 상황, 금융기관 심사, 법령 개정에 따라 달라질 수 있으니 신고·계약 전에는 관할 세무서, 세무사, 금융기관에 확인하세요. 계산이 틀렸거나 규정이 바뀐 것을 발견하면 GitHub 이슈나 toolbox@toolboxnotes.com 으로 알려 주세요.

## 라이선스

[MIT License](LICENSE) © 2026 Toolbox Notes — 코드와 계산 엔진을 자유롭게 쓰고 고치고 배포할 수 있습니다. 다시 배포할 때는 저작권 표시와 라이선스 문구를 함께 넣어 주세요.

- 웹사이트: https://jipjeongsan.toolboxnotes.com/
- 블로그: https://toolboxnotes.com/
