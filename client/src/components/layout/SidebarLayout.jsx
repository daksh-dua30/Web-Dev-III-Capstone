import { useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  CalendarDays,
  Users,
  Activity,
  Bell,
  UserCog,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Plus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { BrandMark } from './BrandMark';
import { Avatar } from '../ui/Avatar';
import { Badge, ROLE_META } from '../ui/Badge';
import { Footer } from './Footer';

export function SidebarLayout() {
  const { user, workspaces, logout } = useAuth();
  const { workspaceId, workspace, myRole, unreadCount, selectWorkspace, isOwner } =
    useWorkspace();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = [
    { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/app/projects', label: 'Projects', icon: FolderKanban },
    { to: '/app/tasks', label: 'Tasks', icon: CheckSquare },
    { to: '/app/calendar', label: 'Calendar & Milestones', icon: CalendarDays },
    { to: '/app/team', label: 'Team Members', icon: Users },
    { to: '/app/activity', label: 'Activity Feed', icon: Activity },
    {
      to: '/app/notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : null,
    },
    { to: '/app/settings/profile', label: 'Profile & Account', icon: UserCog },
  ];

  if (isOwner) {
    navItems.push({
      to: '/app/settings/workspace',
      label: 'Workspace Admin',
      icon: ShieldCheck,
    });
  }

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
        <Link to="/app/dashboard" className="flex items-center gap-2.5">
          <BrandMark className="h-7 w-7" />
          <span className="text-base font-semibold tracking-tight text-slate-900">Cadence</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Workspace Switcher */}
      <div className="border-b border-slate-200 px-3 py-3">
        <label className="mb-1 block px-1 text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Workspace
        </label>
        <div className="flex items-center gap-1.5">
          <select
            value={workspaceId}
            onChange={(e) => selectWorkspace(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm font-medium text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none"
          >
            {workspaces.map((item) => (
              <option key={item.workspace._id} value={item.workspace._id}>
                {item.workspace.name}
              </option>
            ))}
          </select>
          <Link
            to="/workspaces/setup"
            title="Create or join workspace"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          >
            <Plus className="h-4 w-4" />
          </Link>
        </div>
        {workspace && (
          <div className="mt-2 flex items-center justify-between px-1">
            <Badge tone={ROLE_META[myRole]?.tone || 'slate'}>
              {ROLE_META[myRole]?.label || myRole}
            </Badge>
            <span className="font-mono text-[11px] text-slate-400">{workspace.inviteCode}</span>
          </div>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.badge && (
                <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Current User */}
      <div className="border-t border-slate-200 p-3">
        <div className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar user={user} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900">{user?.name}</p>
              <p className="truncate text-xs text-slate-500">{user?.jobTitle || user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 w-64 max-w-[80vw]">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <BrandMark className="h-6 w-6" />
            <span className="text-sm font-semibold text-slate-900">
              {workspace?.name || 'Cadence'}
            </span>
          </div>
          <Link
            to="/app/notifications"
            className="relative rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute top-0.5 right-0.5 h-2 w-2 rounded-full bg-blue-600" />
            )}
          </Link>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>

        <Footer />
      </div>
    </div>
  );
}
