# 모바일 로그인 UI 조사·검증

사용자 요청: “모바일도 확인해봐. 모바일 ui는 보통 어떻게 하는지 잘 조사해서”. 실제 Google 인증은 팀원이 연결하며, Google 버튼 하나의 UI만 다룹니다.

## 조사와 적용 판단

- [Google Identity 브랜딩 가이드](https://developers.google.com/identity/branding-guidelines): 익숙한 `Continue with Google` 문구, 공식 컬러 G, 흰 배경·회색 테두리, Google Sans Medium을 참고했습니다. 직접 그린 기존 단색 구획 G 대신 현재 공식 그라데이션 로고를 그대로 사용합니다. 버튼은 56px 높이로 확보하고 G는 20×20으로 왜곡 없이 표시합니다. SDK·OAuth 연결은 추가하지 않았습니다.
- [Google Android 터치 영역 권고](https://support.google.com/accessibility/android/answer/7101858?hl=en): 네이티브 권고인 48dp를 참고하여 이 웹 UI의 링크·버튼에 최소 48 CSS px 높이를 설계 목표로 적용했습니다. dp와 CSS px의 기기별 물리 크기가 동일하다고 판정한 것은 아닙니다.
- [W3C Reflow 설명](https://www.w3.org/WAI/WCAG22/Understanding/reflow): 320 CSS px에서도 가로 스크롤 없이 한 열로 읽을 수 있도록 확인했습니다. 큰 글자에서는 제목이 카드 밖으로 잘리지 않도록 줄바꿈합니다. 전체 WCAG 적합성 인증은 아닙니다.
- [Spotify 공개 로그인](https://accounts.spotify.com/en/login): 간단한 제목, 명시적인 로그인 수단, 가입 안내의 구분을 참고했습니다. 이 앱에는 팀 결정에 따라 Google 하나만 둡니다. Spotify 화면을 복제하거나 다른 로그인 수단을 추가하지 않았습니다. Notion은 로그인 화면 조사 시 기존 로그인 세션으로 이동해 참고 대상에서 제외했습니다.

사진은 장식이므로 작은 화면에서는 화면 높이에 따라 120~190px로 줄이고, 높이 500px 이하의 휴대폰 가로 모드에서는 숨겼습니다. 로그인 화면의 기존 전역 `main` 최소 높이를 해제해 불필요한 빈 카드 공간을 없앴습니다. 노치/홈 표시줄 여백을 위한 safe-area 여백은 유지합니다.

## 재현 → 수정 → 확인

| 뷰포트 | 수정 전 Google 버튼 아래 끝 | 수정 후 | 결과 |
|---|---:|---:|---|
| 320×568 | 559px | 456px | 버튼이 첫 화면 안에서 여유 있게 보임 |
| 360×640 | 559px | 473px | 로그인·둘러보기 모두 첫 화면에 표시 |
| 390×664 | 559px | 479px | 로그인·둘러보기 모두 첫 화면에 표시 |
| 430×932 | 559px | 510px | 사진 크기 상한과 여백 확인 |
| 844×390 가로 | 479px (화면 아래) | 287px | 장식 사진을 숨겨 버튼을 첫 화면으로 이동 |

각 크기에서 문서 폭=뷰포트 폭, Google 버튼 높이 56px, 둘러보기 50px, 로고/홈 링크 48px를 브라우저에서 측정했습니다. 320×568에서는 부가 안내·둘러보기까지 보려면 세로 스크롤이 필요하며, 스크롤 자체를 막지 않았습니다. 버튼이 가로 모드 첫 화면 아래로 내려가는 조건을 수정 전 스크립트로 실패시킨 후 같은 조건이 통과함을 확인했습니다.

- 390px에서 실제 CDP 터치 입력으로 Google 버튼을 눌러 미연결 안내가 표시됨을 확인했습니다. 실제 OAuth 성공으로 간주하지 않습니다.
- 320px에서 글자 크기를 각각의 원래 계산값의 2배로 조정하는 스트레스 검사를 했습니다. 원래 값들을 먼저 수집한 뒤 적용하여 부모/자식 중복 배율을 피했습니다. 문서 폭 320px와 제목 client/scroll 폭 242px가 같았고, 캡처에서 줄바꿈을 확인했습니다. OS 글자 설정·실기기 브라우저 확대 검증의 대체가 아닙니다.
- Today·Together·내 기록·Circle·Lounge·Studio Overview·Inbox·Challenges를 360×640에서 열어 가로 넘침과 오류 안내가 없는지 확인하고 캡처를 열어 봤습니다. Together의 지연 로딩 사진은 디코딩·그리기가 끝난 뒤 다시 캡처하여 정상 표시를 확인했습니다. 해당 화면들의 모든 동작을 이번에 다시 수행한 것은 아닙니다.
- 데스크톱 로그인 화면도 캡처로 회귀 확인했습니다. 59개 테스트 통과(건너뜀 없음), 린트 오류 0개/기존 참고용 JS 경고 3개, 최종 TypeScript 포함 프로덕션 빌드 성공(13개 라우트). 저장 기능은 변경하지 않아 HTTP smoke는 이번에 재실행하지 않았습니다.

## 리소스와 확인 한계

- 공식 G 원본: https://developers.google.com/static/identity/images/g-logo.png → `public/assets/google-g.png`. 원본 바이트를 보존했습니다.
- Google Sans Medium: Google Fonts의 Latin WOFF2를 로컬 저장하여 외부 폰트 요청을 추가하지 않았습니다. 버튼의 영어·말줄임표에 필요한 문자 범위를 포함하며 전체 문자 TTF 대신 압축된 배포 파일을 사용합니다. `src/styles/fonts/google-sans-medium-latin.woff2`, 라이선스 `GoogleSans-OFL.txt` (SIL OFL 1.1).
- [최종 모바일](screenshots/google-login-mobile.png), [가로 모드](screenshots/google-login-landscape.png).
- Windows Chromium 에뮬레이션 검증입니다. 실제 iOS Safari·Android 기기, OS 키보드/카메라·사진 선택창, 실제 Google 인증은 확인하지 않았습니다.
