function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('');
}

export function Avatar({ user, size = 'md', className = '' }) {
  const sizes = {
    xs: 'h-6 w-6 text-[10px]',
    sm: 'h-7 w-7 text-xs',
    md: 'h-8 w-8 text-xs',
    lg: 'h-11 w-11 text-sm',
  };

  return (
    <span
      title={user?.name || 'User'}
      style={{ backgroundColor: user?.avatarColor || '#2563EB' }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white ${sizes[size] || sizes.md} ${className}`}
    >
      {getInitials(user?.name || '?')}
    </span>
  );
}

export function AvatarGroup({ users = [], max = 3 }) {
  if (!users || users.length === 0) {
    return <span className="text-xs text-slate-400">Unassigned</span>;
  }

  const visible = users.slice(0, max);
  const extra = users.length - visible.length;

  return (
    <div className="flex items-center -space-x-1.5">
      {visible.map((u) => (
        <Avatar key={u._id || u.email} user={u} size="xs" />
      ))}
      {extra > 0 && (
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-[10px] font-semibold text-slate-700 ring-2 ring-white">
          +{extra}
        </span>
      )}
    </div>
  );
}
