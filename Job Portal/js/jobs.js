// CareerForge — Job Discovery, Filters, Saved Jobs & Job Details Modal

import {
  getJobs,
  getSavedJobIds,
  toggleSavedJob,
  hasUserApplied,
  createApplication,
  updateJob,
  pushNotification,
  logActivity,
} from './storage.js';
import {
  escapeHtml,
  getInitials,
  timeAgo,
  formatDate,
  icon,
  normalizeSkill,
  showToast,
  openModal,
  closeModal,
} from './utils.js';

const jobFilterState = {
  search: '',
  location: 'All',
  jobType: 'All',
  experience: 'All',
  salary: 'All',
  category: 'All',
  sort: 'newest',
  viewMode: 'grid',
  pageSize: 6,
};

export function setJobSearchQuery(query) {
  jobFilterState.search = String(query || '');
}

export function computeSkillMatch(user, job) {
  const userSkills = new Set((user?.skills || []).map(normalizeSkill));
  const req = job?.skills || [];
  if (!req.length) return { percent: 0, matched: [], missing: [] };
  const matched = [];
  const missing = [];
  req.forEach((s) => {
    if (userSkills.has(normalizeSkill(s))) matched.push(s);
    else missing.push(s);
  });
  return {
    percent: Math.round((matched.length / req.length) * 100),
    matched,
    missing,
  };
}

function getFilteredJobs(user) {
  const allActive = getJobs().filter((j) => j.status === 'Active');
  const q = jobFilterState.search.trim().toLowerCase();

  let filtered = allActive.filter((job) => {
    if (q) {
      const hay = `${job.title} ${job.company} ${job.category} ${job.location} ${(job.skills || []).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (jobFilterState.location !== 'All') {
      if (jobFilterState.location === 'Remote') {
        if (!job.location.toLowerCase().includes('remote') && job.jobType !== 'Remote') return false;
      } else if (!job.location.toLowerCase().includes(jobFilterState.location.toLowerCase())) {
        return false;
      }
    }
    if (jobFilterState.jobType !== 'All' && job.jobType !== jobFilterState.jobType) return false;
    if (jobFilterState.experience !== 'All' && job.experienceLevel !== jobFilterState.experience) return false;
    if (jobFilterState.category !== 'All' && job.category !== jobFilterState.category) return false;

    if (jobFilterState.salary !== 'All') {
      const max = Number(job.salaryMax) || 0;
      const min = Number(job.salaryMin) || 0;
      if (jobFilterState.salary === '0-8' && min > 8) return false;
      if (jobFilterState.salary === '8-18' && (max < 8 || min > 18)) return false;
      if (jobFilterState.salary === '18+' && max < 18) return false;
    }
    return true;
  });

  if (jobFilterState.sort === 'relevance') {
    filtered.sort((a, b) => computeSkillMatch(user, b).percent - computeSkillMatch(user, a).percent);
  } else {
    filtered.sort((a, b) => new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime());
  }

  return filtered;
}

export function renderJobCard(job, user, savedIds) {
  const isSaved = savedIds.includes(job.id);
  const applied = hasUserApplied(user.id, job.id);
  const match = computeSkillMatch(user, job);
  const isList = jobFilterState.viewMode === 'list';

  return `
    <article class="cf-card cf-card-interactive p-5 flex ${isList ? 'flex-col md:flex-row md:items-center justify-between gap-4' : 'flex-col justify-between'}">
      <div class="${isList ? 'flex-1 min-w-0' : ''}">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-11 h-11 rounded-xl bg-gradient-to-br from-slate-900 to-indigo-700 dark:from-indigo-600 dark:to-cyan-600 text-white font-display font-bold text-sm flex items-center justify-center shrink-0 shadow-xs">
              ${escapeHtml(getInitials(job.company))}
            </div>
            <div class="min-w-0">
              <h3 class="font-display font-bold text-base text-slate-900 dark:text-white truncate">${escapeHtml(job.title)}</h3>
              <p class="text-xs font-medium text-slate-600 dark:text-slate-400 truncate">${escapeHtml(job.company)} &bull; <span class="text-slate-400 dark:text-slate-500">${escapeHtml(timeAgo(job.postedAt))}</span></p>
            </div>
          </div>

          <button
            type="button"
            data-toggle-save="${escapeHtml(job.id)}"
            title="${isSaved ? 'Remove from saved jobs' : 'Save job'}"
            aria-label="${isSaved ? 'Remove from saved jobs' : 'Save job'}"
            class="p-2 rounded-lg border transition shrink-0 ${
              isSaved
                ? 'bg-indigo-50 border-indigo-200 text-indigo-600 dark:bg-indigo-950/70 dark:border-indigo-800 dark:text-cyan-400'
                : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-indigo-600 dark:hover:text-cyan-400'
            }"
          >
            ${icon('bookmark', 'w-4 h-4', isSaved)}
          </button>
        </div>

        <div class="mt-3.5 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
            ${icon('mapPin', 'w-3.5 h-3.5 text-slate-400')}
            ${escapeHtml(job.location)}
          </span>
          <span class="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-medium">${escapeHtml(job.jobType)}</span>
          <span class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">${escapeHtml(job.experienceLevel)}</span>
          <span class="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold">${escapeHtml(job.salaryDisplay)}</span>
        </div>

        <div class="mt-3.5 flex flex-wrap gap-1.5">
          ${(job.skills || [])
            .slice(0, 5)
            .map((s) => {
              const matched = match.matched.includes(s);
              return `<span class="text-[11px] font-medium px-2 py-0.5 rounded-md border ${
                matched
                  ? 'bg-cyan-50 border-cyan-200 text-cyan-800 dark:bg-cyan-950/50 dark:border-cyan-800/70 dark:text-cyan-300'
                  : 'bg-slate-50 border-slate-200 text-slate-600 dark:bg-slate-800/60 dark:border-slate-700 dark:text-slate-300'
              }">${escapeHtml(s)}</span>`;
            })
            .join('')}
          ${(job.skills || []).length > 5 ? `<span class="text-[11px] text-slate-400 px-1.5 py-0.5">+${job.skills.length - 5} more</span>` : ''}
        </div>
      </div>

      <div class="${isList ? 'flex items-center gap-3 shrink-0 md:border-l md:border-slate-200 md:dark:border-slate-800 md:pl-4' : 'mt-5 pt-3.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2'}">
        <div class="flex items-center gap-2">
          <span class="text-xs font-semibold px-2 py-0.5 rounded-full ${
            match.percent >= 65
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
          }">${match.percent}% skill match</span>
          ${applied ? '<span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">Applied</span>' : ''}
        </div>
        <button
          type="button"
          data-view-job="${escapeHtml(job.id)}"
          class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-indigo-600 text-white hover:bg-indigo-600 dark:hover:bg-indigo-500 transition shrink-0"
        >
          View Details
        </button>
      </div>
    </article>
  `;
}

export function openJobDetailsModal(jobId, user, onMutate = null) {
  const job = getJobs().find((j) => j.id === jobId);
  if (!job) {
    showToast('Job listing no longer exists.', 'error');
    return;
  }
  const savedIds = getSavedJobIds(user.id);
  const isSaved = savedIds.includes(job.id);
  const applied = hasUserApplied(user.id, job.id);
  const match = computeSkillMatch(user, job);

  openModal({
    title: job.title,
    subtitle: `${job.company} • ${job.location} • ${job.jobType}`,
    maxWidth: 'max-w-3xl',
    bodyHtml: `
      <div class="space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70">
          <div class="flex flex-wrap gap-4 text-xs">
            <div>
              <span class="text-slate-400 block">Compensation</span>
              <span class="font-bold text-emerald-600 dark:text-emerald-400 text-sm">${escapeHtml(job.salaryDisplay)}</span>
            </div>
            <div>
              <span class="text-slate-400 block">Experience</span>
              <span class="font-semibold text-slate-900 dark:text-white">${escapeHtml(job.experienceLevel)}</span>
            </div>
            <div>
              <span class="text-slate-400 block">Category</span>
              <span class="font-semibold text-slate-900 dark:text-white">${escapeHtml(job.category)}</span>
            </div>
            <div>
              <span class="text-slate-400 block">Apply By</span>
              <span class="font-semibold text-slate-900 dark:text-white">${escapeHtml(formatDate(job.deadline))}</span>
            </div>
          </div>
          <div class="text-right">
            <span class="text-xs text-slate-500 dark:text-slate-400 block">Your Skill Alignment</span>
            <span class="font-display font-bold text-lg text-indigo-600 dark:text-cyan-400">${match.percent}% Match</span>
          </div>
        </div>

        <div>
          <h4 class="font-display font-bold text-sm text-slate-900 dark:text-white mb-2">Role Overview</h4>
          <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">${escapeHtml(job.description)}</p>
        </div>

        <div>
          <h4 class="font-display font-bold text-sm text-slate-900 dark:text-white mb-2">Key Responsibilities</h4>
          <ul class="space-y-1.5 list-disc pl-5 text-sm text-slate-600 dark:text-slate-300">
            ${(job.responsibilities || []).map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
          </ul>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <h4 class="font-display font-bold text-sm text-slate-900 dark:text-white mb-2">Required Skills</h4>
            <div class="flex flex-wrap gap-1.5">
              ${(job.skills || [])
                .map((s) => {
                  const has = match.matched.includes(s);
                  return `<span class="text-xs font-medium px-2.5 py-1 rounded-lg border ${
                    has
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300'
                      : 'bg-slate-50 border-slate-200 text-slate-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
                  }">${has ? '✓ ' : ''}${escapeHtml(s)}</span>`;
                })
                .join('')}
            </div>
          </div>
          <div>
            <h4 class="font-display font-bold text-sm text-slate-900 dark:text-white mb-2">Preferred Qualifications</h4>
            <ul class="space-y-1.5 list-disc pl-5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              ${(job.preferredQualifications || ['Strong CS fundamentals and collaborative communication.'])
                .map((q) => `<li>${escapeHtml(q)}</li>`)
                .join('')}
            </ul>
          </div>
        </div>

        <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50">
          <h4 class="font-display font-bold text-sm text-slate-900 dark:text-white mb-1">About ${escapeHtml(job.company)}</h4>
          <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-400">${escapeHtml(job.companyAbout || 'Technology-driven team hiring via CareerForge.')}</p>
        </div>

        ${
          !applied && job.status === 'Active'
            ? `
          <div>
            <label for="job-apply-note" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Cover Note for Recruiter (Optional)</label>
            <textarea id="job-apply-note" rows="3" class="cf-input" placeholder="Highlight a relevant project, internship, or why you are a strong fit..."></textarea>
          </div>
        `
            : ''
        }
      </div>
    `,
    footerHtml: `
      <button id="modal-report-job-btn" type="button" class="mr-auto text-xs font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 flex items-center gap-1.5">
        ${icon('flag', 'w-3.5 h-3.5')}
        <span>${job.reported ? 'Reported' : 'Report Job'}</span>
      </button>
      <button id="modal-save-job-btn" type="button" class="px-4 py-2 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition flex items-center gap-2">
        ${icon('bookmark', 'w-4 h-4', isSaved)}
        <span>${isSaved ? 'Saved' : 'Save Job'}</span>
      </button>
      <button id="modal-apply-job-btn" type="button" ${applied || job.status !== 'Active' ? 'disabled' : ''} class="px-5 py-2 rounded-xl text-sm font-semibold text-white transition ${
        applied
          ? 'bg-emerald-600/80 cursor-not-allowed'
          : job.status !== 'Active'
          ? 'bg-slate-400 cursor-not-allowed'
          : 'bg-indigo-600 hover:bg-indigo-700 shadow-sm'
      }">
        ${applied ? 'Already Applied ✓' : job.status !== 'Active' ? 'Position Closed' : 'Submit Application'}
      </button>
    `,
    onMount: ({ bodyEl, footerEl }) => {
      footerEl.querySelector('#modal-save-job-btn')?.addEventListener('click', () => {
        const res = toggleSavedJob(user.id, job.id);
        showToast(res.saved ? 'Job bookmarked to Saved Jobs.' : 'Removed from Saved Jobs.', 'info');
        openJobDetailsModal(job.id, user, onMutate);
        if (typeof onMutate === 'function') onMutate();
      });

      footerEl.querySelector('#modal-report-job-btn')?.addEventListener('click', () => {
        if (job.reported) {
          showToast('This listing is already queued for Admin review.', 'info');
          return;
        }
        updateJob(job.id, {
          reported: true,
          reportReason: `Flagged by ${user.name} for listing verification.`,
        });
        pushNotification({
          role: 'admin',
          title: 'Job Listing Reported',
          message: `"${job.title}" at ${job.company} was flagged by ${user.name}.`,
        });
        logActivity({
          actor: `${user.name} (Job Seeker)`,
          action: `Reported job "${job.title}" for admin verification.`,
          type: 'moderation',
        });
        showToast('Listing flagged for Admin review.', 'warning');
        openJobDetailsModal(job.id, user, onMutate);
      });

      footerEl.querySelector('#modal-apply-job-btn')?.addEventListener('click', () => {
        if (applied || job.status !== 'Active') return;
        const note = bodyEl.querySelector('#job-apply-note')?.value.trim() || '';
        const res = createApplication({ jobId: job.id, applicantId: user.id, coverNote: note });
        if (res.error) {
          showToast(res.error, 'error');
          return;
        }
        pushNotification({
          role: 'recruiter',
          title: 'New Candidate Application',
          message: `${user.name} applied for ${job.title} at ${job.company}.`,
        });
        pushNotification({
          role: 'job_seeker',
          title: 'Application Submitted',
          message: `You applied to ${job.title} at ${job.company}. Track progress in your Kanban board.`,
        });
        logActivity({
          actor: `${user.name} (Job Seeker)`,
          action: `Applied to "${job.title}" (${job.company}).`,
          type: 'application',
        });
        showToast(`Application submitted for ${job.title}!`, 'success');
        closeModal();
        if (typeof onMutate === 'function') onMutate();
      });
    },
  });
}

export function bindJobCardActions(container, user, onMutate) {
  container.querySelectorAll('[data-toggle-save]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const jobId = btn.getAttribute('data-toggle-save');
      const res = toggleSavedJob(user.id, jobId);
      showToast(res.saved ? 'Job saved to bookmarks.' : 'Removed from saved jobs.', 'info');
      if (typeof onMutate === 'function') onMutate();
    });
  });

  container.querySelectorAll('[data-view-job]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const jobId = btn.getAttribute('data-view-job');
      openJobDetailsModal(jobId, user, onMutate);
    });
  });
}

export function renderJobsView(container, user, onRefreshChrome) {
  const allJobs = getJobs().filter((j) => j.status === 'Active');
  const categories = ['All', ...new Set(allJobs.map((j) => j.category))];
  const locations = ['All', 'Remote', 'Bengaluru', 'Mumbai', 'Hyderabad', 'Pune', 'Delhi NCR', 'Chennai'];
  const savedIds = getSavedJobIds(user.id);
  const filtered = getFilteredJobs(user);
  const visible = filtered.slice(0, jobFilterState.pageSize);

  container.innerHTML = `
    <div class="space-y-6 cf-animate-in">
      <!-- Page Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Explore Opportunities</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Discover ${allJobs.length} active technology roles matched against your profile skills.</p>
        </div>
        <div class="flex items-center gap-2">
          <div class="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
            <button type="button" id="view-grid-btn" class="px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 ${
              jobFilterState.viewMode === 'grid' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
            }">${icon('grid', 'w-3.5 h-3.5')} Grid</button>
            <button type="button" id="view-list-btn" class="px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 ${
              jobFilterState.viewMode === 'list' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
            }">${icon('list', 'w-3.5 h-3.5')} List</button>
          </div>
        </div>
      </div>

      <!-- Search & Filter Bar -->
      <section class="cf-card p-4 sm:p-5 space-y-4">
        <div class="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div class="md:col-span-5 relative">
            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">${icon('search', 'w-4 h-4')}</span>
            <input id="job-filter-search" type="search" value="${escapeHtml(jobFilterState.search)}" placeholder="Search role title, company, or skill (e.g. React, Python)..." class="cf-input pl-9" />
          </div>
          <div class="md:col-span-3">
            <select id="job-filter-location" aria-label="Filter by location" class="cf-input">
              ${locations
                .map((loc) => `<option value="${escapeHtml(loc)}" ${jobFilterState.location === loc ? 'selected' : ''}>Location: ${escapeHtml(loc)}</option>`)
                .join('')}
            </select>
          </div>
          <div class="md:col-span-2">
            <select id="job-filter-type" aria-label="Filter by job type" class="cf-input">
              ${['All', 'Full-time', 'Internship', 'Part-time', 'Remote']
                .map((t) => `<option value="${t}" ${jobFilterState.jobType === t ? 'selected' : ''}>Type: ${t}</option>`)
                .join('')}
            </select>
          </div>
          <div class="md:col-span-2">
            <select id="job-filter-sort" aria-label="Sort jobs" class="cf-input">
              <option value="newest" ${jobFilterState.sort === 'newest' ? 'selected' : ''}>Sort: Newest</option>
              <option value="relevance" ${jobFilterState.sort === 'relevance' ? 'selected' : ''}>Sort: Skill Match</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <select id="job-filter-category" aria-label="Filter by category" class="cf-input">
            ${categories
              .map((c) => `<option value="${escapeHtml(c)}" ${jobFilterState.category === c ? 'selected' : ''}>Category: ${escapeHtml(c)}</option>`)
              .join('')}
          </select>
          <select id="job-filter-exp" aria-label="Filter by experience level" class="cf-input">
            ${['All', 'Entry Level', 'Mid Level', 'Senior']
              .map((e) => `<option value="${e}" ${jobFilterState.experience === e ? 'selected' : ''}>Experience: ${e}</option>`)
              .join('')}
          </select>
          <select id="job-filter-salary" aria-label="Filter by salary range" class="cf-input">
            <option value="All" ${jobFilterState.salary === 'All' ? 'selected' : ''}>Salary: Any Range</option>
            <option value="0-8" ${jobFilterState.salary === '0-8' ? 'selected' : ''}>Up to ₹8 LPA / Stipend</option>
            <option value="8-18" ${jobFilterState.salary === '8-18' ? 'selected' : ''}>₹8 – ₹18 LPA</option>
            <option value="18+" ${jobFilterState.salary === '18+' ? 'selected' : ''}>₹18+ LPA</option>
          </select>
          <button type="button" id="job-filter-reset" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
            Reset All Filters
          </button>
        </div>
      </section>

      <!-- Results Count -->
      <div class="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>Showing <strong class="text-slate-900 dark:text-white">${visible.length}</strong> of <strong class="text-slate-900 dark:text-white">${filtered.length}</strong> matching roles</span>
        <span>${savedIds.length} bookmarked</span>
      </div>

      <!-- Job Grid / List -->
      ${
        visible.length
          ? `<div class="${
              jobFilterState.viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5'
                : 'space-y-4'
            }" id="jobs-results-container">
              ${visible.map((job) => renderJobCard(job, user, savedIds)).join('')}
            </div>`
          : `
            <div class="cf-card p-12 text-center">
              <div class="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-3">
                ${icon('search', 'w-6 h-6')}
              </div>
              <h3 class="font-display font-bold text-base text-slate-900 dark:text-white">No jobs match your active filters</h3>
              <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Try broadening your location, salary range, or search keywords.</p>
              <button type="button" id="empty-reset-filters" class="mt-4 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition">Clear Filters</button>
            </div>
          `
      }

      ${
        filtered.length > visible.length
          ? `
        <div class="flex justify-center pt-2">
          <button id="jobs-load-more" type="button" class="px-6 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-500 transition shadow-xs">
            Load More Roles (${filtered.length - visible.length} remaining)
          </button>
        </div>
      `
          : ''
      }
    </div>
  `;

  const rerender = () => {
    renderJobsView(container, user, onRefreshChrome);
    if (typeof onRefreshChrome === 'function') onRefreshChrome();
  };

  container.querySelector('#job-filter-search')?.addEventListener('input', (e) => {
    jobFilterState.search = e.target.value;
    jobFilterState.pageSize = 6;
    rerender();
    // Restore focus and cursor on re-rendered input
    const nextInput = container.querySelector('#job-filter-search');
    if (nextInput) {
      nextInput.focus();
      nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
    }
  });

  const bindSelect = (id, key) => {
    container.querySelector(id)?.addEventListener('change', (e) => {
      jobFilterState[key] = e.target.value;
      jobFilterState.pageSize = 6;
      rerender();
    });
  };
  bindSelect('#job-filter-location', 'location');
  bindSelect('#job-filter-type', 'jobType');
  bindSelect('#job-filter-sort', 'sort');
  bindSelect('#job-filter-category', 'category');
  bindSelect('#job-filter-exp', 'experience');
  bindSelect('#job-filter-salary', 'salary');

  const resetAll = () => {
    Object.assign(jobFilterState, {
      search: '',
      location: 'All',
      jobType: 'All',
      experience: 'All',
      salary: 'All',
      category: 'All',
      sort: 'newest',
      pageSize: 6,
    });
    rerender();
  };

  container.querySelector('#job-filter-reset')?.addEventListener('click', resetAll);
  container.querySelector('#empty-reset-filters')?.addEventListener('click', resetAll);

  container.querySelector('#view-grid-btn')?.addEventListener('click', () => {
    jobFilterState.viewMode = 'grid';
    rerender();
  });
  container.querySelector('#view-list-btn')?.addEventListener('click', () => {
    jobFilterState.viewMode = 'list';
    rerender();
  });

  container.querySelector('#jobs-load-more')?.addEventListener('click', () => {
    jobFilterState.pageSize += 6;
    rerender();
  });

  bindJobCardActions(container, user, rerender);
}

export function renderSavedJobsView(container, user, onNavigate, onRefreshChrome) {
  const savedIds = getSavedJobIds(user.id);
  const allJobs = getJobs();
  const savedJobs = savedIds.map((id) => allJobs.find((j) => j.id === id)).filter(Boolean);

  container.innerHTML = `
    <div class="space-y-6 cf-animate-in">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Saved Jobs</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Roles you bookmarked for review and targeted applications.</p>
        </div>
        <button id="saved-browse-more" type="button" class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition self-start sm:self-auto">
          Browse All Jobs
        </button>
      </div>

      ${
        savedJobs.length
          ? `<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              ${savedJobs.map((j) => renderJobCard(j, user, savedIds)).join('')}
            </div>`
          : `
            <div class="cf-card p-12 text-center">
              <div class="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-cyan-400 flex items-center justify-center mx-auto mb-3">
                ${icon('bookmark', 'w-6 h-6')}
              </div>
              <h3 class="font-display font-bold text-base text-slate-900 dark:text-white">No saved jobs yet</h3>
              <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Bookmark roles from Job Discovery to compare requirements and apply later.</p>
              <button id="saved-empty-browse" type="button" class="mt-4 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition">Discover Jobs</button>
            </div>
          `
      }
    </div>
  `;

  container.querySelector('#saved-browse-more')?.addEventListener('click', () => onNavigate('jobs'));
  container.querySelector('#saved-empty-browse')?.addEventListener('click', () => onNavigate('jobs'));
  bindJobCardActions(container, user, () => {
    renderSavedJobsView(container, user, onNavigate, onRefreshChrome);
    if (typeof onRefreshChrome === 'function') onRefreshChrome();
  });
}
