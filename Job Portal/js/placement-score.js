// CareerForge — Placement Readiness Score & Skill Gap Analyzer

import { INTERVIEW_CATEGORIES, TARGET_ROLES } from './data.js';
import { calculateProfileCompletion } from './profile.js';
import {
  getPrefs,
  getQuizAttempts,
  getResumeHistory,
  updatePrefs,
  updateUser,
  logActivity,
} from './storage.js';
import {
  escapeHtml,
  icon,
  normalizeSkill,
  renderHorizontalBarChart,
  renderRadialGauge,
  showToast,
} from './utils.js';

export function calculatePlacementReadiness(user) {
  if (!user) {
    return { overall: 0, categories: [], gaps: [], recommendations: [] };
  }

  const profileScore = calculateProfileCompletion(user);

  const resumeScans = getResumeHistory(user.id);
  const latestScanScore = resumeScans.length ? Math.min(100, resumeScans[0].matchPercent + 20) : 0;
  const resumeBase = (user.projects?.length ? 30 : 0) + (user.githubUrl ? 20 : 0) + (user.linkedinUrl ? 15 : 0) + (resumeScans.length ? 35 : 0);
  const resumeScore = Math.min(100, Math.max(resumeBase, latestScanScore));

  const skillCount = (user.skills || []).length;
  const skillsScore = Math.min(100, Math.round((skillCount / 10) * 100));

  const projCount = (user.projects || []).length;
  const projectsScore = Math.min(100, Math.round((projCount / 3) * 100));

  const certCount = (user.certifications || []).length;
  const expCount = (user.experience || []).length;
  const credsScore = Math.min(100, certCount * 35 + expCount * 40);

  const quizAttempts = getQuizAttempts(user.id);
  const practicedCategories = new Set(quizAttempts.map((q) => q.categoryId));
  const avgQuizPct = quizAttempts.length
    ? quizAttempts.reduce((acc, q) => acc + q.percentage, 0) / quizAttempts.length
    : 0;
  const coveragePct = (practicedCategories.size / INTERVIEW_CATEGORIES.length) * 100;
  const interviewScore = quizAttempts.length
    ? Math.min(100, Math.round(coveragePct * 0.5 + avgQuizPct * 0.5))
    : 0;

  const overall = Math.round(
    profileScore * 0.2 +
      resumeScore * 0.15 +
      skillsScore * 0.2 +
      projectsScore * 0.15 +
      credsScore * 0.15 +
      interviewScore * 0.15
  );

  const categories = [
    { key: 'profile', label: 'Profile Completion', score: profileScore, weight: '20%', color: 'bg-indigo-600' },
    { key: 'skills', label: 'Technical Skills Breadth', score: skillsScore, weight: '20%', color: 'bg-blue-600' },
    { key: 'resume', label: 'Resume Readiness', score: resumeScore, weight: '15%', color: 'bg-cyan-500' },
    { key: 'projects', label: 'Projects Portfolio', score: projectsScore, weight: '15%', color: 'bg-violet-600' },
    { key: 'creds', label: 'Certifications & Experience', score: credsScore, weight: '15%', color: 'bg-emerald-500' },
    { key: 'interview', label: 'Interview Prep Progress', score: interviewScore, weight: '15%', color: 'bg-amber-500' },
  ];

  const gaps = [];
  const recommendations = [];

  if (profileScore < 90) {
    gaps.push('Incomplete profile links or academic fields');
    recommendations.push({
      text: 'Complete all profile fields including GitHub, LinkedIn, and Portfolio URLs.',
      actionLabel: 'Update Profile',
      route: 'profile',
    });
  }
  if (resumeScans.length === 0) {
    gaps.push('No resume keyword scan recorded yet');
    recommendations.push({
      text: 'Upload your resume in the Smart Resume Analyzer and test it against a target job description.',
      actionLabel: 'Analyze Resume',
      route: 'resume',
    });
  }
  if (projCount < 3) {
    gaps.push(`Only ${projCount} project(s) listed (3 recommended for campus placements)`);
    recommendations.push({
      text: 'Add a 3rd deployed project showcasing system design, APIs, or data pipelines.',
      actionLabel: 'Add Project',
      route: 'profile',
    });
  }
  if (practicedCategories.size < 4) {
    gaps.push(`Practiced ${practicedCategories.size} of ${INTERVIEW_CATEGORIES.length} interview categories`);
    recommendations.push({
      text: 'Complete quizzes in DSA, DBMS/SQL, OOP, and your primary programming language.',
      actionLabel: 'Start Practice',
      route: 'interview',
    });
  }
  if (skillCount < 10) {
    gaps.push(`${skillCount} technical skills listed (aim for 10+ role-aligned skills)`);
    recommendations.push({
      text: 'Use the Skill Gap Analyzer to identify high-priority skills for your target role.',
      actionLabel: 'Check Skill Gaps',
      route: 'skill-gap',
    });
  }

  return { overall, categories, gaps, recommendations };
}

export function renderPlacementReadinessView(container, user, onNavigate) {
  const data = calculatePlacementReadiness(user);
  const tier =
    data.overall >= 80
      ? { label: 'Interview Ready', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800' }
      : data.overall >= 55
      ? { label: 'Competitive Track', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800' }
      : { label: 'Building Foundation', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800' };

  container.innerHTML = `
    <div class="space-y-6 cf-animate-in">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Placement Readiness Score</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Live weighted evaluation across your portfolio, resume, skills, and interview prep.</p>
        </div>
        <button id="pr-open-skill-gap" type="button" class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition self-start sm:self-auto">
          Open Skill Gap Analyzer
        </button>
      </div>

      <!-- Hero Gauge + Category Breakdown -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-5 cf-card p-6 flex flex-col items-center justify-center text-center">
          ${renderRadialGauge({
            value: data.overall,
            size: 172,
            strokeWidth: 14,
            label: 'Readiness',
            sublabel: 'Weighted Score',
            color: data.overall >= 75 ? '#10b981' : '#4f46e5',
          })}
          <span class="mt-4 text-xs font-semibold px-3 py-1 rounded-full border ${tier.cls}">${tier.label}</span>
          <p class="mt-3 text-xs text-slate-500 dark:text-slate-400 max-w-xs">
            Recalculates automatically whenever you update your profile, scan a resume, or finish an interview quiz.
          </p>
        </div>

        <div class="lg:col-span-7 cf-card p-6">
          <h2 class="font-display font-bold text-base text-slate-900 dark:text-white mb-1">Category-Wise Readiness</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 mb-5">Weighted contribution to your overall score</p>
          ${renderHorizontalBarChart(
            data.categories.map((c) => ({
              label: `${c.label} (${c.weight})`,
              value: c.score,
              displayValue: `${c.score}%`,
              color: c.color,
            }))
          )}
        </div>
      </div>

      <!-- Skill Gaps & Action Plan -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section class="cf-card p-6 space-y-3">
          <h2 class="font-display font-bold text-base text-slate-900 dark:text-white">Detected Readiness Gaps</h2>
          ${
            data.gaps.length
              ? `<ul class="space-y-2.5">
                  ${data.gaps
                    .map(
                      (g) => `
                    <li class="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                      <span class="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5">${icon('alertTriangle', 'w-4 h-4')}</span>
                      <span>${escapeHtml(g)}</span>
                    </li>
                  `
                    )
                    .join('')}
                </ul>`
              : `<div class="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-700 dark:text-emerald-300">
                  Zero critical readiness gaps detected! Keep practicing mock quizzes to stay sharp.
                </div>`
          }
        </section>

        <section class="cf-card p-6 space-y-3">
          <h2 class="font-display font-bold text-base text-slate-900 dark:text-white">Recommended Next Actions</h2>
          ${
            data.recommendations.length
              ? `<div class="space-y-2.5">
                  ${data.recommendations
                    .map(
                      (rec) => `
                    <div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p class="text-xs sm:text-sm text-slate-700 dark:text-slate-200">${escapeHtml(rec.text)}</p>
                      <button type="button" data-pr-route="${escapeHtml(rec.route)}" class="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition shrink-0 self-start sm:self-auto">
                        ${escapeHtml(rec.actionLabel)}
                      </button>
                    </div>
                  `
                    )
                    .join('')}
                </div>`
              : '<p class="text-xs text-slate-500">All milestones completed!</p>'
          }
        </section>
      </div>
    </div>
  `;

  container.querySelector('#pr-open-skill-gap')?.addEventListener('click', () => onNavigate('skill-gap'));
  container.querySelectorAll('[data-pr-route]').forEach((btn) => {
    btn.addEventListener('click', () => onNavigate(btn.getAttribute('data-pr-route')));
  });
}

// ==================== SKILL GAP ANALYZER ====================

export function renderSkillGapView(container, user, onUserUpdated) {
  const prefs = getPrefs();
  const selectedRole = TARGET_ROLES.find((r) => r.id === prefs.targetRoleId) || TARGET_ROLES[0];
  const userSkillsSet = new Set((user.skills || []).map(normalizeSkill));

  const existingRequired = selectedRole.requiredSkills.filter((s) => userSkillsSet.has(normalizeSkill(s)));
  const missingRequired = selectedRole.requiredSkills.filter((s) => !userSkillsSet.has(normalizeSkill(s)));
  const existingPreferred = selectedRole.preferredSkills.filter((s) => userSkillsSet.has(normalizeSkill(s)));
  const missingPreferred = selectedRole.preferredSkills.filter((s) => !userSkillsSet.has(normalizeSkill(s)));

  const coreCoverage = selectedRole.requiredSkills.length
    ? Math.round((existingRequired.length / selectedRole.requiredSkills.length) * 100)
    : 0;
  const totalSkills = selectedRole.requiredSkills.length + selectedRole.preferredSkills.length;
  const totalMatched = existingRequired.length + existingPreferred.length;
  const overallCoverage = totalSkills ? Math.round((totalMatched / totalSkills) * 100) : 0;

  container.innerHTML = `
    <div class="space-y-6 cf-animate-in">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Skill Gap Analyzer</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Benchmark your current skills against industry target roles and prioritize what to learn next.</p>
        </div>
        <div class="w-full md:w-72">
          <label for="sg-role-select" class="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Target Role</label>
          <select id="sg-role-select" class="cf-input font-semibold">
            ${TARGET_ROLES.map(
              (r) => `<option value="${escapeHtml(r.id)}" ${r.id === selectedRole.id ? 'selected' : ''}>${escapeHtml(r.title)}</option>`
            ).join('')}
          </select>
        </div>
      </div>

      <!-- Role Summary + Gauges -->
      <div class="cf-card p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div class="lg:col-span-7 space-y-3">
          <span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">Target Benchmark</span>
          <h2 class="font-display text-xl font-bold text-slate-900 dark:text-white">${escapeHtml(selectedRole.title)}</h2>
          <p class="text-sm text-slate-600 dark:text-slate-400">${escapeHtml(selectedRole.description)}</p>
          <div class="pt-2 space-y-2">
            <div class="flex justify-between text-xs">
              <span class="font-medium text-slate-600 dark:text-slate-300">Core Required Skills Progress</span>
              <span class="font-mono font-bold text-slate-900 dark:text-white">${existingRequired.length} / ${selectedRole.requiredSkills.length} (${coreCoverage}%)</span>
            </div>
            <div class="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div class="h-full rounded-full bg-gradient-to-r from-indigo-600 to-cyan-500 transition-all duration-500" style="width:${coreCoverage}%"></div>
            </div>
          </div>
        </div>
        <div class="lg:col-span-5 flex items-center justify-around gap-4">
          ${renderRadialGauge({ value: coreCoverage, size: 126, label: 'Core Match', color: '#4f46e5' })}
          ${renderRadialGauge({ value: overallCoverage, size: 126, label: 'Total Role Fit', color: '#06b6d4' })}
        </div>
      </div>

      <!-- Existing vs Missing Skills -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section class="cf-card p-6 space-y-4">
          <h3 class="font-display font-bold text-base text-emerald-700 dark:text-emerald-400">Your Existing Role Skills (${totalMatched})</h3>
          <div>
            <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Core Requirements Met</p>
            <div class="flex flex-wrap gap-2">
              ${
                existingRequired.length
                  ? existingRequired
                      .map((s) => `<span class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">✓ ${escapeHtml(s)}</span>`)
                      .join('')
                  : '<p class="text-xs text-slate-400">No core skills matched yet.</p>'
              }
            </div>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Preferred Bonus Skills Met</p>
            <div class="flex flex-wrap gap-2">
              ${
                existingPreferred.length
                  ? existingPreferred
                      .map((s) => `<span class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800">✓ ${escapeHtml(s)}</span>`)
                      .join('')
                  : '<p class="text-xs text-slate-400">None of the bonus skills added yet.</p>'
              }
            </div>
          </div>
        </section>

        <section class="cf-card p-6 space-y-4">
          <h3 class="font-display font-bold text-base text-slate-900 dark:text-white">Recommended Learning Priorities</h3>
          <div>
            <p class="text-xs font-semibold text-rose-600 dark:text-rose-400 mb-2">Priority 1 — Missing Core Skills (${missingRequired.length})</p>
            <div class="space-y-2">
              ${
                missingRequired.length
                  ? missingRequired
                      .map(
                        (s) => `
                      <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/60">
                        <span class="text-xs font-semibold text-slate-800 dark:text-slate-200">${escapeHtml(s)}</span>
                        <button type="button" data-learn-skill="${escapeHtml(s)}" class="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-cyan-400 hover:border-indigo-500 transition">
                          + Add to My Skills
                        </button>
                      </div>
                    `
                      )
                      .join('')
                  : '<p class="text-xs text-emerald-600 dark:text-emerald-400">You cover 100% of core required skills for this role!</p>'
              }
            </div>
          </div>

          <div>
            <p class="text-xs font-semibold text-amber-600 dark:text-amber-400 mb-2">Priority 2 — Preferred Differentiators (${missingPreferred.length})</p>
            <div class="flex flex-wrap gap-2">
              ${
                missingPreferred.length
                  ? missingPreferred
                      .map(
                        (s) => `
                      <button type="button" data-learn-skill="${escapeHtml(s)}" title="Click to add to profile skills" class="px-3 py-1.5 rounded-xl text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800 hover:border-indigo-500 transition">
                        + ${escapeHtml(s)}
                      </button>
                    `
                      )
                      .join('')
                  : '<p class="text-xs text-emerald-600 dark:text-emerald-400">All preferred skills covered!</p>'
              }
            </div>
          </div>
        </section>
      </div>
    </div>
  `;

  container.querySelector('#sg-role-select')?.addEventListener('change', (e) => {
    updatePrefs({ targetRoleId: e.target.value });
    renderSkillGapView(container, user, onUserUpdated);
  });

  container.querySelectorAll('[data-learn-skill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const skill = btn.getAttribute('data-learn-skill');
      const nextSkills = [...(user.skills || []), skill];
      const updated = updateUser(user.id, { skills: nextSkills });
      logActivity({
        actor: `${user.name} (Job Seeker)`,
        action: `Added "${skill}" to profile via Skill Gap Analyzer.`,
        type: 'profile',
      });
      showToast(`Added "${skill}" to your profile skills!`, 'success');
      if (typeof onUserUpdated === 'function') onUserUpdated(updated);
      renderSkillGapView(container, updated, onUserUpdated);
    });
  });
}
