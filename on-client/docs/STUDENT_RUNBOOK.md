# argon 학생 실행 설명서

작성 기준일: 2026-12-30. 비밀번호·토큰·API 키는 이 문서에 적지 않습니다.

## 1. 필요한 프로그램

| 프로그램 | 용도 | 확인한 버전 |
|---|---|---|
| Windows PowerShell | 실행 명령 입력 | Windows 10 (19045) |
| Node.js | 앱 서버 실행 | 24.19.0 (실행 도구), 26.15.1 (`node` 직접 실행과 문법 검사만) |
| Git | 저장소 받기 | 버전 기록 안 함 |
| 브라우저 | 화면 보기 | Chromium 계열 |

- 수업 기준 버전은 Node.js 24.19.0입니다.
- `tools/start-alekov.ps1`은 Node.js 22~24가 아니면 실행하지 않습니다.
- 외부 npm 의존성이 없어 `npm install`은 필요하지 않습니다.

## 2. 받기와 폴더 구조

```powershell
git clone https://github.com/stulss/argon.git
```

```text
argon/
├─ README.md
└─ on-client/                  ← 모든 실행 명령은 이 폴더에서
   ├─ package.json
   ├─ .env.example             ← 비밀 없는 설정 예시
   ├─ src/server.mjs           ← 로컬 앱 서버
   ├─ public/                  ← 브라우저 화면(제공)
   ├─ student/extension.mjs    ← 학생 화면 함수
   ├─ student/engine-adapter.mjs
   ├─ tools/start-alekov.ps1   ← 실행 도구
   └─ docs/
```

## 3. 실행

`argon` 폴더에서 PowerShell을 엽니다. (탐색기에서 폴더를 연 뒤 주소 표시줄에 `powershell` 입력)

```powershell
cd on-client
```

```powershell
node --version
```

`v22`~`v24`인지 확인합니다. 수업 기준은 `v24.19.0`입니다.

### 방법 A: 실행 도구 (계정·AI 연결 화면까지 사용)

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1
```

- **정상 시작 신호:** `케셰브가 켜졌습니다. 브라우저에서 http://127.0.0.1:5189/ 을 여세요.`
- 처음 실행하면 계정 연결용 개인 설정을 Windows 사용자 폴더(저장소 밖)에 만듭니다.
- 이 신호는 서버가 응답했다는 뜻이며, AI 연결 성공을 뜻하지 않습니다.

### 방법 B: 예제 자료로 화면 보기

```powershell
npm.cmd run demo
```

- **정상 시작 신호:** `케셰브 예제: http://127.0.0.1:5189`
- 화면의 값은 예제이며 실제 연결 결과가 아닙니다.

`npm`(`npm.ps1`)은 Windows PowerShell의 실행 정책에 따라 차단될 수 있어 `npm.cmd`로 적었습니다.

`npm start`는 실행 도구 없이 서버만 켭니다. 신호는 `케셰브 연결 확인: http://127.0.0.1:5189`이고, 계정 연결 기능은 꺼집니다(`NATIVE_HOST_DISABLED`).

### 브라우저

`http://127.0.0.1:5189/`를 엽니다. 왼쪽 메뉴는 「보호 현황」「업무 앱」「보안 기록」이며, 메뉴 사이는 방향키로 이동합니다.

### 문법 검사

```powershell
npm.cmd run check
```

오류 없이 끝나면 통과입니다. `student/extension.mjs`의 문법만 확인하며 동작은 확인하지 않습니다.

## 4. 종료와 재실행

1. 실행 중인 PowerShell 창에서 `Ctrl+C`를 누릅니다.
2. 같은 창에서 3번의 실행 명령을 다시 입력합니다.
3. 브라우저를 새로고침합니다.

다른 프로그램이 5189 포트를 쓰면 실행 도구에 `-Port`를 지정하고, 주소의 포트도 바꿉니다.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1 -Port 5190
```

## 5. 시스템 구성도

```mermaid
flowchart LR
  B["브라우저<br/>public/app.js + student/extension.mjs"]
  S["로컬 앱 서버<br/>src/server.mjs (127.0.0.1:5189)"]
  E["엔진<br/>src/engine.mjs + student/engine-adapter.mjs"]
  X["접근 제어·XDR 시스템<br/>(실제 연결 미확인)"]
  AI["AI 게이트웨이<br/>(실제 호출 성공 미확인)"]
  O["OSV 취약점 DB<br/>api.osv.dev (조회 대상 미설정)"]

  B -->|"같은 PC의 HTTP"| S
  S --> E
  E -.->|"src/engine/sdp-host.mjs<br/>SDP 설정이 있을 때만"| X
  S -.->|"src/ai/ · src/connection/<br/>계정·앱 승인 후"| AI
  S -.->|"src/vulnerabilities/<br/>승인된 공개 패키지만"| O
```

같은 내용을 글로 적으면 다음과 같습니다.

| 출발 → 도착 | 주고받는 것 | 코드 | 상태 |
|---|---|---|---|
| 브라우저 → 로컬 앱 서버 | 화면 파일, `/api/*` 요청 | `public/app.js`, `src/server.mjs` | 확인 |
| 서버 → 엔진 | 사용자·기기·세션, 판정, 기록 | `src/engine.mjs`, `student/engine-adapter.mjs` | 예제 모드 확인. 기본 실행은 미연결(`ENGINE_NOT_CONNECTED`) |
| 엔진 → 접근 제어·XDR 시스템 | 본인 범위의 조회·판정 | `src/engine/sdp-host.mjs` | 회사 서버 연결 미확인 |
| 서버 → AI 게이트웨이 | 연결 점검, 사건 ID로 설명 요청 | `src/ai/`, `src/connection/` | 계정 연결까지 확인. 앱 AI 권한은 준비 전 |
| 서버 → OSV | 패키지 이름·정확한 버전 | `src/vulnerabilities/` | 조회 대상 미설정(`not_configured`) |

학생 화면 함수는 서버가 넘긴 값을 그리기만 합니다. 직접 요청을 보내지 않습니다.

## 6. 학생 구현 함수와 제공 코드 경계

학생이 작성한 코드는 `student/extension.mjs`입니다. `src/`, `public/`, `tools/`, `student/engine-adapter.mjs`는 제공 코드이며 수정하지 않았습니다.

| 단계 | 함수 | 하는 일 |
|---|---|---|
| 13 | `renderIdentity` | 로그인 사용자·기기·세션 표시 |
| 14 | `renderDecision` | 업무 앱 접근 판정 표시 |
| 15, 16 | `renderEvents` | 접속 기록·XDR 경보 목록·필터·상세, 미지원 조치 표시 |
| 16 | `renderStatus` | 기기·세션·알림, 빈 상태·오류, 도움정보 복사 |
| 17 | `renderAiConnection` | AI 연결 점검 상태와 오류 원인 표시 |
| 18 | `renderExplanation` | 근거·규칙·확인 불가 상태에 연결한 AI 설명 |
| 19 | `renderAction` | 조치 요청 상태와 실제 효과 구분 |
| 20 | `renderVulnerabilities` | 패키지 버전·취약점·조회 실패 구분 |

## 7. 확인한 기능

"화면"은 실제 브라우저에서 본 것, "모의"는 가짜 입력으로 함수만 점검한 것입니다. 모의 점검 도구는 저장소에 포함하지 않았습니다.

| 기능 | 화면 | 모의 | 미확인 |
|---|---|---|---|
| 로그인·기기·세션 | 연결 끊김, 새로고침, 서버 중지, 시연용 릴레이 자료 | 통과 | 회사 계정의 실제 값 |
| 접근 판정 | `allow`·`deny`·`challenge`, 요청 실패 | 통과 | 회사 정책의 실제 판정 |
| 기록·경보 | 예제 1건 필터·상세, 시연용 릴레이 5건 목록 | 통과 | 회사 기록, 빈 목록 화면, 여러 건의 필터 조작 |
| 알림·도움정보 | 복사, 서버 중지와 다시 불러오기 | 통과 | 시간 초과 화면 |
| AI 연결 점검 | 점검 전, `ON_AI_LOGIN_REQUIRED`, `ON_AI_PROVISIONING_PENDING` | 성공·오류 구분 통과 | 점검 성공 화면 |
| AI 설명 | 선택 전, 실패 표시, 다시 불러오기 | 근거 대조 통과 | 성공한 설명 |
| 조치 상태 | `idle`, 조치 준비 버튼 없음 | 상태별 표시 통과 | 준비·전송·결과 상태 화면, 실제 집행 |
| 취약점 조회 | 조회 전, `not_configured`, `NETWORK_ERROR` | 행·취약점 표시 통과 | 패키지 행, lock 버전 대조, 조회 중 취소 |

"시연용 릴레이"는 수업에서 제공한 도구를 이 PC 안에서 실행한 것입니다. 회사 서버 연결이 아니며 저장소에 포함하지 않았습니다.

## 8. 오류가 났을 때 확인 순서

### 실행할 때

| 증상 | 확인 | 조치 |
|---|---|---|
| `Node.js 가 없습니다` 또는 `앱은 Node.js 22~24 에서 실행합니다` | `node --version` | 24.19.0을 설치하고 새 PowerShell 창에서 실행 |
| `포트 5189 를 다른 프로그램이 쓰고 있습니다` | 앱을 이미 켜 두었는지 확인 | 기존 창에서 `Ctrl+C`, 또는 `-Port 5190` |
| `앱 폴더가 아닙니다` | 현재 폴더 | `on-client` 폴더에서 실행 |
| `이 시스템에서 스크립트를 실행할 수 없으므로` (`npm.ps1`) | `npm`으로 입력했는지 | `npm.cmd`로 실행. 실행 정책은 바꾸지 않음 |
| `INVALID_PORT` | 환경 변수 `ON_PORT` | 1024~65535 사이 값 사용 |
| `INVALID_PUBLIC_PACKAGE_LIST` | 환경 변수 `ON_APPROVED_PUBLIC_PACKAGES` | JSON 배열 형식 확인 |
| 브라우저에서 연결할 수 없음 | 실행 창이 열려 있는지, 주소의 포트 | 서버를 다시 켜고 새로고침 |

### 화면에서

| 표시 | 뜻 | 확인 순서 |
|---|---|---|
| `ENGINE_NOT_CONNECTED` | 회사 시스템에 연결하지 않은 기본 실행 | 정상 상태. 화면 확인은 예제 모드 사용 |
| `NATIVE_HOST_DISABLED` | 계정 연결 설정 없이 실행 | `npm start`·예제 모드가 아닌 실행 도구로 다시 켜기 |
| `ON_AI_LOGIN_REQUIRED` | 포털 계정 미연결 | 「계정 연결 시작」→「계정 확인 페이지 열기」→「로그인 확인 완료」 |
| `ON_AI_PROVISIONING_PENDING` | 앱 AI 권한 준비 전 | 「AI 연결 시작」→ 승인 →「승인했으며 연결 확인」. 계속되면 담당자 확인 |
| `NETWORK_ERROR` | 화면이 로컬 서버에 닿지 않음 | 실행 창 확인 → 서버 재실행 →「다시 불러오기」 |
| `not_configured` / `not_checked` | 조회 대상 미설정 / 미조회 | 운영자 설정 사항. 취약점이 없다는 뜻이 아님 |
| 조치 결과 `unknown` | 결과 불명 | 「원천 결과만 재조회」. 성공이나 효과 없음으로 판단하지 않음 |

자동 재시도는 하지 않습니다. 원인을 확인한 뒤 버튼을 직접 누릅니다. 그 밖의 코드는 [CONNECTION_TROUBLESHOOT.md](CONNECTION_TROUBLESHOOT.md)를 봅니다.

## 9. 미확인·미지원

- 회사 접근 제어·XDR 서버와의 실제 연결
- AI 연결 점검 성공과 실제 AI 사건 설명
- 보안 조치 실제 집행과 결과 재조회(집행 시스템 미연결)
- 승인된 공개 패키지의 OSV 조회 결과
- Windows 10 이외의 환경
- 도움정보의 `version` 값은 `0.1.0`으로 나오며 시작 틀 버전(0.2.22)과 다릅니다. 제공 서버의 값이라 바꾸지 않았습니다.
