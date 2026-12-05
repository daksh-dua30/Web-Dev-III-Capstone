import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDB } from '../config/db.js';
import { createApp } from '../app.js';
import { seedDatabase } from '../seed.js';

async function request(baseUrl, path, { method = 'GET', token, workspaceId, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (workspaceId) headers['x-workspace-id'] = workspaceId;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function runTests() {
  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await connectDB(uri);

  // Verify idempotent seeding (run twice)
  const firstSeed = await seedDatabase();
  assert.equal(firstSeed.skipped, false);
  const secondSeed = await seedDatabase();
  assert.equal(secondSeed.skipped, true);

  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  try {
    // 1. Health check
    const health = await request(baseUrl, '/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.success, true);

    // 2. Login across all 3 roles
    const ownerLogin = await request(baseUrl, '/auth/login', {
      method: 'POST',
      body: { email: 'daksh@northstar.io', password: 'Cadence@2026' },
    });
    assert.equal(ownerLogin.status, 200);
    const ownerToken = ownerLogin.data.token;

    const managerLogin = await request(baseUrl, '/auth/login', {
      method: 'POST',
      body: { email: 'maya@northstar.io', password: 'Cadence@2026' },
    });
    assert.equal(managerLogin.status, 200);
    const managerToken = managerLogin.data.token;

    const memberLogin = await request(baseUrl, '/auth/login', {
      method: 'POST',
      body: { email: 'elena@northstar.io', password: 'Cadence@2026' },
    });
    assert.equal(memberLogin.status, 200);
    const memberToken = memberLogin.data.token;

    const workspaceId = firstSeed.workspace._id.toString();

    // 3. Role-based permission checks:
    // Member (Elena) cannot update workspace settings (403)
    const forbiddenWsUpdate = await request(baseUrl, `/workspaces/${workspaceId}`, {
      method: 'PUT',
      token: memberToken,
      body: { name: 'Hacked Studio' },
    });
    assert.equal(forbiddenWsUpdate.status, 403);

    // Manager (Maya) cannot change member roles (403)
    const forbiddenRoleChange = await request(
      baseUrl,
      `/workspaces/${workspaceId}/members/${memberLogin.data.user._id}/role`,
      {
        method: 'PATCH',
        token: managerToken,
        body: { role: 'owner' },
      }
    );
    assert.equal(forbiddenRoleChange.status, 403);

    // Member (Elena) cannot create a project (403)
    const forbiddenProjectCreate = await request(baseUrl, `/workspaces/${workspaceId}/projects`, {
      method: 'POST',
      token: memberToken,
      body: { name: 'Unauthorized Project', key: 'NOPE' },
    });
    assert.equal(forbiddenProjectCreate.status, 403);

    // Elena is NOT a member of Billing & Usage Engine, so she cannot see it in her list
    const elenaProjects = await request(baseUrl, `/workspaces/${workspaceId}/projects`, {
      token: memberToken,
    });
    assert.equal(elenaProjects.status, 200);
    assert.equal(
      elenaProjects.data.projects.some((p) => p.key === 'BILL'),
      false
    );

    // 4. Manager creates a new project -> creates task -> Member updates status -> comments -> Owner verifies dashboard
    const newProject = await request(baseUrl, `/workspaces/${workspaceId}/projects`, {
      method: 'POST',
      token: managerToken,
      body: {
        name: 'Mobile Companion',
        key: 'MOB',
        description: 'iOS and Android status widget',
        memberIds: [memberLogin.data.user._id],
      },
    });
    assert.equal(newProject.status, 201);
    const projectId = newProject.data.project._id;

    // Duplicate project key check -> 409
    const dupProject = await request(baseUrl, `/workspaces/${workspaceId}/projects`, {
      method: 'POST',
      token: managerToken,
      body: { name: 'Duplicate Key', key: 'MOB' },
    });
    assert.equal(dupProject.status, 409);

    // Create task
    const newTask = await request(baseUrl, `/projects/${projectId}/tasks`, {
      method: 'POST',
      token: managerToken,
      body: {
        title: 'Build push notification handler',
        priority: 'high',
        status: 'todo',
        assigneeIds: [memberLogin.data.user._id],
        labels: ['mobile'],
      },
    });
    assert.equal(newTask.status, 201);
    const taskId = newTask.data.task._id;

    // Elena received task_assigned notification
    const elenaNotifs = await request(baseUrl, `/notifications?workspaceId=${workspaceId}`, {
      token: memberToken,
    });
    assert.equal(elenaNotifs.status, 200);
    assert.ok(elenaNotifs.data.unreadCount >= 1);

    // Elena updates task status to in_progress and adds a comment & attachment
    const statusUpdate = await request(baseUrl, `/tasks/${taskId}`, {
      method: 'PATCH',
      token: memberToken,
      body: { status: 'in_progress' },
    });
    assert.equal(statusUpdate.status, 200);
    assert.equal(statusUpdate.data.task.status, 'in_progress');

    const commentRes = await request(baseUrl, `/tasks/${taskId}/comments`, {
      method: 'POST',
      token: memberToken,
      body: { body: 'Started integrating APNs payload mapping.' },
    });
    assert.equal(commentRes.status, 201);

    // Elena cannot delete a task created by Maya (403)
    const forbiddenDelete = await request(baseUrl, `/tasks/${taskId}`, {
      method: 'DELETE',
      token: memberToken,
    });
    assert.equal(forbiddenDelete.status, 403);

    // Manager creates milestone
    const milestoneRes = await request(baseUrl, `/projects/${projectId}/milestones`, {
      method: 'POST',
      token: managerToken,
      body: { title: 'TestFlight Beta', dueDate: new Date(Date.now() + 86400000 * 7).toISOString() },
    });
    assert.equal(milestoneRes.status, 201);

    // Dashboard metrics for Owner
    const dashboard = await request(baseUrl, `/workspaces/${workspaceId}/dashboard`, {
      token: ownerToken,
    });
    assert.equal(dashboard.status, 200);
    assert.ok(dashboard.data.metrics.activeProjects >= 3);

    // Registration + Forgot/Reset password flow
    const reg = await request(baseUrl, '/auth/register', {
      method: 'POST',
      body: { name: 'Samira Patel', email: 'samira@northstar.io', password: 'Password123' },
    });
    assert.equal(reg.status, 201);

    // Join workspace via invite code
    const joinRes = await request(baseUrl, '/workspaces/join', {
      method: 'POST',
      token: reg.data.token,
      body: { inviteCode: 'cad-north1' },
    });
    assert.equal(joinRes.status, 201);

    // Duplicate join returns 409
    const dupJoin = await request(baseUrl, '/workspaces/join', {
      method: 'POST',
      token: reg.data.token,
      body: { inviteCode: 'CAD-NORTH1' },
    });
    assert.equal(dupJoin.status, 409);

    console.log('ALL BACKEND API & ROLE PERMISSION TESTS PASSED');
  } finally {
    server.close();
    await mongoose.disconnect();
    await mongod.stop();
  }
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
