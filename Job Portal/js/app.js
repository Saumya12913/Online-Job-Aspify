// CareerForge — Main Application Controller & Router

import {
  getApplicationsByUser,
  getJobs,
  getNotifications,
  getPrefs,
  getSavedJobIds,
  initStorage,
  markAllNotificationsRead,
  resetDemoData,
  updatePrefs,
} from './storage.js';
import { formatRoleLabel, getCurrentUser, logoutDemo, renderAuthScreen } from './auth.js';
import {
  bindJobCardActions,
  computeSkillMatch,
  renderJobCard,
  renderJobsView,
  renderSavedJobsView,
  setJobSearchQuery,
} from './jobs.js';
import { renderApplicationAnalyticsView, renderApplicationsView } from './applications.js';
import { calculateProfileCompletion, renderProfileView } from './profile.js';
import { renderResumeAnalyzerView } from './resume-analyzer.js';
import {
  calculatePlacementReadiness,
  renderPlacementReadinessView,
  renderSkillGapView,
} from './placement-score.js';
import { renderInterviewHubView } from './interview.js';
import {
  renderRecruiterApplicantsView,
  renderRecruiterDashboard,
  renderRecruiterJobsView,
  setRecruiterSearchQuery,
} from './recruiter.js';
import {
  renderAdminApplicationsView,
  renderAdminDashboard,
  renderAdminJobsView,
  renderAdminLogsView,
  renderAdminUsersView,
  setAdminSearchQuery,
} from './admin.js';
import {
  confirmDialog,
  escapeHtml,
  getInitials,
  icon,
  renderRadialGauge,
  showToast,
  statusBadgeClass,
  timeAgo,
} from './utils.js';

let currentRoute = 'dashboard';

const ROLE_NAV_CONFIG = {
  job_seeker: [
    { section: 'Overview' },
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    { id: 'jobs', label: 'Explore Jobs', icon: 'briefcase' },
    { id: 'saved', label: 'Saved Jobs', icon: 'bookmark', badgeFn: (u) => getSavedJobIds(u.id).length },
    { id: 'applications', label: 'App Tracker', icon: 'kanban', badgeFn: (u) => getApplicationsByUser(u.id).length },
    { id: 'analytics', label: 'App Analytics', icon: 'barChart' },
    { section: 'Placement Intelligence' },
    { id: 'resume', label: 'Resume Analyzer', icon: 'fileText' },
    { id: 'readiness', label: 'Placement Score', icon: 'award' },
    { id: 'skill-gap', label: 'Skill Gap Analyzer', icon: 'target' },
    { id: 'interview', label: 'Interview Hub', icon: 'graduationCap' },
    { section: 'Account' },
    { id: 'profile', label: 'Profile & Skills', icon: 'user' },
  ],
  recruiter: [
    { section: 'Hiring Workspace' },
    { id: 'dashboard', label: 'Recruiter Home', icon: 'dashboard' },
    { id: 'recruiter-jobs', label: 'Job Postings', icon: 'briefcase', badgeFn: (u) => getJobs().filter((j) => j.recruiterId === u.id).length },
    { id: 'recruiter-applicants', label: 'Applicants', icon: 'users' },
  ],
  admin: [
    { section: 'Platform Governance' },
    { id: 'dashboard', label: 'Admin Overview', icon: 'dashboard' },
    { id: 'admin-users', label: 'User Accounts', icon: 'users' },
    { id: 'admin-jobs', label: 'Job Moderation', icon: 'shield', badgeFn: () => getJobs().filter((j) => j.reported).length },
    { id: 'admin-applications', label: 'Applications', icon: 'kanban' },
    { id: 'admin-logs', label: 'Activity Logs', icon: 'activity' },
  ],
};

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.classList.toggle('dark', isDark);
  const ic = icon(isDark ? 'sun' : 'moon', 'w-4 h-4');
  const authBtn = document.getElementById('auth-theme-toggle');
  const appBtn = document.getElementById('app-theme-toggle');
  if (authBtn) authBtn.innerHTML = ic;
  if (appBtn) appBtn.innerHTML = ic;
}

function toggleTheme() {
  const current = getPrefs().theme === 'dark' ? 'dark' : 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  updatePrefs({ theme: next });
  applyTheme(next);
}

function renderSeekerDashboard(container, user) {
  const profilePct = calculateProfileCompletion(user);
  const readiness = calculatePlacementReadiness(user);
  const savedIds = getSavedJobIds(user.id);
  const apps = getApplicationsByUser(user.id);
  const allJobs = getJobs();
  const jobMap = new Map(allJobs.map((j) => [j.id, j]));
  const activeJobs = allJobs.filter((j) => j.status === 'Active');

  const upcomingInterviews = apps.filter((a) => a.status === 'Interview');
  const recommendedJobs = [...activeJobs]
    .sort((a, b) => computeSkillMatch(user, b).percent - computeSkillMatch(user, a).percent)
    .slice(0, 3);

  const recentActivity = [...apps]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 4);

  container.innerHTML = `
    <div class="space-y-6 cf-animate-in">
      <!-- Welcome Hero -->
      <section class="cf-card p-6 sm:p-7 bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 text-white border-0 relative overflow-hidden">
        <div class="absolute right-0 top-0 w-64 h-64 bg-cyan-400/10 rounded-full blur-3xl pointer-events-none"></div>
        <div class="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div class="space-y-2 max-w-2xl">
            <span class="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/10 text-cyan-300 border border-white/10">
              ${icon('sparkles', 'w-3.5 h-3.5')} CareerForge Placement Suite
            </span>
            <h1 class="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">Welcome back, ${escapeHtml(user.name.split(' ')[0])}</h1>
            <p class="text-sm text-slate-300 leading-relaxed">
              ${escapeHtml(user.headline || 'Ready to explore curated roles and accelerate your placement prep.')}
            </p>
            <div class="pt-2 flex flex-wrap gap-2.5">
              <button type="button" data-dash-nav="jobs" class="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-semibold transition">Browse Jobs</button>
              <button type="button" data-dash-nav="resume" class="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold border border-white/15 transition">Analyze Resume</button>
              <button type="button" data-dash-nav="interview" class="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold border border-white/15 transition">Practice Interview Quiz</button>
            </div>
          </div>

          <div class="flex items-center gap-5 bg-white/10 backdrop-blur-xs rounded-2xl p-4 border border-white/15 self-start lg:self-auto">
            ${renderRadialGauge({ value: readiness.overall, size: 108, strokeWidth: 9, label: 'Readiness', color: '#22d3ee' })}
            <div class="text-xs space-y-1.5">
              <p class="font-semibold text-white">Placement Score</p>
              <p class="text-slate-300">Profile: <strong class="text-white">${profilePct}%</strong></p>
              <button type="button" data-dash-nav="readiness" class="text-cyan-300 font-semibold hover:underline inline-block">View Breakdown →</button>
            </div>
          </div>
        </div>
      </section>

      <!-- KPI Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button type="button" data-dash-nav="profile" class="cf-card cf-card-interactive p-4 text-left">
          <div class="flex items-center justify-between text-slate-400 mb-2">
            <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Profile Completion</span>
            ${icon('user', 'w-4 h-4 text-indigo-500')}
          </div>
          <p class="font-display text-2xl font-extrabold text-slate-900 dark:text-white">${profilePct}%</p>
          <div class="mt-2 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div class="h-full bg-indigo-600 rounded-full" style="width:${profilePct}%"></div>
          </div>
        </button>

        <button type="button" data-dash-nav="applications" class="cf-card cf-card-interactive p-4 text-left">
          <div class="flex items-center justify-between text-slate-400 mb-2">
            <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Total Applications</span>
            ${icon('kanban', 'w-4 h-4 text-blue-500')}
          </div>
          <p class="font-display text-2xl font-extrabold text-slate-900 dark:text-white">${apps.length}</p>
          <p class="text-[11px] text-slate-400 mt-1">Track stages on Kanban</p>
        </button>

        <button type="button" data-dash-nav="saved" class="cf-card cf-card-interactive p-4 text-left">
          <div class="flex items-center justify-between text-slate-400 mb-2">
            <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Saved Jobs</span>
            ${icon('bookmark', 'w-4 h-4 text-violet-500')}
          </div>
          <p class="font-display text-2xl font-extrabold text-slate-900 dark:text-white">${savedIds.length}</p>
          <p class="text-[11px] text-slate-400 mt-1">Bookmarked for review</p>
        </button>

        <button type="button" data-dash-nav="applications" class="cf-card cf-card-interactive p-4 text-left">
          <div class="flex items-center justify-between text-slate-400 mb-2">
            <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Upcoming Interviews</span>
            ${icon('clock', 'w-4 h-4 text-cyan-500')}
          </div>
          <p class="font-display text-2xl font-extrabold text-cyan-600 dark:text-cyan-400">${upcomingInterviews.length}</p>
          <p class="text-[11px] text-slate-400 mt-1">${upcomingInterviews[0]?.interviewDate ? escapeHtml(upcomingInterviews[0].interviewDate) : 'Keep applying!'}</p>
        </button>
      </div>

      <!-- Recommended Jobs -->
      <section class="space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="font-display font-bold text-lg text-slate-900 dark:text-white">Recommended For Your Skills</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400">Ranked by overlap with your ${user.skills?.length || 0} listed technical skills</p>
          </div>
          <button type="button" data-dash-nav="jobs" class="text-xs font-semibold text-indigo-600 dark:text-cyan-400 hover:underline">Explore All Jobs →</button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5" id="dash-rec-jobs">
          ${recommendedJobs.map((j) => renderJobCard(j, user, savedIds)).join('')}
        </div>
      </section>

      <!-- Recent Application Activity & Upcoming Interviews -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section class="cf-card p-6">
          <div class="flex items-center justify-between mb-4">
            <h2 class="font-display font-bold text-base text-slate-900 dark:text-white">Recent Application Activity</h2>
            <button type="button" data-dash-nav="applications" class="text-xs font-semibold text-indigo-600 dark:text-cyan-400 hover:underline">Open Tracker</button>
          </div>
          ${
            recentActivity.length
              ? `<div class="divide-y divide-slate-100 dark:divide-slate-800">
                  ${recentActivity
                    .map((a) => {
                      const job = jobMap.get(a.jobId);
                      return `
                      <div class="py-3 flex items-center justify-between gap-3">
                        <div class="min-w-0">
                          <p class="font-semibold text-sm text-slate-900 dark:text-white truncate">${escapeHtml(job?.title || 'Role')}</p>
                          <p class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(job?.company || '')} &bull; ${escapeHtml(timeAgo(a.updatedAt))}</p>
                        </div>
                        <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full border shrink-0 ${statusBadgeClass(a.status)}">${escapeHtml(a.status)}</span>
                      </div>
                    `;
                    })
                    .join('')}
                </div>`
              : '<p class="text-sm text-slate-400">No applications yet. Apply to a recommended job above!</p>'
          }
        </section>

        <section class="cf-card p-6">
          <div class="flex items-center justify-between mb-4">
            <h2 class="font-display font-bold text-base text-slate-900 dark:text-white">Placement Boost Quick Checks</h2>
            <button type="button" data-dash-nav="readiness" class="text-xs font-semibold text-indigo-600 dark:text-cyan-400 hover:underline">Full Report</button>
          </div>
          <div class="space-y-3">
            ${readiness.categories
              .slice(0, 4)
              .map(
                (cat) => `
              <div>
                <div class="flex justify-between text-xs mb-1">
                  <span class="font-medium text-slate-700 dark:text-slate-300">${escapeHtml(cat.label)}</span>
                  <span class="font-mono font-bold text-slate-900 dark:text-white">${cat.score}%</span>
                </div>
                <div class="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div class="h-full ${cat.color} rounded-full" style="width:${cat.score}%"></div>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </section>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-dash-nav]').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo(btn.getAttribute('data-dash-nav')));
  });

  const recWrap = container.querySelector('#dash-rec-jobs');
  if (recWrap) {
    bindJobCardActions(recWrap, user, () => {
      renderCurrentRoute();
      refreshShellChrome();
    });
  }
}

function renderSidebarNav(user) {
  const nav = document.getElementById('sidebar-nav');
  if (!nav) return;
  const items = ROLE_NAV_CONFIG[user.role] || [];

  nav.innerHTML = items
    .map((item) => {
      if (item.section) {
        return `<p class="sidebar-section-title px-3 pt-4 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">${escapeHtml(item.section)}</p>`;
      }
      const active = currentRoute === item.id;
      const badgeVal = typeof item.badgeFn === 'function' ? item.badgeFn(user) : 0;
      return `
        <button
          type="button"
          data-route="${escapeHtml(item.id)}"
          title="${escapeHtml(item.label)}"
          class="sidebar-nav-btn w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition ${
            active
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
          }"
        >
          <span class="flex items-center gap-3 min-w-0">
            <span class="shrink-0">${icon(item.icon, 'w-4 h-4')}</span>
            <span class="sidebar-label truncate">${escapeHtml(item.label)}</span>
          </span>
          ${
            badgeVal > 0
              ? `<span class="sidebar-badge text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }">${badgeVal}</span>`
              : ''
          }
        </button>
      `;
    })
    .join('');

  nav.querySelectorAll('[data-route]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeMobileSidebar();
      navigateTo(btn.getAttribute('data-route'));
    });
  });
}

function renderNotificationsPanel(user) {
  const listEl = document.getElementById('notifications-list');
  const badgeEl = document.getElementById('notifications-unread-badge');
  const items = getNotifications(user.role);
  const unread = items.filter((n) => !n.read).length;

  if (badgeEl) {
    if (unread > 0) {
      badgeEl.textContent = String(unread > 9 ? '9+' : unread);
      badgeEl.classList.remove('hidden');
    } else {
      badgeEl.classList.add('hidden');
    }
  }

  if (listEl) {
    listEl.innerHTML = items.length
      ? items
          .slice(0, 12)
          .map(
            (n) => `
          <div class="px-4 py-3 ${n.read ? 'opacity-70' : 'bg-indigo-50/40 dark:bg-indigo-950/20'}">
            <div class="flex items-start justify-between gap-2">
              <p class="text-xs font-semibold text-slate-900 dark:text-white">${escapeHtml(n.title)}</p>
              ${!n.read ? '<span class="w-2 h-2 rounded-full bg-indigo-600 shrink-0 mt-1"></span>' : ''}
            </div>
            <p class="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">${escapeHtml(n.message)}</p>
            <p class="text-[10px] text-slate-400 mt-1">${escapeHtml(timeAgo(n.createdAt))}</p>
          </div>
        `
          )
          .join('')
      : '<div class="p-6 text-center text-xs text-slate-400">You are all caught up!</div>';
  }
}

function refreshShellChrome() {
  const user = getCurrentUser();
  if (!user) return;

  renderSidebarNav(user);
  renderNotificationsPanel(user);

  const roleBadgeName = document.getElementById('sidebar-role-name');
  const roleDot = document.getElementById('sidebar-role-dot');
  if (roleBadgeName) roleBadgeName.textContent = formatRoleLabel(user.role);
  if (roleDot) {
    roleDot.className = `w-2.5 h-2.5 rounded-full shrink-0 ${
      user.role === 'admin' ? 'bg-violet-500' : user.role === 'recruiter' ? 'bg-cyan-500' : 'bg-indigo-500'
    }`;
  }

  const avatar = document.getElementById('header-user-avatar');
  const hName = document.getElementById('header-user-name');
  const hRole = document.getElementById('header-user-role');
  const dName = document.getElementById('dropdown-user-name');
  const dEmail = document.getElementById('dropdown-user-email');
  const qLinks = document.getElementById('dropdown-quick-links');

  if (avatar) avatar.textContent = getInitials(user.name);
  if (hName) hName.textContent = user.name;
  if (hRole) hRole.textContent = formatRoleLabel(user.role);
  if (dName) dName.textContent = user.name;
  if (dEmail) dEmail.textContent = user.email;

  if (qLinks) {
    const links =
      user.role === 'job_seeker'
        ? [
            { route: 'profile', label: 'Edit Profile & Skills' },
            { route: 'readiness', label: 'Placement Readiness' },
            { route: 'applications', label: 'Application Tracker' },
          ]
        : user.role === 'recruiter'
        ? [
            { route: 'recruiter-jobs', label: 'Manage Job Postings' },
            { route: 'recruiter-applicants', label: 'Review Applicants' },
          ]
        : [
            { route: 'admin-users', label: 'User Management' },
            { route: 'admin-jobs', label: 'Job Moderation' },
          ];

    qLinks.innerHTML = links
      .map(
        (l) => `<button type="button" data-dd-route="${l.route}" class="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">${escapeHtml(l.label)}</button>`
      )
      .join('');
    qLinks.querySelectorAll('[data-dd-route]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById('profile-dropdown')?.classList.add('hidden');
        navigateTo(btn.getAttribute('data-dd-route'));
      });
    });
  }
}

function renderCurrentRoute() {
  const user = getCurrentUser();
  if (!user) {
    showAuthView();
    return;
  }

  const main = document.getElementById('main-content-area');
  const mobileTitle = document.getElementById('mobile-header-title');
  if (!main) return;

  const activeNavItem = (ROLE_NAV_CONFIG[user.role] || []).find((i) => i.id === currentRoute);
  if (mobileTitle) mobileTitle.textContent = activeNavItem ? activeNavItem.label : 'CareerForge';

  const onRefresh = () => refreshShellChrome();

  if (user.role === 'job_seeker') {
    switch (currentRoute) {
      case 'jobs':
        renderJobsView(main, user, onRefresh);
        break;
      case 'saved':
        renderSavedJobsView(main, user, navigateTo, onRefresh);
        break;
      case 'applications':
        renderApplicationsView(main, user, navigateTo);
        break;
      case 'analytics':
        renderApplicationAnalyticsView(main, user, navigateTo);
        break;
      case 'resume':
        renderResumeAnalyzerView(main, user, onRefresh);
        break;
      case 'readiness':
        renderPlacementReadinessView(main, user, navigateTo);
        break;
      case 'skill-gap':
        renderSkillGapView(main, user, onRefresh);
        break;
      case 'interview':
        renderInterviewHubView(main, user, onRefresh);
        break;
      case 'profile':
        renderProfileView(main, user, onRefresh);
        break;
      default:
        currentRoute = 'dashboard';
        renderSeekerDashboard(main, user);
    }
  } else if (user.role === 'recruiter') {
    switch (currentRoute) {
      case 'recruiter-jobs':
        renderRecruiterJobsView(main, user, onRefresh);
        break;
      case 'recruiter-applicants':
        renderRecruiterApplicantsView(main, user, onRefresh);
        break;
      default:
        currentRoute = 'dashboard';
        renderRecruiterDashboard(main, user, navigateTo, onRefresh);
    }
  } else if (user.role === 'admin') {
    switch (currentRoute) {
      case 'admin-users':
        renderAdminUsersView(main, user, onRefresh);
        break;
      case 'admin-jobs':
        renderAdminJobsView(main, user, onRefresh);
        break;
      case 'admin-applications':
        renderAdminApplicationsView(main, user, onRefresh);
        break;
      case 'admin-logs':
        renderAdminLogsView(main);
        break;
      default:
        currentRoute = 'dashboard';
        renderAdminDashboard(main, user, navigateTo);
    }
  }
}

export function navigateTo(route) {
  currentRoute = route || 'dashboard';
  refreshShellChrome();
  renderCurrentRoute();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showAuthView() {
  document.getElementById('app-shell')?.classList.add('hidden');
  document.getElementById('auth-screen')?.classList.remove('hidden');
  renderAuthScreen({
    onLogin: () => {
      currentRoute = 'dashboard';
      showAppView();
    },
  });
}

function showAppView() {
  const user = getCurrentUser();
  if (!user) {
    showAuthView();
    return;
  }
  document.getElementById('auth-screen')?.classList.add('hidden');
  document.getElementById('app-shell')?.classList.remove('hidden');

  const prefs = getPrefs();
  const sidebar = document.getElementById('app-sidebar');
  if (sidebar) {
    sidebar.classList.toggle('sidebar-collapsed', Boolean(prefs.sidebarCollapsed));
  }

  refreshShellChrome();
  renderCurrentRoute();
}

function closeMobileSidebar() {
  document.getElementById('app-sidebar')?.classList.remove('mobile-open');
  document.getElementById('sidebar-backdrop')?.classList.remove('active');
}

function handleResetDemo() {
  confirmDialog({
    title: 'Reset All Demo Data',
    message: 'Restore initial users, jobs, applications, quiz scores, and resume history to their clean demo defaults?',
    confirmLabel: 'Reset Demo Data',
    danger: true,
    onConfirm: () => {
      resetDemoData(true);
      currentRoute = 'dashboard';
      showToast('Demo data restored to defaults.', 'success');
      showAuthView();
    },
  });
}

function initStaticChromeIconsAndEvents() {
  document.getElementById('sidebar-collapse-btn').innerHTML = icon('panelLeft', 'w-4 h-4');
  document.getElementById('mobile-menu-btn').innerHTML = icon('menu', 'w-5 h-5');
  document.getElementById('global-search-icon').innerHTML = icon('search', 'w-4 h-4');
  document.getElementById('notifications-bell-icon').innerHTML = icon('bell', 'w-4 h-4');
  document.getElementById('header-chevron-icon').innerHTML = icon('chevronDown', 'w-3.5 h-3.5');
  document.getElementById('icon-switch-role').innerHTML = icon('switchRole', 'w-4 h-4');
  document.getElementById('icon-reset-demo').innerHTML = icon('refresh', 'w-4 h-4');

  document.getElementById('auth-theme-toggle')?.addEventListener('click', toggleTheme);
  document.getElementById('app-theme-toggle')?.addEventListener('click', toggleTheme);
  document.getElementById('auth-reset-demo-btn')?.addEventListener('click', handleResetDemo);
  document.getElementById('sidebar-reset-btn')?.addEventListener('click', handleResetDemo);

  document.getElementById('sidebar-brand-home')?.addEventListener('click', () => navigateTo('dashboard'));

  document.getElementById('sidebar-collapse-btn')?.addEventListener('click', () => {
    const sidebar = document.getElementById('app-sidebar');
    if (!sidebar) return;
    const collapsed = !sidebar.classList.contains('sidebar-collapsed');
    sidebar.classList.toggle('sidebar-collapsed', collapsed);
    updatePrefs({ sidebarCollapsed: collapsed });
  });

  document.getElementById('mobile-menu-btn')?.addEventListener('click', () => {
    document.getElementById('app-sidebar')?.classList.add('mobile-open');
    document.getElementById('sidebar-backdrop')?.classList.add('active');
  });
  document.getElementById('sidebar-backdrop')?.addEventListener('click', closeMobileSidebar);

  const switchRoleHandler = () => {
    document.getElementById('profile-dropdown')?.classList.add('hidden');
    logoutDemo();
    showAuthView();
  };
  document.getElementById('sidebar-switch-role-btn')?.addEventListener('click', switchRoleHandler);
  document.getElementById('dropdown-switch-role')?.addEventListener('click', switchRoleHandler);
  document.getElementById('dropdown-logout')?.addEventListener('click', () => {
    showToast('Signed out of demo workspace.', 'info');
    switchRoleHandler();
  });

  // Notifications & Profile Dropdown toggles
  const notifBtn = document.getElementById('notifications-btn');
  const notifPanel = document.getElementById('notifications-panel');
  const profBtn = document.getElementById('profile-menu-btn');
  const profPanel = document.getElementById('profile-dropdown');

  notifBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    profPanel?.classList.add('hidden');
    notifPanel?.classList.toggle('hidden');
  });

  profBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    notifPanel?.classList.add('hidden');
    profPanel?.classList.toggle('hidden');
  });

  document.addEventListener('click', (e) => {
    if (notifPanel && !notifPanel.contains(e.target) && !notifBtn?.contains(e.target)) {
      notifPanel.classList.add('hidden');
    }
    if (profPanel && !profPanel.contains(e.target) && !profBtn?.contains(e.target)) {
      profPanel.classList.add('hidden');
    }
  });

  document.getElementById('notifications-mark-all-btn')?.addEventListener('click', () => {
    const user = getCurrentUser();
    if (!user) return;
    markAllNotificationsRead(user.role);
    renderNotificationsPanel(user);
    showToast('All notifications marked as read.', 'info');
  });

  // Global Topbar Search
  const globalSearchInput = document.getElementById('global-search-input');
  document.getElementById('global-search-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const user = getCurrentUser();
    if (!user) return;
    const q = globalSearchInput?.value || '';
    if (user.role === 'job_seeker') {
      setJobSearchQuery(q);
      navigateTo('jobs');
    } else if (user.role === 'recruiter') {
      setRecruiterSearchQuery(q);
      navigateTo('recruiter-applicants');
    } else if (user.role === 'admin') {
      setAdminSearchQuery(q);
      navigateTo('admin-users');
    }
  });

  // "/" keyboard shortcut focuses global search
  document.addEventListener('keydown', (e) => {
    if (
      e.key === '/' &&
      document.activeElement?.tagName !== 'INPUT' &&
      document.activeElement?.tagName !== 'TEXTAREA' &&
      document.activeElement?.tagName !== 'SELECT'
    ) {
      const shell = document.getElementById('app-shell');
      if (shell && !shell.classList.contains('hidden')) {
        e.preventDefault();
        globalSearchInput?.focus();
      }
    }
  });
}

// ==================== BOOTSTRAP ====================

document.addEventListener('DOMContentLoaded', () => {
  initStorage();
  applyTheme(getPrefs().theme || 'light');
  initStaticChromeIconsAndEvents();

  if (getCurrentUser()) {
    showAppView();
  } else {
    showAuthView();
  }
});
