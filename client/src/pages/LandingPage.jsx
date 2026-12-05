import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Kanban,
  ShieldCheck,
  CalendarDays,
  MessageSquare,
  CheckCircle2,
  Layers,
} from 'lucide-react';
import { BrandMark } from '../components/layout/BrandMark';
import { Footer } from '../components/layout/Footer';
import { useAuth } from '../context/AuthContext';

const CAPABILITIES = [
  {
    icon: Layers,
    title: 'Multi-Workspace Organization',
    desc: 'Isolate teams, projects, and invite codes into dedicated workspaces with clear membership boundaries.',
  },
  {
    icon: Kanban,
    title: 'Kanban & List Workflows',
    desc: 'Move work cleanly across To Do, In Progress, Review, and Done with drag-and-drop and inline status controls.',
  },
  {
    icon: MessageSquare,
    title: 'Contextual Collaboration',
    desc: 'Keep task comments, @mentions, external links, and immutable activity logs attached right next to the work.',
  },
  {
    icon: CalendarDays,
    title: 'Milestones & Timeline',
    desc: 'Track release milestones and upcoming task deadlines across a unified monthly calendar and schedule view.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Access Control',
    desc: 'Enforce Workspace Owner, Project Manager, and Team Member permissions across both the UI and REST API.',
  },
  {
    icon: CheckCircle2,
    title: 'Actionable Notifications',
    desc: 'Stay aligned with instant read/unread alerts whenever tasks are assigned, updated, or commented on.',
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandMark className="h-8 w-8" />
            <span className="text-lg font-semibold tracking-tight text-slate-900">Cadence</span>
          </Link>
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                to="/app/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Open Workspace <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Get started <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-slate-200 bg-white py-16 sm:py-24">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
              Project Operations & Team Collaboration
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Structured delivery for engineering and product teams.
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Cadence brings workspaces, projects, Kanban boards, milestones, and team
              accountability into one focused operating system—without noisy clutter.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={isAuthenticated ? '/app/dashboard' : '/register'}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-blue-700"
              >
                {isAuthenticated ? 'Go to Dashboard' : 'Create Workspace'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Sign in with an existing account
              </Link>
            </div>
          </div>
        </section>

        {/* Capabilities Grid */}
        <section className="py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-10 max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                Everything required to move work from kickoff to release
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Built around clear ownership, predictable milestones, and transparent status
                tracking across every team role.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {CAPABILITIES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-xl border border-slate-200 bg-white p-6"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-slate-900">{item.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Workspace Roles Overview */}
        <section className="border-t border-slate-200 bg-white py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-xl font-semibold text-slate-900">Workspace Role Architecture</h2>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                  Workspace Owner
                </span>
                <p className="mt-2 text-sm text-slate-600">
                  Full administrative control over workspace settings, invite codes, member roles,
                  project access, and archiving.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Project Manager
                </span>
                <p className="mt-2 text-sm text-slate-600">
                  Creates and manages assigned projects, configures milestones, assigns tasks, and
                  coordinates delivery across teams.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Team Member
                </span>
                <p className="mt-2 text-sm text-slate-600">
                  Executes assigned tasks, moves cards across the Kanban board, posts comments, and
                  attaches reference links.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
