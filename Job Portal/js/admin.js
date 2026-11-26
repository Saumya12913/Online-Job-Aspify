// CareerForge — Admin Dashboard, Governance, Moderation & Activity Logs

import {
  deleteApplication,
  deleteJob,
  getActivityLogs,
  getApplications,
  getJobs,
  getUsers,
  logActivity,
  pushNotification,
  updateApplicationStatus,
  updateJob,
  updateUser,
} from './storage.js';
import {
  APPLICATION_STATUSES,
  closeModal,
  confirmDialog,
  escapeHtml,
  formatDate,
  icon,
  openModal,
  renderDonutChart,
  renderHorizontalBarChart,
  showToast,
  statusBadgeClass,
  timeAgo,
} from './utils.js';

let adminUserFilter = { search: '', role: 'All', status: 'All' };
let adminJobFilter = { search: '', status: 'All', reportedOnly: false };
let adminAppFilter = { search: '', status: 'All' };

export function setAdminSearchQuery(q) {
  adminUserFilter.search = String(q || '');
  adminJobFilter.search = String(q || '');
}

export function renderAdminDashboard(container, adminUser, onNavigate) {
  const users = getUsers();
  const jobs = getJobs();
  const apps = getApplications();
  const logs = getActivityLogs();

  const seekersCount = users.filter((u) => u.role === 'job_seeker').length;
  const recruitersCount = users.filter((u) => u.role === 'recruiter').length;
  const activeJobsCount = jobs.filter((j) => j.status === 'Active').length;
  const reportedJobs = jobs.filter((j) => j.reported);

  // Category stats
  const catMap = new Map();
  jobs.forEach((j) => catMap.set(j.category, (catMap.get(j.category) || 0) + 1));
  const categoryItems = [...catMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([label, value]) => ({ label, value, color: 'bg-indigo-600' }));

  const roleDonut = [
    { label: 'Job Seekers', value: seekersCount, color: '#4f46e5' },
    { label: 'Recruiters', value: recruitersCount, color: '#06b6d4' },
    { label: 'Admins', value: users.filter((u) => u.role === 'admin').length, color: '#7c3aed' },
  ];

  container.innerHTML = `
    <div class="space-y-6 cf-animate-in">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Platform Administration</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Monitor marketplace health, moderate reported jobs, and govern user accounts.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button id="adm-go-users" type="button" class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-500 transition">Manage Users</button>
          <button id="adm-go-jobs" type="button" class="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition">Manage Jobs</button>
        </div>
      </div>

      ${
        reportedJobs.length
          ? `
        <div class="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex items-start sm:items-center gap-3">
            <span class="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">${icon('flag', 'w-4 h-4')}</span>
            <p class="text-xs sm:text-sm text-slate-800 dark:text-slate-200">
              <strong>${reportedJobs.length} job listing(s)</strong> flagged for moderation review.
            </p>
          </div>
          <button id="adm-review-reported" type="button" class="px-3.5 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition self-start sm:self-auto">
            Review Reported Jobs
          </button>
        </div>
      `
          : ''
      }

      <!-- 6 Platform KPIs -->
      <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <div class="cf-card p-4">
          <p class="text-xs text-slate-500 dark:text-slate-400">Total Users</p>
          <p class="font-display text-2xl font-extrabold text-slate-900 dark:text-white mt-1">${users.length}</p>
        </div>
        <div class="cf-card p-4">
          <p class="text-xs text-slate-500 dark:text-slate-400">Job Seekers</p>
          <p class="font-display text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">${seekersCount}</p>
        </div>
        <div class="cf-card p-4">
          <p class="text-xs text-slate-500 dark:text-slate-400">Recruiters</p>
          <p class="font-display text-2xl font-extrabold text-cyan-600 dark:text-cyan-400 mt-1">${recruitersCount}</p>
        </div>
        <div class="cf-card p-4">
          <p class="text-xs text-slate-500 dark:text-slate-400">Total Postings</p>
          <p class="font-display text-2xl font-extrabold text-slate-900 dark:text-white mt-1">${jobs.length}</p>
        </div>
        <div class="cf-card p-4">
          <p class="text-xs text-slate-500 dark:text-slate-400">Active Jobs</p>
          <p class="font-display text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">${activeJobsCount}</p>
        </div>
        <div class="cf-card p-4">
          <p class="text-xs text-slate-500 dark:text-slate-400">Applications</p>
          <p class="font-display text-2xl font-extrabold text-violet-600 dark:text-violet-400 mt-1">${apps.length}</p>
        </div>
      </div>

      <!-- Analytics Row -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section class="cf-card p-6">
          <h2 class="font-display font-bold text-base text-slate-900 dark:text-white mb-1">Job Category Distribution</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 mb-5">Listings grouped by engineering domain</p>
          ${renderHorizontalBarChart(categoryItems)}
        </section>

        <section class="cf-card p-6">
          <h2 class="font-display font-bold text-base text-slate-900 dark:text-white mb-1">User Role Breakdown</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 mb-5">Registered demo accounts across platform roles</p>
          ${renderDonutChart({ segments: roleDonut, centerTitle: 'Users', centerValue: String(users.length) })}
        </section>
      </div>

      <!-- Recent Activity Logs -->
      <section class="cf-card p-6">
        <div class="flex items-center justify-between mb-4">
          <h2 class="font-display font-bold text-base text-slate-900 dark:text-white">Recent Platform Activity</h2>
          <button id="adm-view-logs" type="button" class="text-xs font-semibold text-indigo-600 dark:text-cyan-400 hover:underline">View Full Audit Log →</button>
        </div>
        <div class="divide-y divide-slate-100 dark:divide-slate-800">
          ${logs
            .slice(0, 6)
            .map(
              (l) => `
            <div class="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
              <div>
                <span class="font-semibold text-slate-900 dark:text-white">${escapeHtml(l.actor)}</span>
                <span class="text-slate-600 dark:text-slate-300"> — ${escapeHtml(l.action)}</span>
              </div>
              <span class="text-slate-400 shrink-0">${escapeHtml(timeAgo(l.timestamp))}</span>
            </div>
          `
            )
            .join('')}
        </div>
      </section>
    </div>
  `;

  container.querySelector('#adm-go-users')?.addEventListener('click', () => onNavigate('admin-users'));
  container.querySelector('#adm-go-jobs')?.addEventListener('click', () => onNavigate('admin-jobs'));
  container.querySelector('#adm-view-logs')?.addEventListener('click', () => onNavigate('admin-logs'));
  container.querySelector('#adm-review-reported')?.addEventListener('click', () => {
    adminJobFilter.reportedOnly = true;
    onNavigate('admin-jobs');
  });
}

// ==================== USER MANAGEMENT ====================

export function renderAdminUsersView(container, currentUser, onRefreshChrome) {
  const users = getUsers();
  const filtered = users.filter((u) => {
    if (adminUserFilter.role !== 'All' && u.role !== adminUserFilter.role) return false;
    if (adminUserFilter.status !== 'All' && u.status !== adminUserFilter.status) return false;
    if (adminUserFilter.search.trim()) {
      const q = adminUserFilter.search.trim().toLowerCase();
      const hay = `${u.name} ${u.email} ${u.role} ${u.company || ''} ${u.college || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  container.innerHTML = `
    <div class="space-y-6 cf-animate-in">
      <div>
        <h1 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">User Management</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Inspect job seekers and recruiters, and activate or deactivate demo accounts.</p>
      </div>

      <section class="cf-card p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div class="md:col-span-2 relative">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">${icon('search', 'w-4 h-4')}</span>
          <input id="adm-u-search" type="search" value="${escapeHtml(adminUserFilter.search)}" placeholder="Search by name, email, or organization..." class="cf-input pl-9" />
        </div>
        <select id="adm-u-role" class="cf-input">
          <option value="All" ${adminUserFilter.role === 'All' ? 'selected' : ''}>All Roles</option>
          <option value="job_seeker" ${adminUserFilter.role === 'job_seeker' ? 'selected' : ''}>Job Seekers</option>
          <option value="recruiter" ${adminUserFilter.role === 'recruiter' ? 'selected' : ''}>Recruiters</option>
          <option value="admin" ${adminUserFilter.role === 'admin' ? 'selected' : ''}>Admins</option>
        </select>
        <select id="adm-u-status" class="cf-input">
          <option value="All" ${adminUserFilter.status === 'All' ? 'selected' : ''}>All Statuses</option>
          <option value="Active" ${adminUserFilter.status === 'Active' ? 'selected' : ''}>Active</option>
          <option value="Inactive" ${adminUserFilter.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
        </select>
      </section>

      <section class="cf-card overflow-hidden">
        <div class="cf-table-wrap">
          <table class="w-full text-left text-xs sm:text-sm">
            <thead class="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs">
              <tr>
                <th class="py-3 px-4 font-semibold">User</th>
                <th class="py-3 px-4 font-semibold">Role</th>
                <th class="py-3 px-4 font-semibold">Affiliation</th>
                <th class="py-3 px-4 font-semibold">Status</th>
                <th class="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800/80">
              ${
                filtered.length
                  ? filtered
                      .map((u) => {
                        const isSelf = u.id === currentUser.id;
                        return `
                      <tr>
                        <td class="py-3.5 px-4">
                          <p class="font-semibold text-slate-900 dark:text-white">${escapeHtml(u.name)} ${isSelf ? '<span class="text-[10px] text-indigo-600">(You)</span>' : ''}</p>
                          <p class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(u.email)}</p>
                        </td>
                        <td class="py-3.5 px-4 capitalize text-slate-700 dark:text-slate-300">${escapeHtml(u.role.replace('_', ' '))}</td>
                        <td class="py-3.5 px-4 text-slate-600 dark:text-slate-400">${escapeHtml(u.company || u.college || 'CareerForge')}</td>
                        <td class="py-3.5 px-4"><span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${statusBadgeClass(u.status)}">${escapeHtml(u.status)}</span></td>
                        <td class="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                          <button type="button" data-adm-view-user="${escapeHtml(u.id)}" class="text-xs font-semibold text-indigo-600 dark:text-cyan-400 hover:underline">Details</button>
                          ${
                            !isSelf
                              ? `<button type="button" data-adm-toggle-user="${escapeHtml(u.id)}" class="px-2.5 py-1 rounded-lg border text-xs font-semibold ${
                                  u.status === 'Active'
                                    ? 'border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                                    : 'border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                                }">${u.status === 'Active' ? 'Deactivate' : 'Activate'}</button>`
                              : ''
                          }
                        </td>
                      </tr>
                    `;
                      })
                      .join('')
                  : '<tr><td colspan="5" class="py-10 text-center text-sm text-slate-400">No users match your filters.</td></tr>'
              }
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;

  const rerender = () => {
    renderAdminUsersView(container, currentUser, onRefreshChrome);
    if (typeof onRefreshChrome === 'function') onRefreshChrome();
  };

  container.querySelector('#adm-u-search')?.addEventListener('input', (e) => {
    adminUserFilter.search = e.target.value;
    rerender();
    const inp = container.querySelector('#adm-u-search');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  });
  container.querySelector('#adm-u-role')?.addEventListener('change', (e) => {
    adminUserFilter.role = e.target.value;
    rerender();
  });
  container.querySelector('#adm-u-status')?.addEventListener('change', (e) => {
    adminUserFilter.status = e.target.value;
    rerender();
  });

  container.querySelectorAll('[data-adm-view-user]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const u = users.find((x) => x.id === btn.getAttribute('data-adm-view-user'));
      if (!u) return;
      openModal({
        title: u.name,
        subtitle: `${u.role.replace('_', ' ').toUpperCase()} • ${u.status}`,
        maxWidth: 'max-w-lg',
        bodyHtml: `
          <div class="space-y-3 text-xs sm:text-sm">
            <p><strong>Email:</strong> ${escapeHtml(u.email)}</p>
            <p><strong>Phone:</strong> ${escapeHtml(u.phone || '—')}</p>
            <p><strong>Location:</strong> ${escapeHtml(u.location || '—')}</p>
            <p><strong>Affiliation:</strong> ${escapeHtml(u.company || u.college || 'CareerForge Platform')}</p>
            ${u.skills ? `<p><strong>Skills:</strong> ${escapeHtml(u.skills.join(', '))}</p>` : ''}
            <p><strong>Joined:</strong> ${escapeHtml(formatDate(u.createdAt))}</p>
          </div>
        `,
        footerHtml: '<button id="adm-u-close" type="button" class="px-4 py-2 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white text-xs font-semibold">Close</button>',
        onMount: ({ footerEl }) => footerEl.querySelector('#adm-u-close')?.addEventListener('click', closeModal),
      });
    });
  });

  container.querySelectorAll('[data-adm-toggle-user]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = users.find((x) => x.id === btn.getAttribute('data-adm-toggle-user'));
      if (!target) return;
      const nextStatus = target.status === 'Active' ? 'Inactive' : 'Active';
      confirmDialog({
        title: `${nextStatus === 'Inactive' ? 'Deactivate' : 'Activate'} Account`,
        message: `${nextStatus === 'Inactive' ? 'Deactivating' : 'Activating'} "${target.name}" will ${
          nextStatus === 'Inactive' ? 'block' : 'restore'
        } demo login for this account.`,
        confirmLabel: nextStatus === 'Inactive' ? 'Deactivate' : 'Activate',
        danger: nextStatus === 'Inactive',
        onConfirm: () => {
          updateUser(target.id, { status: nextStatus });
          logActivity({
            actor: `${currentUser.name} (Admin)`,
            action: `Set account "${target.name}" status to ${nextStatus}.`,
            type: 'moderation',
          });
          showToast(`${target.name} is now ${nextStatus}.`, 'info');
          rerender();
        },
      });
    });
  });
}

// ==================== JOB MANAGEMENT & REPORTED QUEUE ====================

export function renderAdminJobsView(container, currentUser, onRefreshChrome) {
  const jobs = getJobs();
  const filtered = jobs.filter((j) => {
    if (adminJobFilter.reportedOnly && !j.reported) return false;
    if (adminJobFilter.status !== 'All' && j.status !== adminJobFilter.status) return false;
    if (adminJobFilter.search.trim()) {
      const q = adminJobFilter.search.trim().toLowerCase();
      if (!`${j.title} ${j.company} ${j.category}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  container.innerHTML = `
    <div class="space-y-6 cf-animate-in">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Job Postings &amp; Moderation</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Audit active listings, clear false flags, or remove policy-violating posts.</p>
        </div>
        <label class="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold cursor-pointer">
          <input id="adm-j-reported-chk" type="checkbox" ${adminJobFilter.reportedOnly ? 'checked' : ''} class="rounded text-indigo-600" />
          <span>Reported Only (${jobs.filter((j) => j.reported).length})</span>
        </label>
      </div>

      <section class="cf-card p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div class="md:col-span-2 relative">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">${icon('search', 'w-4 h-4')}</span>
          <input id="adm-j-search" type="search" value="${escapeHtml(adminJobFilter.search)}" placeholder="Search job title, company, or category..." class="cf-input pl-9" />
        </div>
        <select id="adm-j-status" class="cf-input">
          <option value="All" ${adminJobFilter.status === 'All' ? 'selected' : ''}>All Statuses</option>
          <option value="Active" ${adminJobFilter.status === 'Active' ? 'selected' : ''}>Active</option>
          <option value="Closed" ${adminJobFilter.status === 'Closed' ? 'selected' : ''}>Closed</option>
        </select>
      </section>

      <section class="cf-card overflow-hidden">
        <div class="cf-table-wrap">
          <table class="w-full text-left text-xs sm:text-sm">
            <thead class="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs">
              <tr>
                <th class="py-3 px-4 font-semibold">Job Posting</th>
                <th class="py-3 px-4 font-semibold">Category</th>
                <th class="py-3 px-4 font-semibold">Status</th>
                <th class="py-3 px-4 font-semibold">Flag / Report</th>
                <th class="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800/80">
              ${
                filtered.length
                  ? filtered
                      .map(
                        (j) => `
                    <tr>
                      <td class="py-3.5 px-4">
                        <p class="font-semibold text-slate-900 dark:text-white">${escapeHtml(j.title)}</p>
                        <p class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(j.company)} &bull; ${escapeHtml(j.location)}</p>
                      </td>
                      <td class="py-3.5 px-4 text-slate-600 dark:text-slate-300">${escapeHtml(j.category)}</td>
                      <td class="py-3.5 px-4"><span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${statusBadgeClass(j.status)}">${escapeHtml(j.status)}</span></td>
                      <td class="py-3.5 px-4">
                        ${
                          j.reported
                            ? `<span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800" title="${escapeHtml(j.reportReason)}">Flagged</span>`
                            : '<span class="text-xs text-slate-400">Clean</span>'
                        }
                      </td>
                      <td class="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                        ${
                          j.reported
                            ? `<button type="button" data-adm-clear-flag="${escapeHtml(j.id)}" class="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700">Clear Flag</button>`
                            : ''
                        }
                        <button type="button" data-adm-toggle-job="${escapeHtml(j.id)}" class="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800">
                          ${j.status === 'Active' ? 'Close' : 'Reopen'}
                        </button>
                        <button type="button" data-adm-del-job="${escapeHtml(j.id)}" class="px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-medium hover:bg-rose-50 dark:hover:bg-rose-950/40">
                          Delete
                        </button>
                      </td>
                    </tr>
                  `
                      )
                      .join('')
                  : '<tr><td colspan="5" class="py-10 text-center text-sm text-slate-400">No job postings match your filter.</td></tr>'
              }
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;

  const rerender = () => {
    renderAdminJobsView(container, currentUser, onRefreshChrome);
    if (typeof onRefreshChrome === 'function') onRefreshChrome();
  };

  container.querySelector('#adm-j-reported-chk')?.addEventListener('change', (e) => {
    adminJobFilter.reportedOnly = e.target.checked;
    rerender();
  });
  container.querySelector('#adm-j-search')?.addEventListener('input', (e) => {
    adminJobFilter.search = e.target.value;
    rerender();
    const inp = container.querySelector('#adm-j-search');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  });
  container.querySelector('#adm-j-status')?.addEventListener('change', (e) => {
    adminJobFilter.status = e.target.value;
    rerender();
  });

  container.querySelectorAll('[data-adm-clear-flag]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-adm-clear-flag');
      const job = jobs.find((j) => j.id === id);
      updateJob(id, { reported: false, reportReason: '' });
      logActivity({ actor: `${currentUser.name} (Admin)`, action: `Cleared report flag on "${job?.title}".`, type: 'moderation' });
      showToast('Report flag cleared.', 'success');
      rerender();
    });
  });

  container.querySelectorAll('[data-adm-toggle-job]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-adm-toggle-job');
      const job = jobs.find((j) => j.id === id);
      if (!job) return;
      const next = job.status === 'Active' ? 'Closed' : 'Active';
      updateJob(id, { status: next });
      logActivity({ actor: `${currentUser.name} (Admin)`, action: `Changed job "${job.title}" to ${next}.`, type: 'moderation' });
      showToast(`Job status set to ${next}.`, 'info');
      rerender();
    });
  });

  container.querySelectorAll('[data-adm-del-job]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-adm-del-job');
      const job = jobs.find((j) => j.id === id);
      if (!job) return;
      confirmDialog({
        title: 'Delete Job Listing (Admin)',
        message: `Permanently delete "${job.title}" at ${job.company}? All associated applications will also be removed.`,
        confirmLabel: 'Delete Listing',
        danger: true,
        onConfirm: () => {
          deleteJob(id);
          pushNotification({ role: 'recruiter', title: 'Job Removed by Admin', message: `"${job.title}" was removed during platform moderation.` });
          logActivity({ actor: `${currentUser.name} (Admin)`, action: `Deleted job "${job.title}" (${job.company}).`, type: 'moderation' });
          showToast('Job listing removed.', 'info');
          rerender();
        },
      });
    });
  });
}

// ==================== APPLICATION MANAGEMENT & ACTIVITY LOGS ====================

export function renderAdminApplicationsView(container, currentUser, onRefreshChrome) {
  const jobs = new Map(getJobs().map((j) => [j.id, j]));
  const users = new Map(getUsers().map((u) => [u.id, u]));
  const apps = getApplications()
    .map((a) => ({ ...a, job: jobs.get(a.jobId), candidate: users.get(a.applicantId) }))
    .filter((a) => a.job && a.candidate);

  const filtered = apps.filter((a) => {
    if (adminAppFilter.status !== 'All' && a.status !== adminAppFilter.status) return false;
    if (adminAppFilter.search.trim()) {
      const q = adminAppFilter.search.trim().toLowerCase();
      if (!`${a.candidate.name} ${a.job.title} ${a.job.company}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  container.innerHTML = `
    <div class="space-y-6 cf-animate-in">
      <div>
        <h1 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Application Management</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Cross-platform oversight of all candidate submissions and hiring statuses.</p>
      </div>

      <section class="cf-card p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div class="md:col-span-2 relative">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">${icon('search', 'w-4 h-4')}</span>
          <input id="adm-a-search" type="search" value="${escapeHtml(adminAppFilter.search)}" placeholder="Search applicant, job title, or company..." class="cf-input pl-9" />
        </div>
        <select id="adm-a-status" class="cf-input">
          <option value="All">All Statuses</option>
          ${APPLICATION_STATUSES.map((st) => `<option value="${st}" ${adminAppFilter.status === st ? 'selected' : ''}>${st}</option>`).join('')}
        </select>
      </section>

      <section class="cf-card overflow-hidden">
        <div class="cf-table-wrap">
          <table class="w-full text-left text-xs sm:text-sm">
            <thead class="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs">
              <tr>
                <th class="py-3 px-4 font-semibold">Applicant</th>
                <th class="py-3 px-4 font-semibold">Position &amp; Company</th>
                <th class="py-3 px-4 font-semibold">Status</th>
                <th class="py-3 px-4 font-semibold">Updated</th>
                <th class="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800/80">
              ${
                filtered.length
                  ? filtered
                      .map(
                        (a) => `
                    <tr>
                      <td class="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">${escapeHtml(a.candidate.name)}</td>
                      <td class="py-3.5 px-4">
                        <p class="font-medium text-slate-800 dark:text-slate-200">${escapeHtml(a.job.title)}</p>
                        <p class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(a.job.company)}</p>
                      </td>
                      <td class="py-3.5 px-4">
                        <select data-adm-app-status="${escapeHtml(a.id)}" class="cf-input !w-auto text-xs font-semibold py-1.5">
                          ${APPLICATION_STATUSES.map((st) => `<option value="${st}" ${a.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                        </select>
                      </td>
                      <td class="py-3.5 px-4 text-slate-500 dark:text-slate-400">${escapeHtml(timeAgo(a.updatedAt))}</td>
                      <td class="py-3.5 px-4 text-right">
                        <button type="button" data-adm-del-app="${escapeHtml(a.id)}" class="px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-medium hover:bg-rose-50 dark:hover:bg-rose-950/40">Remove</button>
                      </td>
                    </tr>
                  `
                      )
                      .join('')
                  : '<tr><td colspan="5" class="py-10 text-center text-sm text-slate-400">No applications found.</td></tr>'
              }
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;

  const rerender = () => {
    renderAdminApplicationsView(container, currentUser, onRefreshChrome);
    if (typeof onRefreshChrome === 'function') onRefreshChrome();
  };

  container.querySelector('#adm-a-search')?.addEventListener('input', (e) => {
    adminAppFilter.search = e.target.value;
    rerender();
    const inp = container.querySelector('#adm-a-search');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  });
  container.querySelector('#adm-a-status')?.addEventListener('change', (e) => {
    adminAppFilter.status = e.target.value;
    rerender();
  });

  container.querySelectorAll('[data-adm-app-status]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      const id = sel.getAttribute('data-adm-app-status');
      updateApplicationStatus(id, e.target.value);
      logActivity({ actor: `${currentUser.name} (Admin)`, action: `Overrode application ${id} status to ${e.target.value}.`, type: 'moderation' });
      showToast(`Application status updated to ${e.target.value}.`, 'success');
      rerender();
    });
  });

  container.querySelectorAll('[data-adm-del-app]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-adm-del-app');
      confirmDialog({
        title: 'Remove Application Record',
        message: 'Remove this application entry from platform records?',
        confirmLabel: 'Remove',
        danger: true,
        onConfirm: () => {
          deleteApplication(id);
          logActivity({ actor: `${currentUser.name} (Admin)`, action: `Removed application record ${id}.`, type: 'moderation' });
          showToast('Application removed.', 'info');
          rerender();
        },
      });
    });
  });
}

export function renderAdminLogsView(container) {
  const logs = getActivityLogs();

  container.innerHTML = `
    <div class="space-y-6 cf-animate-in">
      <div>
        <h1 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Platform Activity Logs</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Chronological audit trail of user logins, postings, applications, and moderation actions.</p>
      </div>

      <section class="cf-card p-6 divide-y divide-slate-100 dark:divide-slate-800">
        ${
          logs.length
            ? logs
                .map(
                  (l) => `
              <div class="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div class="flex items-start sm:items-center gap-3">
                  <span class="text-[10px] font-mono uppercase px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">${escapeHtml(l.type || 'system')}</span>
                  <div class="text-xs sm:text-sm">
                    <strong class="text-slate-900 dark:text-white">${escapeHtml(l.actor)}</strong>
                    <span class="text-slate-600 dark:text-slate-300"> — ${escapeHtml(l.action)}</span>
                  </div>
                </div>
                <span class="text-xs text-slate-400 shrink-0">${escapeHtml(timeAgo(l.timestamp))}</span>
              </div>
            `
                )
                .join('')
            : '<p class="text-sm text-slate-400">No activity logged yet.</p>'
        }
      </section>
    </div>
  `;
}
