# Africa Link Cargo Staff App

Internal web app for Africa Link Cargo. Tracks vehicles, manages sales, and monitors profit. Built for **Green Road Motors** first; structure supports multiple companies later.

**Tech:** React (frontend), Node.js (backend), PostgreSQL (database).

## Setup

### Database

1. Create a PostgreSQL database (e.g. `africa_link_cargo`).
2. Set `DATABASE_URL` in `backend/.env` (copy from `backend/.env.example`).

### Backend

```bash
cd backend
npm install
npm run migrate
npm run dev
```

Runs on http://localhost:5000.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs on http://localhost:3000 and proxies `/api` to the backend.

## Non-functional requirements

- **Single source of truth:** All vehicle, sales, and logistics data is stored and served by the backend; the app is the one place staff use for this data.
- **Simple UI:** Text and forms only; no decorative icons or marketing copy.
- **Mobile and web:** Responsive layout (viewport meta, collapsible sidebar on small screens, scrollable tables, wrapping tabs and headers). Works on any device with a browser.
- **Fast loading:** Data is loaded on demand per page; auth uses a stored token and a single /api/auth/me check on load.

## Users and roles

User table: **name**, **email**, **password**, **role**, **assigned_country**.

Roles (hierarchy, 1 = highest): Super Admin (HQ), Country Admin, Manager, HR/Admin, Inventory/Logistics Officer, China Stock Uploader, Sales Agent, Other Staff.

**Rule:** A user cannot assign a role higher than their own. The API expects the assigner’s role in the `x-assigner-role-id` header when creating or updating a user’s role.
