# argon — ZTNA & XDR 보안 Agent

## 목적

직원이 자기 로그인 상태, 업무 앱 접근 판정, 접속 기록과 보안 경보를 확인하는 로컬 보안 앱입니다. 화면은 PC의 브라우저로 보고, 서버는 같은 PC에서만 접속을 받습니다(`127.0.0.1`).

화면에 보이는 앱 이름은 시작 틀의 기본값인 "케셰브"입니다.

## 기능

| 화면 | 기능 |
|---|---|
| 보호 현황 | 로그인 사용자·기기·세션, 알림과 빈 상태·오류, 도움정보, 계정·AI 연결, 설치 패키지 취약점 조회 |
| 업무 앱 | 접근 요청 결과(`allow` / `deny` / `challenge` / 확인 불가) |
| 보안 기록 | 접속 기록·XDR 경보 목록·필터·상세, 근거에 연결한 AI 설명, 조치 요청 상태 |

실제 회사 시스템·AI·조치 집행 연결은 확인하지 않았습니다. 확인한 범위는 [학생 실행 설명서](on-client/docs/STUDENT_RUNBOOK.md)에 구분해 적었습니다.

## 구성

| 경로 | 내용 | 작성 |
|---|---|---|
| `on-client/src/` | 로컬 앱 서버와 연결 코드 | 제공(시작 틀) |
| `on-client/public/` | 브라우저 공통 화면 | 제공(시작 틀) |
| `on-client/tools/` | 실행·패키징 도구 | 제공(시작 틀) |
| `on-client/student/extension.mjs` | 학생 화면 함수 8개 | 학생 |
| `on-client/student/engine-adapter.mjs` | 서버·에이전트 연결 어댑터 | 제공(수정하지 않음) |
| `on-client/docs/STUDENT_RUNBOOK.md` | 학생 실행 설명서와 시스템 구성도 | 학생 |
| `README.md` | 이 문서 | 학생 |

`on-client/README.md`와 `on-client/docs/`의 나머지 문서는 시작 틀이 제공한 것입니다.

## 지원 환경과 버전

| 항목 | 값 |
|---|---|
| 시작 틀 | `alekov-client-starter` 0.2.22 |
| Node.js | 기준 24.19.0 (`on-client/package.json`의 `engines`). 실행 도구 `start-alekov.ps1`은 22~24만 허용 |
| 외부 npm 의존성 | 없음 (`npm install` 불필요) |
| 확인한 운영체제 | Windows 10 (19045) |
| 확인하지 않은 환경 | macOS, Linux, Windows 11, 모바일 브라우저 |

## 빠른 실행

Node.js 24.19.0([설치 파일](https://nodejs.org/dist/v24.19.0/node-v24.19.0-x64.msi))과 [Git](https://git-scm.com/download/win)을 설치하고 PowerShell 창을 새로 연 뒤 차례로 입력합니다. 처음이라면 [처음 실행하기](on-client/docs/STUDENT_RUNBOOK.md#0-처음-실행하기-windows)를 따라 하세요.

```powershell
git clone https://github.com/stulss/argon.git
```

```powershell
cd argon\on-client
```

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1
```

브라우저에서 `http://127.0.0.1:5189/`를 엽니다. 끄기·다시 켜기·오류 확인은 [학생 실행 설명서](on-client/docs/STUDENT_RUNBOOK.md)를 봅니다.

## 재현 기록과 데이터 보존

새 폴더에서 실행한 결과, 데이터 보존·백업·복원 방법과 제한, 버전 기록은 [재현 기록](on-client/docs/STUDENT_REPRODUCTION.md)에 적었습니다.

## 시연

제공 기능과 학생 기능의 구분, 시연 순서, 한계, 확인한 근거는 [시연과 정리](on-client/docs/STUDENT_DEMO.md)에 적었습니다.
