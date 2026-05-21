# Code Origin.AI - Employee Leave Management System

A professional, full-stack employee leave management system built with React, Node.js, Express, and PostgreSQL.

## Features

### Employee Portal
- **Dashboard** - Leave balance, recent requests, attendance check-in/out, upcoming holidays
- **Apply Leave** - Submit leave requests with supporting documents
- **Leave History** - Track all leave requests with status filtering
- **Calendar** - Interactive calendar showing holidays, weekends, and approved leaves
- **Notifications** - Real-time in-app notification system
- **Profile** - View profile details and change password

### HR/Admin Portal
- **HR Dashboard** - Company-wide stats, pending approvals, department overview, monthly usage
- **Employee Management** - Full CRUD with search, filter by department/status
- **Leave Approval** - Approve/reject with reasons, filter by status and department
- **Attendance Tracker** - Daily check-in/out monitoring, department-wise view
- **Reports & Analytics** - Leave reports, attendance reports, department statistics
- **Settings** - Manage departments, holidays, view leave policies

### System Features
- JWT authentication with role-based access (Employee, HR, Admin, Manager)
- Monthly automatic leave credit (2 CL/month) via cron jobs
- No carry-forward policy for casual leaves
- Leave balance only deducted upon HR approval
- Audit logging for all critical actions
- Dark/Light mode toggle
- Fully responsive (mobile, tablet, desktop)
- Docker deployment support

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Tailwind CSS 3, Vite |
| Backend | Node.js, Express.js |
| Database | PostgreSQL 16 |
| Auth | JWT (JSON Web Tokens) |
| Deployment | Docker, Docker Compose, Nginx |

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 16+
- npm or yarn

### Option 1: Docker (Recommended)

```bash
docker-compose up --build
```

The app will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

### Option 2: Manual Setup

1. **Setup Database**
```bash
createdb leave_management
```

2. **Backend**
```bash
cd backend
cp .env.example .env  # Update DB credentials
npm install
npm run migrate
npm run seed
npm start
```

3. **Frontend**
```bash
cd frontend
npm install
npm run dev
```

## Default Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@codeorigin.ai | admin123 |
| HR | hr@codeorigin.ai | hr123 |
| Employee | john@codeorigin.ai | emp123 |

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `GET /api/auth/profile` - Get profile
- `PUT /api/auth/change-password` - Change password
- `POST /api/auth/reset-password` - Reset password (HR/Admin)

### Employees
- `GET /api/employees` - List employees
- `POST /api/employees` - Create employee
- `PUT /api/employees/:id` - Update employee
- `DELETE /api/employees/:id` - Deactivate employee

### Leaves
- `POST /api/leaves/apply` - Apply for leave
- `GET /api/leaves/my-leaves` - My leave requests
- `GET /api/leaves/my-balance` - My leave balance
- `GET /api/leaves/policies` - Leave policies
- `GET /api/leaves/all` - All requests (HR)
- `PUT /api/leaves/approve/:id` - Approve leave (HR)
- `PUT /api/leaves/reject/:id` - Reject leave (HR)

### Attendance
- `POST /api/attendance/check-in` - Check in
- `POST /api/attendance/check-out` - Check out
- `GET /api/attendance/my-attendance` - My attendance
- `GET /api/attendance/all` - All attendance (HR)

### Other
- `GET /api/notifications` - Get notifications
- `GET /api/holidays` - Get holidays
- `GET /api/dashboard/employee` - Employee dashboard
- `GET /api/dashboard/hr` - HR dashboard
- `GET /api/reports/leaves` - Leave reports
- `GET /api/reports/attendance` - Attendance reports

## Leave Policies

| Type | Code | Days/Month | Carry Forward |
|------|------|-----------|---------------|
| Casual Leave | CL | 2 | No |
| Sick Leave | SL | 1 | No |
| Earned Leave | EL | 1.5 | Yes (max 5) |
| Work From Home | WFH | 4 | No |
| Emergency Leave | EMRG | 1 | No |

## Business Rules

1. Leave without HR/Admin approval does NOT count
2. Monthly CL = 2 only, no carry forward
3. Unused leaves expire monthly (auto-reset)
4. HR has complete control over leave approval
5. Employees cannot edit approved leaves
6. All actions are logged in audit trail
7. Late login tracked (after 9:30 AM)
8. Absent without approval = Unauthorized Leave

## Database Schema

- `users` - Authentication & roles
- `employees` - Employee details
- `departments` - Company departments
- `leave_policies` - Leave type configurations
- `leave_balances` - Monthly leave balances
- `leave_requests` - Leave applications
- `attendance` - Daily attendance records
- `notifications` - In-app notifications
- `holidays` - Company holidays
- `audit_logs` - Action audit trail

## License

MIT
