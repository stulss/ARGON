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
  const warn = value !== 'compliant' && value !== 'active';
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
    renderEvents() { return '학생 구현 대기: 본인 접속·XDR 기록을 연결하세요.'; },
    renderStatus() { return '학생 구현 대기: 기기·세션·알림과 연결 점검 상태를 구분하세요.'; },
    renderVulnerabilities() { return '학생 구현 대기: 정확한 설치 버전·OSV 출처·조회 시각·부분 결과·조회 실패를 구분하세요.'; },
    renderAiConnection() { return '학생 구현 대기: 모델 응답 점검과 실제 사건 설명을 구분하고 AI 오류·취소·수동 복구를 안내하세요.'; },
    renderExplanation() { return '학생 구현 대기: 선택한 사건의 근거·규칙·현재 상태와 AI 설명을 연결하세요. 제안은 자동 실행하지 않습니다.'; },
    renderAction() { return '학생 구현 대기: 현재 사건·조치·실제 대상·사람 확인·ACK와 원천 효과·unknown을 구분하세요.'; },
  };
}
