import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Moon, Sun, Users } from 'lucide-react';
import campusPhoto from '../assets/campus_team_workspace.jpg';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';

export function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { session } = useAuth();
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#111315] text-[#171717] dark:text-[#F4F4F5] flex flex-col">
      {/* Top Navigation: Strict 3-zone contract */}
      <header className="w-full border-b border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] sticky top-0 z-30">
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-[#171717] dark:text-[#F4F4F5] whitespace-nowrap shrink-0"
          >
            TeamFlow
          </Link>

          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#737373] dark:text-[#A1A1AA]"
          >
            <a
              href="#workflow"
              className="hover:text-[#171717] dark:hover:text-[#F4F4F5] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Workflow
            </a>
            <a
              href="#roles"
              className="hover:text-[#171717] dark:hover:text-[#F4F4F5] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Roles
            </a>
            <a
              href="#boards"
              className="hover:text-[#171717] dark:hover:text-[#F4F4F5] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Kanban
            </a>
            <Link
              to={session ? '/dashboard' : '/login'}
              className="hover:text-[#171717] dark:hover:text-[#F4F4F5] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {session ? 'Dashboard' : 'Sign in'}
            </Link>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={session ? '/dashboard' : '/register'}
              className="px-4 py-2 text-sm font-medium rounded-md bg-[#4F46E5] hover:bg-[#4338CA] dark:bg-[#818CF8] dark:text-[#111315] dark:hover:bg-[#6366F1] text-white transition-colors whitespace-nowrap shrink-0"
            >
              {session ? 'Open workspace' : 'Get started'}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section className="mx-auto max-w-6xl px-6 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-wide text-[#4F46E5] dark:text-[#818CF8]">
                Academic Project Collaboration
              </p>
              <h1 className="mt-3 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight leading-[1.15] text-[#171717] dark:text-[#F4F4F5] [text-wrap:balance]">
                Plan Together. Build Together.
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[#737373] dark:text-[#A1A1AA] max-w-xl">
                TeamFlow gives college project groups a structured workspace to organize tasks on
                a three-column Kanban board, coordinate milestones, and receive direct review notes
                from faculty mentors.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to={session ? '/dashboard' : '/register'}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-md bg-[#4F46E5] hover:bg-[#4338CA] dark:bg-[#818CF8] dark:text-[#111315] text-white transition-colors whitespace-nowrap"
                >
                  <span>{session ? 'Go to dashboard' : 'Create free account'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="px-4 py-2.5 text-sm font-medium rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] text-[#171717] dark:text-[#F4F4F5] hover:bg-[#F8F9FA] dark:hover:bg-[#111315] transition-colors whitespace-nowrap"
                >
                  Sign in with email
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] sm:min-h-[340px] rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] overflow-hidden">
                {!imgFailed ? (
                  <img
                    src={campusPhoto}
                    alt="Engineering students collaborating on an academic group project around a library table"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full min-h-[280px] flex flex-col items-center justify-center p-8 text-center bg-[#F8F9FA] dark:bg-[#111315]">
                    <Users className="h-10 w-10 text-[#4F46E5] dark:text-[#818CF8] mb-3" />
                    <p className="font-display text-sm font-semibold text-[#171717] dark:text-[#F4F4F5]">
                      Student Team Workspace
                    </p>
                    <p className="mt-1 text-xs text-[#737373] dark:text-[#A1A1AA] max-w-xs">
                      Coordinate deliverables, deadlines, and faculty feedback in one place.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Workflow Section */}
        <section
          id="workflow"
          className="border-t border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20]"
        >
          <div className="mx-auto max-w-6xl px-6 py-14 lg:py-16">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-[#171717] dark:text-[#F4F4F5]">
                Built for semester-long coursework
              </h2>
              <p className="mt-2 text-sm text-[#737373] dark:text-[#A1A1AA] leading-relaxed">
                Every capability maps directly to how student engineering teams and faculty advisors
                work across a semester.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="pt-4 border-t border-[#E5E7EB] dark:border-[#2A2D32]">
                <h3 className="font-display text-base font-semibold text-[#171717] dark:text-[#F4F4F5]">
                  01. Form Project Teams
                </h3>
                <p className="mt-2 text-sm text-[#737373] dark:text-[#A1A1AA] leading-relaxed">
                  Students create course projects and generate separate expiring invitation codes
                  for teammates and faculty mentors.
                </p>
              </div>

              <div className="pt-4 border-t border-[#E5E7EB] dark:border-[#2A2D32]">
                <h3 className="font-display text-base font-semibold text-[#171717] dark:text-[#F4F4F5]">
                  02. Track Kanban Deliverables
                </h3>
                <p className="mt-2 text-sm text-[#737373] dark:text-[#A1A1AA] leading-relaxed">
                  Assign tasks across To Do, In Progress, and Done columns with priority levels,
                  due dates, and automatic progress ratios.
                </p>
              </div>

              <div className="pt-4 border-t border-[#E5E7EB] dark:border-[#2A2D32]">
                <h3 className="font-display text-base font-semibold text-[#171717] dark:text-[#F4F4F5]">
                  03. Collaborate & Review
                </h3>
                <p className="mt-2 text-sm text-[#737373] dark:text-[#A1A1AA] leading-relaxed">
                  Keep team discussions organized by project while giving faculty mentors dedicated
                  space to post structured feedback.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Roles & Access Separation */}
        <section id="roles" className="border-t border-[#E5E7EB] dark:border-[#2A2D32]">
          <div className="mx-auto max-w-6xl px-6 py-14 lg:py-16">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-6">
                <h3 className="font-display text-lg font-semibold text-[#171717] dark:text-[#F4F4F5]">
                  Student Accounts
                </h3>
                <p className="mt-1 text-xs text-[#737373] dark:text-[#A1A1AA]">
                  Project Owners · Student Members
                </p>
                <ul className="mt-4 space-y-2.5 text-sm text-[#737373] dark:text-[#A1A1AA]">
                  <li>Create course projects with start dates and submission deadlines</li>
                  <li>Manage Kanban tasks, priorities, assignees, and due dates</li>
                  <li>Invite classmates and faculty mentors with revocable codes</li>
                  <li>Participate in project discussions and review mentor notes</li>
                </ul>
              </div>

              <div className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-6">
                <h3 className="font-display text-lg font-semibold text-[#171717] dark:text-[#F4F4F5]">
                  Faculty Mentor Accounts
                </h3>
                <p className="mt-1 text-xs text-[#737373] dark:text-[#A1A1AA]">
                  Scoped Read-Only Board Access · Feedback Authoring
                </p>
                <ul className="mt-4 space-y-2.5 text-sm text-[#737373] dark:text-[#A1A1AA]">
                  <li>Join assigned student teams using mentor-only invitation codes</li>
                  <li>Monitor task completion progress and approaching deadlines</li>
                  <li>Read team discussions and post milestone guidance</li>
                  <li>Write, edit, and manage faculty feedback entries per project</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Simple Board Summary */}
        <section
          id="boards"
          className="border-t border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20]"
        >
          <div className="mx-auto max-w-6xl px-6 py-14 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#171717] dark:text-[#F4F4F5]">
                Ready to organize your next group project?
              </h2>
              <p className="mt-1 text-sm text-[#737373] dark:text-[#A1A1AA]">
                Register as a student or faculty mentor and start collaborating in minutes.
              </p>
            </div>
            <Link
              to={session ? '/dashboard' : '/register'}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-md bg-[#4F46E5] hover:bg-[#4338CA] dark:bg-[#818CF8] dark:text-[#111315] text-white whitespace-nowrap shrink-0"
            >
              <span>{session ? 'Open dashboard' : 'Create account'}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E5E7EB] dark:border-[#2A2D32] bg-[#F8F9FA] dark:bg-[#111315]">
        <div className="mx-auto max-w-6xl px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#737373] dark:text-[#A1A1AA]">
          <p>TeamFlow · Academic Group Project Collaboration</p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 hover:text-[#171717] dark:hover:text-[#F4F4F5] transition-colors"
            >
              {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
              <span>{theme === 'light' ? 'Dark mode' : 'Light mode'}</span>
            </button>
            <Link to="/login" className="hover:text-[#171717] dark:hover:text-[#F4F4F5]">
              Sign in
            </Link>
            <Link to="/register" className="hover:text-[#171717] dark:hover:text-[#F4F4F5]">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
