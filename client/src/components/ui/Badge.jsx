const TONES = {
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
  blue: 'bg-blue-50 text-blue-700 border-blue-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
};

export const STATUS_META = {
  todo: { label: 'To Do', tone: 'slate' },
  in_progress: { label: 'In Progress', tone: 'blue' },
  review: { label: 'Review', tone: 'amber' },
  done: { label: 'Done', tone: 'emerald' },
};

export const PRIORITY_META = {
  low: { label: 'Low', tone: 'slate' },
  medium: { label: 'Medium', tone: 'blue' },
  high: { label: 'High', tone: 'amber' },
  urgent: { label: 'Urgent', tone: 'rose' },
};

export const PROJECT_STATUS_META = {
  active: { label: 'Active', tone: 'emerald' },
  on_hold: { label: 'On Hold', tone: 'amber' },
  completed: { label: 'Completed', tone: 'blue' },
  archived: { label: 'Archived', tone: 'slate' },
};

export const ROLE_META = {
  owner: { label: 'Workspace Owner', tone: 'indigo' },
  manager: { label: 'Project Manager', tone: 'blue' },
  member: { label: 'Team Member', tone: 'slate' },
};

export function Badge({ children, tone = 'slate', className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${TONES[tone] || TONES.slate} ${className}`}
    >
      {children}
    </span>
  );
}
