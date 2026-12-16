import test from 'node:test';
import assert from 'node:assert/strict';
import type { Task } from '../types';
import {
  calculateProjectProgress,
  computeTaskMove,
  getInitials,
  isTaskOverdue,
  sanitizeAvatarUrl,
} from './projectMetrics';

test('getInitials generates concise 1-2 letter fallbacks', () => {
  assert.equal(getInitials('Aarav Patel'), 'AP');
  assert.equal(getInitials('Elena'), 'EL');
  assert.equal(getInitials('  Maya Lin Chen '), 'MC');
  assert.equal(getInitials(''), 'TF');
});

test('sanitizeAvatarUrl allows http/https and rejects javascript/data URLs', () => {
  assert.equal(sanitizeAvatarUrl('https://example.com/avatar.png'), 'https://example.com/avatar.png');
  assert.equal(sanitizeAvatarUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeAvatarUrl('data:text/html,<script>'), null);
  assert.equal(sanitizeAvatarUrl(''), null);
});

test('calculateProjectProgress returns 0% for empty project and exact ratio otherwise', () => {
  assert.equal(calculateProjectProgress([]).progressPercentage, 0);

  const ref = new Date('2026-04-15T00:00:00Z');
  const result = calculateProjectProgress(
    [
      { status: 'done', due_date: '2026-04-01' },
      { status: 'done', due_date: '2026-04-20' },
      { status: 'todo', due_date: '2026-04-05' },
    ],
    ref
  );

  assert.equal(result.progressPercentage, 67);
  assert.equal(result.overdueTasks, 1);
  assert.equal(isTaskOverdue({ status: 'todo', due_date: '2026-04-05' }, ref), true);
  assert.equal(isTaskOverdue({ status: 'done', due_date: '2026-04-05' }, ref), false);
});

test('computeTaskMove moves task across Kanban columns and updates position cleanly', () => {
  const sampleTasks: Task[] = [
    {
      id: 't1',
      project_id: 'p1',
      created_by: 'u1',
      assigned_to: 'u1',
      title: 'Task 1',
      description: '',
      priority: 'medium',
      status: 'todo',
      position: 0,
      due_date: null,
      created_at: '',
      updated_at: '',
    },
    {
      id: 't2',
      project_id: 'p1',
      created_by: 'u1',
      assigned_to: 'u1',
      title: 'Task 2',
      description: '',
      priority: 'high',
      status: 'in_progress',
      position: 0,
      due_date: null,
      created_at: '',
      updated_at: '',
    },
  ];

  const { nextTasks, nextPosition } = computeTaskMove(sampleTasks, 't1', 'in_progress', 0);
  const moved = nextTasks.find((t) => t.id === 't1');
  const second = nextTasks.find((t) => t.id === 't2');

  assert.equal(nextPosition, 0);
  assert.equal(moved?.status, 'in_progress');
  assert.equal(moved?.position, 0);
  assert.equal(second?.position, 1);
});
