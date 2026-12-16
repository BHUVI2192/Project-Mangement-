import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Archive, ArchiveRestore, Edit3, Trash2 } from 'lucide-react';
import { ConfirmDialog } from './ConfirmDialog';
import { useToast } from '../contexts/ToastContext';
import { apiClient } from '../services/apiClient';
import type { MemberRole, Project, Task } from '../types';
import { calculateProjectProgress, formatShortDate } from '../utils/projectMetrics';

interface ProjectOverviewTabProps {
  project: Project;
  tasks: Task[];
  memberRole: MemberRole;
  onProjectUpdated: (project: Project) => void;
}

export function ProjectOverviewTab({
  project,
  tasks,
  memberRole,
  onProjectUpdated,
}: ProjectOverviewTabProps) {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const isOwner = memberRole === 'owner';

  const progress = calculateProjectProgress(tasks);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(project.name);
  const [subject, setSubject] = useState(project.subject);
  const [description, setDescription] = useState(project.description);
  const [startDate, setStartDate] = useState(project.start_date);
  const [deadline, setDeadline] = useState(project.deadline);
  const [saving, setSaving] = useState(false);

  const [confirmArchiveOpen, setConfirmArchiveOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deadline < startDate) {
      showToast('Deadline must be on or after the start date', 'error');
      return;
    }
    setSaving(true);
    try {
      const updated = await apiClient.updateProject(project.id, {
        name: name.trim(),
        subject: subject.trim(),
        description: description.trim(),
        start_date: startDate,
        deadline,
      });
      onProjectUpdated({ ...project, ...updated });
      setEditing(false);
      showToast('Project details updated', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update project', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleArchive = async () => {
    setActionBusy(true);
    const nextStatus = project.status === 'active' ? 'archived' : 'active';
    try {
      const updated = await apiClient.updateProject(project.id, { status: nextStatus });
      onProjectUpdated({ ...project, ...updated });
      setConfirmArchiveOpen(false);
      showToast(
        nextStatus === 'archived' ? 'Project archived' : 'Project restored to active',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update project status', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeleteProject = async () => {
    setActionBusy(true);
    try {
      await apiClient.deleteProject(project.id);
      showToast('Project deleted permanently', 'success');
      navigate('/projects');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete project', 'error');
      setActionBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Progress Section */}
      <section className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#171717] dark:text-[#F4F4F5]">
              Project progress
            </h2>
            <p className="text-xs text-[#737373] dark:text-[#A1A1AA] mt-0.5">
              Calculated from completed tasks relative to total tasks
            </p>
          </div>
          <span className="font-mono-tabular text-2xl font-semibold text-[#171717] dark:text-[#F4F4F5]">
            {progress.progressPercentage}%
          </span>
        </div>

        <div
          role="progressbar"
          aria-valuenow={progress.progressPercentage}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2 w-full rounded-full bg-[#E5E7EB] dark:bg-[#2A2D32] overflow-hidden"
        >
          <div
            className="h-full rounded-full bg-[#4F46E5] dark:bg-[#818CF8] transition-all duration-200"
            style={{ width: `${progress.progressPercentage}%` }}
          />
        </div>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-5 border-t border-[#E5E7EB] dark:border-[#2A2D32]">
          <div>
            <p className="text-xs text-[#737373] dark:text-[#A1A1AA]">Total tasks</p>
            <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#171717] dark:text-[#F4F4F5]">
              {progress.totalTasks}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#737373] dark:text-[#A1A1AA]">Completed</p>
            <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#171717] dark:text-[#F4F4F5]">
              {progress.completedTasks}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#737373] dark:text-[#A1A1AA]">In progress</p>
            <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#171717] dark:text-[#F4F4F5]">
              {progress.inProgressTasks}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#737373] dark:text-[#A1A1AA]">Pending</p>
            <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#171717] dark:text-[#F4F4F5]">
              {progress.pendingTasks}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#737373] dark:text-[#A1A1AA]">Overdue</p>
            <p
              className={`mt-1 font-mono-tabular text-lg font-semibold ${
                progress.overdueTasks > 0
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-[#171717] dark:text-[#F4F4F5]'
              }`}
            >
              {progress.overdueTasks}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#737373] dark:text-[#A1A1AA]">Deadline</p>
            <p className="mt-1 font-mono-tabular text-sm font-semibold text-[#171717] dark:text-[#F4F4F5] pt-0.5">
              {formatShortDate(project.deadline)}
            </p>
          </div>
        </div>
      </section>

      {/* Details & Owner Controls */}
      <section className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E5E7EB] dark:border-[#2A2D32]">
          <div>
            <h2 className="font-display text-base font-semibold text-[#171717] dark:text-[#F4F4F5]">
              Project details
            </h2>
            <p className="text-xs text-[#737373] dark:text-[#A1A1AA] mt-0.5">
              {project.subject} · {formatShortDate(project.start_date)} to{' '}
              {formatShortDate(project.deadline)}
            </p>
          </div>

          {isOwner && !editing && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] text-[#171717] dark:text-[#F4F4F5] hover:bg-[#F8F9FA] dark:hover:bg-[#111315]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmArchiveOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] text-[#171717] dark:text-[#F4F4F5] hover:bg-[#F8F9FA] dark:hover:bg-[#111315]"
              >
                {project.status === 'active' ? (
                  <>
                    <Archive className="h-3.5 w-3.5" />
                    <span>Archive</span>
                  </>
                ) : (
                  <>
                    <ArchiveRestore className="h-3.5 w-3.5" />
                    <span>Restore</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>

        {editing ? (
          <form onSubmit={handleSaveDetails} className="mt-5 space-y-4 max-w-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="edit-project-name"
                  className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
                >
                  Project name
                </label>
                <input
                  id="edit-project-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
                />
              </div>
              <div>
                <label
                  htmlFor="edit-project-subject"
                  className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
                >
                  Subject or course
                </label>
                <input
                  id="edit-project-subject"
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="edit-project-desc"
                className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
              >
                Description
              </label>
              <textarea
                id="edit-project-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="edit-project-start"
                  className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
                >
                  Start date
                </label>
                <input
                  id="edit-project-start"
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
                />
              </div>
              <div>
                <label
                  htmlFor="edit-project-deadline"
                  className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
                >
                  Deadline
                </label>
                <input
                  id="edit-project-deadline"
                  type="date"
                  required
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-medium rounded-md bg-[#4F46E5] hover:bg-[#4338CA] dark:bg-[#818CF8] dark:text-[#111315] text-white disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save changes'}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-4 py-2 text-sm font-medium rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] text-[#171717] dark:text-[#F4F4F5]"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-5 space-y-3">
            <p className="text-sm leading-relaxed text-[#171717] dark:text-[#F4F4F5] whitespace-pre-wrap">
              {project.description || 'No project description provided yet.'}
            </p>
            <p className="text-xs text-[#737373] dark:text-[#A1A1AA]">
              Status: <span className="capitalize font-medium">{project.status}</span>
            </p>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirmArchiveOpen}
        title={project.status === 'active' ? 'Archive project' : 'Restore project'}
        description={
          project.status === 'active'
            ? `Archiving "${project.name}" marks it inactive and prevents new invitation joins.`
            : `Restoring "${project.name}" sets the project back to active.`
        }
        confirmLabel={project.status === 'active' ? 'Archive project' : 'Restore project'}
        destructive={false}
        busy={actionBusy}
        onConfirm={handleToggleArchive}
        onCancel={() => setConfirmArchiveOpen(false)}
      />

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete project permanently"
        description={`Deleting "${project.name}" removes all tasks, team memberships, discussions, and faculty feedback permanently.`}
        confirmLabel="Delete project"
        busy={actionBusy}
        onConfirm={handleDeleteProject}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}
