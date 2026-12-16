import React, { useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  AlertCircle,
  Calendar,
  Edit2,
  GripVertical,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Avatar } from './Avatar';
import { ConfirmDialog } from './ConfirmDialog';
import { useToast } from '../contexts/ToastContext';
import { apiClient } from '../services/apiClient';
import type {
  MemberRole,
  ProjectMember,
  Task,
  TaskPriority,
  TaskStatus,
} from '../types';
import {
  computeTaskMove,
  formatShortDate,
  isTaskOverdue,
} from '../utils/projectMetrics';

interface KanbanBoardProps {
  projectId: string;
  tasks: Task[];
  members: ProjectMember[];
  currentUserId: string;
  memberRole: MemberRole;
  onTasksChange: (tasks: Task[]) => void;
}

const COLUMNS: Array<{ id: TaskStatus; label: string }> = [
  { id: 'todo', label: 'To Do' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'done', label: 'Done' },
];

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  high: 'text-red-700 dark:text-red-400',
  medium: 'text-amber-700 dark:text-amber-400',
  low: 'text-[#737373] dark:text-[#A1A1AA]',
};

interface TaskCardProps {
  task: Task;
  canEdit: boolean;
  canDelete: boolean;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  isOverlay?: boolean;
}

function TaskCard({
  task,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
  isOverlay = false,
}: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    disabled: !canEdit || isOverlay,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const overdue = isTaskOverdue(task);

  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      style={isOverlay ? undefined : style}
      data-testid={`task-card-${task.id}`}
      className={`rounded-lg border bg-[#FFFFFF] dark:bg-[#191C20] p-3.5 transition-colors ${
        overdue
          ? 'border-red-300 dark:border-red-800/70'
          : 'border-[#E5E7EB] dark:border-[#2A2D32]'
      } ${isOverlay ? 'shadow-md' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0 flex-1">
          {canEdit && (
            <button
              type="button"
              aria-label={`Drag task "${task.title}"`}
              {...attributes}
              {...listeners}
              className="mt-0.5 p-0.5 text-[#737373] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-[#F4F4F5] cursor-grab active:cursor-grabbing shrink-0"
            >
              <GripVertical className="h-4 w-4" />
            </button>
          )}
          <h4 className="text-sm font-medium text-[#171717] dark:text-[#F4F4F5] leading-snug break-words">
            {task.title}
          </h4>
        </div>

        {(canEdit || canDelete) && (
          <div className="flex items-center gap-1 shrink-0">
            {canEdit && (
              <button
                type="button"
                onClick={() => onEdit(task)}
                aria-label={`Edit task "${task.title}"`}
                className="p-1 rounded text-[#737373] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-[#F4F4F5]"
              >
                <Edit2 className="h-3.5 w-3.5" />
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => onDelete(task)}
                aria-label={`Delete task "${task.title}"`}
                className="p-1 rounded text-[#737373] dark:text-[#A1A1AA] hover:text-red-600 dark:hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {task.description && (
        <p className="mt-1.5 text-xs text-[#737373] dark:text-[#A1A1AA] line-clamp-2 leading-relaxed">
          {task.description}
        </p>
      )}

      <div className="mt-3 pt-2.5 border-t border-[#E5E7EB]/70 dark:border-[#2A2D32]/70 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`font-medium capitalize ${PRIORITY_STYLES[task.priority]}`}>
            {task.priority}
          </span>
          {task.due_date && (
            <>
              <span aria-hidden="true" className="text-[#737373] dark:text-[#A1A1AA]">
                ·
              </span>
              <span
                className={`inline-flex items-center gap-1 font-mono-tabular whitespace-nowrap ${
                  overdue
                    ? 'text-red-600 dark:text-red-400 font-medium'
                    : 'text-[#737373] dark:text-[#A1A1AA]'
                }`}
              >
                {overdue ? (
                  <AlertCircle className="h-3 w-3 shrink-0" />
                ) : (
                  <Calendar className="h-3 w-3 shrink-0" />
                )}
                {overdue ? `Overdue (${formatShortDate(task.due_date)})` : formatShortDate(task.due_date)}
              </span>
            </>
          )}
        </div>

        {task.assignee ? (
          <div className="flex items-center gap-1.5 shrink-0" title={task.assignee.full_name}>
            <Avatar name={task.assignee.full_name} url={task.assignee.avatar_url} size="sm" />
          </div>
        ) : (
          <span className="text-[#737373] dark:text-[#A1A1AA] shrink-0">Unassigned</span>
        )}
      </div>
    </div>
  );
}

function KanbanColumn({
  id,
  label,
  tasks,
  canEditTask,
  canDeleteTask,
  onEdit,
  onDelete,
}: {
  id: TaskStatus;
  label: string;
  tasks: Task[];
  canEditTask: (task: Task) => boolean;
  canDeleteTask: (task: Task) => boolean;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <section
      ref={setNodeRef}
      aria-label={`${label} column`}
      className={`rounded-lg border p-3.5 flex flex-col min-h-[420px] transition-colors ${
        isOver
          ? 'border-[#4F46E5] dark:border-[#818CF8] bg-[#4F46E5]/[0.03] dark:bg-[#818CF8]/[0.04]'
          : 'border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315]'
      }`}
    >
      <div className="flex items-center justify-between mb-3 px-0.5">
        <h3 className="text-sm font-semibold text-[#171717] dark:text-[#F4F4F5]">{label}</h3>
        <span className="text-xs font-mono-tabular text-[#737373] dark:text-[#A1A1AA]">
          {tasks.length}
        </span>
      </div>

      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2.5 flex-1">
          {tasks.length === 0 ? (
            <div className="h-24 rounded-md border border-dashed border-[#E5E7EB] dark:border-[#2A2D32] flex items-center justify-center text-xs text-[#737373] dark:text-[#A1A1AA]">
              No tasks in {label}
            </div>
          ) : (
            tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                canEdit={canEditTask(task)}
                canDelete={canDeleteTask(task)}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))
          )}
        </div>
      </SortableContext>
    </section>
  );
}

export function KanbanBoard({
  projectId,
  tasks,
  members,
  currentUserId,
  memberRole,
  onTasksChange,
}: KanbanBoardProps) {
  const { showToast } = useToast();
  const isReadOnlyMentor = memberRole === 'mentor';
  const studentMembers = useMemo(
    () => members.filter((m) => m.member_role === 'owner' || m.member_role === 'member'),
    [members]
  );

  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [activeDragTask, setActiveDragTask] = useState<Task | null>(null);

  // Task Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState<string>('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [dueDate, setDueDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Delete confirmation state
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const canEditTask = (task: Task): boolean => {
    if (memberRole === 'owner') return true;
    if (memberRole === 'member') {
      return task.assigned_to === currentUserId || task.created_by === currentUserId;
    }
    return false;
  };

  const canDeleteTask = (task: Task): boolean => {
    if (memberRole === 'owner') return true;
    if (memberRole === 'member') {
      return (
        task.created_by === currentUserId &&
        (task.assigned_to === null || task.assigned_to === currentUserId)
      );
    }
    return false;
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (assigneeFilter === 'unassigned' && task.assigned_to !== null) return false;
      if (
        assigneeFilter !== 'all' &&
        assigneeFilter !== 'unassigned' &&
        task.assigned_to !== assigneeFilter
      ) {
        return false;
      }
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) {
        return false;
      }
      return true;
    });
  }, [tasks, assigneeFilter, priorityFilter]);

  const tasksByColumn = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = { todo: [], in_progress: [], done: [] };
    for (const task of filteredTasks) {
      map[task.status].push(task);
    }
    for (const col of COLUMNS) {
      map[col.id].sort((a, b) => a.position - b.position);
    }
    return map;
  }, [filteredTasks]);

  const openCreateModal = () => {
    setEditingTask(null);
    setTitle('');
    setDescription('');
    setAssignedTo(memberRole === 'member' ? currentUserId : '');
    setPriority('medium');
    setStatus('todo');
    setDueDate('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description || '');
    setAssignedTo(task.assigned_to || '');
    setPriority(task.priority);
    setStatus(task.status);
    setDueDate(task.due_date || '');
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Task title is required');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      const assigneeValue = assignedTo === '' ? null : assignedTo;
      if (editingTask) {
        const updated = await apiClient.updateTask(editingTask.id, {
          title: title.trim(),
          description: description.trim(),
          assigned_to: assigneeValue,
          priority,
          status,
          due_date: dueDate || null,
        });
        onTasksChange(tasks.map((t) => (t.id === updated.id ? updated : t)));
        showToast('Task updated', 'success');
      } else {
        const created = await apiClient.createTask(projectId, {
          title: title.trim(),
          description: description.trim(),
          assigned_to: assigneeValue,
          priority,
          status,
          due_date: dueDate || null,
        });
        onTasksChange([...tasks, created]);
        showToast('Task created', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save task');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTask) return;
    setDeletingBusy(true);
    try {
      await apiClient.deleteTask(deletingTask.id);
      onTasksChange(tasks.filter((t) => t.id !== deletingTask.id));
      showToast('Task deleted', 'success');
      setDeletingTask(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete task', 'error');
    } finally {
      setDeletingBusy(false);
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    const found = tasks.find((t) => t.id === String(event.active.id)) || null;
    setActiveDragTask(found);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveDragTask(null);
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    const activeTask = tasks.find((t) => t.id === activeId);
    if (!activeTask || !canEditTask(activeTask)) return;

    let targetStatus: TaskStatus = activeTask.status;
    let targetIndex: number | undefined;

    if (overId === 'todo' || overId === 'in_progress' || overId === 'done') {
      targetStatus = overId;
    } else {
      const overTask = tasks.find((t) => t.id === overId);
      if (!overTask) return;
      targetStatus = overTask.status;
      const colTasks = tasks
        .filter((t) => t.status === targetStatus && t.id !== activeId)
        .sort((a, b) => a.position - b.position);
      const foundIdx = colTasks.findIndex((t) => t.id === overId);
      targetIndex = foundIdx >= 0 ? foundIdx : colTasks.length;
    }

    if (
      activeTask.status === targetStatus &&
      (targetIndex === undefined || activeTask.position === targetIndex)
    ) {
      return;
    }

    const previousTasks = tasks;
    const { nextTasks, nextPosition } = computeTaskMove(
      tasks,
      activeId,
      targetStatus,
      targetIndex
    );

    // Optimistic update
    onTasksChange(nextTasks);

    try {
      const updated = await apiClient.updateTask(activeId, {
        status: targetStatus,
        position: nextPosition,
      });
      onTasksChange(nextTasks.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      // Restore previous UI state on failure
      onTasksChange(previousTasks);
      showToast(
        err instanceof Error
          ? err.message
          : 'Could not save task move. Previous board state restored.',
        'error'
      );
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label htmlFor="filter-assignee" className="sr-only">
              Filter by assignee
            </label>
            <select
              id="filter-assignee"
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] px-3 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
            >
              <option value="all">All assignees</option>
              <option value="unassigned">Unassigned</option>
              {studentMembers.map((m) => (
                <option key={m.user_id} value={m.user_id}>
                  {m.profile.full_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-priority" className="sr-only">
              Filter by priority
            </label>
            <select
              id="filter-priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] px-3 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
            >
              <option value="all">All priorities</option>
              <option value="high">High priority</option>
              <option value="medium">Medium priority</option>
              <option value="low">Low priority</option>
            </select>
          </div>
        </div>

        {!isReadOnlyMentor ? (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-[#4F46E5] hover:bg-[#4338CA] dark:bg-[#818CF8] dark:text-[#111315] dark:hover:bg-[#6366F1] text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>New task</span>
          </button>
        ) : (
          <p className="text-xs text-[#737373] dark:text-[#A1A1AA]">
            Read-only board view for faculty mentors
          </p>
        )}
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {COLUMNS.map((col) => (
            <KanbanColumn
              key={col.id}
              id={col.id}
              label={col.label}
              tasks={tasksByColumn[col.id]}
              canEditTask={canEditTask}
              canDeleteTask={canDeleteTask}
              onEdit={openEditModal}
              onDelete={setDeletingTask}
            />
          ))}
        </div>

        <DragOverlay>
          {activeDragTask ? (
            <TaskCard
              task={activeDragTask}
              canEdit={false}
              canDelete={false}
              onEdit={() => {}}
              onDelete={() => {}}
              isOverlay
            />
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Create / Edit Task Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="task-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-lg rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h2
                id="task-modal-title"
                className="font-display text-lg font-semibold text-[#171717] dark:text-[#F4F4F5]"
              >
                {editingTask ? 'Edit task' : 'Create task'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close task dialog"
                className="p-1 text-[#737373] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-[#F4F4F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-4 rounded-md border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-sm text-red-700 dark:text-red-300"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveTask} className="space-y-4">
              <div>
                <label
                  htmlFor="task-title"
                  className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
                >
                  Task title
                </label>
                <input
                  id="task-title"
                  type="text"
                  required
                  maxLength={200}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Implement user authentication routes"
                  className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
                />
              </div>

              <div>
                <label
                  htmlFor="task-description"
                  className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
                >
                  Description
                </label>
                <textarea
                  id="task-description"
                  rows={3}
                  maxLength={2000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional acceptance notes or deliverables"
                  className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="task-assignee"
                    className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
                  >
                    Assigned student
                  </label>
                  <select
                    id="task-assignee"
                    value={assignedTo}
                    disabled={memberRole === 'member'}
                    onChange={(e) => setAssignedTo(e.target.value)}
                    className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3 py-2 text-sm text-[#171717] dark:text-[#F4F4F5] disabled:opacity-60"
                  >
                    <option value="">Unassigned</option>
                    {studentMembers.map((m) => (
                      <option key={m.user_id} value={m.user_id}>
                        {m.profile.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="task-priority"
                    className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
                  >
                    Priority
                  </label>
                  <select
                    id="task-priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="task-status"
                    className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
                  >
                    Column status
                  </label>
                  <select
                    id="task-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TaskStatus)}
                    className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
                  >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="task-due-date"
                    className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
                  >
                    Due date
                  </label>
                  <input
                    id="task-due-date"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] text-[#171717] dark:text-[#F4F4F5] hover:bg-[#F8F9FA] dark:hover:bg-[#111315]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium rounded-md bg-[#4F46E5] hover:bg-[#4338CA] dark:bg-[#818CF8] dark:text-[#111315] text-white disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingTask ? 'Save changes' : 'Create task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deletingTask)}
        title="Delete task"
        description={
          deletingTask
            ? `Are you sure you want to delete "${deletingTask.title}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete task"
        busy={deletingBusy}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingTask(null)}
      />
    </div>
  );
}
