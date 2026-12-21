# FCSIT SpaceHub

Centralized Facility Reservation & Space Management System for the **Faculty of Computer Science & Information Technology (FCSIT), Universiti Malaya** (FSKTM Block A & Block B).

## Features
- **User Authentication & RBAC (1.0)**: UM account login (`@siswa.um.edu.my` / `@um.edu.my`) with Student/Event Organizer, Faculty Venue PIC, and System Administrator roles.
- **Room Directory & Live Weekly Calendar (2.0)**: Filterable FSKTM Block A & B catalog with equipment inventory and a real-time color-coded schedule grid (Vacant, Pending, Approved, Blackout).
- **Event Booking & Discussion Cube Reservation (3.0)**: Online booking form with strict Proposal PDF upload (`.pdf`, max 10 MB), instant Discussion Cube reservations, and automated server-side validation for operating hours (`08:00–22:00`), 3-day event lead time, seating capacity, double-booking clashes, and blackout periods.
- **Faculty Venue PIC Approval Dashboard (4.0)**: Pending request queue, inline Proposal PDF inspector, Gemini-powered review assistant, and Approve/Reject actions with written remarks.
- **Status Tracking & Automated Notifications (5.0)**: Live status badges, reviewer feedback display, booking history, and Email Notification Service dispatch log.
- **Administration & Audit Trail (6.0)**: Blackout date management with overlap warnings, venue & equipment CRUD, user/role administration, and chronological audit logs.

## Tech Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js, Express, TypeScript, Multer, JWT, bcryptjs
- **Database**: Relational SQLite (`node:sqlite`)
- **AI**: Google AI Studio (Gemini 2.5 Flash via `GEMINI_API_KEY`)

## Local Development
```bash
npm run install:all
npm run build
npm start
```
Open `http://localhost:3001`.

## Render Deployment
Deploy directly using `render.yaml` (Build Command: `npm run build`, Start Command: `npm start`).
Set `GEMINI_API_KEY` in the Render Environment tab to enable Google Gemini AI features.
