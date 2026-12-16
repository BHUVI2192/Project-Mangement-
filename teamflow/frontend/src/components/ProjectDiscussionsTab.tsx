import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Send, Trash2 } from 'lucide-react';
import { Avatar } from './Avatar';
import { ConfirmDialog } from './ConfirmDialog';
import { SkeletonBlock } from './Skeleton';
import { useToast } from '../contexts/ToastContext';
import { apiClient } from '../services/apiClient';
import type { DiscussionMessage } from '../types';
import { formatDateTime } from '../utils/projectMetrics';

interface ProjectDiscussionsTabProps {
  projectId: string;
  currentUserId: string;
}

export function ProjectDiscussionsTab({
  projectId,
  currentUserId,
}: ProjectDiscussionsTabProps) {
  const { showToast } = useToast();
  const [messages, setMessages] = useState<DiscussionMessage[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [content, setContent] = useState('');
  const [posting, setPosting] = useState(false);
  const [deletingMessage, setDeletingMessage] = useState<DiscussionMessage | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const loadMessages = useCallback(
    async (targetPage: number, isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const res = await apiClient.listMessages(projectId, targetPage, 30);
        setMessages(res.items);
        setPage(res.pagination.page);
        setTotalPages(res.pagination.totalPages);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to load messages', 'error');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [projectId, showToast]
  );

  useEffect(() => {
    loadMessages(1);
  }, [loadMessages]);

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setPosting(true);
    try {
      const created = await apiClient.createMessage(projectId, content.trim());
      setMessages((prev) => [...prev, created]);
      setContent('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send message', 'error');
    } finally {
      setPosting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingMessage) return;
    setDeletingBusy(true);
    try {
      await apiClient.deleteMessage(deletingMessage.id);
      setMessages((prev) => prev.filter((m) => m.id !== deletingMessage.id));
      showToast('Message deleted', 'success');
      setDeletingMessage(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete message', 'error');
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <div className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] flex flex-col">
      <div className="px-6 py-4 border-b border-[#E5E7EB] dark:border-[#2A2D32] flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#171717] dark:text-[#F4F4F5]">
            Project discussions
          </h2>
          <p className="text-xs text-[#737373] dark:text-[#A1A1AA] mt-0.5">
            Chronological updates and questions for team members and faculty mentors
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadMessages(page, true)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] text-[#171717] dark:text-[#F4F4F5] hover:bg-[#F8F9FA] dark:hover:bg-[#111315]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="p-6 space-y-4 min-h-[280px] max-h-[520px] overflow-y-auto">
        {loading ? (
          <div className="space-y-4">
            <SkeletonBlock className="h-14 w-3/4" />
            <SkeletonBlock className="h-14 w-2/3" />
          </div>
        ) : messages.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#737373] dark:text-[#A1A1AA]">
            No messages posted yet. Start the discussion below.
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="flex items-start justify-between gap-4 group">
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <Avatar
                  name={msg.sender?.full_name || 'Member'}
                  url={msg.sender?.avatar_url}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-medium text-[#171717] dark:text-[#F4F4F5]">
                      {msg.sender?.full_name || 'Member'}
                    </span>
                    <span className="text-[#737373] dark:text-[#A1A1AA]">·</span>
                    <span className="font-mono-tabular text-[#737373] dark:text-[#A1A1AA]">
                      {formatDateTime(msg.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[#171717] dark:text-[#F4F4F5] whitespace-pre-wrap break-words leading-relaxed">
                    {msg.content}
                  </p>
                </div>
              </div>

              {msg.sender_id === currentUserId && (
                <button
                  type="button"
                  onClick={() => setDeletingMessage(msg)}
                  aria-label="Delete message"
                  className="p-1.5 rounded text-[#737373] dark:text-[#A1A1AA] hover:text-red-600 dark:hover:text-red-400 shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {totalPages > 1 && (
        <div className="px-6 py-2.5 border-t border-[#E5E7EB] dark:border-[#2A2D32] flex items-center justify-between text-xs text-[#737373] dark:text-[#A1A1AA]">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => loadMessages(page - 1)}
              className="px-2.5 py-1 rounded border border-[#E5E7EB] dark:border-[#2A2D32] disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => loadMessages(page + 1)}
              className="px-2.5 py-1 rounded border border-[#E5E7EB] dark:border-[#2A2D32] disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      <form
        onSubmit={handlePost}
        className="p-4 border-t border-[#E5E7EB] dark:border-[#2A2D32] flex items-center gap-3"
      >
        <label htmlFor="discussion-message-input" className="sr-only">
          Write a message
        </label>
        <input
          id="discussion-message-input"
          type="text"
          maxLength={2000}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write a message to your project team..."
          className="flex-1 rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3.5 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
        />
        <button
          type="submit"
          disabled={posting || !content.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-md bg-[#4F46E5] hover:bg-[#4338CA] dark:bg-[#818CF8] dark:text-[#111315] text-white disabled:opacity-60 whitespace-nowrap"
        >
          <Send className="h-3.5 w-3.5" />
          <span>{posting ? 'Posting...' : 'Send'}</span>
        </button>
      </form>

      <ConfirmDialog
        open={Boolean(deletingMessage)}
        title="Delete message"
        description="Are you sure you want to delete this message from the project discussion?"
        confirmLabel="Delete message"
        busy={deletingBusy}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingMessage(null)}
      />
    </div>
  );
}
