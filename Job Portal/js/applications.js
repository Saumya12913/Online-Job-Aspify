// CareerForge — Application Tracker (Kanban) & Application Analytics

import {
  getApplicationsByUser,
  getJobs,
  deleteApplication,
  logActivity,
} from './storage.js';
import {
  APPLICATION_STATUSES,
  escapeHtml,
  formatDate,
  timeAgo,
  icon,
  statusBadgeClass,
  openModal,
  closeModal,
  confirmDialog,
  showToast,
  renderDonutChart,
  renderHorizontalBarChart,
} from './utils.js';

let trackerFilterStatus = 'All';
let trackerSearch = '';

const COLUMN_ACCENTS = {
  Applied: 'border-t-blue-500',
  'Under Review': 'border-t-amber-500',
  Shortlisted: 'border-t-violet-500',
  Interview: 'border-t-cyan-500',
  Offered: 'border-t-emerald-500',
  Rejected: 'border-t-rose-500',
};

export function renderApplicationsView(container, user, onNavigate) {
  const allJobs = getJobs();
  const jobMap = new Map(allJobs.map((j) => [j.id, j]));
  const apps = getApplicationsByUser(user.id)
    .map((app) => ({ ...app, job: jobMap.get(app.jobId) }))
    .filter((a) => Boolean(a.job));

  const filteredApps = apps.filter((a) => {
    if (trackerFilterStatus !== 'All' && a.status !== trackerFilterStatus) return false;
    if (trackerSearch.trim()) {
      const q = trackerSearch.trim().toLowerCase();
      const hay = `${a.job.title} ${a.job.company} ${a.job.location}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const visibleStatuses = trackerFilterStatus === 'All' ? APPLICATION_STATUSES : [trackerFilterStatus];

  container.innerHTML = `
    <div class="space-y-6 cf-animate-in">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Application Tracker</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Track every stage from submission to final offer across your pipeline.</p>
        </div>
        <div class="flex items-center gap-2.5">
          <button id="tracker-analytics-btn" type="button" class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-500 transition flex items-center gap-1.5">
            ${icon('barChart', 'w-4 h-4')} View Analytics
          </button>
          <button id="tracker-find-jobs-btn" type="button" class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition">
            + Apply to More Jobs
          </button>
        </div>
      </div>

      <!-- Filter Bar -->
      <div class="cf-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div class="flex flex-wrap gap-1.5">
          ${['All', ...APPLICATION_STATUSES]
            .map((st) => {
              const count = st === 'All' ? apps.length : apps.filter((a) => a.status === st).length;
              const active = trackerFilterStatus === st;
              return `
                <button type="button" data-status-pill="${escapeHtml(st)}" class="px-3 py-1.5 rounded-lg text-xs font-semibold transition border ${
                  active
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
                }">
                  ${escapeHtml(st)} <span class="opacity-75 ml-1">(${count})</span>
                </button>
              `;
            })
            .join('')}
        </div>
        <div class="relative w-full md:w-64">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">${icon('search', 'w-4 h-4')}</span>
          <input id="tracker-search-input" type="search" value="${escapeHtml(trackerSearch)}" placeholder="Filter by role or company..." class="cf-input pl-9" />
        </div>
      </div>

      <!-- Kanban Board -->
      ${
        apps.length === 0
          ? `
            <div class="cf-card p-12 text-center">
              <div class="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-cyan-400 flex items-center justify-center mx-auto mb-3">
                ${icon('kanban', 'w-6 h-6')}
              </div>
              <h3 class="font-display font-bold text-base text-slate-900 dark:text-white">No applications submitted yet</h3>
              <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Apply to any job listing to track its progress through your hiring pipeline.</p>
              <button id="tracker-empty-browse" type="button" class="mt-4 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition">Explore Jobs</button>
            </div>
          `
          : `
            <div class="cf-kanban-scroll">
              ${visibleStatuses
                .map((status) => {
                  const colApps = filteredApps.filter((a) => a.status === status);
                  return `
                    <div class="cf-kanban-col cf-card border-t-4 ${COLUMN_ACCENTS[status] || 'border-t-slate-400'} p-3.5 flex flex-col">
                      <div class="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
                        <h2 class="font-display font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-200">${escapeHtml(status)}</h2>
                        <span class="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">${colApps.length}</span>
                      </div>
                      <div class="space-y-3 flex-1">
                        ${
                          colApps.length
                            ? colApps
                                .map(
                                  (app) => `
                              <div class="p-3.5 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/50 hover:border-indigo-400 dark:hover:border-cyan-500 transition cursor-pointer" data-app-detail="${escapeHtml(app.id)}">
                                <div class="flex items-start justify-between gap-2">
                                  <h3 class="font-semibold text-sm text-slate-900 dark:text-white leading-snug">${escapeHtml(app.job.title)}</h3>
                                </div>
                                <p class="text-xs font-medium text-indigo-600 dark:text-cyan-400 mt-0.5">${escapeHtml(app.job.company)}</p>
                                <div class="mt-2.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                                  <span>${escapeHtml(app.job.location)}</span>
                                  <span>${escapeHtml(timeAgo(app.updatedAt))}</span>
                                </div>
                                ${
                                  app.interviewDate
                                    ? `<div class="mt-2 px-2 py-1 rounded-lg bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 text-[11px] font-medium flex items-center gap-1.5">
                                        ${icon('clock', 'w-3 h-3')} ${escapeHtml(app.interviewDate)}
                                      </div>`
                                    : ''
                                }
                              </div>
                            `
                                )
                                .join('')
                            : `<div class="h-32 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 flex items-center justify-center text-xs text-slate-400">No items</div>`
                        }
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          `
      }
    </div>
  `;

  const rerender = () => renderApplicationsView(container, user, onNavigate);

  container.querySelector('#tracker-analytics-btn')?.addEventListener('click', () => onNavigate('analytics'));
  container.querySelector('#tracker-find-jobs-btn')?.addEventListener('click', () => onNavigate('jobs'));
  container.querySelector('#tracker-empty-browse')?.addEventListener('click', () => onNavigate('jobs'));

  container.querySelectorAll('[data-status-pill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      trackerFilterStatus = btn.getAttribute('data-status-pill');
      rerender();
    });
  });

  container.querySelector('#tracker-search-input')?.addEventListener('input', (e) => {
    trackerSearch = e.target.value;
    rerender();
    const inp = container.querySelector('#tracker-search-input');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  });

  container.querySelectorAll('[data-app-detail]').forEach((card) => {
    card.addEventListener('click', () => {
      const appId = card.getAttribute('data-app-detail');
      const app = apps.find((a) => a.id === appId);
      if (app) openApplicationDetailModal(app, user, rerender);
    });
  });
}

export function openApplicationDetailModal(app, user, onMutate) {
  const stageIdx = APPLICATION_STATUSES.indexOf(app.status);

  openModal({
    title: app.job.title,
    subtitle: `${app.job.company} • ${app.job.salaryDisplay}`,
    maxWidth: 'max-w-xl',
    bodyHtml: `
      <div class="space-y-5">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold px-3 py-1 rounded-full border ${statusBadgeClass(app.status)}">${escapeHtml(app.status)}</span>
          <span class="text-xs text-slate-500 dark:text-slate-400">Applied ${escapeHtml(formatDate(app.appliedAt))}</span>
        </div>

        <!-- Visual Progress Stepper -->
        <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70">
          <p class="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">Pipeline Progression</p>
          <div class="grid grid-cols-3 sm:grid-cols-6 gap-2">
            ${APPLICATION_STATUSES.map((st, idx) => {
              const reached = app.status === 'Rejected' ? st === 'Rejected' : idx <= stageIdx && st !== 'Rejected';
              return `
                <div class="text-center">
                  <div class="h-1.5 rounded-full mb-1.5 ${
                    st === 'Rejected' && app.status === 'Rejected'
                      ? 'bg-rose-500'
                      : reached
                      ? 'bg-indigo-600 dark:bg-cyan-400'
                      : 'bg-slate-200 dark:bg-slate-700'
                  }"></div>
                  <span class="text-[10px] font-medium ${reached ? 'text-slate-900 dark:text-white font-semibold' : 'text-slate-400'}">${escapeHtml(st)}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        ${
          app.interviewDate
            ? `<div class="p-3.5 rounded-xl bg-cyan-50 dark:bg-cyan-950/50 border border-cyan-200 dark:border-cyan-800 text-xs text-cyan-800 dark:text-cyan-200">
                <strong>Interview Schedule:</strong> ${escapeHtml(app.interviewDate)}
              </div>`
            : ''
        }

        <div>
          <h4 class="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Your Cover Note</h4>
          <p class="text-sm text-slate-700 dark:text-slate-300 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
            ${app.coverNote ? escapeHtml(app.coverNote) : 'No cover note attached.'}
          </p>
        </div>

        <div class="grid grid-cols-2 gap-3 text-xs">
          <div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
            <span class="text-slate-400 block">Location</span>
            <span class="font-semibold text-slate-900 dark:text-white">${escapeHtml(app.job.location)}</span>
          </div>
          <div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
            <span class="text-slate-400 block">Last Status Update</span>
            <span class="font-semibold text-slate-900 dark:text-white">${escapeHtml(timeAgo(app.updatedAt))}</span>
          </div>
        </div>
      </div>
    `,
    footerHtml: `
      <button id="app-withdraw-btn" type="button" class="mr-auto px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition">Withdraw Application</button>
      <button id="app-close-btn" type="button" class="px-4 py-2 rounded-xl text-sm font-semibold bg-slate-900 dark:bg-indigo-600 text-white hover:opacity-95 transition">Close</button>
    `,
    onMount: ({ footerEl }) => {
      footerEl.querySelector('#app-close-btn')?.addEventListener('click', closeModal);
      footerEl.querySelector('#app-withdraw-btn')?.addEventListener('click', () => {
        confirmDialog({
          title: 'Withdraw Application',
          message: `Withdraw your application for "${app.job.title}" at ${app.job.company}?`,
          confirmLabel: 'Withdraw',
          danger: true,
          onConfirm: () => {
            deleteApplication(app.id);
            logActivity({
              actor: `${user.name} (Job Seeker)`,
              action: `Withdrew application for "${app.job.title}".`,
              type: 'application',
            });
            showToast('Application withdrawn.', 'info');
            if (typeof onMutate === 'function') onMutate();
          },
        });
      });
    },
  });
}

// ==================== APPLICATION ANALYTICS ====================

export function renderApplicationAnalyticsView(container, user, onNavigate) {
  const apps = getApplicationsByUser(user.id);
  const total = apps.length;
  const countByStatus = (st) => apps.filter((a) => a.status === st).length;

  const shortlisted = countByStatus('Shortlisted') + countByStatus('Interview') + countByStatus('Offered');
  const interviews = countByStatus('Interview') + countByStatus('Offered');
  const offers = countByStatus('Offered');
  const rejected = countByStatus('Rejected');
  const conversionRate = total ? Math.round((shortlisted / total) * 100) : 0;

  const donutSegments = [
    { label: 'Applied', value: countByStatus('Applied'), color: '#3b82f6' },
    { label: 'Under Review', value: countByStatus('Under Review'), color: '#f59e0b' },
    { label: 'Shortlisted', value: countByStatus('Shortlisted'), color: '#7c3aed' },
    { label: 'Interview', value: countByStatus('Interview'), color: '#06b6d4' },
    { label: 'Offered', value: offers, color: '#10b981' },
    { label: 'Rejected', value: rejected, color: '#f43f5e' },
  ];

  const funnelItems = [
    { label: 'Applications Submitted', value: total, color: 'bg-blue-600' },
    { label: 'Progressed Past Screening', value: countByStatus('Under Review') + shortlisted, color: 'bg-indigo-600' },
    { label: 'Shortlisted by Recruiters', value: shortlisted, color: 'bg-violet-600' },
    { label: 'Interview Invitations', value: interviews, color: 'bg-cyan-500' },
    { label: 'Offers Received', value: offers, color: 'bg-emerald-500' },
  ];

  container.innerHTML = `
    <div class="space-y-6 cf-animate-in">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Application Analytics</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Conversion metrics and funnel health across your job search.</p>
        </div>
        <button id="analytics-open-kanban" type="button" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-500 transition">
          Open Kanban Tracker
        </button>
      </div>

      <!-- KPI Grid -->
      <div class="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <div class="cf-card p-4">
          <p class="text-xs text-slate-500 dark:text-slate-400">Submitted</p>
          <p class="font-display text-2xl font-extrabold text-slate-900 dark:text-white mt-1">${total}</p>
        </div>
        <div class="cf-card p-4">
          <p class="text-xs text-slate-500 dark:text-slate-400">Shortlisted</p>
          <p class="font-display text-2xl font-extrabold text-violet-600 dark:text-violet-400 mt-1">${shortlisted}</p>
        </div>
        <div class="cf-card p-4">
          <p class="text-xs text-slate-500 dark:text-slate-400">Interviews</p>
          <p class="font-display text-2xl font-extrabold text-cyan-600 dark:text-cyan-400 mt-1">${interviews}</p>
        </div>
        <div class="cf-card p-4">
          <p class="text-xs text-slate-500 dark:text-slate-400">Offers</p>
          <p class="font-display text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">${offers}</p>
        </div>
        <div class="cf-card p-4">
          <p class="text-xs text-slate-500 dark:text-slate-400">Rejected</p>
          <p class="font-display text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1">${rejected}</p>
        </div>
        <div class="cf-card p-4 bg-gradient-to-br from-indigo-600 to-blue-700 text-white border-0">
          <p class="text-xs text-indigo-100">Conversion Rate</p>
          <p class="font-display text-2xl font-extrabold mt-1">${conversionRate}%</p>
        </div>
      </div>

      <!-- Charts Row -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="cf-card p-6">
          <h2 class="font-display font-bold text-base text-slate-900 dark:text-white mb-1">Stage Breakdown</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 mb-5">Distribution across current application statuses</p>
          ${renderDonutChart({ segments: donutSegments, centerTitle: 'Total Apps', centerValue: String(total) })}
        </div>

        <div class="cf-card p-6">
          <h2 class="font-display font-bold text-base text-slate-900 dark:text-white mb-1">Hiring Funnel Conversion</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 mb-5">Progression from initial submission to interview &amp; offer</p>
          ${renderHorizontalBarChart(funnelItems)}
        </div>
      </div>
    </div>
  `;

  container.querySelector('#analytics-open-kanban')?.addEventListener('click', () => onNavigate('applications'));
}
