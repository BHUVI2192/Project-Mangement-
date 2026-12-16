import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import { AppLayout } from '../layouts/AppLayout';
import { apiClient } from '../services/apiClient';

export function SettingsPage() {
  const { profile, authUser, refreshProfile, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      await apiClient.updateProfile({
        full_name: fullName.trim(),
        avatar_url: avatarUrl.trim() === '' ? null : avatarUrl.trim(),
      });
      await refreshProfile();
      showToast('Profile settings saved', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <AppLayout title="Settings" breadcrumbs={[{ label: 'Settings' }]}>
      <div className="max-w-2xl space-y-8">
        {/* Account Profile */}
        <section className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-6">
          <div className="flex items-center gap-4 pb-5 border-b border-[#E5E7EB] dark:border-[#2A2D32]">
            <Avatar
              name={fullName || profile?.full_name || 'User'}
              url={avatarUrl || profile?.avatar_url}
              size="lg"
            />
            <div>
              <h1 className="font-display text-lg font-semibold text-[#171717] dark:text-[#F4F4F5]">
                {profile?.full_name || 'Account Profile'}
              </h1>
              <p className="text-xs text-[#737373] dark:text-[#A1A1AA]">
                {authUser?.email} · Account role:{' '}
                <span className="capitalize font-medium text-[#171717] dark:text-[#F4F4F5]">
                  {profile?.role || 'student'}
                </span>
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-md border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="settings-full-name"
                className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
              >
                Full name
              </label>
              <input
                id="settings-full-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3.5 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
              />
            </div>

            <div>
              <label
                htmlFor="settings-avatar-url"
                className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
              >
                Avatar image URL (optional)
              </label>
              <input
                id="settings-avatar-url"
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://example.com/photo.jpg"
                className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3.5 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
              />
              <p className="mt-1 text-xs text-[#737373] dark:text-[#A1A1AA]">
                Leave blank to display your initials avatar.
              </p>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-medium rounded-md bg-[#4F46E5] hover:bg-[#4338CA] dark:bg-[#818CF8] dark:text-[#111315] text-white disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save profile'}
              </button>
            </div>
          </form>
        </section>

        {/* Appearance */}
        <section className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-6">
          <h2 className="font-display text-base font-semibold text-[#171717] dark:text-[#F4F4F5]">
            Appearance
          </h2>
          <p className="mt-1 text-xs text-[#737373] dark:text-[#A1A1AA]">
            Choose your preferred interface theme. Stored locally in your browser.
          </p>

          <div className="mt-4 inline-flex items-center gap-1 p-1 rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315]">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`px-4 py-1.5 text-xs font-medium rounded transition-colors ${
                theme === 'light'
                  ? 'bg-[#FFFFFF] text-[#171717] shadow-xs'
                  : 'text-[#737373] dark:text-[#A1A1AA]'
              }`}
            >
              Light
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`px-4 py-1.5 text-xs font-medium rounded transition-colors ${
                theme === 'dark'
                  ? 'bg-[#191C20] text-[#F4F4F5] shadow-xs'
                  : 'text-[#737373] dark:text-[#A1A1AA]'
              }`}
            >
              Dark
            </button>
          </div>
        </section>

        {/* Session */}
        <section className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#171717] dark:text-[#F4F4F5]">
              Session
            </h2>
            <p className="mt-0.5 text-xs text-[#737373] dark:text-[#A1A1AA]">
              Sign out of TeamFlow on this browser.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="px-4 py-2 text-sm font-medium rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] text-[#171717] dark:text-[#F4F4F5] hover:bg-[#F8F9FA] dark:hover:bg-[#111315]"
          >
            Sign out
          </button>
        </section>
      </div>
    </AppLayout>
  );
}
