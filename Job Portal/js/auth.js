// CareerForge — Demo Authentication & Role Selection Module

import {
  getUsers,
  getJobs,
  getUserById,
  getSession,
  setSession,
  logActivity,
} from './storage.js';
import { escapeHtml, getInitials, icon, showToast } from './utils.js';

export function getCurrentUser() {
  const session = getSession();
  if (!session || !session.userId) return null;
  const user = getUserById(session.userId);
  if (!user || user.status !== 'Active') {
    setSession(null);
    return null;
  }
  return user;
}

export function logoutDemo() {
  setSession(null);
}

export function loginAsDemoUser(userId, onSuccess) {
  const user = getUserById(userId);
  if (!user) {
    showToast('Demo user account not found.', 'error');
    return;
  }
  if (user.status !== 'Active') {
    showToast(`Account "${user.name}" is currently deactivated by Admin. Switch account or reset demo data.`, 'error');
    return;
  }
  setSession({ userId: user.id, role: user.role, loggedInAt: new Date().toISOString() });
  logActivity({
    actor: `${user.name} (${formatRoleLabel(user.role)})`,
    action: 'Signed into demo workspace.',
    type: 'auth',
  });
  showToast(`Welcome back, ${user.name}!`, 'success');
  if (typeof onSuccess === 'function') onSuccess(user);
}

export function formatRoleLabel(role) {
  if (role === 'job_seeker') return 'Job Seeker';
  if (role === 'recruiter') return 'Recruiter';
  if (role === 'admin') return 'Admin';
  return 'User';
}

export function renderAuthScreen({ onLogin }) {
  const authEl = document.getElementById('auth-screen');
  const grid = document.getElementById('role-cards-grid');
  const jobsCountEl = document.getElementById('auth-stat-jobs');
  const noticeIconEl = document.getElementById('auth-notice-icon');
  if (!authEl || !grid) return;

  if (noticeIconEl) noticeIconEl.innerHTML = icon('info', 'w-4 h-4');
  if (jobsCountEl) {
    const activeJobs = getJobs().filter((j) => j.status === 'Active').length;
    jobsCountEl.textContent = `${activeJobs}+`;
  }

  const users = getUsers();
  const primarySeeker = users.find((u) => u.id === 'seeker_1') || users.find((u) => u.role === 'job_seeker');
  const primaryRecruiter = users.find((u) => u.id === 'recruiter_1') || users.find((u) => u.role === 'recruiter');
  const primaryAdmin = users.find((u) => u.id === 'admin_1') || users.find((u) => u.role === 'admin');

  const roleCards = [
    {
      role: 'job_seeker',
      badge: 'Candidate Workspace',
      badgeCls: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/70',
      accentGrad: 'from-indigo-600 to-blue-600',
      title: 'Job Seeker',
      user: primarySeeker,
      summary: 'Discover curated tech roles, track applications on a 6-stage Kanban board, analyze resumes, and boost placement readiness.',
      highlights: [
        'Job Discovery + Smart Filters & Bookmarks',
        'Rule-Based Resume Keyword Matcher (PDF/TXT)',
        'Placement Readiness Score & 9-Topic Quiz Hub',
      ],
    },
    {
      role: 'recruiter',
      badge: 'Employer Workspace',
      badgeCls: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/80 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800/70',
      accentGrad: 'from-blue-600 to-cyan-500',
      title: 'Recruiter',
      user: primaryRecruiter,
      summary: 'Publish and manage job openings, inspect full candidate portfolios, shortlist top talent, and monitor hiring funnel metrics.',
      highlights: [
        'Create, Edit, Close & Delete Job Postings',
        'Search & Filter Applicants by Skills & Exp',
        'Shortlist, Reject & Update Hiring Stages',
      ],
    },
    {
      role: 'admin',
      badge: 'Governance Workspace',
      badgeCls: 'bg-violet-50 text-violet-700 dark:bg-violet-950/80 dark:text-violet-300 border-violet-200 dark:border-violet-800/70',
      accentGrad: 'from-violet-600 to-indigo-600',
      title: 'Platform Admin',
      user: primaryAdmin,
      summary: 'Oversee platform growth, moderate reported job listings, activate or deactivate demo accounts, and audit activity logs.',
      highlights: [
        'Platform KPIs & Job Category Analytics',
        'User Account Activation & Moderation',
        'Reported Job Queue & Live Activity Audit Log',
      ],
    },
  ];

  grid.innerHTML = roleCards
    .map((card) => {
      const user = card.user;
      const isInactive = user && user.status !== 'Active';
      const userMeta = user
        ? `${escapeHtml(user.name)} • ${escapeHtml(user.designation || user.company || user.college || user.email)}`
        : 'Demo Account';
      return `
        <article class="cf-card cf-card-interactive p-6 flex flex-col justify-between relative overflow-hidden">
          <div class="absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${card.accentGrad}"></div>
          <div>
            <div class="flex items-center justify-between gap-2 mb-4">
              <span class="text-[11px] font-semibold px-2.5 py-1 rounded-full border ${card.badgeCls}">
                ${escapeHtml(card.badge)}
              </span>
              ${
                isInactive
                  ? '<span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800">Deactivated</span>'
                  : '<span class="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>Demo Active</span>'
              }
            </div>
            <h2 class="font-display text-xl font-bold text-slate-900 dark:text-white">${escapeHtml(card.title)}</h2>
            <p class="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">${escapeHtml(card.summary)}</p>

            <ul class="mt-4 space-y-2">
              ${card.highlights
                .map(
                  (item) => `
                <li class="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <span class="text-indigo-600 dark:text-cyan-400 shrink-0 mt-0.5">${icon('check', 'w-3.5 h-3.5')}</span>
                  <span>${escapeHtml(item)}</span>
                </li>
              `
                )
                .join('')}
            </ul>
          </div>

          <div class="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div class="flex items-center gap-2.5 mb-3">
              <div class="w-8 h-8 rounded-lg bg-gradient-to-br ${card.accentGrad} text-white text-xs font-bold flex items-center justify-center shrink-0">
                ${escapeHtml(getInitials(user?.name || card.title))}
              </div>
              <p class="text-xs text-slate-600 dark:text-slate-400 truncate" title="${userMeta}">${userMeta}</p>
            </div>
            <button
              type="button"
              data-demo-login="${escapeHtml(user?.id || '')}"
              class="w-full py-2.5 px-4 rounded-xl font-semibold text-sm text-white bg-gradient-to-r ${card.accentGrad} hover:opacity-95 active:scale-[0.99] transition shadow-sm flex items-center justify-center gap-2 ${isInactive ? 'opacity-60' : ''}"
            >
              <span>Enter ${escapeHtml(card.title)} Demo</span>
              ${icon('chevronRight', 'w-4 h-4')}
            </button>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('[data-demo-login]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const userId = btn.getAttribute('data-demo-login');
      loginAsDemoUser(userId, onLogin);
    });
  });
}
