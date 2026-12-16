import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { AppLayout } from '../layouts/AppLayout';
import { apiClient } from '../services/apiClient';

export function NewProjectPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const today = new Date().toISOString().slice(0, 10);
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [deadline, setDeadline] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (profile?.role === 'faculty') {
    return (
      <AppLayout
        title="New Project"
        breadcrumbs={[{ label: 'My Projects', to: '/projects' }, { label: 'New Project' }]}
      >
        <div className="max-w-lg rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-6 space-y-4">
          <h1 className="font-display text-lg font-semibold text-[#171717] dark:text-[#F4F4F5]">
            Student account required
          </h1>
          <p className="text-sm text-[#737373] dark:text-[#A1A1AA]">
            Faculty mentor accounts join student projects using mentor invitation codes rather than
            creating student projects.
          </p>
          <Link
            to="/projects/join"
            className="inline-block px-4 py-2 text-sm font-medium rounded-md bg-[#4F46E5] text-white dark:bg-[#818CF8] dark:text-[#111315]"
          >
            Join with mentor code
          </Link>
        </div>
      </AppLayout>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Project name must be at least 2 characters.');
      return;
    }
    if (!subject.trim()) {
      setError('Subject or course is required.');
      return;
    }
    if (!startDate || !deadline) {
      setError('Both start date and deadline are required.');
      return;
    }
    if (deadline < startDate) {
      setError('Deadline must be on or after the start date.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await apiClient.createProject({
        name: name.trim(),
        subject: subject.trim(),
        description: description.trim(),
        start_date: startDate,
        deadline,
      });
      showToast('Project created', 'success');
      navigate(`/projects/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create project.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout
      title="Create Project"
      breadcrumbs={[{ label: 'My Projects', to: '/projects' }, { label: 'Create Project' }]}
    >
      <div className="max-w-2xl rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-6 sm:p-8">
        <h1 className="font-display text-xl font-semibold text-[#171717] dark:text-[#F4F4F5]">
          Create a new academic project
        </h1>
        <p className="mt-1 text-sm text-[#737373] dark:text-[#A1A1AA]">
          You will be assigned as the project owner and can invite teammates and faculty mentors.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-md border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="project-name"
                className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
              >
                Project name
              </label>
              <input
                id="project-name"
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Smart Campus Energy Monitor"
                className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3.5 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
              />
            </div>

            <div>
              <label
                htmlFor="project-subject"
                className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
              >
                Subject or course
              </label>
              <input
                id="project-subject"
                type="text"
                required
                maxLength={120}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="CS-301 Software Engineering"
                className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3.5 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="project-description"
              className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
            >
              Description
            </label>
            <textarea
              id="project-description"
              rows={4}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Outline your project scope, objectives, and key deliverables."
              className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3.5 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="project-start-date"
                className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
              >
                Start date
              </label>
              <input
                id="project-start-date"
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3.5 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
              />
            </div>

            <div>
              <label
                htmlFor="project-deadline"
                className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
              >
                Deadline
              </label>
              <input
                id="project-deadline"
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3.5 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 text-sm font-medium rounded-md bg-[#4F46E5] hover:bg-[#4338CA] dark:bg-[#818CF8] dark:text-[#111315] text-white disabled:opacity-60"
            >
              {submitting ? 'Creating...' : 'Create project'}
            </button>
            <Link
              to="/projects"
              className="px-4 py-2.5 text-sm font-medium rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] text-[#171717] dark:text-[#F4F4F5]"
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
