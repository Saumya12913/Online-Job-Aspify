// CareerForge — Recruiter Dashboard, Job Posting CRUD & Applicant Pipeline

import {
  createJob,
  deleteJob,
  getApplications,
  getJobs,
  getUsers,
  logActivity,
  pushNotification,
  updateApplicationStatus,
  updateJob,
} from './storage.js';
import {
  APPLICATION_STATUSES,
  closeModal,
  confirmDialog,
  escapeHtml,
  formatDate,
  getInitials,
  icon,
  openModal,
  parseCsvTags,
  renderDonutChart,
  renderHorizontalBarChart,
  showToast,
  statusBadgeClass,
  timeAgo,
} from './utils.js';

let applicantFilters = {
  search: '',
  jobId: 'All',
  status: 'All',
  education: '',
  experience: 'All',
};

export function setRecruiterSearchQuery(q) {
  applicantFilters.search = String(q || '');
}

function getRecruiterJobs(user) {
  return getJobs().filter((j) => j.recruiterId === user.id);
}

function getRecruiterApplications(user) {
  const myJobs = getRecruiterJobs(user);
  const jobMap = new Map(myJobs.map((j) => [j.id, j]));
  const users = new Map(getUsers().map((u) => [u.id, u]));

  return getApplications()
    .filter((a) => jobMap.has(a.jobId))
    .map((a) => ({
      ...a,
      job: jobMap.get(a.jobId),
      candidate: users.get(a.applicantId),
    }))
    .filter((a) => Boolean(a.candidate));
}

export function renderRecruiterDashboard(container, user, onNavigate, onRefreshChrome) {
  const myJobs = getRecruiterJobs(user);
  const activeJobs = myJobs.filter((j) => j.status === 'Active');
  const closedJobs = myJobs.filter((j) => j.status !== 'Active');
  const apps = getRecruiterApplications(user);

  const shortlistedCount = apps.filter((a) => a.status === 'Shortlisted').length;
  const interviewCount = apps.filter((a) => a.status === 'Interview').length;
  const offerCount = apps.filter((a) => a.status === 'Offered').length;

  const donutSegments = [
    { label: 'Applied', value: apps.filter((a) => a.status === 'Applied').length, color: '#3b82f6' },
    { label: 'Under Review', value: apps.filter((a) => a.status === 'Under Review').length, color: '#f59e0b' },
    { label: 'Shortlisted', value: shortlistedCount, color: '#7c3aed' },
    { label: 'Interview', value: interviewCount, color: '#06b6d4' },
    { label: 'Offered', value: offerCount, color: '#10b981' },
    { label: 'Rejected', value: apps.filter((a) => a.status === 'Rejected').length, color: '#f43f5e' },
  ];

  const applicantsPerJob = myJobs.slice(0, 6).map((job) => ({
    label: job.title,
    value: apps.filter((a) => a.jobId === job.id).length,
    color: 'bg-indigo-600',
  }));

  container.innerHTML = `
    <div class="space-y-6 cf-animate-in">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Recruiter Command Center</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">${escapeHtml(user.name)} &bull; ${escapeHtml(user.designation || 'Recruiter')} at <strong class="text-slate-700 dark:text-slate-200">${escapeHtml(user.company || 'Partner Company')}</strong></p>
        </div>
        <div class="flex items-center gap-2.5">
          <button id="rec-dash-applicants" type="button" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-500 transition">
            Review Applicants (${apps.length})
          </button>
          <button id="rec-dash-new-job" type="button" class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition flex items-center gap-1.5 shadow-sm">
            ${icon('plus', 'w-4 h-4')} Post New Job
          </button>
        </div>
      </div>

      <!-- KPI Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div class="cf-card p-4">
          <p class="text-xs text-slate-500 dark:text-slate-400">Active Postings</p>
          <p class="font-display text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">${activeJobs.length}</p>
        </div>
        <div class="cf-card p-4">
          <p class="text-xs text-slate-500 dark:text-slate-400">Closed Jobs</p>
          <p class="font-display text-2xl font-extrabold text-slate-700 dark:text-slate-300 mt-1">${closedJobs.length}</p>
        </div>
        <div class="cf-card p-4">
          <p class="text-xs text-slate-500 dark:text-slate-400">Total Applicants</p>
          <p class="font-display text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">${apps.length}</p>
        </div>
        <div class="cf-card p-4">
          <p class="text-xs text-slate-500 dark:text-slate-400">Shortlisted + Interview</p>
          <p class="font-display text-2xl font-extrabold text-cyan-600 dark:text-cyan-400 mt-1">${shortlistedCount + interviewCount}</p>
        </div>
        <div class="cf-card p-4">
          <p class="text-xs text-slate-500 dark:text-slate-400">Offers Extended</p>
          <p class="font-display text-2xl font-extrabold text-violet-600 dark:text-violet-400 mt-1">${offerCount}</p>
        </div>
      </div>

      <!-- Analytics Row -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section class="cf-card p-6">
          <h2 class="font-display font-bold text-base text-slate-900 dark:text-white mb-1">Candidate Pipeline Distribution</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 mb-5">Applicants across hiring stages for your postings</p>
          ${renderDonutChart({ segments: donutSegments, centerTitle: 'Applicants', centerValue: String(apps.length) })}
        </section>

        <section class="cf-card p-6">
          <h2 class="font-display font-bold text-base text-slate-900 dark:text-white mb-1">Applicants per Job Posting</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 mb-5">Candidate volume across your recent openings</p>
          ${renderHorizontalBarChart(applicantsPerJob)}
        </section>
      </div>

      <!-- Recent Applicants Table -->
      <section class="cf-card p-6">
        <div class="flex items-center justify-between mb-4">
          <h2 class="font-display font-bold text-base text-slate-900 dark:text-white">Recent Applicants</h2>
          <button id="rec-view-all-apps" type="button" class="text-xs font-semibold text-indigo-600 dark:text-cyan-400 hover:underline">Manage All →</button>
        </div>
        ${
          apps.length
            ? `
          <div class="cf-table-wrap">
            <table class="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr class="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs">
                  <th class="py-2.5 pr-4 font-semibold">Candidate</th>
                  <th class="py-2.5 pr-4 font-semibold">Applied Role</th>
                  <th class="py-2.5 pr-4 font-semibold">Status</th>
                  <th class="py-2.5 pr-4 font-semibold">Applied</th>
                  <th class="py-2.5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800/80">
                ${apps
                  .slice(0, 6)
                  .map(
                    (a) => `
                  <tr>
                    <td class="py-3 pr-4">
                      <p class="font-semibold text-slate-900 dark:text-white">${escapeHtml(a.candidate.name)}</p>
                      <p class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(a.candidate.education || 'Candidate')}</p>
                    </td>
                    <td class="py-3 pr-4 text-slate-700 dark:text-slate-300">${escapeHtml(a.job.title)}</td>
                    <td class="py-3 pr-4"><span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${statusBadgeClass(a.status)}">${escapeHtml(a.status)}</span></td>
                    <td class="py-3 pr-4 text-slate-500 dark:text-slate-400">${escapeHtml(timeAgo(a.appliedAt))}</td>
                    <td class="py-3 text-right">
                      <button type="button" data-rec-inspect="${escapeHtml(a.id)}" class="text-xs font-semibold text-indigo-600 dark:text-cyan-400 hover:underline">Inspect</button>
                    </td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `
            : '<p class="text-sm text-slate-500">No applications received yet.</p>'
        }
      </section>
    </div>
  `;

  container.querySelector('#rec-dash-applicants')?.addEventListener('click', () => onNavigate('recruiter-applicants'));
  container.querySelector('#rec-view-all-apps')?.addEventListener('click', () => onNavigate('recruiter-applicants'));
  container.querySelector('#rec-dash-new-job')?.addEventListener('click', () => {
    openJobEditorModal(user, null, () => {
      renderRecruiterDashboard(container, user, onNavigate, onRefreshChrome);
      if (typeof onRefreshChrome === 'function') onRefreshChrome();
    });
  });

  container.querySelectorAll('[data-rec-inspect]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const app = apps.find((a) => a.id === btn.getAttribute('data-rec-inspect'));
      if (app) {
        openCandidateProfileModal(app, user, () => {
          renderRecruiterDashboard(container, user, onNavigate, onRefreshChrome);
          if (typeof onRefreshChrome === 'function') onRefreshChrome();
        });
      }
    });
  });
}

// ==================== MANAGE JOB POSTINGS ====================

export function renderRecruiterJobsView(container, user, onRefreshChrome) {
  const myJobs = getRecruiterJobs(user);
  const allApps = getApplications();

  container.innerHTML = `
    <div class="space-y-6 cf-animate-in">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Manage Job Postings</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Create, update, close, or delete openings published under your recruiter profile.</p>
        </div>
        <button id="rec-create-job-btn" type="button" class="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition flex items-center gap-1.5 self-start sm:self-auto shadow-sm">
          ${icon('plus', 'w-4 h-4')} Create Job Posting
        </button>
      </div>

      ${
        myJobs.length
          ? `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
          ${myJobs
            .map((job) => {
              const appCount = allApps.filter((a) => a.jobId === job.id).length;
              return `
              <article class="cf-card p-5 flex flex-col justify-between space-y-4">
                <div>
                  <div class="flex items-start justify-between gap-3">
                    <div class="min-w-0">
                      <div class="flex items-center gap-2 mb-1">
                        <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${statusBadgeClass(job.status)}">${escapeHtml(job.status)}</span>
                        <span class="text-xs text-slate-400">Deadline: ${escapeHtml(formatDate(job.deadline))}</span>
                      </div>
                      <h2 class="font-display font-bold text-lg text-slate-900 dark:text-white truncate">${escapeHtml(job.title)}</h2>
                      <p class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(job.company)} &bull; ${escapeHtml(job.location)} &bull; ${escapeHtml(job.jobType)}</p>
                    </div>
                    <span class="font-mono font-bold text-xs px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-cyan-400 shrink-0">${appCount} applicant(s)</span>
                  </div>

                  <p class="mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-2">${escapeHtml(job.description)}</p>
                  <div class="mt-3 flex flex-wrap gap-1.5">
                    ${(job.skills || [])
                      .slice(0, 5)
                      .map((s) => `<span class="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">${escapeHtml(s)}</span>`)
                      .join('')}
                  </div>
                </div>

                <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <span class="text-xs font-semibold text-emerald-600 dark:text-emerald-400">${escapeHtml(job.salaryDisplay)}</span>
                  <div class="flex items-center gap-2">
                    <button type="button" data-toggle-job-status="${escapeHtml(job.id)}" class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                      ${job.status === 'Active' ? 'Close' : 'Reopen'}
                    </button>
                    <button type="button" data-edit-job="${escapeHtml(job.id)}" class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-indigo-600 dark:text-cyan-400 hover:border-indigo-400 transition flex items-center gap-1">
                      ${icon('edit', 'w-3.5 h-3.5')} Edit
                    </button>
                    <button type="button" data-delete-job="${escapeHtml(job.id)}" class="px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition flex items-center gap-1">
                      ${icon('trash', 'w-3.5 h-3.5')} Delete
                    </button>
                  </div>
                </div>
              </article>
            `;
            })
            .join('')}
        </div>
      `
          : `
        <div class="cf-card p-12 text-center">
          <h3 class="font-display font-bold text-base text-slate-900 dark:text-white">No job postings yet</h3>
          <p class="text-sm text-slate-500 mt-1">Publish your first job opening to start receiving applications.</p>
        </div>
      `
      }
    </div>
  `;

  const rerender = () => {
    renderRecruiterJobsView(container, user, onRefreshChrome);
    if (typeof onRefreshChrome === 'function') onRefreshChrome();
  };

  container.querySelector('#rec-create-job-btn')?.addEventListener('click', () => {
    openJobEditorModal(user, null, rerender);
  });

  container.querySelectorAll('[data-edit-job]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const job = myJobs.find((j) => j.id === btn.getAttribute('data-edit-job'));
      if (job) openJobEditorModal(user, job, rerender);
    });
  });

  container.querySelectorAll('[data-toggle-job-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const job = myJobs.find((j) => j.id === btn.getAttribute('data-toggle-job-status'));
      if (!job) return;
      const nextStatus = job.status === 'Active' ? 'Closed' : 'Active';
      updateJob(job.id, { status: nextStatus });
      logActivity({
        actor: `${user.name} (Recruiter)`,
        action: `Changed "${job.title}" status to ${nextStatus}.`,
        type: 'job',
      });
      showToast(`Job "${job.title}" marked as ${nextStatus}.`, 'info');
      rerender();
    });
  });

  container.querySelectorAll('[data-delete-job]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const job = myJobs.find((j) => j.id === btn.getAttribute('data-delete-job'));
      if (!job) return;
      confirmDialog({
        title: 'Delete Job Posting',
        message: `Are you sure you want to permanently delete "${job.title}"? Associated applications will also be removed.`,
        confirmLabel: 'Delete Job',
        danger: true,
        onConfirm: () => {
          deleteJob(job.id);
          logActivity({
            actor: `${user.name} (Recruiter)`,
            action: `Deleted job posting "${job.title}".`,
            type: 'job',
          });
          showToast('Job posting deleted.', 'info');
          rerender();
        },
      });
    });
  });
}

export function openJobEditorModal(user, existingJob = null, onSaved) {
  const isEdit = Boolean(existingJob);
  const j = existingJob || {
    title: '',
    company: user.company || '',
    description: '',
    responsibilities: [],
    skills: [],
    location: 'Bengaluru, India',
    salaryMin: 10,
    salaryMax: 18,
    salaryDisplay: '₹10 – ₹18 LPA',
    experienceLevel: 'Entry Level',
    jobType: 'Full-time',
    category: 'Software Engineering',
    deadline: '2026-12-31',
  };

  openModal({
    title: isEdit ? 'Edit Job Posting' : 'Create New Job Posting',
    subtitle: 'All fields are validated before saving to LocalStorage.',
    maxWidth: 'max-w-2xl',
    bodyHtml: `
      <form id="rec-job-form" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="rj-title">Job Title *</label>
            <input id="rj-title" type="text" required value="${escapeHtml(j.title)}" placeholder="e.g. Full Stack Engineer" class="cf-input" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="rj-company">Company *</label>
            <input id="rj-company" type="text" required value="${escapeHtml(j.company)}" placeholder="Company name" class="cf-input" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="rj-location">Location *</label>
            <input id="rj-location" type="text" required value="${escapeHtml(j.location)}" placeholder="e.g. Remote / Bengaluru" class="cf-input" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="rj-salary">Salary Range Display *</label>
            <input id="rj-salary" type="text" required value="${escapeHtml(j.salaryDisplay)}" placeholder="e.g. ₹12 – ₹18 LPA" class="cf-input" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="rj-type">Employment Type *</label>
            <select id="rj-type" class="cf-input">
              ${['Full-time', 'Internship', 'Part-time', 'Remote']
                .map((t) => `<option value="${t}" ${j.jobType === t ? 'selected' : ''}>${t}</option>`)
                .join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="rj-exp">Experience Level *</label>
            <select id="rj-exp" class="cf-input">
              ${['Entry Level', 'Mid Level', 'Senior']
                .map((e) => `<option value="${e}" ${j.experienceLevel === e ? 'selected' : ''}>${e}</option>`)
                .join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="rj-cat">Category *</label>
            <select id="rj-cat" class="cf-input">
              ${['Software Engineering', 'Frontend Development', 'Backend Development', 'Data Science', 'AI / ML', 'Cybersecurity', 'Cloud & DevOps']
                .map((c) => `<option value="${c}" ${j.category === c ? 'selected' : ''}>${c}</option>`)
                .join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="rj-deadline">Application Deadline *</label>
            <input id="rj-deadline" type="date" required value="${escapeHtml(j.deadline)}" class="cf-input" />
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="rj-skills">Required Skills (comma-separated) *</label>
          <input id="rj-skills" type="text" required value="${escapeHtml((j.skills || []).join(', '))}" placeholder="JavaScript, React, SQL, Docker" class="cf-input" />
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="rj-desc">Role Description *</label>
          <textarea id="rj-desc" rows="3" required placeholder="Describe the team mission and engineering scope..." class="cf-input">${escapeHtml(j.description)}</textarea>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="rj-resp">Responsibilities (one per line) *</label>
          <textarea id="rj-resp" rows="3" required placeholder="Build scalable REST APIs&#10;Write automated unit tests" class="cf-input">${escapeHtml((j.responsibilities || []).join('\n'))}</textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button id="rj-cancel" type="button" class="px-4 py-2 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">Cancel</button>
      <button id="rj-submit" type="button" class="px-5 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm">${isEdit ? 'Save Changes' : 'Publish Job'}</button>
    `,
    onMount: ({ bodyEl, footerEl }) => {
      footerEl.querySelector('#rj-cancel')?.addEventListener('click', closeModal);
      footerEl.querySelector('#rj-submit')?.addEventListener('click', () => {
        const title = bodyEl.querySelector('#rj-title').value.trim();
        const company = bodyEl.querySelector('#rj-company').value.trim();
        const location = bodyEl.querySelector('#rj-location').value.trim();
        const salaryDisplay = bodyEl.querySelector('#rj-salary').value.trim();
        const jobType = bodyEl.querySelector('#rj-type').value;
        const experienceLevel = bodyEl.querySelector('#rj-exp').value;
        const category = bodyEl.querySelector('#rj-cat').value;
        const deadline = bodyEl.querySelector('#rj-deadline').value;
        const skills = parseCsvTags(bodyEl.querySelector('#rj-skills').value);
        const description = bodyEl.querySelector('#rj-desc').value.trim();
        const responsibilities = bodyEl
          .querySelector('#rj-resp')
          .value.split('\n')
          .map((s) => s.trim())
          .filter(Boolean);

        if (!title || !company || !location || !salaryDisplay || !deadline || !skills.length || !description || !responsibilities.length) {
          showToast('Please complete all required job fields before submitting.', 'error');
          return;
        }

        const nums = salaryDisplay.match(/\d+/g) || [10, 18];
        const salaryMin = Number(nums[0]) || 10;
        const salaryMax = Number(nums[1] || nums[0]) || salaryMin;

        const payload = {
          recruiterId: user.id,
          title,
          company,
          location,
          salaryDisplay,
          salaryMin,
          salaryMax,
          jobType,
          experienceLevel,
          category,
          deadline,
          skills,
          description,
          responsibilities,
          preferredQualifications: j.preferredQualifications || ['Strong CS fundamentals and collaborative communication.'],
          companyAbout: j.companyAbout || `${company} is hiring engineering talent on CareerForge.`,
        };

        if (isEdit) {
          updateJob(j.id, payload);
          logActivity({ actor: `${user.name} (Recruiter)`, action: `Updated job posting "${title}".`, type: 'job' });
          showToast(`Updated "${title}".`, 'success');
        } else {
          createJob(payload);
          pushNotification({
            role: 'job_seeker',
            title: `New Role Posted: ${title}`,
            message: `${company} is hiring for ${title} (${location}).`,
          });
          logActivity({ actor: `${user.name} (Recruiter)`, action: `Published new job "${title}" at ${company}.`, type: 'job' });
          showToast(`Published "${title}"!`, 'success');
        }

        closeModal();
        if (typeof onSaved === 'function') onSaved();
      });
    },
  });
}

// ==================== APPLICANTS MANAGEMENT ====================

export function renderRecruiterApplicantsView(container, user, onRefreshChrome) {
  const myJobs = getRecruiterJobs(user);
  const allApps = getRecruiterApplications(user);

  const filtered = allApps.filter((a) => {
    if (applicantFilters.jobId !== 'All' && a.jobId !== applicantFilters.jobId) return false;
    if (applicantFilters.status !== 'All' && a.status !== applicantFilters.status) return false;
    if (applicantFilters.experience !== 'All') {
      const exp = (a.candidate.experienceYears || '').toLowerCase();
      if (applicantFilters.experience === '0-1' && !exp.includes('0-1')) return false;
      if (applicantFilters.experience === '1+' && exp.includes('0-1')) return false;
    }
    if (applicantFilters.education.trim()) {
      const edQ = applicantFilters.education.trim().toLowerCase();
      const edHay = `${a.candidate.education || ''} ${a.candidate.college || ''}`.toLowerCase();
      if (!edHay.includes(edQ)) return false;
    }
    if (applicantFilters.search.trim()) {
      const q = applicantFilters.search.trim().toLowerCase();
      const hay = `${a.candidate.name} ${a.candidate.email} ${(a.candidate.skills || []).join(' ')} ${a.job.title}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  container.innerHTML = `
    <div class="space-y-6 cf-animate-in">
      <div>
        <h1 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Applicants &amp; Candidate Screening</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Search candidates by skills or education, inspect full profiles, and update application stages.</p>
      </div>

      <!-- Filters -->
      <section class="cf-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div class="relative">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">${icon('search', 'w-4 h-4')}</span>
          <input id="app-f-search" type="search" value="${escapeHtml(applicantFilters.search)}" placeholder="Name or skill (e.g. React)..." class="cf-input pl-9" />
        </div>
        <select id="app-f-job" class="cf-input">
          <option value="All">All My Jobs</option>
          ${myJobs
            .map((j) => `<option value="${escapeHtml(j.id)}" ${applicantFilters.jobId === j.id ? 'selected' : ''}>${escapeHtml(j.title)}</option>`)
            .join('')}
        </select>
        <select id="app-f-status" class="cf-input">
          <option value="All">All Statuses</option>
          ${APPLICATION_STATUSES.map((s) => `<option value="${s}" ${applicantFilters.status === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
        <input id="app-f-edu" type="text" value="${escapeHtml(applicantFilters.education)}" placeholder="Education / College..." class="cf-input" />
        <select id="app-f-exp" class="cf-input">
          <option value="All" ${applicantFilters.experience === 'All' ? 'selected' : ''}>Experience: Any</option>
          <option value="0-1" ${applicantFilters.experience === '0-1' ? 'selected' : ''}>0-1 Years / Fresher</option>
          <option value="1+" ${applicantFilters.experience === '1+' ? 'selected' : ''}>1+ Years</option>
        </select>
      </section>

      <!-- Candidate Cards / List -->
      ${
        filtered.length
          ? `
        <div class="space-y-4">
          ${filtered
            .map(
              (a) => `
            <article class="cf-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div class="flex items-start gap-4 min-w-0 flex-1">
                <div class="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white font-bold text-sm flex items-center justify-center shrink-0">
                  ${escapeHtml(getInitials(a.candidate.name))}
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <h2 class="font-display font-bold text-base text-slate-900 dark:text-white">${escapeHtml(a.candidate.name)}</h2>
                    <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${statusBadgeClass(a.status)}">${escapeHtml(a.status)}</span>
                  </div>
                  <p class="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    Applied for <strong>${escapeHtml(a.job.title)}</strong> &bull; ${escapeHtml(a.candidate.education || '')} (${escapeHtml(a.candidate.college || '')})
                  </p>
                  <div class="mt-2.5 flex flex-wrap gap-1.5">
                    ${(a.candidate.skills || [])
                      .slice(0, 7)
                      .map((s) => `<span class="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">${escapeHtml(s)}</span>`)
                      .join('')}
                  </div>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-2 shrink-0">
                <button type="button" data-view-candidate="${escapeHtml(a.id)}" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-500 transition">
                  View Profile
                </button>
                <button type="button" data-quick-status="${escapeHtml(a.id)}:Shortlisted" class="px-3 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 transition">
                  Shortlist
                </button>
                <button type="button" data-quick-status="${escapeHtml(a.id)}:Rejected" class="px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/40 transition">
                  Reject
                </button>
                <select data-select-status="${escapeHtml(a.id)}" aria-label="Change application status" class="cf-input !w-auto text-xs font-semibold py-2">
                  ${APPLICATION_STATUSES.map((st) => `<option value="${st}" ${a.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                </select>
              </div>
            </article>
          `
            )
            .join('')}
        </div>
      `
          : `
        <div class="cf-card p-12 text-center">
          <h3 class="font-display font-bold text-base text-slate-900 dark:text-white">No matching applicants</h3>
          <p class="text-sm text-slate-500 mt-1">Adjust your search query or filters to view candidates.</p>
        </div>
      `
      }
    </div>
  `;

  const rerender = () => {
    renderRecruiterApplicantsView(container, user, onRefreshChrome);
    if (typeof onRefreshChrome === 'function') onRefreshChrome();
  };

  container.querySelector('#app-f-search')?.addEventListener('input', (e) => {
    applicantFilters.search = e.target.value;
    rerender();
    const inp = container.querySelector('#app-f-search');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  });
  container.querySelector('#app-f-edu')?.addEventListener('input', (e) => {
    applicantFilters.education = e.target.value;
    rerender();
    const inp = container.querySelector('#app-f-edu');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  });
  container.querySelector('#app-f-job')?.addEventListener('change', (e) => {
    applicantFilters.jobId = e.target.value;
    rerender();
  });
  container.querySelector('#app-f-status')?.addEventListener('change', (e) => {
    applicantFilters.status = e.target.value;
    rerender();
  });
  container.querySelector('#app-f-exp')?.addEventListener('change', (e) => {
    applicantFilters.experience = e.target.value;
    rerender();
  });

  const changeStatus = (appId, newStatus) => {
    const target = allApps.find((a) => a.id === appId);
    if (!target) return;
    const interviewDate = newStatus === 'Interview' && !target.interviewDate ? 'Scheduled — Next Business Day 11:00 AM' : undefined;
    updateApplicationStatus(appId, newStatus, interviewDate);
    pushNotification({
      role: 'job_seeker',
      title: `Application Update: ${newStatus}`,
      message: `${user.name} updated your application for ${target.job.title} to "${newStatus}".`,
    });
    logActivity({
      actor: `${user.name} (Recruiter)`,
      action: `Updated ${target.candidate.name}'s application for "${target.job.title}" to ${newStatus}.`,
      type: 'application',
    });
    showToast(`${target.candidate.name} marked as ${newStatus}.`, 'success');
    rerender();
  };

  container.querySelectorAll('[data-quick-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [id, status] = btn.getAttribute('data-quick-status').split(':');
      changeStatus(id, status);
    });
  });

  container.querySelectorAll('[data-select-status]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      changeStatus(sel.getAttribute('data-select-status'), e.target.value);
    });
  });

  container.querySelectorAll('[data-view-candidate]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const app = allApps.find((a) => a.id === btn.getAttribute('data-view-candidate'));
      if (app) openCandidateProfileModal(app, user, rerender);
    });
  });
}

export function openCandidateProfileModal(app, recruiterUser, onUpdated) {
  const c = app.candidate;

  openModal({
    title: c.name,
    subtitle: `${c.headline || 'Candidate'} • Applying for ${app.job.title}`,
    maxWidth: 'max-w-2xl',
    bodyHtml: `
      <div class="space-y-5">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70">
          <div><span class="text-slate-400 block">Email</span><span class="font-semibold text-slate-900 dark:text-white">${escapeHtml(c.email)}</span></div>
          <div><span class="text-slate-400 block">Phone</span><span class="font-semibold text-slate-900 dark:text-white">${escapeHtml(c.phone || '—')}</span></div>
          <div><span class="text-slate-400 block">Education</span><span class="font-semibold text-slate-900 dark:text-white">${escapeHtml(c.education || '—')} (${escapeHtml(c.graduationYear || '')})</span></div>
          <div><span class="text-slate-400 block">College</span><span class="font-semibold text-slate-900 dark:text-white">${escapeHtml(c.college || '—')}</span></div>
        </div>

        <div>
          <h4 class="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Cover Note</h4>
          <p class="text-sm text-slate-700 dark:text-slate-300 p-3 rounded-xl border border-slate-200 dark:border-slate-800">${escapeHtml(app.coverNote || 'No cover note provided.')}</p>
        </div>

        <div>
          <h4 class="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Technical Skills</h4>
          <div class="flex flex-wrap gap-1.5">
            ${(c.skills || []).map((s) => `<span class="text-xs px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 font-medium">${escapeHtml(s)}</span>`).join('')}
          </div>
        </div>

        <div>
          <h4 class="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Projects (${(c.projects || []).length})</h4>
          <div class="space-y-2">
            ${
              (c.projects || []).length
                ? c.projects
                    .map(
                      (p) => `
                  <div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                    <p class="font-bold text-slate-900 dark:text-white">${escapeHtml(p.title)}</p>
                    <p class="text-indigo-600 dark:text-cyan-400">${escapeHtml(p.tech)}</p>
                    <p class="text-slate-600 dark:text-slate-300 mt-1">${escapeHtml(p.description)}</p>
                  </div>
                `
                    )
                    .join('')
                : '<p class="text-xs text-slate-400">No projects listed.</p>'
            }
          </div>
        </div>

        <div class="flex flex-wrap gap-3 text-xs pt-2">
          ${c.githubUrl ? `<span class="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">GitHub: ${escapeHtml(c.githubUrl)}</span>` : ''}
          ${c.linkedinUrl ? `<span class="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">LinkedIn: ${escapeHtml(c.linkedinUrl)}</span>` : ''}
        </div>
      </div>
    `,
    footerHtml: `
      <select id="modal-cand-status" class="cf-input !w-auto text-xs font-semibold">
        ${APPLICATION_STATUSES.map((st) => `<option value="${st}" ${app.status === st ? 'selected' : ''}>${st}</option>`).join('')}
      </select>
      <button id="modal-cand-save" type="button" class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition">Update Status</button>
    `,
    onMount: ({ footerEl }) => {
      footerEl.querySelector('#modal-cand-save')?.addEventListener('click', () => {
        const nextStatus = footerEl.querySelector('#modal-cand-status').value;
        updateApplicationStatus(app.id, nextStatus);
        pushNotification({
          role: 'job_seeker',
          title: `Application Status: ${nextStatus}`,
          message: `${recruiterUser.name} moved your ${app.job.title} application to ${nextStatus}.`,
        });
        logActivity({
          actor: `${recruiterUser.name} (Recruiter)`,
          action: `Set ${c.name}'s application for "${app.job.title}" to ${nextStatus}.`,
          type: 'application',
        });
        showToast(`Status updated to ${nextStatus}.`, 'success');
        closeModal();
        if (typeof onUpdated === 'function') onUpdated();
      });
    },
  });
}
