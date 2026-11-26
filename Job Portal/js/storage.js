// CareerForge — Centralized LocalStorage Persistence Layer

import {
  DEMO_USERS,
  DEMO_JOBS,
  DEMO_APPLICATIONS,
  DEMO_SAVED_JOBS,
  DEMO_NOTIFICATIONS,
  DEMO_ACTIVITY_LOGS,
} from './data.js';
import { uid } from './utils.js';

const STORAGE_KEYS = {
  INIT: 'cf_v1_initialized',
  USERS: 'cf_v1_users',
  JOBS: 'cf_v1_jobs',
  APPLICATIONS: 'cf_v1_applications',
  SAVED_JOBS: 'cf_v1_saved_jobs',
  QUIZ_ATTEMPTS: 'cf_v1_quiz_attempts',
  RESUME_HISTORY: 'cf_v1_resume_history',
  NOTIFICATIONS: 'cf_v1_notifications',
  ACTIVITY_LOGS: 'cf_v1_activity_logs',
  SESSION: 'cf_v1_session',
  PREFS: 'cf_v1_prefs',
};

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return clone(fallback);
    return JSON.parse(raw);
  } catch {
    return clone(fallback);
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('LocalStorage write failed:', err);
  }
}

export function initStorage() {
  if (!localStorage.getItem(STORAGE_KEYS.INIT)) {
    resetDemoData(false);
  }
}

export function resetDemoData(keepTheme = true) {
  const existingPrefs = keepTheme ? readJson(STORAGE_KEYS.PREFS, { theme: 'light', sidebarCollapsed: false, targetRoleId: 'role_fullstack' }) : { theme: 'light', sidebarCollapsed: false, targetRoleId: 'role_fullstack' };

  writeJson(STORAGE_KEYS.USERS, DEMO_USERS);
  writeJson(STORAGE_KEYS.JOBS, DEMO_JOBS);
  writeJson(STORAGE_KEYS.APPLICATIONS, DEMO_APPLICATIONS);
  writeJson(STORAGE_KEYS.SAVED_JOBS, DEMO_SAVED_JOBS);
  writeJson(STORAGE_KEYS.QUIZ_ATTEMPTS, []);
  writeJson(STORAGE_KEYS.RESUME_HISTORY, []);
  writeJson(STORAGE_KEYS.NOTIFICATIONS, DEMO_NOTIFICATIONS);
  writeJson(STORAGE_KEYS.ACTIVITY_LOGS, DEMO_ACTIVITY_LOGS);
  writeJson(STORAGE_KEYS.PREFS, existingPrefs);
  localStorage.removeItem(STORAGE_KEYS.SESSION);
  localStorage.setItem(STORAGE_KEYS.INIT, '1');
}

// ==================== SESSION & PREFERENCES ====================

export function getSession() {
  return readJson(STORAGE_KEYS.SESSION, null);
}

export function setSession(sessionObj) {
  if (!sessionObj) {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
    return;
  }
  writeJson(STORAGE_KEYS.SESSION, sessionObj);
}

export function getPrefs() {
  return readJson(STORAGE_KEYS.PREFS, {
    theme: 'light',
    sidebarCollapsed: false,
    targetRoleId: 'role_fullstack',
  });
}

export function updatePrefs(patch) {
  const next = { ...getPrefs(), ...patch };
  writeJson(STORAGE_KEYS.PREFS, next);
  return next;
}

// ==================== USERS ====================

export function getUsers() {
  return readJson(STORAGE_KEYS.USERS, []);
}

export function getUserById(userId) {
  return getUsers().find((u) => u.id === userId) || null;
}

export function updateUser(userId, patch) {
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return null;
  users[idx] = { ...users[idx], ...patch };
  writeJson(STORAGE_KEYS.USERS, users);
  return users[idx];
}

// ==================== JOBS ====================

export function getJobs() {
  return readJson(STORAGE_KEYS.JOBS, []);
}

export function getJobById(jobId) {
  return getJobs().find((j) => j.id === jobId) || null;
}

export function createJob(jobData) {
  const jobs = getJobs();
  const newJob = {
    id: uid('job'),
    postedAt: new Date().toISOString(),
    status: 'Active',
    reported: false,
    reportReason: '',
    ...jobData,
  };
  jobs.unshift(newJob);
  writeJson(STORAGE_KEYS.JOBS, jobs);
  return newJob;
}

export function updateJob(jobId, patch) {
  const jobs = getJobs();
  const idx = jobs.findIndex((j) => j.id === jobId);
  if (idx === -1) return null;
  jobs[idx] = { ...jobs[idx], ...patch };
  writeJson(STORAGE_KEYS.JOBS, jobs);
  return jobs[idx];
}

export function deleteJob(jobId) {
  const jobs = getJobs().filter((j) => j.id !== jobId);
  writeJson(STORAGE_KEYS.JOBS, jobs);
  // Also cascade delete orphan applications for deleted job
  const apps = getApplications().filter((a) => a.jobId !== jobId);
  writeJson(STORAGE_KEYS.APPLICATIONS, apps);
}

// ==================== SAVED JOBS ====================

export function getSavedJobIds(userId) {
  const map = readJson(STORAGE_KEYS.SAVED_JOBS, {});
  return Array.isArray(map[userId]) ? map[userId] : [];
}

export function toggleSavedJob(userId, jobId) {
  const map = readJson(STORAGE_KEYS.SAVED_JOBS, {});
  const list = Array.isArray(map[userId]) ? [...map[userId]] : [];
  const idx = list.indexOf(jobId);
  let saved = false;
  if (idx >= 0) {
    list.splice(idx, 1);
    saved = false;
  } else {
    list.unshift(jobId);
    saved = true;
  }
  map[userId] = list;
  writeJson(STORAGE_KEYS.SAVED_JOBS, map);
  return { saved, savedIds: list };
}

// ==================== APPLICATIONS ====================

export function getApplications() {
  return readJson(STORAGE_KEYS.APPLICATIONS, []);
}

export function getApplicationsByUser(userId) {
  return getApplications().filter((a) => a.applicantId === userId);
}

export function hasUserApplied(userId, jobId) {
  return getApplications().some((a) => a.applicantId === userId && a.jobId === jobId);
}

export function createApplication({ jobId, applicantId, coverNote = '' }) {
  if (hasUserApplied(applicantId, jobId)) {
    return { error: 'You have already applied to this position.' };
  }
  const apps = getApplications();
  const now = new Date().toISOString();
  const newApp = {
    id: uid('app'),
    jobId,
    applicantId,
    status: 'Applied',
    coverNote,
    appliedAt: now,
    updatedAt: now,
    interviewDate: '',
  };
  apps.unshift(newApp);
  writeJson(STORAGE_KEYS.APPLICATIONS, apps);
  return { application: newApp };
}

export function updateApplicationStatus(appId, status, interviewDate = undefined) {
  const apps = getApplications();
  const idx = apps.findIndex((a) => a.id === appId);
  if (idx === -1) return null;
  apps[idx] = {
    ...apps[idx],
    status,
    updatedAt: new Date().toISOString(),
    ...(interviewDate !== undefined ? { interviewDate } : {}),
  };
  writeJson(STORAGE_KEYS.APPLICATIONS, apps);
  return apps[idx];
}

export function deleteApplication(appId) {
  const apps = getApplications().filter((a) => a.id !== appId);
  writeJson(STORAGE_KEYS.APPLICATIONS, apps);
}

// ==================== INTERVIEW QUIZ ATTEMPTS ====================

export function getQuizAttempts(userId = null) {
  const all = readJson(STORAGE_KEYS.QUIZ_ATTEMPTS, []);
  return userId ? all.filter((q) => q.userId === userId) : all;
}

export function saveQuizAttempt(attempt) {
  const all = getQuizAttempts();
  const record = {
    id: uid('quiz'),
    completedAt: new Date().toISOString(),
    ...attempt,
  };
  all.unshift(record);
  writeJson(STORAGE_KEYS.QUIZ_ATTEMPTS, all);
  return record;
}

// ==================== RESUME ANALYSIS HISTORY ====================

export function getResumeHistory(userId = null) {
  const all = readJson(STORAGE_KEYS.RESUME_HISTORY, []);
  return userId ? all.filter((r) => r.userId === userId) : all;
}

export function saveResumeAnalysis(entry) {
  const all = getResumeHistory();
  const record = {
    id: uid('res'),
    analyzedAt: new Date().toISOString(),
    ...entry,
  };
  all.unshift(record);
  writeJson(STORAGE_KEYS.RESUME_HISTORY, all.slice(0, 20));
  return record;
}

// ==================== NOTIFICATIONS & ACTIVITY LOGS ====================

export function getNotifications(role = null) {
  const all = readJson(STORAGE_KEYS.NOTIFICATIONS, []);
  return role ? all.filter((n) => n.role === role || n.role === 'all') : all;
}

export function pushNotification({ role = 'all', title, message }) {
  const all = readJson(STORAGE_KEYS.NOTIFICATIONS, []);
  const item = {
    id: uid('notif'),
    role,
    title,
    message,
    createdAt: new Date().toISOString(),
    read: false,
  };
  all.unshift(item);
  writeJson(STORAGE_KEYS.NOTIFICATIONS, all.slice(0, 40));
  return item;
}

export function markAllNotificationsRead(role = null) {
  const all = readJson(STORAGE_KEYS.NOTIFICATIONS, []).map((n) => {
    if (!role || n.role === role || n.role === 'all') {
      return { ...n, read: true };
    }
    return n;
  });
  writeJson(STORAGE_KEYS.NOTIFICATIONS, all);
}

export function getActivityLogs() {
  return readJson(STORAGE_KEYS.ACTIVITY_LOGS, []);
}

export function logActivity({ actor, action, type = 'system' }) {
  const logs = getActivityLogs();
  logs.unshift({
    id: uid('log'),
    actor,
    action,
    type,
    timestamp: new Date().toISOString(),
  });
  writeJson(STORAGE_KEYS.ACTIVITY_LOGS, logs.slice(0, 80));
}
