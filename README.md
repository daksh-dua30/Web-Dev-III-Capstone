# Cadence

Cadence is a full-stack project management and team collaboration platform built with MongoDB, Express, React, and Node.js. It provides multi-workspace isolation, role-based access control, Kanban and list task workflows, milestone scheduling, contextual comments, activity auditing, and in-app notifications.

---

## Key Features

- **Authentication & Security:** Email/password registration and sign-in with `bcrypt` password hashing, JWT bearer authentication, profile updates, password changes, and password reset flow.
- **Multi-Workspace & Invite System:** Create workspaces, join existing workspaces via invite codes, switch active workspaces, and regenerate invite codes.
- **Role-Based & Ownership Permissions:** Enforced on both the backend REST API and frontend UI across three roles:
  - **Workspace Owner:** Full workspace administration, member role management, member removal, project access, and archiving.
  - **Project Manager:** Create and manage projects, assign project members, create/update milestones, and manage tasks.
  - **Team Member:** View assigned projects, create tasks, transition task status, post comments with `@mentions`, and attach reference links.
- **Projects & Kanban Boards:** Project creation, key validation, start/end timelines, Kanban columns (`To Do`, `In Progress`, `Review`, `Done`) with drag-and-drop and inline status controls, plus a filterable list view.
- **Collaboration, Calendar & Notifications:** Task comments preserving author and timestamp, external attachment links, workspace activity feed, monthly calendar & milestone timeline, and read/unread notifications.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS v4, React Router v7, Axios, Lucide Icons
- **Backend:** Node.js, Express.js, Mongoose ODM, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Helmet, CORS
- **Database:** MongoDB / MongoDB Atlas

---

## Folder Structure

```text
cadence/
├── client/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── layout/      # BrandMark, Footer, SidebarLayout
│   │   │   ├── tasks/       # ProjectFormModal, TaskFormModal
│   │   │   └── ui/          # Avatar, Badge, Button, ConfirmDialog, EmptyState, LoadingState, Modal, ToastContainer
│   │   ├── context/         # AuthContext, WorkspaceContext, ToastContext
│   │   ├── hooks/           # useDebounce
│   │   ├── pages/           # Landing, Auth, Dashboard, Projects, Kanban, TaskDetail, Calendar, Team, Activity, Notifications, Settings, 404
│   │   └── services/        # Axios client & API modules
│   └── .env.example
├── server/
│   ├── config/              # MongoDB connection
│   ├── controllers/         # Auth, Workspace, Project, Task, Milestone, Activity, Notification
│   ├── middleware/          # JWT protect, RBAC/project permissions, validation, centralized error handler
│   ├── models/              # User, Workspace, WorkspaceMember, Project, ProjectMember, Task, Comment, Milestone, Activity, Notification
│   ├── routes/              # REST API routers
│   ├── tests/               # Integration & role-permission test suite
│   ├── utils/               # ApiError, asyncHandler, generateToken, activityLogger
│   ├── app.js
│   ├── server.js
│   ├── seed.js
│   └── .env.example
└── README.md
```

---

## Environment Variables

### Backend (`server/.env`)

Copy `server/.env.example` to `server/.env` and configure:

| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | HTTP port for Express API | `5001` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/cadence` |
| `JWT_SECRET` | Secret key for signing JWT access tokens | `replace_with_a_long_random_secret_string` |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `CLIENT_ORIGIN` | Allowed frontend origin(s) for CORS | `http://localhost:5173` |
| `NODE_ENV` | Runtime environment | `development` |

### Frontend (`client/.env`)

Copy `client/.env.example` to `client/.env`:

| Variable | Description | Example |
| :--- | :--- | :--- |
| `VITE_API_URL` | Base URL for backend REST API | `http://localhost:5001/api` |

---

## Local Setup

1. **Install dependencies:**
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```

2. **Configure environment files:**
   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```
   Update `MONGODB_URI` and `JWT_SECRET` in `server/.env`.

3. **Seed sample workspace data (idempotent):**
   ```bash
   cd server
   npm run seed
   ```
   To clear and rebuild the sample workspace from scratch, run `node seed.js --reset`.

4. **Start backend and frontend in separate terminals:**
   ```bash
   # Terminal 1 (API server on port 5001)
   cd server && npm run dev

   # Terminal 2 (Vite dev server on port 5173)
   cd client && npm run dev
   ```

5. **Run automated backend API & role-permission tests:**
   ```bash
   cd server && npm test
   ```

---

## Sample Workspace Accounts

All seeded accounts belong to **Northstar Product Studio** (invite code: `CAD-NORTH1`) and share the password `Cadence@2026`.

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| Workspace Owner | Daksh Dua | `daksh@northstar.io` | `Cadence@2026` |
| Project Manager | Maya Lin | `maya@northstar.io` | `Cadence@2026` |
| Team Member | Arjun Mehta | `arjun@northstar.io` | `Cadence@2026` |
| Team Member | Elena Rostova | `elena@northstar.io` | `Cadence@2026` |

---

## Database Schema Overview

- **User:** `name`, `email` (unique), `passwordHash`, `jobTitle`, `avatarColor`, `resetPasswordToken`, `resetPasswordExpires`
- **Workspace:** `name`, `slug` (unique), `description`, `ownerId`, `inviteCode` (unique)
- **WorkspaceMember:** `workspaceId`, `userId`, `role` (`owner` \| `manager` \| `member`), `joinedAt`
- **Project:** `workspaceId`, `name`, `key` (unique per workspace), `description`, `ownerId`, `startDate`, `endDate`, `status` (`active` \| `on_hold` \| `completed` \| `archived`)
- **ProjectMember:** `projectId`, `userId`, `addedBy`, `addedAt`
- **Task:** `workspaceId`, `projectId`, `title`, `description`, `assigneeIds[]`, `reporterId`, `priority`, `status` (`todo` \| `in_progress` \| `review` \| `done`), `dueDate`, `labels[]`, `attachments[]`
- **Comment:** `taskId`, `projectId`, `userId`, `body`, `mentions[]`, `attachments[]`
- **Milestone:** `workspaceId`, `projectId`, `title`, `description`, `dueDate`, `status` (`upcoming` \| `in_progress` \| `completed`), `createdBy`
- **Activity:** `workspaceId`, `projectId`, `actorId`, `action`, `entityType`, `entityId`, `summary`, `timestamp`
- **Notification:** `workspaceId`, `recipientId`, `actorId`, `type`, `entityType`, `entityId`, `projectId`, `message`, `readAt`

---

## REST API Endpoints

### Health & Authentication
- `GET /api/health` — API status check
- `POST /api/auth/register` — Register a new user account
- `POST /api/auth/login` — Authenticate and receive a JWT token
- `POST /api/auth/forgot-password` — Generate a password reset code
- `POST /api/auth/reset-password` — Reset password using email and code
- `GET /api/auth/me` — Fetch current user profile and workspace memberships
- `PUT /api/auth/profile` — Update user profile details
- `PUT /api/auth/change-password` — Change current account password

### Workspaces & Admin
- `GET /api/workspaces` — List workspaces for current user
- `POST /api/workspaces` — Create a workspace (creator becomes Owner)
- `POST /api/workspaces/join` — Join a workspace with an invite code
- `GET /api/workspaces/:workspaceId` — Get workspace details and member roster
- `PUT /api/workspaces/:workspaceId` — Update workspace name/description (Owner)
- `POST /api/workspaces/:workspaceId/invite-code` — Regenerate invite code (Owner)
- `PATCH /api/workspaces/:workspaceId/members/:userId/role` — Update member role (Owner)
- `DELETE /api/workspaces/:workspaceId/members/:userId` — Remove workspace member (Owner)
- `GET /api/workspaces/:workspaceId/dashboard` — Fetch dashboard metrics, progress, and activity
- `GET /api/workspaces/:workspaceId/activities` — List workspace activity feed

### Projects, Tasks, Milestones & Notifications
- `GET /api/workspaces/:workspaceId/projects` — List accessible projects with progress stats
- `POST /api/workspaces/:workspaceId/projects` — Create a project (Owner / Manager)
- `GET /api/projects/:projectId` — Get project overview, members, and milestones
- `PUT|PATCH /api/projects/:projectId` — Edit or archive project (Owner / Manager)
- `POST /api/projects/:projectId/members` — Add workspace member to project (Owner / Manager)
- `DELETE /api/projects/:projectId/members/:userId` — Remove member from project (Owner / Manager)
- `GET /api/workspaces/:workspaceId/tasks` — Filterable workspace task list
- `GET /api/projects/:projectId/tasks` — List project tasks
- `POST /api/projects/:projectId/tasks` — Create task in project
- `GET /api/tasks/:taskId` — Get task details and comments
- `PUT|PATCH /api/tasks/:taskId` — Update task status, metadata, or assignees
- `DELETE /api/tasks/:taskId` — Delete task (Owner, Manager, or Reporter)
- `POST /api/tasks/:taskId/attachments` — Add reference link attachment
- `DELETE /api/tasks/:taskId/attachments/:attachmentId` — Remove attachment
- `POST /api/tasks/:taskId/comments` — Post task comment with optional `@mentions`
- `GET /api/workspaces/:workspaceId/milestones` — List accessible milestones
- `POST /api/projects/:projectId/milestones` — Create project milestone (Owner / Manager)
- `PUT|PATCH /api/milestones/:milestoneId` — Update milestone (Owner / Manager)
- `DELETE /api/milestones/:milestoneId` — Delete milestone (Owner / Manager)
- `GET /api/notifications` — List user notifications and unread count
- `PATCH /api/notifications/:notificationId/read` — Mark notification as read
- `PATCH /api/notifications/read-all` — Mark all workspace notifications as read

---

## Deployment Guide

1. **Database (MongoDB Atlas):** Create an M0 cluster, configure network access and a database user, and copy the SRV connection string into `MONGODB_URI`.
2. **Backend (Render / Railway):** Deploy the `server/` directory (`npm install`, start command `npm start`). Set `MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGIN` (your production frontend URL), and `NODE_ENV=production`.
3. **Frontend (Vercel / Netlify):** Deploy the `client/` directory (build command `npm run build`, output directory `dist`). Set `VITE_API_URL` to your deployed backend URL ending in `/api`, and add a SPA rewrite rule so all routes resolve to `index.html`.

---

© 2026 Cadence · Built by Daksh Dua
