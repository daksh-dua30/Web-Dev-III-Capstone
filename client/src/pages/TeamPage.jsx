import { useState } from 'react';
import { Copy, Check, Users, Shield } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';
import { Avatar } from '../components/ui/Avatar';
import { Badge, ROLE_META } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { LoadingState } from '../components/ui/LoadingState';

export function TeamPage() {
  const { workspace, members, loadingWorkspace, isOwner } = useWorkspace();
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopyInvite = async () => {
    if (!workspace?.inviteCode) return;
    try {
      await navigator.clipboard.writeText(workspace.inviteCode);
      setCopied(true);
      showToast('Invite code copied to clipboard', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast(`Invite code: ${workspace.inviteCode}`, 'info');
    }
  };

  if (loadingWorkspace && !workspace) return <LoadingState label="Loading team directory..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Team Members</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {members.length} {members.length === 1 ? 'member' : 'members'} in {workspace?.name}
          </p>
        </div>

        {workspace && (
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2">
            <span className="text-xs text-slate-500">Invite code:</span>
            <code className="font-mono text-sm font-semibold text-slate-900">
              {workspace.inviteCode}
            </code>
            <Button size="sm" variant="secondary" onClick={handleCopyInvite}>
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs font-medium text-slate-500">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" /> Workspace Roster
            </span>
            {isOwner && (
              <span className="inline-flex items-center gap-1 text-slate-500">
                <Shield className="h-3.5 w-3.5" /> Manage roles in Workspace Admin
              </span>
            )}
          </div>
        </div>
        <div className="divide-y divide-slate-100">
          {members.map((m) => (
            <div
              key={m._id}
              className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-3">
                <Avatar user={m.user} size="md" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">{m.user?.name}</p>
                  <p className="text-xs text-slate-500">
                    {m.user?.jobTitle} · {m.user?.email}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge tone={ROLE_META[m.role]?.tone}>
                  {ROLE_META[m.role]?.label || m.role}
                </Badge>
                <span className="text-xs text-slate-400">
                  Joined {new Date(m.joinedAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
