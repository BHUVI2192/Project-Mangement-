import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { SetupNoticeBanner } from '../components/SetupNoticeBanner';
import { useAuth } from '../contexts/AuthContext';
import { AuthLayout } from '../layouts/AuthLayout';
import type { AccountRole } from '../types';

export function RegisterPage() {
  const { signUp, supabaseConfigured } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<AccountRole>('student');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState('');
  const [confirmationMessage, setConfirmationMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setConfirmationMessage('');

    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await signUp({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
      });

      if (result.requiresEmailConfirmation) {
        setConfirmationMessage(
          'Account created. Check your email inbox to confirm your address before signing in.'
        );
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your TeamFlow account"
      subtitle="Join your academic project team or mentor student groups."
    >
      <div className="space-y-5">
        {!supabaseConfigured && <SetupNoticeBanner compact />}

        {error && (
          <div
            role="alert"
            className="rounded-md border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300"
          >
            {error}
          </div>
        )}

        {confirmationMessage && (
          <div
            role="status"
            className="rounded-md border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 px-3.5 py-2.5 text-sm text-emerald-800 dark:text-emerald-300"
          >
            {confirmationMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="register-name"
              className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
            >
              Full name
            </label>
            <input
              id="register-name"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Aarav Patel"
              className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3.5 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
            />
          </div>

          <div>
            <label
              htmlFor="register-email"
              className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
            >
              Email address
            </label>
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aarav@university.edu"
              className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] px-3.5 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5">
              Account role
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setRole('student')}
                aria-pressed={role === 'student'}
                className={`py-2 px-3 rounded-md border text-sm font-medium transition-colors ${
                  role === 'student'
                    ? 'border-[#4F46E5] dark:border-[#818CF8] bg-[#4F46E5]/10 dark:bg-[#818CF8]/15 text-[#4F46E5] dark:text-[#818CF8]'
                    : 'border-[#E5E7EB] dark:border-[#2A2D32] text-[#737373] dark:text-[#A1A1AA]'
                }`}
              >
                Student
              </button>
              <button
                type="button"
                onClick={() => setRole('faculty')}
                aria-pressed={role === 'faculty'}
                className={`py-2 px-3 rounded-md border text-sm font-medium transition-colors ${
                  role === 'faculty'
                    ? 'border-[#4F46E5] dark:border-[#818CF8] bg-[#4F46E5]/10 dark:bg-[#818CF8]/15 text-[#4F46E5] dark:text-[#818CF8]'
                    : 'border-[#E5E7EB] dark:border-[#2A2D32] text-[#737373] dark:text-[#A1A1AA]'
                }`}
              >
                Faculty
              </button>
            </div>
            <p className="mt-1.5 text-xs text-[#737373] dark:text-[#A1A1AA]">
              {role === 'faculty'
                ? 'Faculty accounts can mentor invited projects and submit feedback.'
                : 'Student accounts can create projects, manage tasks, and join teams.'}
            </p>
          </div>

          <div>
            <label
              htmlFor="register-password"
              className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] pl-3.5 pr-10 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#737373] dark:text-[#A1A1AA]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="register-confirm-password"
              className="block text-sm font-medium text-[#171717] dark:text-[#F4F4F5] mb-1.5"
            >
              Confirm password
            </label>
            <div className="relative">
              <input
                id="register-confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315] pl-3.5 pr-10 py-2 text-sm text-[#171717] dark:text-[#F4F4F5]"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={
                  showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#737373] dark:text-[#A1A1AA]"
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-medium rounded-md bg-[#4F46E5] hover:bg-[#4338CA] dark:bg-[#818CF8] dark:text-[#111315] text-white transition-colors disabled:opacity-60"
          >
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="text-center text-sm text-[#737373] dark:text-[#A1A1AA]">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-[#4F46E5] dark:text-[#818CF8] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
