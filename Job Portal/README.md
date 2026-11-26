# CareerForge — Intelligent Job Portal & Placement Readiness Platform

> **Task 5 (Advanced — Job Portal Application)** • Full Stack Development Internship Showcase
> A production-styled, multi-role SaaS recruitment and placement readiness platform built strictly with **HTML5, CSS3, Tailwind CSS, and Vanilla ES6+ JavaScript** with **LocalStorage** persistence.

---

## Overview

**CareerForge** bridges the gap between campus job seekers, technical recruiters, and platform administrators inside a responsive, modern SaaS workspace inspired by Linear and Stripe. Beyond standard job discovery and application tracking, CareerForge includes working **Placement Intelligence** tools—a transparent rule-based Resume Keyword Analyzer, a dynamic Placement Readiness Scorer, a Skill Gap Analyzer, and a 9-category Interactive Interview Preparation Hub.

---

## Key Features

### 1. Demo Role Portal & Global SaaS Chrome
- **Explicit Demo Authentication Screen**: One-click access to **Job Seeker**, **Recruiter**, and **Admin** workspaces without a backend.
- **Collapsible Sidebar & Mobile Drawer**: Responsive navigation tailored dynamically to the active role.
- **Dark / Light Mode Toggle**: Persisted in `LocalStorage` across refreshes.
- **Global Search Bar (`/` shortcut)**, **Notification Panel** with unread counter, **Profile Dropdown**, **Toast Notifications**, and **Confirmation Modals**.
- **Reset Demo Data**: Restore the initial curated dataset anytime.

### 2. Job Seeker Workspace
- **Personal Dashboard**: Welcome banner, profile completion bar, placement readiness gauge, saved jobs, total applications, upcoming interviews, skill-matched recommended jobs, and recent activity.
- **Job Discovery**: Search by title/company/skills, filter by Location, Job Type (`Full-time`, `Internship`, `Part-time`, `Remote`), Experience Level, Salary Range, and Category; sort by Newest or Skill Match; toggle Grid/List views; Load More pagination; bookmark and report listings.
- **Job Details & Safe Application**: Full description, responsibilities, required skills (with matched-skill badges), preferred qualifications, cover note input, and duplicate-application prevention.
- **6-Stage Visual Kanban Application Tracker**: `Applied`, `Under Review`, `Shortlisted`, `Interview`, `Offered`, and `Rejected` columns with status filter pills, search, application details timeline, and withdrawal support.
- **Application Analytics**: KPIs, conversion rate, stage breakdown donut chart, and hiring funnel visualization.
- **Profile & Portfolio Management**: Manage personal info, education, college, graduation year, skills tags, projects, certifications, internship/work experience, and GitHub/LinkedIn/Portfolio URLs.

### 3. Placement-Focused Intelligence Features
- **Smart Resume Analyzer**: Upload `.pdf` or `.txt` resumes (client-side text extraction via PDF.js with offline fallback) or load a sample resume; compare against any pasted JD or active portal job; view transparent keyword match percentage, matched/missing keywords, structural checks, and improvement suggestions. *(Explicitly labeled as deterministic rule-based keyword matching, not an AI ATS.)*
- **Placement Readiness Score**: Dynamically weighted score across Profile Completion (20%), Technical Skills Breadth (20%), Resume Readiness (15%), Projects (15%), Certifications & Experience (15%), and Interview Prep Progress (15%), with gap detection and actionable next steps.
- **Skill Gap Analyzer**: Benchmark your current skills against 7 target roles (*Full Stack Developer, Frontend Engineer, Backend Engineer, Data Scientist, AI/ML Engineer, Cybersecurity Analyst, Cloud & DevOps Engineer*), inspect core vs. preferred gaps, and add learned skills in one click.
- **Interview Preparation Hub**: 9 categories (*Java, Python, C++, Data Structures and Algorithms, DBMS and SQL, OOP, Operating Systems, Computer Networks, HR Interview*) with 45 curated MCQs, instant answer validation, detailed explanations, final score summary, and persistent attempt history.

### 4. Recruiter Workspace
- **Recruiter Command Center**: Active/closed job counts, applicant volume, pipeline donut chart, and applicants-per-job breakdown.
- **Job Posting CRUD**: Create, edit, close/reopen, and delete job postings with full form validation.
- **Candidate Screening**: Search applicants by name/skills, filter by job, status, education, and experience; inspect complete candidate profiles (projects, skills, links); shortlist, reject, or update hiring stages with candidate notifications.

### 5. Admin Workspace
- **Platform KPIs & Analytics**: Total users, seekers, recruiters, job postings, active roles, total applications, category distribution, and role breakdown charts.
- **User Management**: Search/filter accounts and activate/deactivate demo users with confirmation dialogs.
- **Job Moderation**: Review reported listings, clear flags, close/reopen, or delete listings.
- **Application Oversight & Activity Logs**: Cross-platform application table and chronological audit log.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Markup | Semantic HTML5 |
| Styling | Tailwind CSS (Play CDN) + Custom CSS3 (`style.css`, `responsive.css`) |
| Logic & State | Vanilla JavaScript (ES6+ Modules) |
| Persistence | Browser `LocalStorage` (`cf_v1_*` keys) |
| Visualizations | Custom responsive SVG gauges, bar charts, and donut charts |
| PDF Parsing | Browser-compatible PDF.js (loaded on demand for `.pdf` uploads) + text fallback |

> **No frameworks or backends used:** Zero React, Vue, Angular, Next.js, TypeScript, Node.js servers, or databases.

---

## Project Structure

```text
Job Portal/
├── index.html                 # Application shell, Tailwind config, demo auth & modals
├── README.md                  # Documentation
├── assets/
│   ├── icons/
│   │   └── favicon.svg        # Brand SVG favicon
│   └── images/
│       └── logo.svg           # CareerForge SVG logo mark
├── css/
│   ├── style.css              # Design tokens, dark mode, Kanban, animations
│   └── responsive.css         # Mobile drawer & responsive overflow guards
└── js/
    ├── app.js                 # SPA router, shell chrome, dashboard, theme & search
    ├── auth.js                # Demo role authentication & account status checks
    ├── data.js                # Curated jobs, users, applications, roles & 45 MCQs
    ├── storage.js             # Centralized LocalStorage CRUD & reset layer
    ├── utils.js               # Escaping, icons, SVG charts, toasts & modal helpers
    ├── jobs.js                # Job discovery, filters, bookmarks & details modal
    ├── applications.js        # 6-stage Kanban tracker & Application Analytics
    ├── profile.js             # Job seeker profile, skills, projects & certs CRUD
    ├── resume-analyzer.js     # PDF/TXT resume parser & rule-based JD matcher
    ├── placement-score.js     # Weighted Placement Readiness & Skill Gap Analyzer
    ├── interview.js           # 9-topic interactive MCQ hub & attempt history
    ├── recruiter.js           # Recruiter analytics, job CRUD & candidate screening
    └── admin.js               # Platform KPIs, user/job moderation & activity logs
```

---

## How to Run Locally

Because CareerForge uses ES6 JavaScript modules (`<script type="module">`), serve the folder over a local HTTP server (opening `index.html` via `file://` is blocked by browser CORS policies for ES modules).

### Option 1: VS Code Live Server (Recommended)
1. Open the `Job Portal` folder in **VS Code**.
2. Right-click `index.html` and choose **Open with Live Server**.

### Option 2: Python Built-in HTTP Server
```bash
cd "path/to/Job Portal"
python -m http.server 8080
```
Then open `http://localhost:8080` in your browser.

### Option 3: Node Static Server
```bash
npx serve .
```

---

## Demo Role Instructions

1. Launch the app to view the **Demo Role Selection Portal**.
2. Click **Enter Job Seeker Demo** (`Aarav Sharma`) to test job search, bookmarks, applications, Kanban tracking, Resume Analyzer, Placement Readiness, Skill Gap Analyzer, Profile editing, and the Interview Quiz Hub.
3. Click **Switch Demo Role** in the sidebar or profile dropdown to enter **Recruiter Demo** (`Meera Krishnan` at NexusCloud Systems) — create a new job posting, edit/close jobs, or shortlist/reject applicants. Notice changes reflect immediately for the Job Seeker!
4. Switch to **Platform Admin Demo** (`Vikramaditya Rao`) to inspect platform analytics, review the pre-flagged reported job, deactivate/reactivate accounts, and read the live activity audit log.
5. Use **Reset Demo Data** anytime to restore clean initial records.

---

## Screenshots

*Suggested demonstration captures for portfolio/internship submission:*
- **Demo Role Portal**: Light & Dark mode role selection cards.
- **Job Seeker Dashboard**: Placement Readiness radial gauge, KPI cards, and skill-matched roles.
- **Kanban Application Tracker**: 6-column hiring pipeline with status timeline modal.
- **Smart Resume Analyzer**: PDF/TXT upload, matched vs. missing skills breakdown, and score gauge.
- **Recruiter & Admin Dashboards**: Job posting CRUD modal, candidate screening, and moderation tables.

---

## Known Limitations

- **Frontend-Only Persistence**: All users, jobs, applications, and logs live in browser `LocalStorage` and are local to the user's browser profile.
- **Demo Authentication**: Role selection simulates login locally without real password hashing, JWTs, or server-side authorization.
- **No Real Email Delivery**: Notification alerts appear in the in-app notification panel rather than sending emails.
- **Rule-Based Resume Matching**: The Resume Analyzer uses deterministic keyword overlap rather than semantic NLP/LLM embeddings; scanned image-only PDFs without selectable text cannot be parsed client-side.

---

## Future Enhancements

- Connect a REST/GraphQL backend (e.g., Node.js/Express + PostgreSQL) with JWT authentication and real file storage.
- Add drag-and-drop card movement on the Kanban board for personal status notes.
- Export Placement Readiness reports and tailored resume checklists as printable PDFs.
- Add timed coding challenges and mock interview audio/timer practice mode.
