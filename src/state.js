const STATUS = new Set(['todo', 'in-progress', 'done']);
const PRIORITIES = new Set(['low', 'medium', 'high']);

const clone = (value) => structuredClone(value);

export function createInitialState() {
  return {
    currentUserId: 'user-minseo',
    users: [
      { id: 'user-minseo', name: '김민서', departmentId: 'dept-marketing', role: 'project-owner' },
      { id: 'user-jiho', name: '박지호', departmentId: 'dept-design', role: 'department-lead' },
      { id: 'user-seojun', name: '이서준', departmentId: 'dept-development', role: 'member' },
      { id: 'user-jieun', name: '최지은', departmentId: 'dept-cs', role: 'member' }
    ],
    departments: [
      { id: 'dept-marketing', name: '마케팅팀', leadId: 'user-minseo' },
      { id: 'dept-design', name: '디자인팀', leadId: 'user-jiho' },
      { id: 'dept-development', name: '개발팀', leadId: 'user-seojun' },
      { id: 'dept-cs', name: 'CS팀', leadId: 'user-jieun' }
    ],
    projects: [
      {
        id: 'project-brand',
        name: '2026 하반기 브랜드 리뉴얼',
        description: '브랜드 메시지와 시각 체계를 새롭게 정리합니다.',
        ownerId: 'user-minseo',
        departmentId: 'dept-marketing',
        status: 'active',
        approvalStatus: 'pending',
        stages: [
          { id: 'stage-plan', name: '기획' },
          { id: 'stage-design', name: '디자인' },
          { id: 'stage-review', name: '검수' }
        ]
      },
      {
        id: 'project-customer',
        name: '고객지원 프로세스 개선',
        description: '문의 접수부터 해결까지의 흐름을 개선합니다.',
        ownerId: 'user-jieun',
        departmentId: 'dept-cs',
        status: 'active',
        approvalStatus: 'draft',
        stages: [
          { id: 'stage-discover', name: '현황 파악' },
          { id: 'stage-improve', name: '개선' },
          { id: 'stage-apply', name: '적용' }
        ]
      },
      {
        id: 'project-launch',
        name: '신규 서비스 출시 준비',
        description: '출시 전 마지막 검수와 협업 일정을 관리합니다.',
        ownerId: 'user-seojun',
        departmentId: 'dept-development',
        status: 'active',
        approvalStatus: 'draft',
        stages: [
          { id: 'stage-build', name: '개발' },
          { id: 'stage-test', name: '테스트' },
          { id: 'stage-release', name: '출시' }
        ]
      }
    ],
    tasks: [
      {
        id: 'task-brand-copy', projectId: 'project-brand', stageId: 'stage-plan', title: '캠페인 메시지 확정',
        description: '메인 카피와 보조 카피를 확정합니다.', status: 'todo', departmentId: 'dept-marketing',
        assigneeId: 'user-minseo', collaboratorIds: ['user-jieun'], startDate: '2026-11-28', dueDate: '2026-12-02', priority: 'high',
        comments: [], handoffHistory: []
      },
      {
        id: 'task-brand-hero', projectId: 'project-brand', stageId: 'stage-design', title: '메인 비주얼 디자인',
        description: '브랜드 리뉴얼 방향에 맞춰 대표 시안을 제작합니다.', status: 'in-progress', departmentId: 'dept-design',
        assigneeId: 'user-jiho', collaboratorIds: ['user-minseo'], startDate: '2026-12-01', dueDate: '2026-12-04', priority: 'high',
        comments: [], handoffHistory: []
      },
      {
        id: 'task-brand-dev', projectId: 'project-brand', stageId: 'stage-review', title: '개발 일정 산정',
        description: '디자인 완료 후 필요한 개발 일정을 산정합니다.', status: 'in-progress', departmentId: 'dept-development',
        assigneeId: 'user-seojun', collaboratorIds: ['user-jiho'], startDate: '2026-12-03', dueDate: '2026-12-09', priority: 'low',
        comments: [], handoffHistory: []
      },
      {
        id: 'task-brand-requirements', projectId: 'project-brand', stageId: 'stage-plan', title: '요구사항 정리',
        description: '리뉴얼 범위와 일정 요구사항을 정리했습니다.', status: 'done', departmentId: 'dept-marketing',
        assigneeId: 'user-minseo', collaboratorIds: [], startDate: '2026-11-20', dueDate: '2026-11-25', priority: 'medium',
        comments: [], handoffHistory: []
      },
      {
        id: 'task-customer-map', projectId: 'project-customer', stageId: 'stage-discover', title: '문의 흐름 맵 작성',
        description: '현재 상담 흐름을 문서화합니다.', status: 'done', departmentId: 'dept-cs',
        assigneeId: 'user-jieun', collaboratorIds: [], startDate: '2026-11-20', dueDate: '2026-11-28', priority: 'medium',
        comments: [], handoffHistory: []
      },
      {
        id: 'task-customer-script', projectId: 'project-customer', stageId: 'stage-improve', title: '상담 스크립트 개선',
        description: '반복 문의 응대 기준을 수정합니다.', status: 'done', departmentId: 'dept-cs',
        assigneeId: 'user-jieun', collaboratorIds: [], startDate: '2026-11-29', dueDate: '2026-12-02', priority: 'low',
        comments: [], handoffHistory: []
      },
      {
        id: 'task-launch-test', projectId: 'project-launch', stageId: 'stage-test', title: '출시 전 QA 체크',
        description: '출시 후보 버전의 핵심 흐름을 확인합니다.', status: 'done', departmentId: 'dept-development',
        assigneeId: 'user-seojun', collaboratorIds: [], startDate: '2026-11-25', dueDate: '2026-12-01', priority: 'high',
        comments: [], handoffHistory: []
      }
    ],
    notifications: [
      { id: 'notice-1', type: 'approval', title: '결재가 필요한 프로젝트', message: '2026 하반기 브랜드 리뉴얼의 최종 승인을 기다리고 있습니다.', read: false },
      { id: 'notice-2', type: 'handoff', title: '인수인계가 완료되었습니다', message: '메인 비주얼 디자인이 디자인팀으로 넘어왔습니다.', read: false }
    ],
    notificationSettings: {
      assignment: true,
      handoff: true,
      dueSoon: true,
      overdue: true,
      approval: true
    }
  };
}

function getProject(state, projectId) {
  const project = state.projects.find((item) => item.id === projectId);
  if (!project) throw new Error('프로젝트를 찾을 수 없습니다.');
  return project;
}

function getTask(state, taskId) {
  const task = state.tasks.find((item) => item.id === taskId);
  if (!task) throw new Error('업무를 찾을 수 없습니다.');
  return task;
}

function ensureProjectEditable(state, projectId) {
  if (getProject(state, projectId).approvalStatus === 'approved') {
    throw new Error('승인된 프로젝트는 수정할 수 없습니다.');
  }
}

export function canEditProject(state, projectId, userId) {
  return getProject(state, projectId).ownerId === userId;
}

export function canEditDepartment(state, departmentId, userId) {
  return state.departments.some((department) => department.id === departmentId && department.leadId === userId);
}

export function updateProject(state, projectId, userId, updates) {
  if (!canEditProject(state, projectId, userId)) throw new Error('프로젝트를 수정할 권한이 없습니다.');
  ensureProjectEditable(state, projectId);
  const next = clone(state);
  const project = next.projects.find((item) => item.id === projectId);
  if (updates.name !== undefined) project.name = updates.name.trim();
  if (updates.description !== undefined) project.description = updates.description.trim();
  if (updates.departmentId !== undefined) project.departmentId = updates.departmentId;
  return next;
}

export function updateDepartment(state, departmentId, userId, updates) {
  if (!canEditDepartment(state, departmentId, userId)) throw new Error('부서를 수정할 권한이 없습니다.');
  const next = clone(state);
  const department = next.departments.find((item) => item.id === departmentId);
  if (updates.name !== undefined) department.name = updates.name.trim();
  return next;
}

export function createProject(state, userId, input) {
  if (!input.name?.trim()) throw new Error('프로젝트명을 입력해야 합니다.');
  if (!state.users.some((user) => user.id === userId)) throw new Error('프로젝트 최종책임자를 찾을 수 없습니다.');
  if (!state.departments.some((department) => department.id === input.departmentId)) throw new Error('부서를 선택해야 합니다.');
  const stageNames = (input.stages ?? []).map((stage) => String(stage).trim()).filter(Boolean);
  if (!stageNames.length) throw new Error('프로젝트 단계를 한 개 이상 입력해야 합니다.');
  const next = clone(state);
  const projectId = `project-${Date.now()}`;
  next.projects.push({
    id: projectId,
    name: input.name.trim(),
    description: input.description?.trim() ?? '',
    ownerId: userId,
    departmentId: input.departmentId,
    status: 'active',
    approvalStatus: 'draft',
    stages: stageNames.map((name, index) => ({ id: `${projectId}-stage-${index + 1}`, name }))
  });
  return next;
}

export function moveTask(state, taskId, status) {
  if (!STATUS.has(status)) throw new Error('유효하지 않은 업무 상태입니다.');
  const current = getTask(state, taskId);
  ensureProjectEditable(state, current.projectId);
  const next = clone(state);
  next.tasks.find((task) => task.id === taskId).status = status;
  return next;
}

export function transferTask(state, taskId, departmentId, assigneeId, note = '') {
  const current = getTask(state, taskId);
  ensureProjectEditable(state, current.projectId);
  if (!state.departments.some((department) => department.id === departmentId)) throw new Error('부서를 찾을 수 없습니다.');
  if (!state.users.some((user) => user.id === assigneeId && user.departmentId === departmentId)) throw new Error('해당 부서의 담당자를 선택해야 합니다.');
  const next = clone(state);
  const task = next.tasks.find((item) => item.id === taskId);
  task.handoffHistory.push({
    fromDepartmentId: task.departmentId,
    toDepartmentId: departmentId,
    fromAssigneeId: task.assigneeId,
    toAssigneeId: assigneeId,
    note,
    changedBy: state.currentUserId
  });
  task.departmentId = departmentId;
  task.assigneeId = assigneeId;
  next.notifications.push({
    id: `notice-${Date.now()}`,
    type: 'handoff',
    title: '업무가 인수인계되었습니다',
    message: `${task.title}이(가) 새 담당 부서로 전달되었습니다.`,
    read: false
  });
  return next;
}

export function createTask(state, input) {
  if (!input.title?.trim()) throw new Error('업무명을 입력해야 합니다.');
  if (!input.startDate || !input.dueDate) throw new Error('시작일과 마감일을 모두 입력해야 합니다.');
  if (input.dueDate < input.startDate) throw new Error('마감일은 시작일 이후여야 합니다.');
  if (!PRIORITIES.has(input.priority)) throw new Error('중요도를 선택해야 합니다.');
  const project = getProject(state, input.projectId);
  ensureProjectEditable(state, input.projectId);
  if (!project.stages.some((stage) => stage.id === input.stageId)) throw new Error('프로젝트에 속한 단계를 선택해야 합니다.');
  if (!state.departments.some((department) => department.id === input.departmentId)) throw new Error('부서를 선택해야 합니다.');
  if (!state.users.some((user) => user.id === input.assigneeId && user.departmentId === input.departmentId)) throw new Error('담당 부서에 속한 책임자를 선택해야 합니다.');
  const next = clone(state);
  next.tasks.push({
    id: `task-${Date.now()}`,
    projectId: input.projectId,
    stageId: input.stageId,
    title: input.title.trim(),
    description: input.description?.trim() ?? '',
    status: 'todo',
    departmentId: input.departmentId,
    assigneeId: input.assigneeId,
    collaboratorIds: input.collaboratorIds ?? [],
    startDate: input.startDate,
    dueDate: input.dueDate,
    priority: input.priority,
    comments: [],
    handoffHistory: []
  });
  return next;
}

export function requestApproval(state, projectId) {
  const project = getProject(state, projectId);
  if (project.approvalStatus === 'approved') throw new Error('이미 승인된 프로젝트입니다.');
  const next = clone(state);
  const target = next.projects.find((item) => item.id === projectId);
  target.approvalStatus = 'pending';
  target.rejectionReason = '';
  next.notifications.push({ id: `notice-${Date.now()}`, type: 'approval', title: '결재 요청이 등록되었습니다', message: `${target.name}의 최종 결재를 요청했습니다.`, read: false });
  return next;
}

export function approveProject(state, projectId) {
  const project = getProject(state, projectId);
  if (project.approvalStatus !== 'pending') throw new Error('결재 요청 상태의 프로젝트만 승인할 수 있습니다.');
  const next = clone(state);
  const target = next.projects.find((item) => item.id === projectId);
  target.approvalStatus = 'approved';
  target.status = 'completed';
  target.approvedBy = state.currentUserId;
  target.approvedAt = new Date().toISOString();
  next.notifications.push({ id: `notice-${Date.now()}`, type: 'approval', title: '프로젝트가 승인되었습니다', message: `${target.name}이(가) 최종 승인되었습니다.`, read: false });
  return next;
}

export function rejectProject(state, projectId, reason) {
  if (!reason?.trim()) throw new Error('반려 사유를 입력해야 합니다.');
  const project = getProject(state, projectId);
  if (project.approvalStatus !== 'pending') throw new Error('결재 요청 상태의 프로젝트만 반려할 수 있습니다.');
  const next = clone(state);
  const target = next.projects.find((item) => item.id === projectId);
  target.approvalStatus = 'rejected';
  target.status = 'active';
  target.rejectionReason = reason.trim();
  next.notifications.push({ id: `notice-${Date.now()}`, type: 'approval', title: '프로젝트가 반려되었습니다', message: reason.trim(), read: false });
  return next;
}

export function getDashboardMetrics(state, now = new Date().toISOString().slice(0, 10)) {
  const openTasks = state.tasks.filter((task) => task.status !== 'done');
  const overdueTasks = openTasks.filter((task) => task.dueDate < now);
  const doneTasks = state.tasks.filter((task) => task.status === 'done');
  return {
    activeProjects: state.projects.filter((project) => project.status === 'active').length,
    overallProgress: state.tasks.length ? Math.round((doneTasks.length / state.tasks.length) * 100) : 0,
    openTasks: openTasks.length,
    overdueTasks: overdueTasks.length,
    dueSoon: openTasks.filter((task) => task.dueDate >= now && task.dueDate <= addDays(now, 7)).length,
    approvalPending: state.projects.filter((project) => project.approvalStatus === 'pending').length
  };
}

function addDays(dateString, amount) {
  const date = new Date(`${dateString}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function filterTasks(state, filters = {}) {
  const now = filters.now ?? new Date().toISOString().slice(0, 10);
  const keyword = filters.keyword?.trim().toLowerCase();
  return state.tasks.filter((task) => {
    const project = getProject(state, task.projectId);
    const comments = (task.comments ?? []).join(' ');
    const searchable = `${task.title} ${task.description} ${comments}`.toLowerCase();
    if (keyword && !searchable.includes(keyword)) return false;
    if (filters.projectId && task.projectId !== filters.projectId) return false;
    if (filters.stageId && task.stageId !== filters.stageId) return false;
    if (filters.departmentId && task.departmentId !== filters.departmentId) return false;
    if (filters.assigneeId && task.assigneeId !== filters.assigneeId) return false;
    if (filters.status && task.status !== filters.status) return false;
    if (filters.priority && task.priority !== filters.priority) return false;
    if (filters.overdue === true && (task.status === 'done' || task.dueDate >= now)) return false;
    if (filters.approvalStatus && project.approvalStatus !== filters.approvalStatus) return false;
    return true;
  });
}

export function setNotificationPreference(state, type, enabled) {
  if (!(type in state.notificationSettings)) throw new Error('알림 설정 항목을 찾을 수 없습니다.');
  const next = clone(state);
  next.notificationSettings[type] = Boolean(enabled);
  return next;
}

export function serializeState(state) {
  return JSON.stringify(state);
}

export function deserializeState(serialized) {
  const parsed = JSON.parse(serialized);
  if (!parsed || !Array.isArray(parsed.projects) || !Array.isArray(parsed.tasks)) throw new Error('상태 데이터가 올바르지 않습니다.');
  return parsed;
}
