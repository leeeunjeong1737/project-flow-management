import test from 'node:test';
import assert from 'node:assert/strict';
import {
  approveProject,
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
  transferTask,
  canEditDepartment,
  canEditProject,
  updateDepartment,
  updateProject
} from '../src/state.js';

test('moves an open task between workflow statuses', () => {
  const state = createInitialState();
  const next = moveTask(state, 'task-brand-copy', 'in-progress');
  assert.equal(next.tasks.find((task) => task.id === 'task-brand-copy').status, 'in-progress');
  assert.equal(state.tasks.find((task) => task.id === 'task-brand-copy').status, 'todo');
});

test('transfers a task to another department and records the handoff', () => {
  const state = createInitialState();
  const next = transferTask(state, 'task-brand-copy', 'dept-design', 'user-jiho', '시안 검토 요청');
  const task = next.tasks.find((item) => item.id === 'task-brand-copy');
  assert.equal(task.departmentId, 'dept-design');
  assert.equal(task.assigneeId, 'user-jiho');
  assert.deepEqual(task.handoffHistory.at(-1), {
    fromDepartmentId: 'dept-marketing',
    toDepartmentId: 'dept-design',
    fromAssigneeId: 'user-minseo',
    toAssigneeId: 'user-jiho',
    note: '시안 검토 요청',
    changedBy: 'user-minseo'
  });
  assert.equal(next.notifications.at(-1).type, 'handoff');
});

test('requires both start and due dates when creating a task', () => {
  const state = createInitialState();
  assert.throws(() => createTask(state, { title: '날짜 없는 업무' }), /시작일과 마감일/);
  const next = createTask(state, {
    projectId: 'project-brand',
    stageId: 'stage-plan',
    title: '신규 업무',
    departmentId: 'dept-marketing',
    assigneeId: 'user-minseo',
    startDate: '2026-12-05',
    dueDate: '2026-12-08',
    priority: 'medium'
  });
  assert.equal(next.tasks.at(-1).title, '신규 업무');
  assert.throws(() => createTask(state, {
    projectId: 'project-brand', stageId: 'stage-plan', title: '부서 불일치 업무', departmentId: 'dept-marketing', assigneeId: 'user-jiho',
    startDate: '2026-12-05', dueDate: '2026-12-08', priority: 'medium'
  }), /담당 부서/);
});

test('requires the project owner or department lead for editing permissions', () => {
  const state = createInitialState();
  assert.equal(canEditProject(state, 'project-brand', 'user-minseo'), true);
  assert.equal(canEditProject(state, 'project-brand', 'user-jiho'), false);
  assert.equal(canEditDepartment(state, 'dept-marketing', 'user-minseo'), true);
  assert.equal(canEditDepartment(state, 'dept-marketing', 'user-jiho'), false);
});

test('allows only responsible users to update project and department details', () => {
  const state = createInitialState();
  const next = updateProject(state, 'project-brand', 'user-minseo', { name: '브랜드 리뉴얼 2.0' });
  assert.equal(next.projects.find((project) => project.id === 'project-brand').name, '브랜드 리뉴얼 2.0');
  assert.throws(() => updateProject(state, 'project-brand', 'user-jiho', { name: '변경 불가' }), /권한/);
  const updatedDepartment = updateDepartment(state, 'dept-marketing', 'user-minseo', { name: '브랜드마케팅팀' });
  assert.equal(updatedDepartment.departments.find((department) => department.id === 'dept-marketing').name, '브랜드마케팅팀');
  assert.throws(() => updateDepartment(state, 'dept-marketing', 'user-jiho', { name: '변경 불가' }), /권한/);
});

test('creates a project with the creator as final owner and custom stages', () => {
  const state = createInitialState();
  const next = createProject(state, 'user-minseo', {
    name: '신규 캠페인',
    description: '내년 캠페인 준비',
    departmentId: 'dept-marketing',
    stages: ['준비', '실행', '리뷰']
  });
  const project = next.projects.at(-1);
  assert.equal(project.name, '신규 캠페인');
  assert.equal(project.ownerId, 'user-minseo');
  assert.deepEqual(project.stages.map((stage) => stage.name), ['준비', '실행', '리뷰']);
});

test('does not mutate tasks after a project is approved', () => {
  let state = requestApproval(createInitialState(), 'project-brand');
  state = approveProject(state, 'project-brand');
  assert.throws(() => moveTask(state, 'task-brand-copy', 'done'), /승인된 프로젝트/);
  assert.equal(state.projects.find((project) => project.id === 'project-brand').approvalStatus, 'approved');
});

test('supports approval and rejection with an audit-friendly result', () => {
  let state = requestApproval(createInitialState(), 'project-brand');
  assert.equal(state.projects.find((project) => project.id === 'project-brand').approvalStatus, 'pending');
  state = rejectProject(state, 'project-brand', '메인 비주얼 검토가 필요합니다.');
  const project = state.projects.find((item) => item.id === 'project-brand');
  assert.equal(project.approvalStatus, 'rejected');
  assert.equal(project.rejectionReason, '메인 비주얼 검토가 필요합니다.');
});

test('counts overdue open tasks in dashboard metrics', () => {
  const metrics = getDashboardMetrics(createInitialState(), '2026-12-03');
  assert.equal(metrics.overdueTasks, 1);
  assert.equal(metrics.approvalPending, 1);
  assert.equal(metrics.openTasks, 3);
});

test('filters tasks by keyword, status, department, priority, and overdue state', () => {
  const state = createInitialState();
  assert.equal(filterTasks(state, { keyword: '카피' }).length, 1);
  assert.equal(filterTasks(state, { status: 'in-progress' }).length, 2);
  assert.equal(filterTasks(state, { departmentId: 'dept-design', priority: 'high' }).length, 1);
  assert.equal(filterTasks(state, { overdue: true, now: '2026-12-03' }).length, 1);
});

test('round-trips state for session storage', () => {
  const state = createInitialState();
  const restored = deserializeState(serializeState(state));
  assert.deepEqual(restored, state);
});
