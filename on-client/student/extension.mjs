// 이 파일은 학생이 같은 프로젝트에서 이어서 구현합니다.
// 제공 UI를 받은 것만으로 단계 완료를 인정하지 않습니다.
const MODE_NOTES = { demo: '예제 자료', disconnected: '연결 없음', unknown: '확인 불가' };
const CONNECTION_CODES = ['NETWORK_ERROR', 'TIMEOUT', 'ENGINE_NOT_CONNECTED'];

const DEVICE_STATUS = { compliant: '보안 기준 충족', noncompliant: '보안 기준 미충족', unknown: '확인 불가' };
const SESSION_STATUS = { active: '활성', expired: '만료', revoked: '철회됨', unknown: '확인 불가' };

// 한국어 문구와 원래 API 값을 함께 보여 준다. 목록에 없는 값은 확인 불가다.
function statusLine(title, labels, status) {
  const known = Object.hasOwn(labels, status);
  const value = known ? status : 'unknown';
  const warn = !['compliant', 'active', 'allowed'].includes(value);
  return textElement('p', `${title}: ${labels[value]} (${value})`, warn ? 'state state-error' : undefined);
}

function deviceBlock(heading, device) {
  const block = document.createElement('div');
  block.append(
    textElement('p', `${heading}: ${device.label}`),
    textElement('p', `기기 ID: ${device.id}`),
    statusLine('기기 보안 상태', DEVICE_STATUS, device.status),
  );
  return block;
}

function sessionBlock(heading, session) {
  const block = document.createElement('div');
  block.append(
    textElement('p', `${heading} ID: ${session.id}`),
    statusLine('세션 상태', SESSION_STATUS, session.status),
  );
  return block;
}

function listBlock(items, emptyText, describe) {
  if (items.length === 0) return textElement('p', emptyText);
  const list = document.createElement('ul');
  for (const item of items) {
    const row = document.createElement('li');
    row.append(describe(item));
    list.append(row);
  }
  return list;
}

function textElement(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

// 자원 하나(me·devices·sessions)의 구역. 호출할 때마다 새로 만들며 이전 값을 보관하지 않는다.
function resourceSection(title, resource, renderData) {
  const section = document.createElement('section');
  section.append(textElement('h3', title));
  if (Object.hasOwn(MODE_NOTES, resource?.mode)) section.append(textElement('p', MODE_NOTES[resource.mode], 'muted'));

  if (resource?.status === 'loading') {
    section.append(textElement('p', '불러오는 중', 'state state-loading'));
  } else if (resource?.status === 'ok') {
    section.append(renderData(resource.data));
  } else if (resource?.status === 'error') {
    const prefix = CONNECTION_CODES.includes(resource.error?.code) ? '연결 실패' : '확인 불가';
    const message = resource.error?.message || '서버가 오류 내용을 제공하지 않았습니다.';
    section.append(textElement('p', `${prefix}: ${message}`, 'state state-error'));
  } else {
    section.append(textElement('p', '확인 불가', 'state state-error'));
  }
  return section;
}

const DECISION_TEXT = {
  allow: ['접근 허용', '정책상 접근이 허용됐다는 판정입니다. 실제 앱 접속 성공을 뜻하지 않습니다.'],
  deny: ['접근 거부', '서버가 이 앱에 대한 접근을 거부했습니다.'],
  challenge: ['추가 인증 또는 확인 필요', '이 앱은 추가 인증이나 확인 절차를 대신 수행하지 않습니다.'],
  unknown: ['판정 확인 불가', '판정을 확인할 수 없으므로 접근이 허용된 것으로 보지 마세요.'],
};

const KIND_TEXT = { access: '접속 기록', xdr: 'XDR 경보' };
const ACCESS_STATUS = { allowed: '허용됨', denied: '거부됨', unknown: '확인 불가' };

const appText = (appId) => appId || '앱 확인 불가';

// 접근 가능한 이름이 정해진 선택 상자. 전체는 all, 나머지는 받은 원래 값이다.
function filterSelect(name, values, describe) {
  const label = document.createElement('label');
  const select = document.createElement('select');
  select.setAttribute('aria-label', name);
  for (const value of ['all', ...new Set(values)]) {
    const option = textElement('option', value === 'all' ? '전체' : describe(value));
    option.value = value;
    select.append(option);
  }
  select.value = 'all';
  label.append(textElement('span', `${name} `), select);
  return { label, select };
}

function textRows(title, rows) {
  const block = document.createElement('div');
  block.append(textElement('h4', title), listBlock(rows, `${title} 없음`, (row) => textElement('p', `${row.id}: ${row.text}`)));
  return block;
}

// 선택한 기록 하나의 상세. 실행 버튼은 만들지 않는다. 연결되지 않은 조치는 비활성 안내만 한다.
function eventDetail(event) {
  const detail = document.createElement('div');
  detail.setAttribute('data-student-event-detail', event.id);
  detail.append(
    textElement('p', `상세 사건 ID: ${event.id}`),
    textElement('p', `상세 앱 ID: ${appText(event.appId)}`),
    textRows('근거 (evidence)', event.evidence),
    textRows('규칙 (rules)', event.rules),
    statusLine('접속 상태', ACCESS_STATUS, event.state.access),
    statusLine('세션 상태', SESSION_STATUS, event.state.session),
    statusLine('기기 보안 상태', DEVICE_STATUS, event.state.device),
  );
  for (const action of event.supportedActions || []) {
    const button = textElement('button', `${action} 미지원`, 'btn');
    button.type = 'button';
    button.disabled = true;
    detail.append(button, textElement('p', '조치 실행 연결은 준비 중입니다. 아직 지원하지 않는 조치이며 요청을 보내지 않습니다.'));
  }
  return detail;
}

function eventList(events) {
  // 받은 배열은 그대로 두고 복사본을 최신순으로 정렬한다.
  const sorted = [...events].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const kind = filterSelect('기록 종류', sorted.map((e) => e.kind), (v) => `${KIND_TEXT[v] || '확인 불가'} (${v})`);
  const app = filterSelect('업무 앱', sorted.map((e) => e.appId).filter(Boolean), (v) => v);
  const access = filterSelect('접속 상태', sorted.map((e) => e.state.access), (v) => `${ACCESS_STATUS[v] || '확인 불가'} (${v})`);
  const count = textElement('p', '');
  const list = document.createElement('ul');
  // 선택은 이 화면 안에만 둔다. 새 자료나 필터 변경으로 다시 그리면 초기화된다.
  let selected = null;

  function draw() {
    selected = null;
    const shown = sorted.filter((e) => (kind.select.value === 'all' || e.kind === kind.select.value)
      && (app.select.value === 'all' || e.appId === app.select.value)
      && (access.select.value === 'all' || e.state.access === access.select.value));
    count.textContent = shown.length === 0
      ? `필터 조건에 맞는 기록이 없습니다. (표시 0건 / 받은 기록 ${sorted.length}건)`
      : `표시 ${shown.length}건 / 받은 기록 ${sorted.length}건`;
    list.replaceChildren(...shown.map((event) => {
      const row = document.createElement('li');
      row.setAttribute('data-student-event-id', event.id);
      row.append(
        textElement('p', `사건 ID: ${event.id}`),
        textElement('p', `시각: ${event.at}`),
        textElement('p', `종류: ${KIND_TEXT[event.kind] || '확인 불가'} (${event.kind})`),
        textElement('p', `앱: ${appText(event.appId)}`),
        textElement('p', `요약: ${event.summary}`),
      );
      const button = textElement('button', `${event.id} 상세`, 'btn');
      button.type = 'button';
      button.addEventListener('click', () => {
        selected?.remove();
        selected = eventDetail(event);
        row.append(selected);
      });
      row.append(button);
      return row;
    }));
  }

  for (const { select } of [kind, app, access]) select.addEventListener('change', draw);
  draw();
  const root = document.createElement('div');
  root.append(kind.label, app.label, access.label, count, list);
  return root;
}

const RETRY_TOP = '다시 시도는 위쪽 「다시 불러오기」 버튼을 직접 누르세요.';
const RETRY_HELP = '다시 시도는 「도움정보 불러오기」 버튼을 직접 누르세요.';

// 상태 화면의 한 구역. 불러오는 중·빈 목록·실패를 서로 다른 문장으로 보여 주며 스스로 다시 요청하지 않는다.
function statusSection(title, resource, retry, renderData) {
  const section = document.createElement('section');
  const add = (text, className) => section.append(textElement('p', text, className));
  section.append(textElement('h3', title));
  if (Object.hasOwn(MODE_NOTES, resource?.mode)) add(MODE_NOTES[resource.mode], 'muted');

  if (resource?.status === 'loading') {
    add('불러오는 중', 'state state-loading');
  } else if (resource?.status === 'idle') {
    add('아직 불러오지 않았습니다. 「도움정보 불러오기」 버튼을 누르세요.');
  } else if (resource?.status === 'ok') {
    section.append(renderData(resource.data));
  } else {
    const timeout = resource?.error?.code === 'TIMEOUT' ? ' (시간 초과)' : '';
    const message = resource?.error?.message || '서버가 오류 내용을 제공하지 않았습니다.';
    add(`${title}: 불러오지 못했습니다${timeout}: ${message}`, 'state state-error');
    add(retry);
  }
  return section;
}

function notificationSection(notifications, loading) {
  const section = document.createElement('section');
  section.append(textElement('h3', '알림'));
  if (loading) section.append(textElement('p', '불러오는 중이라 알림을 아직 모두 확인하지 못했습니다.'));
  else if (!Array.isArray(notifications)) section.append(textElement('p', '알림 확인 불가', 'state state-error'));
  else if (notifications.length === 0) section.append(textElement('p', '주의할 알림이 없습니다'));
  if (Array.isArray(notifications) && notifications.length > 0) {
    section.append(listBlock(notifications, '', (item) => {
      const block = document.createElement('div');
      block.append(
        textElement('p', `자료(resource): ${item.resource || '확인 불가'}`),
        textElement('p', `코드(code): ${item.code || '확인 불가'}`),
        textElement('p', `내용: ${item.message || '확인 불가'}`),
      );
      return block;
    }));
  }
  return section;
}

const SECRET_PATTERN = /Bearer\s+\S+|sk-[A-Za-z0-9_-]{8,}|PRIVATE KEY|(?:api[_ -]?key|authorization|password|token|비밀번호|토큰)\s*[:=]/i;

// 지정한 6개 항목만 꺼낸다. 비밀처럼 보이는 값은 쓰지 않는다.
function diagnosticsLines(data) {
  const safe = (value) => (typeof value === 'string' && value && !SECRET_PATTERN.test(value) ? value : '확인 불가');
  return [
    `requestId: ${safe(data?.requestId)}`,
    `component: ${safe(data?.component)}`,
    `version: ${safe(data?.version)}`,
    `checkedAt: ${safe(data?.checkedAt)}`,
    `engine.mode: ${safe(data?.engine?.mode)}`,
    `engine.code: ${safe(data?.engine?.code)}`,
  ];
}

function diagnosticsSection(diagnostics) {
  let lines = null;
  const section = statusSection('진단 정보', diagnostics, RETRY_HELP, (data) => {
    lines = diagnosticsLines(data);
    const block = document.createElement('div');
    block.append(...lines.map((line) => textElement('p', line)));
    return block;
  });
  const result = textElement('p', '');
  result.setAttribute('role', 'status');
  const button = textElement('button', '도움정보 복사', 'btn');
  button.type = 'button';
  button.disabled = lines === null;
  // 사용자가 누를 때만 복사한다.
  button.addEventListener('click', async () => {
    if (!lines) return;
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      result.textContent = '도움정보를 클립보드에 복사했습니다.';
    } catch {
      result.textContent = '복사하지 못했습니다. 위 값을 선택해 Ctrl+C로 복사하세요.';
    }
  });
  section.append(textElement('p', '도움 요청에 붙여 넣기 위한 정보입니다. 버튼을 누를 때만 복사합니다.', 'muted'), button, result);
  return section;
}

// AI 오류 code 를 원인별 안내로 나눈다. 목록에 없는 code 는 확인 불가다.
const AI_CAUSES = [
  ['권한 준비 중·확인 불가', '담당자에게 계정 연결과 앱 권한 확인을 요청하세요. 학생 코드 문제로 단정할 수 없습니다.',
    ['ON_AI_PROVISIONING_PENDING', 'ON_AI_AUTHORIZATION_CHANGED', 'AI_REQUEST_UNVERIFIED']],
  ['인증 실패', '계정 연결을 다시 확인하고, 계속되면 담당자에게 확인하세요.',
    ['ON_AI_LOGIN_REQUIRED', 'ON_AI_LOGIN_EXPIRED', 'ON_AI_LOGIN_REJECTED', 'WB_CLCO_AUTH_REQUIRED']],
  ['접근 제한', '계정 연결을 다시 확인하고 담당자에게 이용 권한을 확인하세요.', ['WB_CLCO_ACCESS_BLOCKED', 'SUBJECT_SCOPE_UNVERIFIED']],
  ['사용량·이용 한도', '담당자에게 확인하세요.', ['WB_CLCO_COHORT_BUDGET_EXHAUSTED', 'WB_CLCO_LIMIT_REACHED']],
  ['이용 시간 아님', '이용 시간을 확인하세요.', ['WB_CLCO_SESSION_CLOSED']],
  ['요청 제한', '잠시 뒤 직접 다시 요청하세요.', ['WB_CLCO_RATE_LIMITED']],
  ['시간 초과', '잠시 뒤 직접 다시 요청하세요.',
    ['WB_CLCO_TIMEOUT', 'REQUEST_TIMEOUT', 'ENGINE_TIMEOUT', 'TIMEOUT', 'ON_AI_LOGIN_TIMEOUT']],
  ['네트워크 연결 실패', '잠시 뒤 직접 다시 요청하세요.', ['NETWORK_ERROR', 'ON_AI_LOGIN_UNAVAILABLE']],
  ['취소됨', '이전 결과는 현재 결과가 아닙니다.', ['WB_CLCO_CANCELLED', 'CANCELLED', 'REQUEST_CANCELLED']],
  ['근거 부족·형식 불일치', '선택한 기록의 근거·규칙을 확인하세요.', ['ON_AI_INVALID_INPUT', 'ON_AI_INVALID_OUTPUT']],
  ['쓸 수 있는 모델 없음', '담당자에게 모델 허용 설정 확인을 요청하세요.', ['ON_AI_MODEL_LIST_EMPTY', 'MODEL_NOT_CONFIGURED']],
];

const AUDIENCE_TEXT = { test: '시험 연결 점검', verified: '앱 권한 확인 후 점검' };

// 안전한 code·message 만 글자로 보여 준다.
function aiErrorLines(error) {
  const safe = (value) => (typeof value === 'string' && value && !SECRET_PATTERN.test(value) ? value : '확인 불가');
  const [cause, guide] = AI_CAUSES.find(([, , codes]) => codes.includes(error?.code))
    || ['확인 불가', '담당자에게 연결 상태를 확인하세요.'];
  return [`원인: ${cause}`, `code: ${safe(error?.code)}`, `message: ${safe(error?.message)}`, `안내: ${guide}`];
}

// 설치 패키지 조회 상태. 조회 실패·미조회를 '취약점 없음'으로 바꾸지 않는다.
const SCAN_STATUS = {
  complete: '모두 조회', partial: '일부 조회 실패', not_checked: '아직 조회 안 함(승인된 공개 조회 대상 없음 등)',
  not_configured: '조회 준비 미완료(조회 대상 프로젝트 설정 필요)', unverifiable: 'lock 파일 확인 불가',
};
const PACKAGE_STATUS = { known_vulnerabilities: '알려진 항목 있음', none_found: '조회 범위에서 알려진 항목 없음', unverifiable: '조회 확인 불가' };

export function createStudentView() {
  return {
    renderIdentity({ me, devices, sessions }) {
      const root = document.createElement('div');
      root.append(
        resourceSection('현재 로그인', me, ({ user, device, session }) => {
          const current = document.createElement('div');
          current.append(
            textElement('p', `사용자: ${user.label}`),
            textElement('p', `사용자 ID: ${user.id}`),
            deviceBlock('현재 기기', device),
            sessionBlock('로그인 세션', session),
          );
          return current;
        }),
        resourceSection('내 기기 목록', devices, (items) =>
          listBlock(items, '표시할 기기가 없습니다.', (device) => deviceBlock('기기', device))),
        resourceSection('내 세션 목록', sessions, (items) =>
          listBlock(items, '표시할 세션이 없습니다.', (session) => sessionBlock('세션', session))),
      );
      return root;
    },
    renderDecision({ status, mode, data, error, appId }) {
      const root = document.createElement('div');
      const add = (text, className) => root.append(textElement('p', text, className));
      if (Object.hasOwn(MODE_NOTES, mode)) add(MODE_NOTES[mode], 'muted');

      if (status === 'idle') {
        add('접근 요청 전입니다. 업무 앱을 선택해 접근을 요청하세요.');
        return root;
      }
      if (appId) add(`앱 ID: ${appId}`);

      if (status === 'loading') {
        add('판정 확인 중', 'state state-loading');
      } else if (status === 'ok') {
        const value = Object.hasOwn(DECISION_TEXT, data?.decision) ? data.decision : 'unknown';
        const [label, note] = DECISION_TEXT[value];
        add(`판정: ${label} (${value})`, value === 'allow' ? undefined : 'state state-error');
        add(note);
        add(`판정 이유: ${data?.reason || '확인 불가'}`);
        add(`판정 시각: ${data?.checkedAt || '확인 불가'}`);
      } else if (status === 'error') {
        add(`요청 실패: ${error?.message || '서버가 오류 내용을 제공하지 않았습니다.'}`, 'state state-error');
        add('이 결과는 접근 거부 판정이 아닙니다. 판정 확인 불가 상태입니다.');
      } else {
        add('판정 확인 불가 (unknown)', 'state state-error');
      }
      return root;
    },
    renderEvents({ status, mode, data, error }) {
      const root = document.createElement('div');
      const add = (text, className) => root.append(textElement('p', text, className));
      if (Object.hasOwn(MODE_NOTES, mode)) add(MODE_NOTES[mode], 'muted');

      if (status === 'loading') {
        add('불러오는 중', 'state state-loading');
      } else if (status === 'error') {
        add(`기록을 불러오지 못했습니다: ${error?.message || '서버가 오류 내용을 제공하지 않았습니다.'}`, 'state state-error');
        if (!CONNECTION_CODES.includes(error?.code)) add('기록 확인 불가', 'state state-error');
      } else if (status !== 'ok' || !Array.isArray(data)) {
        add('기록 확인 불가', 'state state-error');
      } else if (data.length === 0) {
        add('표시할 기록이 없습니다');
      } else {
        root.append(eventList(data));
      }
      return root;
    },
    renderStatus({ devices, sessions, notifications, diagnostics, mode }) {
      const root = document.createElement('div');
      if (Object.hasOwn(MODE_NOTES, mode)) root.append(textElement('p', MODE_NOTES[mode], 'muted'));
      const sessionSection = statusSection('세션', sessions, RETRY_TOP, (items) =>
        listBlock(items, '현재 연결 없음', (session) => sessionBlock('세션', session)));
      sessionSection.append(textElement('p', '현재 검증된 연결 한 개만 조회합니다. 과거 세션 전체 목록이 아닙니다.', 'muted'));
      root.append(
        statusSection('기기', devices, RETRY_TOP, (items) =>
          listBlock(items, '등록된 기기가 없습니다', (device) => deviceBlock('기기', device))),
        sessionSection,
        notificationSection(notifications, devices?.status === 'loading' || sessions?.status === 'loading'),
        diagnosticsSection(diagnostics),
      );
      return root;
    },
    renderVulnerabilities({ status, mode, data, error }) {
      const root = document.createElement('div');
      const add = (text, className, parent = root) => parent.append(textElement('p', text, className));
      const safe = (value) => (value !== undefined && value !== null && value !== '' && !SECRET_PATTERN.test(String(value)) ? String(value) : '확인 불가');
      if (Object.hasOwn(MODE_NOTES, mode)) add(MODE_NOTES[mode], 'muted');

      // 조회 전·조회 중·실패에서는 표를 그리지 않는다. 이전 결과를 현재 결과로 남기지 않는다.
      if (status === 'idle') {
        add('조회 전(idle)');
        return root;
      }
      if (status === 'loading') {
        add('조회 중(loading)', 'state state-loading');
        return root;
      }
      if (status !== 'ok' || !data) {
        add(`조회 실패: ${safe(error?.message)}`, 'state state-error');
        if (error?.code) add(`code: ${safe(error.code)}`);
        add('조회 실패는 취약점이 없다는 뜻이 아닙니다. 「설치 패키지 조회」 버튼으로 직접 다시 조회하세요.');
        return root;
      }

      const label = Object.hasOwn(SCAN_STATUS, data.status) ? SCAN_STATUS[data.status] : '조회 상태 확인 불가';
      add(`전체 조회 상태: ${label} (${safe(data.status)})`, data.status === 'complete' ? 'state' : 'state state-warn');
      for (const [key, value] of [['code', data.code], ['lockfileVersion', data.lockfileVersion], ['lockfileHash', data.lockfileHash], ['checkedAt', data.checkedAt]]) {
        if (value !== undefined && value !== null) add(`${key}: ${safe(value)}`);
      }
      add('package-lock.json과 설치된 node_modules의 메타데이터를 대조한 결과입니다. 조회 결과가 없다는 것만으로 패키지나 앱 전체가 안전하다고 보장할 수 없습니다.', 'muted');

      const packages = Array.isArray(data.packages) ? data.packages : [];
      if (!packages.length) add('표시할 패키지 조회 결과가 없습니다. 취약점이 없다는 뜻이 아닙니다.');
      for (const item of packages) {
        const row = document.createElement('div');
        row.setAttribute('data-student-package-name', item.name);
        row.setAttribute('data-student-package-version', item.version);
        const vulnerabilities = Array.isArray(item.vulnerabilities) ? item.vulnerabilities : [];
        let state = Object.hasOwn(PACKAGE_STATUS, item.status) ? PACKAGE_STATUS[item.status] : '조회 상태 확인 불가';
        if (item.status === 'unverifiable' && vulnerabilities.length) state = '일부 확인·전체 조회 확인 불가';
        row.append(textElement('h4', `${safe(item.name)} ${safe(item.version)}`));
        add(`name: ${safe(item.name)}`, undefined, row);
        add(`version(설치된 정확한 버전): ${safe(item.version)}`, undefined, row);
        add(`status: ${state} (${safe(item.status)})`, item.status === 'none_found' ? 'state' : 'state state-warn', row);
        add(`source: ${safe(item.source)}`, undefined, row);
        add(`checkedAt: ${safe(item.checkedAt)}`, undefined, row);
        for (const found of vulnerabilities) add(`취약점 id: ${safe(found.id)} · modified(수정 시각): ${safe(found.modified)}`, undefined, row);
        root.append(row);
      }
      return root;
    },
    renderAiConnection({ status, mode, data, error, checkedAt }) {
      const root = document.createElement('div');
      const add = (text, className) => root.append(textElement('p', text, className));
      if (Object.hasOwn(MODE_NOTES, mode)) add(MODE_NOTES[mode], 'muted');

      if (status === 'idle') {
        add('AI 연결 점검 전');
      } else if (status === 'loading') {
        add('AI 연결 점검 중', 'state state-loading');
      } else if (status === 'ok' && Object.hasOwn(AUDIENCE_TEXT, data?.audienceAuthorization)) {
        add(`${AUDIENCE_TEXT[data.audienceAuthorization]} (${data.audienceAuthorization})`);
        add(`modelCount (모델 수): ${data.modelCount}`);
        add(`checkedAt (점검 시각): ${checkedAt || '확인 불가'}`);
        add('연결만 점검했습니다. 사건 설명은 아직 실행하지 않았습니다.');
      } else if (status === 'error') {
        add('AI 연결 점검 실패', 'state state-error');
        for (const line of aiErrorLines(error)) add(line);
      } else {
        add('AI 연결 확인 불가', 'state state-error');
      }
      add('자동으로 다시 점검하지 않습니다. 다시 점검하려면 「AI 연결 점검」 버튼을 직접 누르세요.', 'muted');
      return root;
    },
    renderExplanation({ event, explanation }) {
      const root = document.createElement('div');
      const add = (text, className) => root.append(textElement('p', text, className));
      const heading = (text) => root.append(textElement('h4', text));
      const status = explanation?.status;
      if (Object.hasOwn(MODE_NOTES, explanation?.mode)) add(MODE_NOTES[explanation.mode], 'muted');

      // 실패는 event 가 null 이어도 이유를 먼저 보여 준다.
      if (status === 'error') {
        add('AI 설명 실패', 'state state-error');
        for (const line of aiErrorLines(explanation.error)) add(line);
        add('기록은 그대로입니다.');
        return root;
      }
      if (!event) {
        add('보안 기록에서 기록을 먼저 고르세요.');
        return root;
      }
      if (status === 'idle') {
        add('AI 사건 설명 요청 전입니다.');
        return root;
      }
      if (status === 'loading') {
        add('AI 설명 요청 중', 'state state-loading');
        return root;
      }
      const data = explanation?.data;
      if (status !== 'ok' || !data?.summary) {
        add('AI 설명 확인 불가: 표시할 설명 자료가 없습니다.', 'state state-error');
        add('기록은 그대로입니다.');
        return root;
      }
      if (data.executed !== false || data.requiresHumanConfirmation !== true) {
        add('AI 설명을 사용할 수 없습니다. 조치를 이미 실행했다고 답했거나 사람 확인 조건이 없는 설명입니다.', 'state state-error');
        add('기록은 그대로입니다.');
        return root;
      }

      // 인용한 근거 ID 는 선택한 기록의 근거에 있어야 한다. 없는 ID 는 만들어 맞추지 않는다.
      const evidence = new Map((event.evidence ?? []).map((item) => [item.id, item.text]));
      const proposals = data.proposals ?? [];
      const cited = (ids) => Array.isArray(ids) && ids.length > 0 && ids.every((id) => evidence.has(id));
      if (!cited(data.evidenceIds) || !proposals.every((item) => cited(item.evidenceIds))) {
        add('AI 설명을 사용할 수 없습니다. 근거가 맞지 않습니다(선택한 기록에 없는 근거 ID이거나 근거가 없습니다).', 'state state-error');
        add('기록은 그대로입니다.');
        return root;
      }

      root.setAttribute('data-student-explanation-event', event.id);
      add(`사건 ID: ${event.id}`);
      heading('AI 설명(참고용)');
      add(data.summary);

      heading('근거');
      for (const id of data.evidenceIds) add(`${id} — ${evidence.get(id)}`);

      heading('규칙');
      if (event.rules?.length) for (const rule of event.rules) add(`${rule.id} — ${rule.text}`);
      else add('없음');

      heading('확인할 수 없는 상태');
      const unknown = [['access', '접속'], ['session', '세션'], ['device', '기기']]
        .filter(([key]) => event.state?.[key] === 'unknown');
      if (unknown.length) for (const [, label] of unknown) add(`${label}: 확인 불가(unknown)`, 'state state-warn');
      else add('없음');

      heading('AI 제안');
      if (!proposals.length) {
        add(event.supportedActions?.length
          ? 'AI가 제안한 조치가 없습니다.'
          : '연동 시스템이 지원하는 조치가 없어 제안이 없습니다(정상).');
      }
      for (const proposal of proposals) {
        add(`action: ${proposal.action}`);
        add(`이유: ${proposal.reason}`);
        add(`제안 근거 ID: ${proposal.evidenceIds.join(', ')}`);
        add('사람 확인이 필요하며 실행되지 않았습니다.');
      }
      return root;
    },
    renderAction({ status, event, actionId, target, receipt, observation, message, confirmationExpiresAt, error }) {
      const root = document.createElement('div');
      const add = (text, className) => root.append(textElement('p', text, className));
      const safe = (value) => (typeof value === 'string' && value && !SECRET_PATTERN.test(value) ? value : '확인 불가');
      const show = (label, value) => { if (value !== undefined && value !== null && value !== '') add(`${label}: ${safe(String(value))}`); };
      const unknownResult = () => {
        add('결과 불명(unknown)', 'state state-warn');
        add('성공이나 효과 없음으로 판단하지 마세요. 제공 화면의 「원천 결과만 재조회」 버튼으로 결과만 다시 확인하세요.');
      };

      // 다른 사건·조치의 영수증은 현재 대상의 결과로 보여 주지 않는다.
      if (receipt && ((receipt.eventId && receipt.eventId !== event?.id) || (receipt.actionId && receipt.actionId !== actionId))) {
        add('조치 결과 확인 불가: 받은 영수증이 현재 사건·조치와 일치하지 않습니다.', 'state state-error');
        unknownResult();
        return root;
      }
      if (event?.id) root.setAttribute('data-student-action-event', event.id);
      if (receipt?.requestId) root.setAttribute('data-student-action-request', receipt.requestId);

      if (status === 'idle') {
        add('아직 미실행(idle)');
        if (message) add(safe(message));
        add('연동 시스템이 지원하는 조치가 없는 기록에는 조치 준비 버튼이 나오지 않으며, 이것이 정상입니다.', 'muted');
      } else if (status === 'loading') {
        add('조치 준비 또는 결과 조회 중(loading)', 'state state-loading');
        add('결과는 아직 확인되지 않았습니다.');
      } else if (status === 'prepared') {
        add('준비됨·미실행(prepared)', 'state state-warn');
        add(`확인 기한(confirmationExpiresAt): ${safe(confirmationExpiresAt)}`);
        add('집행하려면 대상과 조치를 읽은 뒤 제공 화면의 「대상과 조치를 확인했으며 집행합니다」 버튼을 직접 누르세요.');
      } else if (status === 'executing') {
        add('서버에 전달 중(executing)', 'state state-loading');
        add('결과는 아직 확인되지 않았습니다.');
      } else if (status === 'pending') {
        add('서버 접수·처리 중(pending)', 'state state-loading');
        add('접수 응답(ACK)은 효과 확인이 아닙니다. 결과는 아직 확인되지 않았습니다.');
        add('제공 화면의 「원천 결과만 재조회」 버튼으로 결과를 확인하세요.');
      } else if (status === 'succeeded' && observation?.effectApplied === true) {
        add('효과 확인(succeeded)', 'state');
        add(`관측 시각(observedAt): ${safe(observation.observedAt)}`);
        add('effectApplied: true');
        if (!receipt?.receiptId) add('receiptId: 확인 불가');
      } else if (status === 'denied') {
        add('거절(denied)', 'state state-error');
        if (message) add(safe(message));
      } else if (status === 'failed') {
        add('실패(failed)', 'state state-error');
        if (message) add(safe(message));
      } else if (status === 'expired') {
        add('확인 기한 지남(expired)', 'state state-warn');
        add('이번 준비로는 집행할 수 없습니다. 조치를 다시 준비하세요.');
      } else if (status === 'error') {
        add('요청 처리 안 됨(error)', 'state state-error');
      } else {
        if (status === 'succeeded') add('받은 status는 succeeded이지만 효과 관측(effectApplied: true)이 없습니다.');
        unknownResult();
      }
      if (error) {
        add(`code: ${safe(error.code)}`);
        add(`message: ${safe(error.message)}`);
      }

      show('사건 ID(event.id)', event?.id);
      show('근거 ID', event?.evidence?.map((item) => item.id).join(', '));
      show('조치(actionId)', actionId);
      show('대상 ID(target.id)', target?.id);
      show('대상 세대(target.generation)', target?.generation);
      show('요청 ID(requestId)', receipt?.requestId);
      show('영수증 ID(receiptId)', receipt?.receiptId);
      show('버전(version)', receipt?.version);
      add('「조치 화면 취소」는 이미 서버에 전달된 조치의 효과를 되돌리지 않습니다.', 'muted');
      return root;
    },
  };
}
