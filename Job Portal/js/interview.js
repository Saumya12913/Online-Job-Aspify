// CareerForge — Interactive Interview Preparation Hub (9 Categories)

import { INTERVIEW_CATEGORIES } from './data.js';
import { getQuizAttempts, saveQuizAttempt, logActivity } from './storage.js';
import { escapeHtml, icon, showToast, timeAgo } from './utils.js';

let activeQuiz = null;
// activeQuiz = { category, currentIndex, answers: { [qIndex]: selectedIdx }, submitted: false, reviewMode: false }

export function renderInterviewHubView(container, user, onQuizComplete) {
  if (activeQuiz) {
    renderQuizSession(container, user, onQuizComplete);
    return;
  }

  const attempts = getQuizAttempts(user.id);
  const practicedSet = new Set(attempts.map((a) => a.categoryId));
  const avgScore = attempts.length
    ? Math.round(attempts.reduce((sum, a) => sum + a.percentage, 0) / attempts.length)
    : 0;

  container.innerHTML = `
    <div class="space-y-6 cf-animate-in">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Interview Preparation Hub</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Practice technical &amp; HR interview MCQs with instant answer validation and detailed explanations.</p>
        </div>
      </div>

      <!-- Summary Strip -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="cf-card p-4 flex items-center justify-between">
          <div>
            <p class="text-xs text-slate-500 dark:text-slate-400">Topics Covered</p>
            <p class="font-display text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">${practicedSet.size} / ${INTERVIEW_CATEGORIES.length}</p>
          </div>
          <span class="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-cyan-400 flex items-center justify-center">${icon('graduationCap', 'w-5 h-5')}</span>
        </div>
        <div class="cf-card p-4 flex items-center justify-between">
          <div>
            <p class="text-xs text-slate-500 dark:text-slate-400">Completed Attempts</p>
            <p class="font-display text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">${attempts.length}</p>
          </div>
          <span class="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">${icon('activity', 'w-5 h-5')}</span>
        </div>
        <div class="cf-card p-4 flex items-center justify-between">
          <div>
            <p class="text-xs text-slate-500 dark:text-slate-400">Average Accuracy</p>
            <p class="font-display text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">${avgScore}%</p>
          </div>
          <span class="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">${icon('award', 'w-5 h-5')}</span>
        </div>
      </div>

      <!-- 9 Category Cards -->
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        ${INTERVIEW_CATEGORIES.map((cat) => {
          const catAttempts = attempts.filter((a) => a.categoryId === cat.id);
          const best = catAttempts.length ? Math.max(...catAttempts.map((a) => a.percentage)) : null;
          return `
            <article class="cf-card cf-card-interactive p-5 flex flex-col justify-between relative overflow-hidden">
              <div class="absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${cat.color}"></div>
              <div>
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">${cat.questions.length} Questions</span>
                  ${
                    best !== null
                      ? `<span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">Best: ${best}%</span>`
                      : '<span class="text-[11px] text-slate-400">Not attempted</span>'
                  }
                </div>
                <h2 class="font-display font-bold text-lg text-slate-900 dark:text-white">${escapeHtml(cat.name)}</h2>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">${escapeHtml(cat.tagline)}</p>
              </div>
              <div class="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span class="text-[11px] text-slate-400">${catAttempts.length} attempt(s)</span>
                <button type="button" data-start-quiz="${escapeHtml(cat.id)}" class="px-4 py-2 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-600 dark:hover:bg-indigo-500 transition">
                  Start Quiz
                </button>
              </div>
            </article>
          `;
        }).join('')}
      </div>

      <!-- Previous Attempts Table -->
      <section class="cf-card p-6">
        <h2 class="font-display font-bold text-base text-slate-900 dark:text-white mb-4">Previous Quiz Attempts</h2>
        ${
          attempts.length
            ? `
          <div class="cf-table-wrap">
            <table class="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr class="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs">
                  <th class="py-2.5 pr-4 font-semibold">Category</th>
                  <th class="py-2.5 pr-4 font-semibold">Score</th>
                  <th class="py-2.5 pr-4 font-semibold">Accuracy</th>
                  <th class="py-2.5 font-semibold">Completed</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800/80">
                ${attempts
                  .slice(0, 10)
                  .map(
                    (a) => `
                  <tr>
                    <td class="py-3 pr-4 font-semibold text-slate-900 dark:text-white">${escapeHtml(a.categoryName)}</td>
                    <td class="py-3 pr-4 font-mono text-slate-600 dark:text-slate-300">${a.correctCount} / ${a.totalCount}</td>
                    <td class="py-3 pr-4">
                      <span class="font-mono font-bold px-2 py-0.5 rounded-lg text-xs ${
                        a.percentage >= 80
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : a.percentage >= 50
                          ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                          : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                      }">${a.percentage}%</span>
                    </td>
                    <td class="py-3 text-slate-500 dark:text-slate-400">${escapeHtml(timeAgo(a.completedAt))}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `
            : '<p class="text-sm text-slate-500 dark:text-slate-400">No quizzes completed yet. Choose any category above to start practicing!</p>'
        }
      </section>
    </div>
  `;

  container.querySelectorAll('[data-start-quiz]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const catId = btn.getAttribute('data-start-quiz');
      const category = INTERVIEW_CATEGORIES.find((c) => c.id === catId);
      if (!category) return;
      activeQuiz = {
        category,
        currentIndex: 0,
        answers: {},
        checked: {},
        completed: false,
      };
      renderInterviewHubView(container, user, onQuizComplete);
    });
  });
}

function renderQuizSession(container, user, onQuizComplete) {
  const { category, currentIndex, answers, checked, completed } = activeQuiz;
  const total = category.questions.length;

  if (completed) {
    let correctCount = 0;
    category.questions.forEach((q, idx) => {
      if (answers[idx] === q.correctIndex) correctCount += 1;
    });
    const pct = Math.round((correctCount / total) * 100);

    container.innerHTML = `
      <div class="max-w-3xl mx-auto space-y-6 cf-animate-in">
        <div class="cf-card p-6 sm:p-8 text-center">
          <span class="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">${escapeHtml(category.name)} Assessment Complete</span>
          <h1 class="font-display text-3xl font-extrabold text-slate-900 dark:text-white mt-3">You scored ${correctCount} / ${total} (${pct}%)</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Your attempt has been saved and reflected in your Placement Readiness Score.</p>

          <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button id="quiz-back-hub" type="button" class="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition">Back to All Categories</button>
            <button id="quiz-retake" type="button" class="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition">Retake Quiz</button>
          </div>
        </div>

        <!-- Detailed Summary -->
        <div class="space-y-4">
          <h2 class="font-display font-bold text-base text-slate-900 dark:text-white">Question-by-Question Review</h2>
          ${category.questions
            .map((q, idx) => {
              const userPick = answers[idx];
              const isCorrect = userPick === q.correctIndex;
              return `
                <article class="cf-card p-5 border-l-4 ${isCorrect ? 'border-l-emerald-500' : 'border-l-rose-500'} space-y-2.5">
                  <div class="flex items-start justify-between gap-3">
                    <h3 class="font-semibold text-sm text-slate-900 dark:text-white">Q${idx + 1}. ${escapeHtml(q.question)}</h3>
                    <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                      isCorrect
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                    }">${isCorrect ? 'Correct' : 'Incorrect'}</span>
                  </div>
                  <p class="text-xs text-slate-600 dark:text-slate-300">
                    <strong>Your Answer:</strong> ${userPick !== undefined ? escapeHtml(q.options[userPick]) : 'Not answered'}
                  </p>
                  ${
                    !isCorrect
                      ? `<p class="text-xs text-emerald-700 dark:text-emerald-400"><strong>Correct Answer:</strong> ${escapeHtml(q.options[q.correctIndex])}</p>`
                      : ''
                  }
                  <p class="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
                    <strong>Explanation:</strong> ${escapeHtml(q.explanation)}
                  </p>
                </article>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    container.querySelector('#quiz-back-hub')?.addEventListener('click', () => {
      activeQuiz = null;
      renderInterviewHubView(container, user, onQuizComplete);
    });
    container.querySelector('#quiz-retake')?.addEventListener('click', () => {
      activeQuiz = { category, currentIndex: 0, answers: {}, checked: {}, completed: false };
      renderInterviewHubView(container, user, onQuizComplete);
    });
    return;
  }

  const q = category.questions[currentIndex];
  const selectedIdx = answers[currentIndex];
  const isChecked = Boolean(checked[currentIndex]);
  const progressPct = Math.round(((currentIndex + 1) / total) * 100);

  container.innerHTML = `
    <div class="max-w-3xl mx-auto space-y-6 cf-animate-in">
      <div class="flex items-center justify-between gap-4">
        <button id="quiz-exit-btn" type="button" class="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white flex items-center gap-1.5">
          ${icon('chevronLeft', 'w-4 h-4')} Exit Quiz
        </button>
        <span class="text-xs font-semibold text-indigo-600 dark:text-cyan-400">${escapeHtml(category.name)}</span>
      </div>

      <div class="cf-card p-6 sm:p-8 space-y-6">
        <div>
          <div class="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>Question ${currentIndex + 1} of ${total}</span>
            <span class="font-mono font-semibold">${progressPct}%</span>
          </div>
          <div class="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div class="h-full bg-indigo-600 dark:bg-cyan-400 rounded-full transition-all duration-300" style="width:${progressPct}%"></div>
          </div>
        </div>

        <h2 class="font-display font-bold text-lg sm:text-xl text-slate-900 dark:text-white leading-snug">${escapeHtml(q.question)}</h2>

        <div class="space-y-2.5">
          ${q.options
            .map((opt, idx) => {
              const isSelected = selectedIdx === idx;
              const isAnswer = idx === q.correctIndex;
              let cardCls =
                'border-slate-200 dark:border-slate-700 hover:border-indigo-400 bg-white dark:bg-slate-900/60';
              if (isChecked) {
                if (isAnswer) {
                  cardCls = 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-100';
                } else if (isSelected && !isAnswer) {
                  cardCls = 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/50 text-rose-900 dark:text-rose-100';
                }
              } else if (isSelected) {
                cardCls = 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/60 ring-2 ring-indigo-500/20';
              }

              return `
                <button type="button" data-pick-opt="${idx}" ${isChecked ? 'disabled' : ''} class="w-full text-left p-4 rounded-xl border transition flex items-start gap-3 ${cardCls}">
                  <span class="w-6 h-6 rounded-lg border border-current/25 flex items-center justify-center text-xs font-mono font-bold shrink-0 mt-0.5">${String.fromCharCode(65 + idx)}</span>
                  <span class="text-sm leading-relaxed">${escapeHtml(opt)}</span>
                </button>
              `;
            })
            .join('')}
        </div>

        ${
          isChecked
            ? `
          <div class="p-4 rounded-xl border ${
            selectedIdx === q.correctIndex
              ? 'bg-emerald-50/70 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-800'
              : 'bg-amber-50/70 border-amber-200 dark:bg-amber-950/40 dark:border-amber-800'
          } text-xs sm:text-sm space-y-1">
            <p class="font-bold ${selectedIdx === q.correctIndex ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}">
              ${selectedIdx === q.correctIndex ? '✓ Correct Answer!' : '✕ Incorrect — Review Explanation:'}
            </p>
            <p class="text-slate-700 dark:text-slate-200">${escapeHtml(q.explanation)}</p>
          </div>
        `
            : ''
        }

        <div class="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <button id="quiz-prev-btn" type="button" ${currentIndex === 0 ? 'disabled' : ''} class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
            Previous
          </button>
          <div class="flex items-center gap-2.5">
            ${
              !isChecked
                ? `<button id="quiz-check-btn" type="button" class="px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold hover:opacity-95 transition">Check Answer</button>`
                : ''
            }
            <button id="quiz-next-btn" type="button" class="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition">
              ${currentIndex === total - 1 ? 'Finish & View Score' : 'Next Question'}
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#quiz-exit-btn')?.addEventListener('click', () => {
    activeQuiz = null;
    renderInterviewHubView(container, user, onQuizComplete);
  });

  container.querySelectorAll('[data-pick-opt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeQuiz.answers[currentIndex] = Number(btn.getAttribute('data-pick-opt'));
      renderQuizSession(container, user, onQuizComplete);
    });
  });

  container.querySelector('#quiz-check-btn')?.addEventListener('click', () => {
    if (activeQuiz.answers[currentIndex] === undefined) {
      showToast('Select an option before checking.', 'warning');
      return;
    }
    activeQuiz.checked[currentIndex] = true;
    renderQuizSession(container, user, onQuizComplete);
  });

  container.querySelector('#quiz-prev-btn')?.addEventListener('click', () => {
    if (currentIndex > 0) {
      activeQuiz.currentIndex -= 1;
      renderQuizSession(container, user, onQuizComplete);
    }
  });

  container.querySelector('#quiz-next-btn')?.addEventListener('click', () => {
    if (activeQuiz.answers[currentIndex] === undefined) {
      showToast('Please select an answer before proceeding.', 'warning');
      return;
    }
    if (currentIndex < total - 1) {
      activeQuiz.currentIndex += 1;
      renderQuizSession(container, user, onQuizComplete);
    } else {
      let correctCount = 0;
      category.questions.forEach((item, idx) => {
        if (activeQuiz.answers[idx] === item.correctIndex) correctCount += 1;
      });
      const percentage = Math.round((correctCount / total) * 100);
      saveQuizAttempt({
        userId: user.id,
        categoryId: category.id,
        categoryName: category.name,
        correctCount,
        totalCount: total,
        percentage,
      });
      logActivity({
        actor: `${user.name} (Job Seeker)`,
        action: `Completed ${category.name} interview quiz (${correctCount}/${total} — ${percentage}%).`,
        type: 'quiz',
      });
      activeQuiz.completed = true;
      showToast(`Quiz saved: ${percentage}% accuracy!`, 'success');
      if (typeof onQuizComplete === 'function') onQuizComplete();
      renderQuizSession(container, user, onQuizComplete);
    }
  });
}
