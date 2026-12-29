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

// 선택한 기록 하나의 상세. 조치 버튼은 만들지 않는다.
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
    renderStatus() { return '학생 구현 대기: 기기·세션·알림과 연결 점검 상태를 구분하세요.'; },
    renderVulnerabilities() { return '학생 구현 대기: 정확한 설치 버전·OSV 출처·조회 시각·부분 결과·조회 실패를 구분하세요.'; },
    renderAiConnection() { return '학생 구현 대기: 모델 응답 점검과 실제 사건 설명을 구분하고 AI 오류·취소·수동 복구를 안내하세요.'; },
    renderExplanation() { return '학생 구현 대기: 선택한 사건의 근거·규칙·현재 상태와 AI 설명을 연결하세요. 제안은 자동 실행하지 않습니다.'; },
    renderAction() { return '학생 구현 대기: 현재 사건·조치·실제 대상·사람 확인·ACK와 원천 효과·unknown을 구분하세요.'; },
  };
}
