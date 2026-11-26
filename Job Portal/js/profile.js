// CareerForge — Job Seeker Profile & Portfolio Management

import { updateUser, logActivity } from './storage.js';
import { escapeHtml, icon, showToast, uid } from './utils.js';

export function calculateProfileCompletion(user) {
  if (!user) return 0;
  const checks = [
    Boolean(user.name?.trim()),
    Boolean(user.email?.trim()),
    Boolean(user.phone?.trim()),
    Boolean(user.education?.trim()),
    Boolean(user.college?.trim()),
    Boolean(user.graduationYear?.trim()),
    (user.skills || []).length >= 5,
    (user.projects || []).length >= 1,
    (user.certifications || []).length >= 1,
    (user.experience || []).length >= 1,
    Boolean(user.githubUrl?.trim()),
    Boolean(user.linkedinUrl?.trim()),
  ];
  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
}

export function renderProfileView(container, user, onProfileUpdated) {
  const completion = calculateProfileCompletion(user);

  container.innerHTML = `
    <div class="space-y-6 cf-animate-in">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Profile &amp; Career Portfolio</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Changes persist to LocalStorage and automatically update your Placement Readiness Score.</p>
        </div>
        <div class="cf-card px-4 py-2.5 flex items-center gap-3">
          <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Profile Strength</span>
          <div class="w-24 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div class="h-full bg-indigo-600 dark:bg-cyan-400 rounded-full" style="width:${completion}%"></div>
          </div>
          <span class="font-mono font-bold text-xs text-indigo-600 dark:text-cyan-400">${completion}%</span>
        </div>
      </div>

      <!-- Basic & Academic Info Form -->
      <form id="profile-basic-form" class="cf-card p-6 space-y-5">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h2 class="font-display font-bold text-base text-slate-900 dark:text-white">Personal, Academic &amp; Social Links</h2>
          <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition">Save Profile Details</button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="prof-name">Full Name *</label>
            <input id="prof-name" type="text" required value="${escapeHtml(user.name)}" class="cf-input" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="prof-email">Email *</label>
            <input id="prof-email" type="email" required value="${escapeHtml(user.email)}" class="cf-input" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="prof-phone">Phone</label>
            <input id="prof-phone" type="text" value="${escapeHtml(user.phone || '')}" class="cf-input" />
          </div>
          <div class="md:col-span-2">
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="prof-headline">Headline</label>
            <input id="prof-headline" type="text" value="${escapeHtml(user.headline || '')}" class="cf-input" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="prof-location">Location</label>
            <input id="prof-location" type="text" value="${escapeHtml(user.location || '')}" class="cf-input" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="prof-education">Education / Degree</label>
            <input id="prof-education" type="text" value="${escapeHtml(user.education || '')}" class="cf-input" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="prof-college">College / University</label>
            <input id="prof-college" type="text" value="${escapeHtml(user.college || '')}" class="cf-input" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="prof-grad">Graduation Year</label>
            <input id="prof-grad" type="text" value="${escapeHtml(user.graduationYear || '')}" class="cf-input" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="prof-exp-years">Experience Level</label>
            <input id="prof-exp-years" type="text" value="${escapeHtml(user.experienceYears || '')}" class="cf-input" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="prof-github">GitHub URL</label>
            <input id="prof-github" type="url" value="${escapeHtml(user.githubUrl || '')}" placeholder="https://github.com/username" class="cf-input" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="prof-linkedin">LinkedIn URL</label>
            <input id="prof-linkedin" type="url" value="${escapeHtml(user.linkedinUrl || '')}" placeholder="https://linkedin.com/in/username" class="cf-input" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1" for="prof-portfolio">Portfolio URL</label>
            <input id="prof-portfolio" type="url" value="${escapeHtml(user.portfolioUrl || '')}" placeholder="https://yourportfolio.dev" class="cf-input" />
          </div>
        </div>
      </form>

      <!-- Technical Skills -->
      <section class="cf-card p-6 space-y-4">
        <h2 class="font-display font-bold text-base text-slate-900 dark:text-white">Technical Skills (${(user.skills || []).length})</h2>
        <div class="flex flex-wrap gap-2">
          ${(user.skills || [])
            .map(
              (skill) => `
            <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/70 text-xs font-semibold">
              ${escapeHtml(skill)}
              <button type="button" data-remove-skill="${escapeHtml(skill)}" aria-label="Remove ${escapeHtml(skill)}" class="hover:text-rose-600 transition">${icon('x', 'w-3.5 h-3.5')}</button>
            </span>
          `
            )
            .join('')}
        </div>
        <form id="add-skill-form" class="flex gap-2 max-w-md">
          <input id="new-skill-input" type="text" placeholder="Add a skill (e.g. TypeScript, Docker)..." class="cf-input" />
          <button type="submit" class="px-4 py-2 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white text-xs font-semibold shrink-0 hover:opacity-95 transition">Add Skill</button>
        </form>
      </section>

      <!-- Projects & Certifications Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Projects -->
        <section class="cf-card p-6 space-y-4">
          <h2 class="font-display font-bold text-base text-slate-900 dark:text-white">Projects (${(user.projects || []).length})</h2>
          <div class="space-y-3">
            ${(user.projects || [])
              .map(
                (p) => `
              <div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <p class="font-semibold text-sm text-slate-900 dark:text-white">${escapeHtml(p.title)}</p>
                  <p class="text-[11px] font-medium text-indigo-600 dark:text-cyan-400 mt-0.5">${escapeHtml(p.tech)}</p>
                  <p class="text-xs text-slate-600 dark:text-slate-300 mt-1">${escapeHtml(p.description)}</p>
                </div>
                <button type="button" data-remove-project="${escapeHtml(p.id)}" class="text-slate-400 hover:text-rose-600 p-1 shrink-0">${icon('trash', 'w-4 h-4')}</button>
              </div>
            `
              )
              .join('')}
          </div>
          <form id="add-project-form" class="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <p class="text-xs font-semibold text-slate-700 dark:text-slate-300">Add New Project</p>
            <input id="proj-title-in" type="text" placeholder="Project Title *" required class="cf-input" />
            <input id="proj-tech-in" type="text" placeholder="Tech Stack (e.g. HTML, JS, Tailwind) *" required class="cf-input" />
            <textarea id="proj-desc-in" rows="2" placeholder="Impact & architecture summary *" required class="cf-input"></textarea>
            <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition">+ Add Project</button>
          </form>
        </section>

        <!-- Certifications & Experience -->
        <div class="space-y-6">
          <section class="cf-card p-6 space-y-4">
            <h2 class="font-display font-bold text-base text-slate-900 dark:text-white">Certifications (${(user.certifications || []).length})</h2>
            <div class="space-y-2.5">
              ${(user.certifications || [])
                .map(
                  (c) => `
                <div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div>
                    <p class="font-semibold text-xs sm:text-sm text-slate-900 dark:text-white">${escapeHtml(c.name)}</p>
                    <p class="text-[11px] text-slate-500 dark:text-slate-400">${escapeHtml(c.issuer)} &bull; ${escapeHtml(c.year)}</p>
                  </div>
                  <button type="button" data-remove-cert="${escapeHtml(c.id)}" class="text-slate-400 hover:text-rose-600 p-1">${icon('trash', 'w-4 h-4')}</button>
                </div>
              `
                )
                .join('')}
            </div>
            <form id="add-cert-form" class="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <input id="cert-name-in" type="text" placeholder="Certificate Name *" required class="cf-input sm:col-span-3" />
              <input id="cert-issuer-in" type="text" placeholder="Issuer *" required class="cf-input sm:col-span-2" />
              <input id="cert-year-in" type="text" placeholder="Year" value="2026" class="cf-input" />
              <button type="submit" class="sm:col-span-3 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition justify-self-start">+ Add Certification</button>
            </form>
          </section>

          <section class="cf-card p-6 space-y-4">
            <h2 class="font-display font-bold text-base text-slate-900 dark:text-white">Work &amp; Internship Experience (${(user.experience || []).length})</h2>
            <div class="space-y-2.5">
              ${(user.experience || [])
                .map(
                  (ex) => `
                <div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-2">
                  <div>
                    <p class="font-semibold text-xs sm:text-sm text-slate-900 dark:text-white">${escapeHtml(ex.title)} &bull; ${escapeHtml(ex.company)}</p>
                    <p class="text-[11px] text-indigo-600 dark:text-cyan-400">${escapeHtml(ex.duration)}</p>
                    <p class="text-xs text-slate-600 dark:text-slate-300 mt-1">${escapeHtml(ex.summary)}</p>
                  </div>
                  <button type="button" data-remove-exp="${escapeHtml(ex.id)}" class="text-slate-400 hover:text-rose-600 p-1">${icon('trash', 'w-4 h-4')}</button>
                </div>
              `
                )
                .join('')}
            </div>
            <form id="add-exp-form" class="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input id="exp-title-in" type="text" placeholder="Role Title *" required class="cf-input" />
                <input id="exp-company-in" type="text" placeholder="Company *" required class="cf-input" />
              </div>
              <input id="exp-dur-in" type="text" placeholder="Duration (e.g. Jun 2025 – Aug 2025) *" required class="cf-input" />
              <textarea id="exp-sum-in" rows="2" placeholder="Key deliverables *" required class="cf-input"></textarea>
              <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition">+ Add Experience</button>
            </form>
          </section>
        </div>
      </div>
    </div>
  `;

  const saveAndReload = (patch, msg) => {
    const updated = updateUser(user.id, patch);
    showToast(msg, 'success');
    if (typeof onProfileUpdated === 'function') onProfileUpdated(updated);
    renderProfileView(container, updated, onProfileUpdated);
  };

  container.querySelector('#profile-basic-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = container.querySelector('#prof-name').value.trim();
    const email = container.querySelector('#prof-email').value.trim();
    if (!name || !email) {
      showToast('Full name and email are required.', 'error');
      return;
    }
    logActivity({ actor: `${name} (Job Seeker)`, action: 'Updated personal and academic profile.', type: 'profile' });
    saveAndReload(
      {
        name,
        email,
        phone: container.querySelector('#prof-phone').value.trim(),
        headline: container.querySelector('#prof-headline').value.trim(),
        location: container.querySelector('#prof-location').value.trim(),
        education: container.querySelector('#prof-education').value.trim(),
        college: container.querySelector('#prof-college').value.trim(),
        graduationYear: container.querySelector('#prof-grad').value.trim(),
        experienceYears: container.querySelector('#prof-exp-years').value.trim(),
        githubUrl: container.querySelector('#prof-github').value.trim(),
        linkedinUrl: container.querySelector('#prof-linkedin').value.trim(),
        portfolioUrl: container.querySelector('#prof-portfolio').value.trim(),
      },
      'Profile saved to LocalStorage!'
    );
  });

  container.querySelector('#add-skill-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = container.querySelector('#new-skill-input');
    const skill = input.value.trim();
    if (!skill) return;
    const current = user.skills || [];
    if (current.some((s) => s.toLowerCase() === skill.toLowerCase())) {
      showToast('Skill already exists in your profile.', 'warning');
      return;
    }
    saveAndReload({ skills: [...current, skill] }, `Added skill "${skill}".`);
  });

  container.querySelectorAll('[data-remove-skill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-remove-skill');
      saveAndReload({ skills: (user.skills || []).filter((s) => s !== target) }, `Removed skill "${target}".`);
    });
  });

  container.querySelector('#add-project-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = container.querySelector('#proj-title-in').value.trim();
    const tech = container.querySelector('#proj-tech-in').value.trim();
    const description = container.querySelector('#proj-desc-in').value.trim();
    if (!title || !tech || !description) return;
    const next = [...(user.projects || []), { id: uid('proj'), title, tech, description, link: '' }];
    saveAndReload({ projects: next }, 'Project added!');
  });

  container.querySelectorAll('[data-remove-project]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-remove-project');
      saveAndReload({ projects: (user.projects || []).filter((p) => p.id !== id) }, 'Project removed.');
    });
  });

  container.querySelector('#add-cert-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = container.querySelector('#cert-name-in').value.trim();
    const issuer = container.querySelector('#cert-issuer-in').value.trim();
    const year = container.querySelector('#cert-year-in').value.trim() || '2026';
    if (!name || !issuer) return;
    const next = [...(user.certifications || []), { id: uid('cert'), name, issuer, year }];
    saveAndReload({ certifications: next }, 'Certification added!');
  });

  container.querySelectorAll('[data-remove-cert]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-remove-cert');
      saveAndReload({ certifications: (user.certifications || []).filter((c) => c.id !== id) }, 'Certification removed.');
    });
  });

  container.querySelector('#add-exp-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = container.querySelector('#exp-title-in').value.trim();
    const company = container.querySelector('#exp-company-in').value.trim();
    const duration = container.querySelector('#exp-dur-in').value.trim();
    const summary = container.querySelector('#exp-sum-in').value.trim();
    if (!title || !company || !duration || !summary) return;
    const next = [...(user.experience || []), { id: uid('exp'), title, company, duration, summary }];
    saveAndReload({ experience: next }, 'Experience added!');
  });

  container.querySelectorAll('[data-remove-exp]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-remove-exp');
      saveAndReload({ experience: (user.experience || []).filter((ex) => ex.id !== id) }, 'Experience removed.');
    });
  });
}
