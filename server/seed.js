import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'url';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Workspace from './models/Workspace.js';
import WorkspaceMember from './models/WorkspaceMember.js';
import Project from './models/Project.js';
import ProjectMember from './models/ProjectMember.js';
import Task from './models/Task.js';
import Comment from './models/Comment.js';
import Milestone from './models/Milestone.js';
import Activity from './models/Activity.js';
import Notification from './models/Notification.js';

function daysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

export async function seedDatabase({ reset = false } = {}) {
  const passwordHash = await bcrypt.hash('Cadence@2026', 10);

  const userSeeds = [
    {
      name: 'Daksh Dua',
      email: 'daksh@northstar.io',
      jobTitle: 'Head of Engineering',
      avatarColor: '#2563EB',
      role: 'owner',
    },
    {
      name: 'Maya Lin',
      email: 'maya@northstar.io',
      jobTitle: 'Engineering Manager',
      avatarColor: '#0F766E',
      role: 'manager',
    },
    {
      name: 'Arjun Mehta',
      email: 'arjun@northstar.io',
      jobTitle: 'Product Engineer',
      avatarColor: '#4F46E5',
      role: 'member',
    },
    {
      name: 'Elena Rostova',
      email: 'elena@northstar.io',
      jobTitle: 'Product Designer',
      avatarColor: '#B45309',
      role: 'member',
    },
  ];

  const usersByEmail = {};
  for (const seed of userSeeds) {
    let user = await User.findOne({ email: seed.email });
    if (!user) {
      user = await User.create({
        name: seed.name,
        email: seed.email,
        passwordHash,
        jobTitle: seed.jobTitle,
        avatarColor: seed.avatarColor,
      });
    }
    usersByEmail[seed.email] = user;
  }

  const daksh = usersByEmail['daksh@northstar.io'];
  const maya = usersByEmail['maya@northstar.io'];
  const arjun = usersByEmail['arjun@northstar.io'];
  const elena = usersByEmail['elena@northstar.io'];

  let workspace = await Workspace.findOne({ slug: 'northstar-studio' });

  if (workspace && reset) {
    const projectIds = await Project.find({ workspaceId: workspace._id }).distinct('_id');
    await Promise.all([
      Comment.deleteMany({ projectId: { $in: projectIds } }),
      Task.deleteMany({ workspaceId: workspace._id }),
      Milestone.deleteMany({ workspaceId: workspace._id }),
      ProjectMember.deleteMany({ projectId: { $in: projectIds } }),
      Project.deleteMany({ workspaceId: workspace._id }),
      Activity.deleteMany({ workspaceId: workspace._id }),
      Notification.deleteMany({ workspaceId: workspace._id }),
      WorkspaceMember.deleteMany({ workspaceId: workspace._id }),
      Workspace.deleteOne({ _id: workspace._id }),
    ]);
    workspace = null;
  }

  if (!workspace) {
    workspace = await Workspace.create({
      name: 'Northstar Product Studio',
      slug: 'northstar-studio',
      description: 'Core engineering, product delivery, and infrastructure operations.',
      ownerId: daksh._id,
      inviteCode: 'CAD-NORTH1',
    });
  }

  for (const seed of userSeeds) {
    const user = usersByEmail[seed.email];
    await WorkspaceMember.updateOne(
      { workspaceId: workspace._id, userId: user._id },
      { $setOnInsert: { role: seed.role, joinedAt: new Date() } },
      { upsert: true }
    );
  }

  const existingProjects = await Project.countDocuments({ workspaceId: workspace._id });
  if (existingProjects > 0) {
    return { workspace, users: usersByEmail, skipped: true };
  }

  const coreProject = await Project.create({
    workspaceId: workspace._id,
    name: 'Core Platform v2',
    key: 'CORE',
    description:
      'Next-generation multi-tenant API gateway, audit trail service, and workspace permission engine.',
    ownerId: maya._id,
    startDate: daysFromNow(-14),
    endDate: daysFromNow(30),
    status: 'active',
  });

  const billingProject = await Project.create({
    workspaceId: workspace._id,
    name: 'Billing & Usage Engine',
    key: 'BILL',
    description:
      'Automated seat metering, invoice webhooks, and self-serve plan upgrades.',
    ownerId: daksh._id,
    startDate: daysFromNow(-7),
    endDate: daysFromNow(45),
    status: 'active',
  });

  const designProject = await Project.create({
    workspaceId: workspace._id,
    name: 'Design System Refresh',
    key: 'UI',
    description:
      'Unified typography scale, accessible form primitives, and high-contrast slate tokens.',
    ownerId: maya._id,
    startDate: daysFromNow(-40),
    endDate: daysFromNow(-3),
    status: 'completed',
  });

  const memberships = [
    ...[daksh, maya, arjun, elena].map((u) => ({
      projectId: coreProject._id,
      userId: u._id,
      addedBy: daksh._id,
    })),
    ...[daksh, maya, arjun].map((u) => ({
      projectId: billingProject._id,
      userId: u._id,
      addedBy: daksh._id,
    })),
    ...[daksh, maya, elena].map((u) => ({
      projectId: designProject._id,
      userId: u._id,
      addedBy: maya._id,
    })),
  ];
  await ProjectMember.insertMany(memberships);

  const milestones = await Milestone.insertMany([
    {
      workspaceId: workspace._id,
      projectId: coreProject._id,
      title: 'API Gateway Beta Cutover',
      description: 'Route 100% of staging traffic through the new rate-limited gateway.',
      dueDate: daysFromNow(6),
      status: 'in_progress',
      createdBy: maya._id,
    },
    {
      workspaceId: workspace._id,
      projectId: coreProject._id,
      title: 'SOC2 Audit Logging Sign-off',
      description: 'Complete immutable event verification for all workspace role changes.',
      dueDate: daysFromNow(18),
      status: 'upcoming',
      createdBy: daksh._id,
    },
    {
      workspaceId: workspace._id,
      projectId: billingProject._id,
      title: 'Webhook Reconciliation Live',
      description: 'Verify idempotent invoice sync across sandbox and production queues.',
      dueDate: daysFromNow(12),
      status: 'upcoming',
      createdBy: daksh._id,
    },
    {
      workspaceId: workspace._id,
      projectId: designProject._id,
      title: 'Component Kit v1.4 Release',
      description: 'Published final accessible modal, drawer, and table tokens.',
      dueDate: daysFromNow(-4),
      status: 'completed',
      createdBy: maya._id,
    },
  ]);

  const tasks = await Task.insertMany([
    {
      workspaceId: workspace._id,
      projectId: coreProject._id,
      title: 'Implement workspace-scoped RBAC middleware',
      description:
        'Enforce owner, manager, and member capability boundaries across project and task endpoints.',
      assigneeIds: [arjun._id, daksh._id],
      reporterId: maya._id,
      priority: 'urgent',
      status: 'done',
      dueDate: daysFromNow(-2),
      labels: ['security', 'backend'],
      attachments: [
        {
          label: 'Permission Matrix Spec',
          url: 'https://docs.northstar.io/specs/rbac-matrix',
          addedBy: maya._id,
        },
      ],
    },
    {
      workspaceId: workspace._id,
      projectId: coreProject._id,
      title: 'Add cursor pagination to activity feed endpoint',
      description:
        'Prevent payload bloat on large workspaces by limiting activity responses and supporting project filters.',
      assigneeIds: [arjun._id],
      reporterId: maya._id,
      priority: 'high',
      status: 'in_progress',
      dueDate: daysFromNow(3),
      labels: ['api', 'performance'],
    },
    {
      workspaceId: workspace._id,
      projectId: coreProject._id,
      title: 'Design empty states for project board and search',
      description:
        'Provide clear action prompts when a filter returns zero tasks or a new project has no milestones.',
      assigneeIds: [elena._id],
      reporterId: maya._id,
      priority: 'medium',
      status: 'review',
      dueDate: daysFromNow(2),
      labels: ['ux', 'frontend'],
      attachments: [
        {
          label: 'Empty State Wireframes',
          url: 'https://figma.com/file/northstar-empty-states',
          addedBy: elena._id,
        },
      ],
    },
    {
      workspaceId: workspace._id,
      projectId: coreProject._id,
      title: 'Fix stale invite code validation on workspace join',
      description:
        'Ensure invite codes are trimmed and normalized uppercase before lookup so copy-paste whitespace never fails.',
      assigneeIds: [arjun._id],
      reporterId: daksh._id,
      priority: 'high',
      status: 'todo',
      dueDate: daysFromNow(-1),
      labels: ['bug', 'onboarding'],
    },
    {
      workspaceId: workspace._id,
      projectId: coreProject._id,
      title: 'Set up automated health-check probe for API service',
      description:
        'Verify database connectivity and response latency from /api/health every 60 seconds.',
      assigneeIds: [daksh._id],
      reporterId: maya._id,
      priority: 'low',
      status: 'todo',
      dueDate: daysFromNow(9),
      labels: ['infra'],
    },
    {
      workspaceId: workspace._id,
      projectId: billingProject._id,
      title: 'Build seat counter aggregation job',
      description:
        'Compute active WorkspaceMember totals per workspace ahead of monthly billing cycle.',
      assigneeIds: [arjun._id, maya._id],
      reporterId: daksh._id,
      priority: 'high',
      status: 'in_progress',
      dueDate: daysFromNow(5),
      labels: ['billing', 'backend'],
    },
    {
      workspaceId: workspace._id,
      projectId: billingProject._id,
      title: 'Draft webhook retry backoff policy',
      description:
        'Document exponential backoff intervals and dead-letter alert thresholds.',
      assigneeIds: [daksh._id],
      reporterId: daksh._id,
      priority: 'medium',
      status: 'todo',
      dueDate: daysFromNow(11),
      labels: ['architecture'],
    },
    {
      workspaceId: workspace._id,
      projectId: designProject._id,
      title: 'Audit keyboard focus rings across dialog controls',
      description:
        'Confirm every modal, dropdown, and drawer supports Escape dismissal and visible focus states.',
      assigneeIds: [elena._id],
      reporterId: maya._id,
      priority: 'medium',
      status: 'done',
      dueDate: daysFromNow(-6),
      labels: ['accessibility'],
    },
  ]);

  await Comment.insertMany([
    {
      taskId: tasks[1]._id,
      projectId: coreProject._id,
      userId: maya._id,
      body: 'Let us cap default page size at 40 items and keep the projectId query parameter optional.',
      mentions: [arjun._id],
    },
    {
      taskId: tasks[1]._id,
      projectId: coreProject._id,
      userId: arjun._id,
      body: 'Updated the activity controller with a 100-item ceiling and compound timestamp sort.',
    },
    {
      taskId: tasks[2]._id,
      projectId: coreProject._id,
      userId: elena._id,
      body: 'Attached the updated frame links. Ready for review whenever you have a minute.',
    },
  ]);

  await Activity.insertMany([
    {
      workspaceId: workspace._id,
      projectId: coreProject._id,
      actorId: maya._id,
      action: 'project_created',
      entityType: 'project',
      entityId: coreProject._id,
      summary: 'created project "Core Platform v2" (CORE)',
      timestamp: daysFromNow(-5),
    },
    {
      workspaceId: workspace._id,
      projectId: coreProject._id,
      actorId: arjun._id,
      action: 'task_status_changed',
      entityType: 'task',
      entityId: tasks[0]._id,
      summary: 'moved "Implement workspace-scoped RBAC middleware" from Review to Done',
      timestamp: daysFromNow(-2),
    },
    {
      workspaceId: workspace._id,
      projectId: coreProject._id,
      actorId: elena._id,
      action: 'comment_added',
      entityType: 'comment',
      entityId: tasks[2]._id,
      summary: 'commented on "Design empty states for project board and search"',
      timestamp: daysFromNow(-1),
    },
    {
      workspaceId: workspace._id,
      projectId: billingProject._id,
      actorId: daksh._id,
      action: 'milestone_created',
      entityType: 'milestone',
      entityId: milestones[2]._id,
      summary: 'created milestone "Webhook Reconciliation Live" for BILL',
      timestamp: daysFromNow(-1),
    },
  ]);

  await Notification.insertMany([
    {
      workspaceId: workspace._id,
      recipientId: arjun._id,
      actorId: maya._id,
      type: 'mention',
      entityType: 'task',
      entityId: tasks[1]._id,
      projectId: coreProject._id,
      message: 'Maya Lin mentioned you in a comment on "Add cursor pagination to activity feed endpoint".',
    },
    {
      workspaceId: workspace._id,
      recipientId: daksh._id,
      actorId: elena._id,
      type: 'task_status',
      entityType: 'task',
      entityId: tasks[2]._id,
      projectId: coreProject._id,
      message: 'Elena Rostova moved "Design empty states for project board and search" to Review.',
    },
    {
      workspaceId: workspace._id,
      recipientId: maya._id,
      actorId: daksh._id,
      type: 'task_assigned',
      entityType: 'task',
      entityId: tasks[5]._id,
      projectId: billingProject._id,
      message: 'Daksh Dua assigned you to "Build seat counter aggregation job".',
    },
  ]);

  return { workspace, users: usersByEmail, skipped: false };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const reset = process.argv.includes('--reset');
  connectDB()
    .then(() => seedDatabase({ reset }))
    .then((result) => {
      console.log(
        result.skipped
          ? 'Seed data already present (run with --reset to rebuild).'
          : `Seeded workspace "${result.workspace.name}" successfully.`
      );
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
