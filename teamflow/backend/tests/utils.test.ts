import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateInvitationCode,
  hashInvitationCode,
  normalizeInvitationCode,
} from '../src/utils/invitationCode.js';
import {
  calculateProjectProgress,
  isTaskOverdue,
} from '../src/utils/projectCalculations.js';

test('invitation code generator formats TF-XXXX-XXXX with high entropy', () => {
  const code1 = generateInvitationCode();
  const code2 = generateInvitationCode();

  assert.match(code1, /^TF-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.match(code2, /^TF-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.notEqual(code1, code2);
});

test('invitation code normalization and hashing is deterministic and case-insensitive', () => {
  const raw = ' tf-7k9p-3m2x ';
  assert.equal(normalizeInvitationCode(raw), 'TF-7K9P-3M2X');
  assert.equal(hashInvitationCode(raw), hashInvitationCode('TF-7K9P-3M2X'));
  assert.equal(hashInvitationCode('TF-7K9P-3M2X').length, 64);
});

test('project progress returns 0% when there are no tasks', () => {
  const summary = calculateProjectProgress([]);
  assert.deepEqual(summary, {
    totalTasks: 0,
    completedTasks: 0,
    inProgressTasks: 0,
    pendingTasks: 0,
    overdueTasks: 0,
    progressPercentage: 0,
  });
});

test('project progress calculates completed percentage and overdue counts accurately', () => {
  const refDate = new Date('2026-04-15T12:00:00Z');
  const tasks = [
    { status: 'done' as const, due_date: '2026-04-01' }, // done tasks are never overdue
    { status: 'done' as const, due_date: '2026-04-20' },
    { status: 'in_progress' as const, due_date: '2026-04-10' }, // overdue
    { status: 'todo' as const, due_date: '2026-04-20' }, // not overdue
  ];

  const summary = calculateProjectProgress(tasks, refDate);
  assert.equal(summary.totalTasks, 4);
  assert.equal(summary.completedTasks, 2);
  assert.equal(summary.inProgressTasks, 1);
  assert.equal(summary.pendingTasks, 1);
  assert.equal(summary.overdueTasks, 1);
  assert.equal(summary.progressPercentage, 50);
  assert.equal(isTaskOverdue(tasks[0], refDate), false);
  assert.equal(isTaskOverdue(tasks[2], refDate), true);
});
