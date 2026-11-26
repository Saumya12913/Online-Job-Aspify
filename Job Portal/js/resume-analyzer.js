// CareerForge — Smart Resume Analyzer (Rule-Based Keyword Matcher)

import { SAMPLE_RESUME_TEXT } from './data.js';
import { getJobs, getResumeHistory, saveResumeAnalysis, logActivity } from './storage.js';
import {
  escapeHtml,
  icon,
  renderHorizontalBarChart,
  renderRadialGauge,
  showToast,
  timeAgo,
} from './utils.js';

const TECH_KEYWORD_LEXICON = [
  'javascript', 'typescript', 'html5', 'html', 'css3', 'css', 'tailwind', 'tailwind css',
  'react', 'node.js', 'nodejs', 'express', 'python', 'java', 'c++', 'sql', 'postgresql',
  'mysql', 'mongodb', 'redis', 'docker', 'kubernetes', 'aws', 'git', 'github', 'ci/cd',
  'rest apis', 'rest', 'api', 'graphql', 'spring boot', 'fastapi', 'machine learning',
  'pytorch', 'tensorflow', 'scikit-learn', 'pandas', 'nlp', 'data structures', 'algorithms',
  'dbms', 'oop', 'operating systems', 'computer networks', 'cybersecurity', 'owasp',
  'linux', 'terraform', 'microservices', 'accessibility', 'figma', 'testing', 'unit testing',
  'agile', 'scrum', 'system design', 'multithreading', 'vector search', 'siem', 'tcp/ip',
  'web performance', 'data visualization', 'statistics',
];

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'will', 'you', 'your',
  'our', 'have', 'has', 'was', 'were', 'been', 'being', 'into', 'across', 'about',
  'role', 'team', 'work', 'working', 'experience', 'years', 'year', 'strong', 'skills',
  'required', 'preferred', 'build', 'building', 'using', 'able', 'good', 'great',
  'must', 'should', 'join', 'product', 'engineering', 'developer', 'engineer', 'software',
  'plus', 'etc', 'such', 'high', 'clean', 'scalable', 'modern', 'solutions', 'systems',
]);

let analyzerState = {
  resumeText: '',
  resumeFileName: '',
  jdText: '',
  selectedJobId: '',
  lastResult: null,
};

async function loadPdfJsIfNeeded() {
  if (window.pdfjsLib) return window.pdfjsLib;
  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    script.async = true;
    script.onload = () => {
      if (window.pdfjsLib) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc =
          'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        resolve(window.pdfjsLib);
      } else {
        reject(new Error('PDF.js failed to initialize'));
      }
    };
    script.onerror = () => reject(new Error('Could not load PDF.js from CDN'));
    document.head.appendChild(script);
  });
  return window.pdfjsLib;
}

function fallbackExtractPdfText(arrayBuffer) {
  // Lightweight fallback: extracts readable ASCII parenthesized PDF text literals if PDF.js CDN is unreachable
  const bytes = new Uint8Array(arrayBuffer);
  const decoded = new TextDecoder('latin1').format(bytes);
  const matches = decoded.match(/\(([^()\\]{3,120})\)/g) || [];
  const cleaned = matches
    .map((m) => m.slice(1, -1).replace(/[^\x20-\x7E]/g, ' ').trim())
    .filter((s) => /[a-zA-Z]{2,}/.test(s));
  return cleaned.join(' ');
}

async function extractTextFromFile(file) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.txt') || name.endsWith('.md') || file.type === 'text/plain') {
    return await file.text();
  }
  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    const buffer = await file.arrayBuffer();
    try {
      const pdfjs = await loadPdfJsIfNeeded();
      const doc = await pdfjs.getDocument({ data: buffer }).promise;
      let fullText = '';
      for (let i = 1; i <= doc.numPages; i += 1) {
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        fullText += content.items.map((item) => item.str).join(' ') + '\n';
      }
      return fullText.trim();
    } catch {
      return fallbackExtractPdfText(buffer);
    }
  }
  throw new Error('Unsupported file format. Please upload a .pdf or .txt file.');
}

function extractKeywordsFromJD(jdText) {
  const lower = jdText.toLowerCase();
  const found = new Map();

  // 1. Match known technical terms & multi-word skills first
  TECH_KEYWORD_LEXICON.forEach((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
    if (regex.test(lower)) {
      found.set(term, term);
    }
  });

  // 2. Supplement with significant domain words if lexicon found fewer than 8
  if (found.size < 8) {
    const tokens = lower.match(/[a-z][a-z0-9+#.-]{2,}/g) || [];
    const freq = new Map();
    tokens.forEach((tok) => {
      if (!STOPWORDS.has(tok) && tok.length >= 3) {
        freq.set(tok, (freq.get(tok) || 0) + 1);
      }
    });
    const sortedExtra = [...freq.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([w]) => w)
      .filter((w) => !found.has(w))
      .slice(0, Math.max(0, 12 - found.size));
    sortedExtra.forEach((w) => found.set(w, w));
  }

  return [...found.values()];
}

export function analyzeResumeAgainstJD(resumeText, jdText) {
  const resumeLower = resumeText.toLowerCase();
  const jdKeywords = extractKeywordsFromJD(jdText);

  const matched = [];
  const missing = [];

  jdKeywords.forEach((kw) => {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
    if (regex.test(resumeLower)) {
      matched.push(kw);
    } else {
      missing.push(kw);
    }
  });

  const keywordScore = jdKeywords.length ? Math.round((matched.length / jdKeywords.length) * 100) : 0;

  // Transparent structural checks
  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(resumeText);
  const hasProjects = /\b(projects?|built|engineered|developed)\b/i.test(resumeText);
  const hasMetrics = /\b\d+%|\b\d+\+|\b\d+x\b/i.test(resumeText);
  const hasEducation = /\b(b\.tech|b\.e\.|m\.tech|bachelor|master|university|college|cgpa|gpa|education)\b/i.test(resumeText);
  const wordCount = (resumeText.trim().match(/\S+/g) || []).length;

  const suggestions = [];
  if (missing.length) {
    suggestions.push(
      `Add evidence of missing JD keywords where truthful: ${missing.slice(0, 6).join(', ')}.`
    );
  }
  if (!hasMetrics) {
    suggestions.push('Quantify project and internship impact with concrete metrics (e.g., "reduced latency by 25%" or "served 400+ users").');
  }
  if (!hasProjects) {
    suggestions.push('Include a dedicated Projects section detailing tech stack, architecture decisions, and outcomes.');
  }
  if (!hasEducation) {
    suggestions.push('Explicitly list your degree, institution, and expected graduation year.');
  }
  if (!hasEmail) {
    suggestions.push('Ensure your contact email and professional links (GitHub/LinkedIn) are clearly readable as plain text.');
  }
  if (wordCount < 120) {
    suggestions.push('Your extracted resume text is quite short—expand bullet points describing responsibilities and tools used.');
  }
  if (!suggestions.length) {
    suggestions.push('Strong keyword alignment and resume structure! Tailor your top summary line directly to the target role title.');
  }

  return {
    matchPercent: keywordScore,
    totalKeywords: jdKeywords.length,
    matched,
    missing,
    wordCount,
    checks: { hasEmail, hasProjects, hasMetrics, hasEducation },
    suggestions,
  };
}

export function renderResumeAnalyzerView(container, user, onScoreChange) {
  const jobs = getJobs().filter((j) => j.status === 'Active');
  const history = getResumeHistory(user.id);
  const res = analyzerState.lastResult;

  container.innerHTML = `
    <div class="space-y-6 cf-animate-in">
      <div>
        <h1 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Smart Resume Analyzer</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Upload a PDF or TXT resume and compare it against any job description.</p>
      </div>

      <!-- Explicit Rule-Based Transparency Banner -->
      <div class="rounded-2xl border border-indigo-200 dark:border-indigo-900/70 bg-indigo-50/70 dark:bg-indigo-950/40 p-4 flex items-start gap-3">
        <div class="w-8 h-8 rounded-lg bg-indigo-600/10 text-indigo-600 dark:text-cyan-400 flex items-center justify-center shrink-0 mt-0.5">
          ${icon('info', 'w-4 h-4')}
        </div>
        <div class="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
          <strong class="font-semibold text-slate-900 dark:text-white">Transparent Rule-Based Keyword Matching:</strong>
          This analyzer runs 100% client-side using deterministic keyword extraction, technical lexicon matching, and structural heuristics—<em>not</em> a generative AI or commercial ATS black box.
        </div>
      </div>

      <!-- Input Workspace -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Resume Column -->
        <section class="cf-card p-5 sm:p-6 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="font-display font-bold text-base text-slate-900 dark:text-white">1. Your Resume</h2>
              <p class="text-xs text-slate-500 dark:text-slate-400">Upload PDF / TXT or paste resume text</p>
            </div>
            <button id="res-load-sample" type="button" class="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-cyan-400 hover:bg-indigo-50 dark:hover:bg-slate-700 transition">
              Load Sample Resume
            </button>
          </div>

          <label for="res-file-input" class="flex flex-col items-center justify-center p-5 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-cyan-400 bg-slate-50/70 dark:bg-slate-800/30 cursor-pointer transition text-center">
            <span class="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-cyan-400 flex items-center justify-center mb-2">
              ${icon('upload', 'w-5 h-5')}
            </span>
            <span class="text-xs font-semibold text-slate-800 dark:text-slate-200">
              ${analyzerState.resumeFileName ? `Loaded: ${escapeHtml(analyzerState.resumeFileName)}` : 'Click to upload .PDF or .TXT resume'}
            </span>
            <span class="text-[11px] text-slate-400 mt-0.5">Processed locally in your browser</span>
            <input id="res-file-input" type="file" accept=".pdf,.txt,.md,application/pdf,text/plain" class="hidden" />
          </label>

          <div>
            <label for="res-text-area" class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Extracted / Pasted Resume Text</label>
            <textarea id="res-text-area" rows="9" class="cf-input font-mono text-xs leading-relaxed" placeholder="Paste your resume content here or upload a file above...">${escapeHtml(analyzerState.resumeText)}</textarea>
          </div>
        </section>

        <!-- Target JD Column -->
        <section class="cf-card p-5 sm:p-6 space-y-4 flex flex-col justify-between">
          <div class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 class="font-display font-bold text-base text-slate-900 dark:text-white">2. Target Job Description</h2>
                <p class="text-xs text-slate-500 dark:text-slate-400">Pick an active job or paste any JD</p>
              </div>
            </div>

            <div>
              <label for="res-job-select" class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Quick-Fill From CareerForge Job</label>
              <select id="res-job-select" class="cf-input">
                <option value="">— Select a job to auto-fill description —</option>
                ${jobs
                  .map(
                    (j) => `<option value="${escapeHtml(j.id)}" ${analyzerState.selectedJobId === j.id ? 'selected' : ''}>${escapeHtml(j.title)} — ${escapeHtml(j.company)}</option>`
                  )
                  .join('')}
              </select>
            </div>

            <div>
              <label for="res-jd-area" class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Job Description Text</label>
              <textarea id="res-jd-area" rows="10" class="cf-input text-xs leading-relaxed" placeholder="Paste the target job description, required skills, and responsibilities...">${escapeHtml(analyzerState.jdText)}</textarea>
            </div>
          </div>

          <button id="res-run-btn" type="button" class="w-full py-3 px-5 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-indigo-600 to-blue-600 hover:opacity-95 transition shadow-sm flex items-center justify-center gap-2">
            ${icon('sparkles', 'w-4 h-4')}
            <span>Run Keyword Match Analysis</span>
          </button>
        </section>
      </div>

      <!-- Analysis Output -->
      ${
        res
          ? `
        <section class="cf-card p-6 space-y-6 cf-animate-in">
          <div class="flex flex-col lg:flex-row lg:items-center gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
            <div class="flex items-center gap-6">
              ${renderRadialGauge({
                value: res.matchPercent,
                size: 136,
                label: 'Keyword Match',
                color: res.matchPercent >= 70 ? '#10b981' : res.matchPercent >= 45 ? '#4f46e5' : '#f59e0b',
              })}
              <div>
                <h2 class="font-display font-bold text-xl text-slate-900 dark:text-white">Match Breakdown</h2>
                <p class="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Matched <strong>${res.matched.length}</strong> of <strong>${res.totalKeywords}</strong> extracted JD keywords (${res.wordCount} resume words scanned).
                </p>
                <div class="mt-3 flex flex-wrap gap-2 text-xs">
                  ${[
                    ['Email Detected', res.checks.hasEmail],
                    ['Education Section', res.checks.hasEducation],
                    ['Projects / Action Verbs', res.checks.hasProjects],
                    ['Quantified Metrics', res.checks.hasMetrics],
                  ]
                    .map(
                      ([lbl, ok]) => `
                    <span class="px-2.5 py-1 rounded-lg border font-medium ${
                      ok
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300'
                        : 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300'
                    }">${ok ? '✓' : '!'} ${lbl}</span>
                  `
                    )
                    .join('')}
                </div>
              </div>
            </div>
            <div class="flex-1 lg:border-l lg:border-slate-200 lg:dark:border-slate-800 lg:pl-6">
              ${renderHorizontalBarChart([
                { label: 'Matched Keywords', value: res.matched.length, color: 'bg-emerald-500' },
                { label: 'Missing Keywords', value: res.missing.length, color: 'bg-rose-500' },
                { label: 'Total JD Keywords', value: res.totalKeywords, color: 'bg-indigo-600' },
              ])}
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 class="font-display font-bold text-sm text-emerald-700 dark:text-emerald-400 mb-2.5">Matched Skills &amp; Keywords (${res.matched.length})</h3>
              <div class="flex flex-wrap gap-1.5">
                ${
                  res.matched.length
                    ? res.matched
                        .map(
                          (kw) => `<span class="text-xs font-medium px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">✓ ${escapeHtml(kw)}</span>`
                        )
                        .join('')
                    : '<p class="text-xs text-slate-400">No direct keyword matches found.</p>'
                }
              </div>
            </div>

            <div>
              <h3 class="font-display font-bold text-sm text-rose-700 dark:text-rose-400 mb-2.5">Missing JD Keywords (${res.missing.length})</h3>
              <div class="flex flex-wrap gap-1.5">
                ${
                  res.missing.length
                    ? res.missing
                        .map(
                          (kw) => `<span class="text-xs font-medium px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800">+ ${escapeHtml(kw)}</span>`
                        )
                        .join('')
                    : '<p class="text-xs text-emerald-600">All extracted JD keywords are present!</p>'
                }
              </div>
            </div>
          </div>

          <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
            <h3 class="font-display font-bold text-sm text-slate-900 dark:text-white mb-2">Actionable Improvement Suggestions</h3>
            <ul class="space-y-1.5 list-disc pl-5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              ${res.suggestions.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
            </ul>
          </div>
        </section>
      `
          : ''
      }

      <!-- Recent History -->
      ${
        history.length
          ? `
        <section class="cf-card p-5 sm:p-6">
          <h2 class="font-display font-bold text-base text-slate-900 dark:text-white mb-3">Recent Resume Scans</h2>
          <div class="divide-y divide-slate-100 dark:divide-slate-800">
            ${history
              .slice(0, 5)
              .map(
                (h) => `
              <div class="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div class="min-w-0">
                  <p class="font-semibold text-slate-900 dark:text-white truncate">${escapeHtml(h.targetLabel || 'Custom Job Description')}</p>
                  <p class="text-slate-500 dark:text-slate-400">${escapeHtml(h.fileName || 'Pasted Resume')} &bull; ${escapeHtml(timeAgo(h.analyzedAt))}</p>
                </div>
                <span class="font-mono font-bold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-cyan-400 shrink-0">${h.matchPercent}% match</span>
              </div>
            `
              )
              .join('')}
          </div>
        </section>
      `
          : ''
      }
    </div>
  `;

  container.querySelector('#res-load-sample')?.addEventListener('click', () => {
    analyzerState.resumeText = SAMPLE_RESUME_TEXT;
    analyzerState.resumeFileName = 'Aarav_Sharma_Sample_Resume.txt';
    showToast('Sample resume loaded.', 'info');
    renderResumeAnalyzerView(container, user, onScoreChange);
  });

  container.querySelector('#res-file-input')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      showToast(`Extracting text from ${file.name}...`, 'info');
      const text = await extractTextFromFile(file);
      if (!text || text.trim().length < 20) {
        showToast('Could not extract readable text (scanned image PDFs cannot be read client-side). Paste text manually.', 'warning');
        return;
      }
      analyzerState.resumeText = text.trim();
      analyzerState.resumeFileName = file.name;
      showToast(`Extracted ${text.split(/\s+/).length} words from ${file.name}.`, 'success');
      renderResumeAnalyzerView(container, user, onScoreChange);
    } catch (err) {
      showToast(err.message || 'Failed to read resume file.', 'error');
    }
  });

  container.querySelector('#res-job-select')?.addEventListener('change', (e) => {
    const id = e.target.value;
    analyzerState.selectedJobId = id;
    const job = jobs.find((j) => j.id === id);
    if (job) {
      analyzerState.jdText = `${job.title} at ${job.company}\nRequired Skills: ${(job.skills || []).join(', ')}\n\n${job.description}\n\nResponsibilities:\n${(job.responsibilities || []).join('\n')}`;
      renderResumeAnalyzerView(container, user, onScoreChange);
    }
  });

  container.querySelector('#res-text-area')?.addEventListener('input', (e) => {
    analyzerState.resumeText = e.target.value;
  });

  container.querySelector('#res-jd-area')?.addEventListener('input', (e) => {
    analyzerState.jdText = e.target.value;
  });

  container.querySelector('#res-run-btn')?.addEventListener('click', () => {
    const resumeText = container.querySelector('#res-text-area').value.trim();
    const jdText = container.querySelector('#res-jd-area').value.trim();
    analyzerState.resumeText = resumeText;
    analyzerState.jdText = jdText;

    if (!resumeText || resumeText.length < 30) {
      showToast('Please upload a resume or paste resume text first.', 'error');
      return;
    }
    if (!jdText || jdText.length < 20) {
      showToast('Please paste a target job description or select a job.', 'error');
      return;
    }

    const result = analyzeResumeAgainstJD(resumeText, jdText);
    analyzerState.lastResult = result;

    const jobObj = jobs.find((j) => j.id === analyzerState.selectedJobId);
    saveResumeAnalysis({
      userId: user.id,
      fileName: analyzerState.resumeFileName || 'Pasted Resume',
      targetLabel: jobObj ? `${jobObj.title} (${jobObj.company})` : 'Custom JD',
      matchPercent: result.matchPercent,
      matchedCount: result.matched.length,
      totalKeywords: result.totalKeywords,
    });
    logActivity({
      actor: `${user.name} (Job Seeker)`,
      action: `Ran Smart Resume Analyzer (${result.matchPercent}% keyword match).`,
      type: 'resume',
    });
    showToast(`Analysis complete: ${result.matchPercent}% keyword match!`, 'success');
    if (typeof onScoreChange === 'function') onScoreChange();
    renderResumeAnalyzerView(container, user, onScoreChange);
  });
}
