import {
  approveProject,
  canEditProject,
  createInitialState,
  createProject,
  createTask,
  deserializeState,
  filterTasks,
  getDashboardMetrics,
  moveTask,
  rejectProject,
  requestApproval,
  serializeState,
  setNotificationPreference,
  transferTask,
  updateProject
} from './state.js';

const STORAGE_KEY = 'project-flow-state-v1';
const app = document.querySelector('#app');
const labels = {
  status: { todo: '할 일', 'in-progress': '진행 중', done: '완료' },
  priority: { low: '낮음', medium: '보통', high: '높음' },
  approval: { draft: '결재 전', pending: '결재 요청', approved: '승인', rejected: '반려' }
};
const notificationLabels = { assignment: '업무 배정', handoff: '인수인계', dueSoon: '마감 임박', overdue: '지연', approval: '결재' };

let state = loadState();
let activeView = 'dashboard';
let selectedProjectId = 'project-brand';
let selectedTaskId = null;
let modal = null;
let toast = '';
let filters = { keyword: '', status: '', priority: '', departmentId: '' };

function loadState() {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    return stored ? deserializeState(stored) : createInitialState();
  } catch {
    return createInitialState();
  }
}

function persist() {
  try { sessionStorage.setItem(STORAGE_KEY, serializeState(state)); } catch { /* demo mode can work without storage */ }
}

function changeState(updater, successMessage = '') {
  try {
    state = updater(state);
    persist();
    if (successMessage) toast = successMessage;
    render();
  } catch (error) {
    toast = error.message;
    render();
  }
}

function projectById(id) { return state.projects.find((project) => project.id === id); }
function taskById(id) { return state.tasks.find((task) => task.id === id); }
function userById(id) { return state.users.find((user) => user.id === id); }
function departmentById(id) { return state.departments.find((department) => department.id === id); }
function projectTasks(projectId) { return state.tasks.filter((task) => task.projectId === projectId); }
function projectProgress(projectId) {
  const tasks = projectTasks(projectId);
  return tasks.length ? Math.round((tasks.filter((task) => task.status === 'done').length / tasks.length) * 100) : 0;
}
function formatDate(date) { return date ? date.slice(5).replace('-', '/') : '-'; }
function isOverdue(task) { return task.status !== 'done' && task.dueDate < '2026-12-03'; }
function initials(name = '') { return name.slice(0, 1); }
function escapeHtml(value = '') { return String(value).replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]); }
function departmentName(id) { return departmentById(id)?.name ?? '미지정 부서'; }
function assigneeName(id) { return userById(id)?.name ?? '미지정'; }
function projectName(id) { return projectById(id)?.name ?? '미지정 프로젝트'; }

function render() {
  const metrics = getDashboardMetrics(state, '2026-12-03');
  const unread = state.notifications.filter((item) => !item.read).length;
  const pageTitle = { dashboard: '프로젝트 현황', board: '프로젝트 보드', handoff: '인수인계 관리', calendar: '프로젝트 캘린더', timeline: '프로젝트 타임라인' }[activeView];
  app.innerHTML = `<div class="app-shell">
    <aside class="sidebar">
      <div class="brand"><div class="brand-mark">P</div><span>Project Flow</span></div>
      <div style="width:100%"><div class="eyebrow">워크스페이스</div><nav class="nav-list" aria-label="주 메뉴">
        ${navButton('dashboard', '▦', '대시보드')}${navButton('board', '▤', '프로젝트 보드')}${navButton('handoff', '⇄', '인수인계')}${navButton('calendar', '□', '캘린더')}${navButton('timeline', '━', '타임라인')}
      </nav></div>
      <div class="sidebar-user"><div class="avatar">${initials(assigneeName(state.currentUserId))}</div><div><strong>${escapeHtml(assigneeName(state.currentUserId))}</strong><small>${escapeHtml(departmentName(userById(state.currentUserId)?.departmentId))}</small></div></div>
    </aside>
    <main class="app-main">
      <header class="topbar"><div class="breadcrumb">내 업무 / <strong>${pageTitle}</strong></div><div class="top-actions"><button class="icon-button" data-action="notifications" aria-label="알림 열기">♢${unread ? `<span class="notification-count">${unread}</span>` : ''}</button><button class="secondary-button" data-action="notification-settings">알림 설정</button><div class="user-avatar">${initials(assigneeName(state.currentUserId))}</div></div></header>
      <section class="page">${renderView()}</section>
    </main>
  </div>${modal ? renderModal() : ''}${toast ? `<div class="toast" role="status">${escapeHtml(toast)}</div>` : ''}`;
  bindEvents();
  if (toast) setTimeout(() => { toast = ''; render(); }, 2600);
}

function navButton(view, icon, label) { return `<button class="nav-item ${activeView === view ? 'active' : ''}" data-view="${view}" aria-label="${label}"><span class="nav-icon" aria-hidden="true">${icon}</span><span>${label}</span></button>`; }

function renderView() {
  if (activeView === 'board') return renderBoard();
  if (activeView === 'handoff') return renderHandoff();
  if (activeView === 'calendar') return renderCalendar();
  if (activeView === 'timeline') return renderTimeline();
  return renderDashboard();
}

function renderDashboard() {
  const metrics = getDashboardMetrics(state, '2026-12-03');
  const projects = state.projects.filter((project) => project.status !== 'completed');
  const attention = state.notifications.filter((item) => !item.read).slice(0, 4);
  const overdue = state.tasks.filter(isOverdue).slice(0, 3);
  return `<div class="page-heading"><div><h1>프로젝트 현황</h1><p>진행 중인 업무와 부서 간 인수인계를 한눈에 확인하세요.</p></div><div class="heading-actions"><button class="secondary-button" data-action="new-task">＋ 새 업무</button><button class="primary-button" data-action="new-project">＋ 새 프로젝트</button></div></div>
    <div class="metrics"><div class="metric"><span class="metric-label">진행 중 프로젝트</span><strong class="metric-value">${metrics.activeProjects}</strong><span class="metric-note">샘플 워크스페이스</span></div><div class="metric"><span class="metric-label">전체 진행률</span><strong class="metric-value">${metrics.overallProgress}%</strong><span class="metric-note">업무 완료 기준</span></div><div class="metric"><span class="metric-label">마감 임박</span><strong class="metric-value">${metrics.dueSoon}</strong><span class="metric-note warn">7일 이내</span></div><div class="metric"><span class="metric-label">결재 대기</span><strong class="metric-value">${metrics.approvalPending}</strong><span class="metric-note alert">확인 필요</span></div></div>
    <div class="grid-2"><div class="panel"><div class="panel-heading"><h2>주요 프로젝트</h2><button class="text-button" data-view="board">전체 보드 보기 →</button></div>${projects.map(renderProjectRow).join('')}</div><div class="panel"><div class="panel-heading"><h2>확인할 항목</h2><span class="small muted">${attention.length}건</span></div><div class="notice-list">${attention.length ? attention.map(renderNotice).join('') : '<div class="empty-state">새로운 알림이 없습니다.</div>'}</div></div></div>
    <div class="grid-2" style="margin-top:18px"><div class="panel"><div class="panel-heading"><h2>지연·마감 업무</h2><button class="text-button" data-view="calendar">캘린더 보기 →</button></div>${overdue.length ? overdue.map(renderDeadlineRow).join('') : '<div class="empty-state">지연된 업무가 없습니다.</div>'}</div><div class="panel">${renderApprovalPanel()}</div></div>`;
}

function renderProjectRow(project) {
  const progress = projectProgress(project.id);
  return `<button class="project-list-button" data-action="select-project" data-id="${project.id}"><div class="project-row"><div class="project-row-top"><div><div class="project-row-title">${escapeHtml(project.name)}</div><div class="project-row-meta">${escapeHtml(departmentName(project.departmentId))} · 최종책임자 ${escapeHtml(assigneeName(project.ownerId))} · ${project.approvalStatus === 'pending' ? '결재 대기' : '진행 중'}</div></div><strong>${progress}%</strong></div><div class="progress-track"><div class="progress-bar" style="width:${progress}%"></div></div></div></button>`;
}

function renderNotice(item) {
  const color = item.type === 'approval' ? 'red' : item.type === 'handoff' ? 'blue' : 'orange';
  return `<div class="notice-row"><div class="notice-title"><span class="status-dot ${color}"></span>${escapeHtml(item.title)}</div><div class="notice-meta">${escapeHtml(item.message)}</div></div>`;
}

function renderDeadlineRow(task) { return `<div class="notice-row"><div class="notice-title"><span class="status-dot red"></span>${escapeHtml(task.title)}</div><div class="notice-meta"><span class="danger-text">${formatDate(task.dueDate)} 마감</span> · ${escapeHtml(departmentName(task.departmentId))} · ${escapeHtml(assigneeName(task.assigneeId))}</div></div>`; }

function renderApprovalPanel() {
  const pending = state.projects.filter((project) => project.approvalStatus === 'pending');
  if (!pending.length) return '<div class="empty-state">결재 대기 프로젝트가 없습니다.</div>';
  return `<div class="panel-heading"><h2>최종 결재</h2><span class="pill high">${pending.length}건</span></div>${pending.map((project) => `<div class="approval-box"><h3>${escapeHtml(project.name)}</h3><p>진행률 ${projectProgress(project.id)}% · 미완료 업무 ${projectTasks(project.id).filter((task) => task.status !== 'done').length}건<br>최종책임자 ${escapeHtml(assigneeName(project.ownerId))}</p><div class="approval-actions">${canEditProject(state, project.id, state.currentUserId) ? `<button class="primary-button" data-action="approve-project" data-id="${project.id}">승인</button><button class="danger-button" data-action="reject-project" data-id="${project.id}">반려</button>` : '<span class="small muted">책임자 결재 대기 중</span>'}</div></div>`).join('')}`;
}

function renderBoard() {
  const project = projectById(selectedProjectId) ?? state.projects[0];
  selectedProjectId = project.id;
  const visible = filterTasks(state, { ...filters, projectId: project.id, now: '2026-12-03' });
  return `<div class="page-heading"><div><h1>프로젝트 보드</h1><p>업무를 단계별로 이동하고 담당 부서와 마감일을 관리합니다.</p></div><div class="heading-actions"><button class="secondary-button" data-action="project-settings" data-id="${project.id}">프로젝트 설정</button><button class="primary-button" data-action="new-task">＋ 새 업무</button></div></div>
    <div class="project-picker">${state.projects.map((item) => `<button class="project-tab ${item.id === project.id ? 'active' : ''}" data-action="select-project" data-id="${item.id}">${escapeHtml(item.name)}</button>`).join('')}</div>
    <div class="panel"><div class="panel-heading"><div><h2>${escapeHtml(project.name)}</h2><span class="small muted">${escapeHtml(project.description)} · 진행률 ${projectProgress(project.id)}%</span></div><span class="pill ${project.approvalStatus === 'approved' ? 'low' : project.approvalStatus === 'pending' ? 'medium' : 'high'}">${labels.approval[project.approvalStatus]}</span></div><div class="toolbar"><input class="search-input" data-filter="keyword" value="${escapeHtml(filters.keyword)}" placeholder="업무명·설명·댓글 검색" aria-label="업무 검색"><select class="filter-select" data-filter="status" aria-label="상태 필터"><option value="">모든 상태</option>${option('todo', '할 일', filters.status)}${option('in-progress', '진행 중', filters.status)}${option('done', '완료', filters.status)}</select><select class="filter-select" data-filter="priority" aria-label="중요도 필터"><option value="">모든 중요도</option>${option('high', '높음', filters.priority)}${option('medium', '보통', filters.priority)}${option('low', '낮음', filters.priority)}</select><select class="filter-select" data-filter="departmentId" aria-label="부서 필터"><option value="">모든 부서</option>${state.departments.map((department) => option(department.id, department.name, filters.departmentId)).join('')}</select><button class="secondary-button" data-action="clear-filters">초기화</button></div><div class="board">${['todo', 'in-progress', 'done'].map((status) => renderColumn(status, visible.filter((task) => task.status === status))).join('')}</div></div>${selectedTaskId ? renderTaskDetail() : ''}`;
}

function option(value, text, selected) { return `<option value="${value}" ${selected === value ? 'selected' : ''}>${text}</option>`; }
function renderColumn(status, tasks) { return `<div class="board-column"><div class="column-heading"><strong>${labels.status[status]}</strong><span class="count-chip">${tasks.length}</span></div>${tasks.length ? tasks.map(renderTaskCard).join('') : '<div class="empty-state">업무 없음</div>'}</div>`; }
function renderTaskCard(task) { return `<div class="task-card"><button class="task-card-title" data-action="task-detail" data-id="${task.id}">${escapeHtml(task.title)}</button><div class="task-card-meta"><span>${escapeHtml(departmentName(task.departmentId))} · ${escapeHtml(assigneeName(task.assigneeId))}</span><span class="pill ${task.priority}">${labels.priority[task.priority]}</span></div><div class="task-card-meta"><span class="${isOverdue(task) ? 'overdue' : ''}">${isOverdue(task) ? '지연 · ' : '마감 · '}${formatDate(task.dueDate)}</span><span>${task.handoffHistory.length ? '인수인계 ' + task.handoffHistory.length : ''}</span></div><div class="task-card-footer"><select class="mini-select" data-task-status="${task.id}" aria-label="${escapeHtml(task.title)} 상태 변경">${Object.entries(labels.status).map(([value, label]) => option(value, label, task.status)).join('')}</select><button class="task-action" data-action="transfer-task" data-id="${task.id}">부서 넘기기</button></div></div>`; }

function renderTaskDetail() {
  const task = taskById(selectedTaskId);
  if (!task) return '';
  return `<div class="panel" style="margin-top:18px"><div class="panel-heading"><h2>업무 상세</h2><button class="close-button" data-action="close-task" aria-label="업무 상세 닫기">×</button></div><div class="detail-grid"><div><h3 style="margin-top:0">${escapeHtml(task.title)}</h3><p class="muted">${escapeHtml(task.description)}</p><div class="detail-list"><div class="detail-item"><span class="detail-label">담당 부서</span><span class="detail-value">${escapeHtml(departmentName(task.departmentId))}</span></div><div class="detail-item"><span class="detail-label">최종 책임자</span><span class="detail-value">${escapeHtml(assigneeName(task.assigneeId))}</span></div><div class="detail-item"><span class="detail-label">협업자</span><span class="detail-value">${task.collaboratorIds.map(assigneeName).join(', ') || '없음'}</span></div><div class="detail-item"><span class="detail-label">기간</span><span class="detail-value">${formatDate(task.startDate)} – ${formatDate(task.dueDate)}</span></div></div></div><div><div class="panel-heading"><h2>인수인계 이력</h2></div>${task.handoffHistory.length ? task.handoffHistory.slice().reverse().map((item) => `<div class="handoff-history">${escapeHtml(departmentName(item.fromDepartmentId))}<span class="flow-arrow">→</span>${escapeHtml(departmentName(item.toDepartmentId))}<br>${escapeHtml(item.note || '메모 없음')}</div>`).join('<hr>') : '<div class="empty-state">아직 인수인계 이력이 없습니다.</div>'}</div></div></div>`;
}

function renderHandoff() {
  const tasks = state.tasks.filter((task) => task.handoffHistory.length || task.status !== 'done');
  return `<div class="page-heading"><div><h1>인수인계 관리</h1><p>부서 간 업무 전달과 현재 책임 부서를 추적합니다.</p></div><div class="heading-actions"><button class="secondary-button" data-action="notification-settings">알림 수신 설정</button></div></div><div class="panel"><div class="panel-heading"><h2>업무 전달 현황</h2><span class="small muted">${tasks.length}건</span></div><div style="overflow-x:auto"><table class="handoff-table"><thead><tr><th>업무</th><th>현재 담당</th><th>최종 책임자</th><th>상태</th><th>최근 인수인계</th><th></th></tr></thead><tbody>${tasks.map((task) => `<tr><td><strong>${escapeHtml(task.title)}</strong><div class="small muted">${escapeHtml(projectName(task.projectId))}</div></td><td>${escapeHtml(departmentName(task.departmentId))}</td><td>${escapeHtml(assigneeName(task.assigneeId))}</td><td><span class="pill ${task.status === 'done' ? 'low' : task.status === 'in-progress' ? 'medium' : 'high'}">${labels.status[task.status]}</span></td><td class="handoff-history">${task.handoffHistory.length ? `${escapeHtml(departmentName(task.handoffHistory.at(-1).fromDepartmentId))}<span class="flow-arrow">→</span>${escapeHtml(departmentName(task.handoffHistory.at(-1).toDepartmentId))}` : '기록 없음'}</td><td><button class="task-action" data-action="transfer-task" data-id="${task.id}">부서 넘기기</button></td></tr>`).join('')}</tbody></table></div></div>`;
}

function renderCalendar() {
  const days = Array.from({ length: 31 }, (_, index) => index + 1);
  const startOffset = 2; // 2026-12-01 is Tuesday.
  const cells = [...Array(startOffset).fill(null), ...days];
  return `<div class="page-heading"><div><h1>프로젝트 캘린더</h1><p>업무 시작일과 마감일을 날짜별로 확인합니다.</p></div><div class="heading-actions"><button class="primary-button" data-action="new-task">＋ 새 업무</button></div></div><div class="panel"><div class="calendar-toolbar"><div class="calendar-month">2026년 12월</div><span class="small muted">전체 프로젝트 일정</span></div><div class="calendar-wrap"><div class="calendar-grid">${['일', '월', '화', '수', '목', '금', '토'].map((day) => `<div class="calendar-weekday">${day}</div>`).join('')}${cells.map((day) => day === null ? '<div class="calendar-day empty"></div>' : renderCalendarDay(day)).join('')}</div></div></div>`;
}
function renderCalendarDay(day) { const date = `2026-12-${String(day).padStart(2, '0')}`; const events = state.tasks.filter((task) => task.startDate === date || task.dueDate === date); return `<div class="calendar-day"><div class="calendar-date">${day}</div>${events.map((task) => `<button class="calendar-event ${isOverdue(task) ? 'overdue-event' : ''}" data-action="task-detail-view" data-id="${task.id}">${task.dueDate === date ? '마감 · ' : '시작 · '}${escapeHtml(task.title)}</button>`).join('')}</div>`; }

function renderTimeline() {
  const tasks = state.tasks.filter((task) => task.projectId === selectedProjectId);
  const axis = ['12/01', '12/05', '12/09', '12/13', '12/17', '12/21', '12/25'];
  return `<div class="page-heading"><div><h1>프로젝트 타임라인</h1><p>업무 기간과 단계별 진행 순서를 시간축으로 확인합니다.</p></div><div class="heading-actions"><select class="filter-select" data-project-select aria-label="프로젝트 선택">${state.projects.map((project) => option(project.id, project.name, selectedProjectId)).join('')}</select></div></div><div class="panel"><div class="timeline-toolbar"><div><strong>${escapeHtml(projectName(selectedProjectId))}</strong><div class="small muted">시작일과 마감일 기준 · 2026년 12월</div></div><span class="pill low">${projectProgress(selectedProjectId)}% 완료</span></div><div class="timeline-axis">${axis.map((item) => `<span>${item}</span>`).join('')}</div><div class="timeline-list">${tasks.length ? tasks.map(renderTimelineRow).join('') : '<div class="empty-state">표시할 업무가 없습니다.</div>'}</div></div>`;
}
function renderTimelineRow(task) { const start = Math.max(1, Number(task.startDate.slice(-2))); const end = Math.min(31, Number(task.dueDate.slice(-2))); const left = ((start - 1) / 31) * 100; const width = Math.max(4, ((end - start + 1) / 31) * 100); return `<div class="timeline-row"><div class="timeline-label"><strong>${escapeHtml(task.title)}</strong><small>${escapeHtml(departmentName(task.departmentId))} · ${formatDate(task.startDate)}–${formatDate(task.dueDate)}</small></div><div class="timeline-track"><div class="timeline-bar ${task.status === 'done' ? 'done' : task.priority === 'high' ? 'high' : ''}" style="left:${left}%;width:${width}%">${labels.status[task.status]}</div></div></div>`; }

function renderModal() {
  if (modal.type === 'new-project') return `<div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true"><div class="modal-heading"><h2>새 프로젝트 만들기</h2><button class="close-button" data-action="close-modal">×</button></div><p class="muted">프로젝트를 만든 사용자가 최초 최종책임자가 됩니다.</p><form data-form="new-project"><div class="form-field"><label for="project-new-name">프로젝트명 *</label><input class="form-control" id="project-new-name" name="name" required placeholder="예: 2027 신제품 출시"></div><div class="form-field" style="margin-top:13px"><label for="project-new-department">주관 부서 *</label><select class="form-control" id="project-new-department" name="departmentId">${state.departments.map((department) => option(department.id, department.name, department.id === 'dept-marketing' ? department.id : '')).join('')}</select></div><div class="form-field" style="margin-top:13px"><label for="project-new-stages">프로젝트 단계 *</label><input class="form-control" id="project-new-stages" name="stages" required value="기획, 실행, 검수"><small class="muted">쉼표로 구분해 입력합니다.</small></div><div class="form-field" style="margin-top:13px"><label for="project-new-description">설명</label><textarea class="form-control" id="project-new-description" name="description" rows="3"></textarea></div><div class="form-actions"><button type="button" class="secondary-button" data-action="close-modal">취소</button><button type="submit" class="primary-button">프로젝트 생성</button></div></form></div></div>`;
  if (modal.type === 'new-task') { const taskProjectId = modal.projectId ?? selectedProjectId; const taskProject = projectById(taskProjectId); const taskDepartmentId = modal.departmentId ?? 'dept-marketing'; const taskAssigneeId = modal.assigneeId ?? state.users.find((user) => user.departmentId === taskDepartmentId)?.id; return `<div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-heading"><h2 id="modal-title">새 업무 등록</h2><button class="close-button" data-action="close-modal">×</button></div><form data-form="new-task"><div class="form-grid"><div class="form-field full"><label for="task-title">업무명 *</label><input class="form-control" id="task-title" name="title" required placeholder="예: 출시 일정 공유"></div><div class="form-field"><label for="task-project">프로젝트 *</label><select class="form-control" id="task-project" name="projectId">${state.projects.map((project) => option(project.id, project.name, taskProjectId)).join('')}</select></div><div class="form-field"><label for="task-stage">단계 *</label><select class="form-control" id="task-stage" name="stageId">${taskProject.stages.map((stage) => option(stage.id, stage.name, modal.stageId ?? taskProject.stages[0].id)).join('')}</select></div><div class="form-field"><label for="task-department">담당 부서 *</label><select class="form-control" id="task-department" name="departmentId">${state.departments.map((department) => option(department.id, department.name, taskDepartmentId)).join('')}</select></div><div class="form-field"><label for="task-assignee">최종 책임자 *</label><select class="form-control" id="task-assignee" name="assigneeId">${state.users.filter((user) => user.departmentId === taskDepartmentId).map((user) => option(user.id, `${user.name} · ${departmentName(user.departmentId)}`, taskAssigneeId)).join('')}</select></div><div class="form-field"><label for="task-start">시작일 *</label><input class="form-control" id="task-start" type="date" name="startDate" required value="2026-12-03"></div><div class="form-field"><label for="task-due">마감일 *</label><input class="form-control" id="task-due" type="date" name="dueDate" required></div><div class="form-field"><label for="task-priority">중요도 *</label><select class="form-control" id="task-priority" name="priority"><option value="high">높음</option><option value="medium" selected>보통</option><option value="low">낮음</option></select></div><div class="form-field full"><label for="task-description">설명</label><textarea class="form-control" id="task-description" name="description" rows="3" placeholder="업무 목적과 전달할 내용을 적어주세요."></textarea></div></div><div class="form-actions"><button type="button" class="secondary-button" data-action="close-modal">취소</button><button type="submit" class="primary-button">업무 등록</button></div></form></div></div>`; }
  if (modal.type === 'transfer') { const task = taskById(modal.taskId); const departmentId = modal.departmentId ?? task.departmentId; const users = state.users.filter((user) => user.departmentId === departmentId); return `<div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true"><div class="modal-heading"><h2>부서 인수인계</h2><button class="close-button" data-action="close-modal">×</button></div><p class="muted">${escapeHtml(task.title)}의 현재 담당은 <strong>${escapeHtml(departmentName(task.departmentId))}</strong>입니다.</p><form data-form="transfer"><input type="hidden" name="taskId" value="${task.id}"><div class="form-grid"><div class="form-field"><label for="transfer-department">새 담당 부서 *</label><select class="form-control" id="transfer-department" name="departmentId">${state.departments.map((department) => option(department.id, department.name, departmentId)).join('')}</select></div><div class="form-field"><label for="transfer-assignee">새 최종 책임자 *</label><select class="form-control" id="transfer-assignee" name="assigneeId">${users.map((user) => option(user.id, user.name, user.id === users[0]?.id ? user.id : '')).join('')}</select></div><div class="form-field full"><label for="transfer-note">인수인계 메모</label><textarea class="form-control" id="transfer-note" name="note" rows="3" placeholder="다음 부서가 알아야 할 내용을 적어주세요."></textarea></div></div><div class="form-actions"><button type="button" class="secondary-button" data-action="close-modal">취소</button><button type="submit" class="primary-button">인수인계 완료</button></div></form></div></div>`; }
  if (modal.type === 'reject') return `<div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true"><div class="modal-heading"><h2>프로젝트 반려</h2><button class="close-button" data-action="close-modal">×</button></div><p class="muted">반려 사유를 남기면 프로젝트가 다시 작업 상태로 돌아갑니다.</p><form data-form="reject"><input type="hidden" name="projectId" value="${modal.projectId}"><div class="form-field"><label for="reject-reason">반려 사유 *</label><textarea class="form-control" id="reject-reason" name="reason" rows="4" required placeholder="검토가 필요한 내용을 적어주세요."></textarea></div><div class="form-actions"><button type="button" class="secondary-button" data-action="close-modal">취소</button><button type="submit" class="danger-button">반려 처리</button></div></form></div></div>`;
  if (modal.type === 'project-settings') { const project = projectById(modal.projectId); return `<div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true"><div class="modal-heading"><h2>프로젝트 설정</h2><button class="close-button" data-action="close-modal">×</button></div><p class="muted">최종책임자 ${escapeHtml(assigneeName(project.ownerId))}에게만 수정 권한이 있습니다.</p><form data-form="project-settings"><input type="hidden" name="projectId" value="${project.id}"><div class="form-field"><label for="project-name">프로젝트명</label><input class="form-control" id="project-name" name="name" required value="${escapeHtml(project.name)}"></div><div class="form-field" style="margin-top:13px"><label for="project-description">설명</label><textarea class="form-control" id="project-description" name="description" rows="4">${escapeHtml(project.description)}</textarea></div><div class="form-actions"><button type="button" class="secondary-button" data-action="close-modal">취소</button><button type="submit" class="primary-button">저장</button></div></form></div></div>`; }
  if (modal.type === 'notifications') return `<div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true"><div class="modal-heading"><h2>알림 수신 설정</h2><button class="close-button" data-action="close-modal">×</button></div><p class="muted">로그인 없는 미리보기에서는 앱 내부 알림함을 사용합니다.</p><form data-form="notifications">${Object.entries(state.notificationSettings).map(([key, enabled]) => `<div class="checkbox-row"><label for="notice-${key}">${notificationLabels[key]}</label><input id="notice-${key}" name="${key}" type="checkbox" ${enabled ? 'checked' : ''}></div>`).join('')}<div class="form-actions"><button type="submit" class="primary-button">저장</button></div></form></div></div>`;
  if (modal.type === 'notification-list') return `<div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true"><div class="modal-heading"><h2>알림함</h2><button class="close-button" data-action="close-modal">×</button></div><div class="notice-list">${state.notifications.length ? state.notifications.slice().reverse().map(renderNotice).join('') : '<div class="empty-state">알림이 없습니다.</div>'}</div><div class="form-actions"><button class="secondary-button" data-action="mark-notifications-read">모두 읽음 처리</button></div></div></div>`;
  return '';
}

function bindEvents() {
  app.querySelectorAll('[data-view]').forEach((element) => element.addEventListener('click', () => { activeView = element.dataset.view; if (element.dataset.view !== 'board') selectedTaskId = null; render(); }));
  app.querySelectorAll('[data-action]').forEach((element) => element.addEventListener('click', handleAction));
  app.querySelectorAll('[data-filter]').forEach((element) => element.addEventListener('input', () => { filters[element.dataset.filter] = element.value; render(); }));
  app.querySelectorAll('[data-task-status]').forEach((element) => element.addEventListener('change', () => changeState((current) => moveTask(current, element.dataset.taskStatus, element.value), '업무 상태를 변경했습니다.')));
  app.querySelectorAll('[data-project-select]').forEach((element) => element.addEventListener('change', () => { selectedProjectId = element.value; render(); }));
  app.querySelector('#transfer-department')?.addEventListener('change', (event) => { modal.departmentId = event.target.value; render(); });
  app.querySelector('#task-project')?.addEventListener('change', (event) => { const project = projectById(event.target.value); modal.projectId = event.target.value; modal.stageId = project.stages[0].id; render(); });
  app.querySelector('#task-department')?.addEventListener('change', (event) => { modal.departmentId = event.target.value; modal.assigneeId = state.users.find((user) => user.departmentId === event.target.value)?.id; render(); });
  app.querySelectorAll('[data-form]').forEach((form) => form.addEventListener('submit', handleSubmit));
}

function handleAction(event) {
  event.stopPropagation();
  const target = event.currentTarget;
  const action = target.dataset.action;
  if (action === 'close-modal' && event.target !== event.currentTarget) return;
  if (action === 'close-modal') { modal = null; render(); return; }
  if (action === 'notifications') { modal = { type: 'notification-list' }; render(); return; }
  if (action === 'notification-settings') { modal = { type: 'notifications' }; render(); return; }
  if (action === 'new-project') { modal = { type: 'new-project' }; render(); return; }
  if (action === 'new-task') { modal = { type: 'new-task' }; render(); return; }
  if (action === 'select-project') { selectedProjectId = target.dataset.id; activeView = 'board'; selectedTaskId = null; render(); return; }
  if (action === 'task-detail' || action === 'task-detail-view') { selectedTaskId = target.dataset.id; if (action === 'task-detail-view') activeView = 'board'; render(); return; }
  if (action === 'close-task') { selectedTaskId = null; render(); return; }
  if (action === 'transfer-task') { modal = { type: 'transfer', taskId: target.dataset.id }; render(); return; }
  if (action === 'approve-project') { changeState((current) => approveProject(current, target.dataset.id), '프로젝트를 승인했습니다.'); return; }
  if (action === 'reject-project') { modal = { type: 'reject', projectId: target.dataset.id }; render(); return; }
  if (action === 'project-settings') { modal = { type: 'project-settings', projectId: target.dataset.id }; render(); return; }
  if (action === 'clear-filters') { filters = { keyword: '', status: '', priority: '', departmentId: '' }; render(); return; }
  if (action === 'mark-notifications-read') { state.notifications = state.notifications.map((item) => ({ ...item, read: true })); persist(); modal = null; render(); }
}

function formDataObject(form) { return Object.fromEntries(new FormData(form).entries()); }
function handleSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const data = formDataObject(form);
  if (form.dataset.form === 'new-project') {
    try {
      const next = createProject(state, state.currentUserId, { ...data, stages: data.stages.split(',') });
      state = next;
      selectedProjectId = next.projects.at(-1).id;
      activeView = 'board';
      persist();
      modal = null;
      toast = '새 프로젝트를 만들었습니다.';
      render();
    } catch (error) {
      toast = error.message;
      render();
    }
    return;
  }
  if (form.dataset.form === 'new-task') { modal = null; changeState((current) => createTask(current, data), '새 업무를 등록했습니다.'); return; }
  if (form.dataset.form === 'transfer') { modal = null; changeState((current) => transferTask(current, data.taskId, data.departmentId, data.assigneeId, data.note), '인수인계를 완료했습니다.'); return; }
  if (form.dataset.form === 'reject') { modal = null; changeState((current) => rejectProject(current, data.projectId, data.reason), '프로젝트를 반려했습니다.'); return; }
  if (form.dataset.form === 'project-settings') { modal = null; changeState((current) => updateProject(current, data.projectId, current.currentUserId, data), '프로젝트 정보를 저장했습니다.'); return; }
  if (form.dataset.form === 'notifications') { let next = state; Object.keys(state.notificationSettings).forEach((key) => { next = setNotificationPreference(next, key, form.elements[key].checked); }); state = next; persist(); modal = null; toast = '알림 설정을 저장했습니다.'; render(); }
}

render();
