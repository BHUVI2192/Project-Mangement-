import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Trash2 } from 'lucide-react';
import { Avatar } from './Avatar';
import { ConfirmDialog } from './ConfirmDialog';
import { SkeletonBlock } from './Skeleton';
import { useToast } from '../contexts/ToastContext';
import { apiClient } from '../services/apiClient';
import type { FeedbackEntry, MemberRole } from '../types';
import { formatDateTime } from '../utils/projectMetrics';

interface ProjectFeedbackTabProps {
  projectId: string;
  memberRole: MemberRole;
  currentUserId: string;
}

export function ProjectFeedbackTab({
  projectId,
  memberRole,
  currentUserId,
}: ProjectFeedbackTabProps) {
  const { showToast } = useToast();
  const isMentor = memberRole === 'mentor';

  const [entries, setEntries] = useState<FeedbackEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [newContent, setNewContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [deletingEntry, setDeletingEntry] = useState<FeedbackEntry | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const loadFeedback = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiClient.listFeedback(projectId);
      setEntries(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load feedback', 'error');
    } finally {
      setLoading(false);
    }
  }, [projectId, showToast]);

  useEffect(() => {
    loadFeedback();
  }, [loadFeedback]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim()) return;
    setSubmitting(true);
    try {
      const created = await apiClient.createFeedback(projectId, newContent.trim());
      setEntries((prev) => [created, ...prev]);
      setNewContent('');
      showToast('Feedback submitted', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit feedback', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (feedbackId: string) => {
    if (!editingContent.trim()) return;
    setSavingEdit(true);
    try {
      const updated = await apiClient.updateFeedback(feedbackId, editingContent.trim());
      setEntries((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
      setEditingId(null);
      showToast('Feedback updated', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update feedback', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingEntry) return;
    setDeletingBusy(true);
    try {
      await apiClient.deleteFeedback(deletingEntry.id);
      setEntries((prev) => prev.filter((f) => f.id !== deletingEntry.id));
      showToast('Feedback deleted', 'success');
      setDeletingEntry(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete feedback', 'error');
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {isMentor && (
        <section className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-6">
          <h2 className="font-display text-base font-semibold text-[#171717] dark:text-[#F4F4F5]">
            Submit mentor feedback
          </h2>
          <p className="text-xs text-[#737373] dark:text-[#A1A1AA] mt-0.5 mb-4">
            Share milestone guidance, architectural review notes, or recommendations for the team.
          </p>
          <form onSubmit={handleSubmit} className="space-y-3">
            <label htmlFor="mentor-feedback-input" className="sr-only">
              Feedback content
            </label>
            <textarea
              id="mentor-feedback-input"
              rows={4}
              maxLength={4000}
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="Write constructive feedback on project progress and task completion..."
              className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3.5 py-2.5 text-sm text-[#171717] dark:text-[#F4F4F5]"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting || !newContent.trim()}
                className="px-4 py-2 text-sm font-medium rounded-md bg-[#4F46E5] hover:bg-[#4338CA] dark:bg-[#818CF8] dark:text-[#111315] text-white disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Post feedback'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20]">
        <div className="px-6 py-4 border-b border-[#E5E7EB] dark:border-[#2A2D32]">
          <h2 className="font-display text-base font-semibold text-[#171717] dark:text-[#F4F4F5]">
            Faculty mentor feedback
          </h2>
          <p className="text-xs text-[#737373] dark:text-[#A1A1AA] mt-0.5">
            {entries.length} {entries.length === 1 ? 'review note' : 'review notes'}
          </p>
        </div>

        {loading ? (
          <div className="p-6 space-y-4">
            <SkeletonBlock className="h-20 w-full" />
            <SkeletonBlock className="h-20 w-full" />
          </div>
        ) : entries.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#737373] dark:text-[#A1A1AA]">
            {isMentor
              ? 'You have not posted any feedback on this project yet.'
              : 'No faculty mentor feedback has been submitted yet.'}
          </div>
        ) : (
          <ul className="divide-y divide-[#E5E7EB] dark:divide-[#2A2D32]">
            {entries.map((entry) => {
              const canManage = isMentor && entry.faculty_id === currentUserId;
              const isEditing = editingId === entry.id;

              return (
                <li key={entry.id} className="p-6 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Avatar
                        name={entry.faculty?.full_name || 'Faculty Mentor'}
                        url={entry.faculty?.avatar_url}
                        size="md"
                      />
                      <div>
                        <p className="text-sm font-medium text-[#171717] dark:text-[#F4F4F5]">
                          {entry.faculty?.full_name || 'Faculty Mentor'}
                        </p>
                        <p className="text-xs font-mono-tabular text-[#737373] dark:text-[#A1A1AA]">
                          {formatDateTime(entry.created_at)}
                          {entry.updated_at !== entry.created_at ? ' · Edited' : ''}
                        </p>
                      </div>
                    </div>

                    {canManage && !isEditing && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(entry.id);
                            setEditingContent(entry.content);
                          }}
                          aria-label="Edit feedback"
                          className="p-1.5 rounded text-[#737373] dark:text-[#A1A1AA] hover:text-[#171717] dark:hover:text-[#F4F4F5]"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingEntry(entry)}
                          aria-label="Delete feedback"
                          className="p-1.5 rounded text-[#737373] dark:text-[#A1A1AA] hover:text-red-600 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="space-y-3">
                      <textarea
                        rows={3}
                        value={editingContent}
                        onChange={(e) => setEditingContent(e.target.value)}
                        className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={savingEdit}
                          onClick={() => handleSaveEdit(entry.id)}
                          className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-[#4F46E5] text-white dark:bg-[#818CF8] dark:text-[#111315]"
                        >
                          {savingEdit ? 'Saving...' : 'Save changes'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-3.5 py-1.5 text-xs font-medium rounded-md border border-[#E5E7EB] dark:border-[#2A2D32]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-[#171717] dark:text-[#F4F4F5] whitespace-pre-wrap leading-relaxed">
                      {entry.content}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deletingEntry)}
        title="Delete feedback"
        description="Are you sure you want to delete this feedback entry?"
        confirmLabel="Delete feedback"
        busy={deletingBusy}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingEntry(null)}
      />
    </div>
  );
}
