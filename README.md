# CampusHire — University Placement & Multidisciplinary Career Hub

<p align="center">
  <strong>A full-stack MERN platform uniting students across all academic streams, recruiting organizations, and the University Placement Cell in one secure, structured portal.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19.3-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-8.3-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Express-5.3-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express 5" />
  <img src="https://img.shields.io/badge/MongoDB-Mongoose%209.13-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB Mongoose" />
  <img src="https://img.shields.io/badge/Architecture-MVC-0D9488?style=for-the-badge" alt="MVC Architecture" />
</p>

---

## Table of Contents

- [Overview](#overview)
- [Screenshots Showcase](#screenshots-showcase)
- [Key Features](#key-features)
- [MVC Architecture](#mvc-architecture)
  - [High-Level Request Flow](#high-level-request-flow)
  - [Layer-by-Layer Breakdown](#layer-by-layer-breakdown)
- [Project Directory Structure](#project-directory-structure)
- [Tech Stack](#tech-stack)
- [API Overview](#api-overview)
- [Getting Started (Local Development)](#getting-started-local-development)
- [Database Seeding & Admin Setup](#database-seeding--admin-setup)
- [Production Deployment](#production-deployment)

---

## Overview

**CampusHire** replaces fragmented placement spreadsheets, notice boards, and static links with an end-to-end digital recruitment workspace:

- **Multidisciplinary Scope:** Built for students across **B.Tech / B.E., BCA / MCA, BBA / MBA, B.Com / M.Com, BA / MA, B.Sc / M.Sc, B.Pharm / M.Pharm, B.Des, BHM, B.Ed, and Diploma** programs.
- **Role-Level Eligibility Engine:** Evaluates each student's degree, academic stream, specialization, passing year, and CGPA individually per job opportunity rather than restricting entire companies to one branch.
- **Interactive Learning & Preparation Hub:** Includes structured lessons, practice tests, bookmarks, progress tracking, and company-aligned preparation resources.
- **Dual-Portal RBAC Security:** Separate Student and Placement Cell Admin login portals backed by HTTP-only JWT cookies (`campushire_token`), rate-limited auth routes, and server-verified role checks.

---

## Screenshots Showcase

| Public Landing Page & Live Overview | Multidisciplinary Explore Companies Directory |
| :---: | :---: |
| ![Public Landing Page](docs/screenshots/01-landing-page.png) | ![Explore Companies Directory](docs/screenshots/02-explore-companies.png) |
| **Interview Preparation Learning Hub** | **Student Profile Workspace & Social Links** |
| ![Interview Preparation Hub](docs/screenshots/03-interview-prep-hub.png) | ![Student Profile Workspace](docs/screenshots/04-student-profile-workspace.png) |
| **Restricted Admin Portal Sign-In** | **Admin Reports & Placement Analytics** |
| ![Admin Portal Login](docs/screenshots/05-admin-login-portal.png) | ![Admin Reports and Analytics](docs/screenshots/06-admin-analytics.png) |

---

## Key Features

### Student Portal
- **Dashboard Overview:** Real-time placement KPIs, recent applications, and upcoming drives.
- **Explore Career Opportunities Hub:**
  - Pre-seeded **32+ company directory** spanning **17 industries** (IT & Technology, Consulting, Banking & Finance, E-commerce, FMCG, Manufacturing, Retail, Healthcare, Pharmaceutical, Aviation, Hospitality, Telecommunications, Education, Media & Entertainment, Logistics, Agriculture, and Other Industries).
  - Search by company name, career role, skills, city/location, opportunity type, and academic qualification.
  - **Company Profile View:** Career path selection cards, relevant academic backgrounds, verified career portals, and per-role eligibility badges (`Eligible`, `Not Eligible`, `Eligibility Review Required`, `Open to All Qualified Applicants`).
  - **Career Interest Registration:** Prefilled multi-role interest form with confirmation summary, duplicate prevention, status tracking, preference updates, and withdrawal.
- **Interview Preparation Learning Hub:** Categorized learning modules, progress persistence, resource bookmarking, and interactive timed practice tests.
- **Profile Workspace & Social Links:** Photo upload/URL, academic stream & specialization editor, skills chips, resume link, plus **Instagram, LinkedIn, and GitHub** profile URLs.
- **Live Notifications:** Persistent alerts when interests are reviewed, status remarks change, or matching verified roles publish.

### Placement Cell Admin Portal
- **Dashboard Analytics:** Candidate, company, drive, and application breakdowns by branch/stream and status.
- **Student Management:** Search/filter candidates and inspect full academic, resume, and social profiles.
- **Company Directory & Interest Management:** Full CRUD for partner organizations (including logos, career areas, relevant backgrounds, skills) plus review of student interest registrations, status/remark updates (auto-notifying students), stream analytics, and **CSV export**.
- **Placement Drives & Opportunities:** Create, edit, and publish/unpublish opportunities with granular multidisciplinary degree, stream, specialization, and CGPA rules.
- **Learning Hub Management:** Publish/unpublish preparation resources, categories, and practice assessments.

### Design & UX
- **Light & Dark Neumorphism:** Adaptive theme switcher with dynamic architectural background grid, scroll-morphing public navbar, and responsive sidebar portals.

---

## MVC Architecture

CampusHire follows a clean **Model–View–Controller (MVC)** separation between the **React Single-Page Application (View)** and the **Express + Mongoose REST API (Routes → Middleware → Controllers → Models)**.

### High-Level Request Flow

```mermaid
flowchart TB
    subgraph View ["View Layer — React 19 + Vite (client/src)"]
        UI["LandingPage, Auth Portals, StudentDashboard, AdminDashboard"]
        API["Shared Fetch Client (client/src/api/client.js)"]
        UI --> API
    end

    subgraph Routing ["Routing & Security Layer (server/routes & middleware)"]
        Router["Express 5 Routers (auth, student, admin, v1 resources, career hub)"]
        Rate["rateLimitMiddleware (Auth brute-force protection)"]
        AuthMW["authMiddleware (JWT HTTP-only Cookie Verification)"]
        RoleMW["roleMiddleware (RBAC: student / admin)"]
        Router --> Rate --> AuthMW --> RoleMW
    end

    subgraph Controller ["Controller Layer (server/controllers)"]
        AuthC["authController.js"]
        StudC["studentController.js"]
        AdmC["adminController.js"]
        CareerC["careerHubController.js"]
        LearnC["learningHubController.js"]
        Utils["utils/formatUser.js (Sanitization & Role-Level Eligibility)"]
    end

    subgraph Model ["Model Layer — Mongoose 9 ODM (server/models)"]
        CoreM["User, Company, Job, Application"]
        CareerM["CompanyInterest, Notification"]
        LearnM["LearningCategory, Resource, LearningProgress, Bookmark, PracticeTest, TestAttempt"]
        AuditM["LoginLog"]
    end

    DB[("MongoDB Atlas")]

    API -- "HTTP JSON + Cookie (credentials: include)" --> Router
    RoleMW --> AuthC & StudC & AdmC & CareerC & LearnC
    AuthC & StudC & AdmC & CareerC --> Utils
    AuthC & StudC & AdmC & CareerC & LearnC --> CoreM & CareerM & LearnM & AuditM
    CoreM & CareerM & LearnM & AuditM <--> DB
```

### Layer-by-Layer Breakdown

#### 1. Models (`server/models/`) — Data Schema & Validation
| Model | File | Responsibility |
| --- | --- | --- |
| `User` | [user.js](server/models/user.js) | Stores student/admin credentials (bcryptjs password hashing), academic degree/branch/stream/specialization, skills, resume, and social URLs (`instagramUrl`, `linkedinUrl`, `githubUrl`). |
| `Company` | [Company.js](server/models/Company.js) | Stores 17-industry employer directory profiles, slugs, logos, verified locations, `careerAreas`, `relevantBackgrounds`, `entryLevelRoles`, `recommendedSkills`, and `careersUrl`. |
| `Job` | [Job.js](server/models/Job.js) | Stores placement drives and roles (`Full-time`, `Internship`, `Part-time`) with role-level eligibility rules (`acceptedDegrees`, `acceptedStreams`, `specializations`, `educationLevel`, `minCgpa`, `passingYears`) and publish state. |
| `Application` | [Application.js](server/models/Application.js) | Tracks student job applications (`Applied`, `Shortlisted`, `Interview`, `Selected`, `Rejected`) with compound unique index per student + job. |
| `CompanyInterest` | [CompanyInterest.js](server/models/CompanyInterest.js) | Tracks multidisciplinary career interest registrations, multi-role preferences, admin remarks, and lifecycle status (`Interest Registered` → `Application Submitted` / `Withdrawn`). |
| `Notification` | [Notification.js](server/models/Notification.js) | Persists per-student notifications for interest confirmation, status updates, newly published roles, and company updates. |
| `LearningCategory` | [LearningCategory.js](server/models/LearningCategory.js) | Organizes Interview Preparation categories and module metadata. |
| `Resource` | [Resource.js](server/models/Resource.js) | Stores learning hub lessons, interview guides, coding/aptitude prep, and student placement experiences. |
| `LearningProgress` | [LearningProgress.js](server/models/LearningProgress.js) | Tracks completed/opened lessons per student. |
| `Bookmark` | [Bookmark.js](server/models/Bookmark.js) | Saves per-student bookmarked learning resources. |
| `PracticeTest` & `TestAttempt` | [PracticeTest.js](server/models/PracticeTest.js), [TestAttempt.js](server/models/TestAttempt.js) | Manages interactive timed assessments and per-student score submissions. |
| `LoginLog` | [loginLog.js](server/models/loginLog.js) | Records authentication attempts for admin security auditing. |

#### 2. Controllers (`server/controllers/`) — Business Logic & Authorization
| Controller | File | Responsibility |
| --- | --- | --- |
| `authController` | [authController.js](server/controllers/authController.js) | Portal-isolated login (`studentLogin`, `adminLogin`), `studentRegister`, session check (`getMe`), cookie logout, password management, profile/social URL validation, and activity logs. |
| `studentController` | [studentController.js](server/controllers/studentController.js) | Student dashboard metrics, personalized role-level opportunities, application submission (with automatic `CompanyInterest` status sync), and notification feed/read actions. |
| `careerHubController` | [careerHubController.js](server/controllers/careerHubController.js) | 17-industry listing, multi-criteria search/filtering, company profile resolution by ID or slug, strict owner-isolated interest CRUD/withdrawal, and verified opportunity evaluation. |
| `learningHubController` | [learningHubController.js](server/controllers/learningHubController.js) | Learning Hub overview, category/lesson retrieval, progress tracking, bookmark toggles, and timed practice test scoring. |
| `adminController` | [adminController.js](server/controllers/adminController.js) | Admin dashboard analytics, student directory inspection, Company & Job CRUD/publish workflows, automatic student notifications, interest management + CSV export, and resource/test administration. |

#### 3. Routes & Middleware (`server/routes/`, `server/middleware/`)
- **Entry & Production Static Serving:** [server/index.js](server/index.js) mounts `/api/auth`, `/api/student`, `/api/admin`, `/api/v1/resources`, `/api/v1/companies`, `/api/v1/company-interests`, `/api/v1/opportunities`, `/api/public/overview`, and `/api/health`, plus serves built `client/dist` SPA assets when `NODE_ENV=production`.
- **Middleware:**
  - [authMiddleware.js](server/middleware/authMiddleware.js): Reads and verifies JWT from the HTTP-only `campushire_token` cookie and attaches `req.user`.
  - [roleMiddleware.js](server/middleware/roleMiddleware.js): Enforces RBAC boundaries (`authorizeRole("student")` / `authorizeRole("admin")`).
  - [rateLimitMiddleware.js](server/middleware/rateLimitMiddleware.js): Throttles auth endpoints against brute-force attempts.

#### 4. Views (`client/src/`) — Component Presentation Layer
- **Application Shell & Theme:** [App.jsx](client/src/App.jsx) manages client-side routing, session bootstrap (`/api/auth/me`), Light/Dark theme state, and role guards.
- **Public & Auth Views:** [LandingPage.jsx](client/src/components/LandingPage.jsx) (with dynamic scroll-morphing navbar), [StudentAuthPage.jsx](client/src/components/StudentAuthPage.jsx), [AdminAuthPage.jsx](client/src/components/AdminAuthPage.jsx), and [CampusHireLogo.jsx](client/src/components/CampusHireLogo.jsx).
- **Student Views:** [StudentDashboard.jsx](client/src/components/StudentDashboard.jsx), [ProfileWorkspace.jsx](client/src/components/ProfileWorkspace.jsx), [AccountSettings.jsx](client/src/components/AccountSettings.jsx), `career-hub/` ([CareerOpportunitiesHub.jsx](client/src/components/career-hub/CareerOpportunitiesHub.jsx), [CompanyProfileView.jsx](client/src/components/career-hub/CompanyProfileView.jsx), [RegisterInterestModal.jsx](client/src/components/career-hub/RegisterInterestModal.jsx)), and `interview-hub/` ([InterviewPreparationHub.jsx](client/src/components/interview-hub/InterviewPreparationHub.jsx), [LessonView.jsx](client/src/components/interview-hub/LessonView.jsx), [PracticeTestRunner.jsx](client/src/components/interview-hub/PracticeTestRunner.jsx)).
- **Admin Views:** [AdminDashboard.jsx](client/src/components/AdminDashboard.jsx), [AdminCompanyAndInterestManager.jsx](client/src/components/career-hub/AdminCompanyAndInterestManager.jsx), and [AdminResourceManager.jsx](client/src/components/interview-hub/AdminResourceManager.jsx).

---

## Project Directory Structure

```text
CampusHire/
├── package.json                          # Root build & production start scripts
├── render.yaml                           # Render unified MERN deployment blueprint
├── .gitignore
├── docs/
│   └── screenshots/                      # HD PNG platform screenshots
├── client/                               # View Layer (React 19 + Vite)
│   ├── public/
│   │   └── favicon.svg                   # Custom CampusHire monogram favicon
│   ├── src/
│   │   ├── api/client.js                 # Credentialed HTTP request wrapper
│   │   ├── components/
│   │   │   ├── career-hub/               # Multidisciplinary directory, company profile & interest UI
│   │   │   ├── interview-hub/            # Learning modules, lesson viewer & timed tests
│   │   │   ├── AccountSettings.jsx
│   │   │   ├── AdminAuthPage.jsx
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── CampusHireLogo.jsx
│   │   │   ├── LandingPage.jsx
│   │   │   ├── ProfileWorkspace.jsx
│   │   │   ├── StudentAuthPage.jsx
│   │   │   ├── StudentDashboard.jsx
│   │   │   └── ThemeToggle.jsx
│   │   ├── App.jsx
│   │   └── App.css
│   └── package.json
└── server/                               # Backend MVC API (Express 5 + Mongoose 9)
    ├── controllers/
    │   ├── adminController.js
    │   ├── authController.js
    │   ├── careerHubController.js
    │   ├── learningHubController.js
    │   └── studentController.js
    ├── data/seeds/                       # Idempotent seed datasets (32+ companies & learning hub)
    ├── middleware/
    │   ├── authMiddleware.js
    │   ├── rateLimitMiddleware.js
    │   └── roleMiddleware.js
    ├── models/                           # 13 Mongoose schemas
    ├── routes/                           # Express routers
    ├── scripts/                          # CLI admin creator & idempotent seeders
    ├── utils/formatUser.js               # Safe user serializer & role-level eligibility evaluator
    ├── index.js
    └── package.json
```

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React `19.3`, Vite `8.3`, Lucide React `1.80`, Vanilla CSS (Neumorphism + Dynamic Architectural Grid) |
| **Backend** | Node.js, Express `5.3`, CORS `2.8`, dotenv `18.0` |
| **Database & ODM** | MongoDB Atlas, Mongoose `9.13` |
| **Authentication & Security** | JSON Web Tokens (`jsonwebtoken 9.0`), `bcryptjs 3.0`, HTTP-only cookies, RBAC middleware, auth rate limiter |
| **Tooling** | ESLint `10.14`, Nodemon `3.1` |

---

## API Overview

| Base Prefix | Access | Purpose |
| --- | --- | --- |
| `/api/auth` | Public / Authenticated | Student registration, Student/Admin portal logins, logout, `/me`, password/profile/preferences |
| `/api/student` | Student (`RBAC`) | Dashboard KPIs, opportunities, applications (`POST /applications`), notifications & read markers |
| `/api/v1/companies` | Authenticated | 17-industry list, searchable company directory, company profile by ID/slug, register interest |
| `/api/v1/company-interests` | Student (`RBAC`, owner-only) | Create, list, view, update, or withdraw career interest registrations |
| `/api/v1/opportunities` | Authenticated | Verified role listings with role-level eligibility evaluation |
| `/api/v1/resources` | Authenticated | Interview Preparation Hub categories, resources, progress, bookmarks, and practice tests |
| `/api/admin` | Admin (`RBAC`) | Dashboard analytics, students, companies, drives/jobs, applications, interest review & CSV export, hub content |
| `/api/public/overview` & `/api/health` | Public | Non-sensitive public overview counts and health check endpoint |

---

## Getting Started (Local Development)

### 1. Prerequisites
- **Node.js** `20+` (recommended) and **npm**
- A **MongoDB Atlas** connection string (or local MongoDB URI)

### 2. Configure Backend Environment
Create `server/.env`:

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/campushire?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret
PORT=5000
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

### 3. Install Dependencies
```bash
npm run install-all
```

*(On Windows PowerShell if execution policy blocks `npm`, use `npm.cmd`.)*

### 4. Start Development Servers
Open two terminals:

```bash
# Terminal 1 — Express API (port 5000)
cd server
npm run dev
```

```bash
# Terminal 2 — React + Vite Frontend (port 5173, proxies /api to :5000)
cd client
npm run dev
```

Open **`http://localhost:5173/`**.

---

## Database Seeding & Admin Setup

Run these idempotent scripts from the `server/` directory:

```bash
cd server

# 1. Create the default Placement Cell Admin account
npm run create-admin

# 2. Seed the 32 multidisciplinary partner companies across 17 industries
npm run seed-companies

# 3. Seed Interview Preparation Learning Hub categories, lessons, and tests
npm run seed-hub
```

---

## Production Deployment

CampusHire supports unified single-origin hosting (Express serves `client/dist` in production so `/api/*` and HTTP-only `campushire_token` cookies operate cleanly on the same domain).

```bash
# Install dependencies & build client/dist
npm run build

# Start unified production server (with NODE_ENV=production set in environment)
npm start
```

A ready-to-use **Render Blueprint** is included in [`render.yaml`](render.yaml) configured with:
- `buildCommand: npm run build`
- `startCommand: npm start`
- `healthCheckPath: /api/health`
- `NODE_ENV=production`

Remember to set `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL` in your hosting provider's environment variables and whitelist your host's outbound IP / `0.0.0.0/0` in MongoDB Atlas Network Access.
