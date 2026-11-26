// CareerForge — Shared Utilities, Icons, Charts, Toasts & Modal Helpers

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatDate(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function timeAgo(isoString) {
  if (!isoString) return 'Just now';
  const ts = new Date(isoString).getTime();
  if (Number.isNaN(ts)) return 'Recently';
  const diffSec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return formatDate(isoString);
}

export function debounce(fn, delay = 220) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function normalizeSkill(skill) {
  return String(skill || '').trim().toLowerCase();
}

export function parseCsvTags(input) {
  return String(input || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

// ==================== STATUS BADGE HELPERS ====================

export const APPLICATION_STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview',
  'Offered',
  'Rejected',
];

export function statusBadgeClass(status) {
  const map = {
    Applied: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/70',
    'Under Review': 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
    Shortlisted: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/70',
    Interview: 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800/70',
    Offered: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
    Rejected: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70',
    Active: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
    Closed: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    Inactive: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70',
  };
  return map[status] || 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
}

// ==================== ICON LIBRARY (INLINE SVG) ====================

const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><path d="M2 13h20"/>',
  bookmark: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  kanban: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/><path d="M15 3v18"/>',
  fileText: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  graduationCap: '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
  barChart: '<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  chevronDown: '<polyline points="6 9 12 15 18 9"/>',
  chevronLeft: '<polyline points="15 18 9 12 15 6"/>',
  chevronRight: '<polyline points="9 18 15 12 9 6"/>',
  menu: '<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',
  externalLink: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
  refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>',
  activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  sparkles: '<path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"/>',
  compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  mapPin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
  list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  award: '<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>',
  switchRole: '<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>',
  info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
  alertTriangle: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  panelLeft: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/>',
};

export function icon(name, cls = 'w-4 h-4', filled = false) {
  const path = ICONS[name] || ICONS.info;
  return `<svg class="${escapeHtml(cls)}" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

// ==================== TOAST NOTIFICATIONS ====================

export function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const palette = {
    success: {
      border: 'border-emerald-200 dark:border-emerald-800/80',
      bg: 'bg-white dark:bg-slate-900',
      badge: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400',
      ic: 'check',
    },
    error: {
      border: 'border-rose-200 dark:border-rose-800/80',
      bg: 'bg-white dark:bg-slate-900',
      badge: 'bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400',
      ic: 'alertTriangle',
    },
    warning: {
      border: 'border-amber-200 dark:border-amber-800/80',
      bg: 'bg-white dark:bg-slate-900',
      badge: 'bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-400',
      ic: 'alertTriangle',
    },
    info: {
      border: 'border-indigo-200 dark:border-indigo-800/80',
      bg: 'bg-white dark:bg-slate-900',
      badge: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400',
      ic: 'info',
    },
  };

  const style = palette[type] || palette.info;
  const toast = document.createElement('div');
  toast.className = `pointer-events-auto cf-toast-in flex items-start gap-3 p-3.5 rounded-xl border ${style.border} ${style.bg} shadow-lg`;
  toast.innerHTML = `
    <span class="w-7 h-7 rounded-lg ${style.badge} flex items-center justify-center shrink-0">
      ${icon(style.ic, 'w-4 h-4')}
    </span>
    <p class="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 flex-1 pt-0.5">${escapeHtml(message)}</p>
    <button type="button" aria-label="Dismiss" class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5">
      ${icon('x', 'w-4 h-4')}
    </button>
  `;

  const closeBtn = toast.querySelector('button');
  const removeToast = () => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(12px)';
    toast.style.transition = 'opacity 160ms ease, transform 160ms ease';
    setTimeout(() => toast.remove(), 170);
  };
  closeBtn?.addEventListener('click', removeToast);
  container.appendChild(toast);
  setTimeout(removeToast, 3800);
}

// ==================== MODAL & CONFIRMATION DIALOG ====================

let activeModalEscHandler = null;

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.classList.add('hidden');
  root.classList.remove('flex');
  if (activeModalEscHandler) {
    document.removeEventListener('keydown', activeModalEscHandler);
    activeModalEscHandler = null;
  }
}

export function openModal({ title, subtitle = '', bodyHtml = '', footerHtml = '', maxWidth = 'max-w-2xl', onMount = null }) {
  const root = document.getElementById('modal-root');
  const panel = document.getElementById('modal-dialog-panel');
  const titleEl = document.getElementById('modal-title');
  const subEl = document.getElementById('modal-subtitle');
  const bodyEl = document.getElementById('modal-body');
  const footerEl = document.getElementById('modal-footer');
  const closeBtn = document.getElementById('modal-close-btn');

  if (!root || !panel || !titleEl || !bodyEl || !footerEl) return;

  panel.className = `bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden cf-animate-in`;
  titleEl.textContent = title;
  if (subtitle) {
    subEl.textContent = subtitle;
    subEl.classList.remove('hidden');
  } else {
    subEl.classList.add('hidden');
  }

  bodyEl.innerHTML = bodyHtml;
  if (footerHtml) {
    footerEl.innerHTML = footerHtml;
    footerEl.classList.remove('hidden');
  } else {
    footerEl.innerHTML = '';
    footerEl.classList.add('hidden');
  }

  root.classList.remove('hidden');
  root.classList.add('flex');

  closeBtn.onclick = closeModal;
  root.onclick = (e) => {
    if (e.target === root) closeModal();
  };

  if (activeModalEscHandler) {
    document.removeEventListener('keydown', activeModalEscHandler);
  }
  activeModalEscHandler = (e) => {
    if (e.key === 'Escape') closeModal();
  };
  document.addEventListener('keydown', activeModalEscHandler);

  if (typeof onMount === 'function') {
    onMount({ bodyEl, footerEl, closeModal });
  }
}

export function confirmDialog({
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = true,
  onConfirm,
}) {
  const btnCls = danger
    ? 'bg-rose-600 hover:bg-rose-700 text-white'
    : 'bg-indigo-600 hover:bg-indigo-700 text-white';

  openModal({
    title,
    maxWidth: 'max-w-md',
    bodyHtml: `
      <div class="flex items-start gap-3.5">
        <div class="w-10 h-10 rounded-xl ${danger ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400' : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400'} flex items-center justify-center shrink-0">
          ${icon(danger ? 'alertTriangle' : 'info', 'w-5 h-5')}
        </div>
        <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-1">${escapeHtml(message)}</p>
      </div>
    `,
    footerHtml: `
      <button id="cf-confirm-cancel" type="button" class="px-4 py-2 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition">${escapeHtml(cancelLabel)}</button>
      <button id="cf-confirm-ok" type="button" class="px-4 py-2 rounded-xl text-sm font-semibold ${btnCls} transition shadow-xs">${escapeHtml(confirmLabel)}</button>
    `,
    onMount: ({ footerEl }) => {
      footerEl.querySelector('#cf-confirm-cancel')?.addEventListener('click', closeModal);
      footerEl.querySelector('#cf-confirm-ok')?.addEventListener('click', () => {
        closeModal();
        if (typeof onConfirm === 'function') onConfirm();
      });
    },
  });
}

// ==================== SVG CHARTS & VISUALIZATIONS ====================

export function renderRadialGauge({ value = 0, size = 140, strokeWidth = 11, label = 'Score', sublabel = '', color = '#4f46e5' }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return `
    <div class="relative inline-flex items-center justify-center" style="width:${size}px;height:${size}px;">
      <svg width="${size}" height="${size}" class="-rotate-90">
        <circle
          cx="${size / 2}" cy="${size / 2}" r="${radius}"
          fill="none" stroke="currentColor" stroke-width="${strokeWidth}"
          class="text-slate-200 dark:text-slate-800"
        />
        <circle
          cx="${size / 2}" cy="${size / 2}" r="${radius}"
          fill="none" stroke="${escapeHtml(color)}" stroke-width="${strokeWidth}"
          stroke-linecap="round"
          stroke-dasharray="${circumference}"
          stroke-dashoffset="${offset}"
          class="cf-ring-progress"
        />
      </svg>
      <div class="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
        <span class="font-display font-extrabold text-2xl text-slate-900 dark:text-white leading-none">${clamped}%</span>
        ${label ? `<span class="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1">${escapeHtml(label)}</span>` : ''}
        ${sublabel ? `<span class="text-[10px] text-slate-400 dark:text-slate-500">${escapeHtml(sublabel)}</span>` : ''}
      </div>
    </div>
  `;
}

export function renderHorizontalBarChart(items = []) {
  if (!items.length) {
    return '<p class="text-xs text-slate-400 py-6 text-center">No chart data available.</p>';
  }
  const maxVal = Math.max(1, ...items.map((i) => Number(i.value) || 0));
  return `
    <div class="space-y-3">
      ${items
        .map((item) => {
          const val = Number(item.value) || 0;
          const pct = Math.round((val / maxVal) * 100);
          const color = item.color || 'bg-indigo-600 dark:bg-indigo-500';
          return `
            <div>
              <div class="flex items-center justify-between text-xs mb-1">
                <span class="font-medium text-slate-700 dark:text-slate-300 truncate pr-2">${escapeHtml(item.label)}</span>
                <span class="font-mono font-semibold text-slate-900 dark:text-white shrink-0">${escapeHtml(item.displayValue ?? val)}</span>
              </div>
              <div class="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div class="h-full rounded-full ${color} transition-all duration-500" style="width:${pct}%"></div>
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

export function renderDonutChart({ segments = [], size = 152, strokeWidth = 22, centerTitle = 'Total', centerValue = '0' }) {
  const total = segments.reduce((acc, s) => acc + (Number(s.value) || 0), 0);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;
  const arcs = total
    ? segments
        .filter((s) => s.value > 0)
        .map((seg) => {
          const frac = seg.value / total;
          const dash = frac * circumference;
          const gap = circumference - dash;
          const offset = -cumulative * circumference;
          cumulative += frac;
          return `<circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="${escapeHtml(seg.color)}" stroke-width="${strokeWidth}" stroke-dasharray="${dash} ${gap}" stroke-dashoffset="${offset}" />`;
        })
        .join('')
    : `<circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" class="text-slate-200 dark:text-slate-800" />`;

  return `
    <div class="flex flex-col sm:flex-row items-center gap-6">
      <div class="relative shrink-0 flex items-center justify-center" style="width:${size}px;height:${size}px;">
        <svg width="${size}" height="${size}" class="-rotate-90">${arcs}</svg>
        <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span class="font-display font-extrabold text-xl text-slate-900 dark:text-white leading-none">${escapeHtml(centerValue)}</span>
          <span class="text-[11px] text-slate-500 dark:text-slate-400 mt-1">${escapeHtml(centerTitle)}</span>
        </div>
      </div>
      <div class="flex-1 w-full space-y-2">
        ${segments
          .map(
            (seg) => `
          <div class="flex items-center justify-between text-xs">
            <div class="flex items-center gap-2 min-w-0">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color:${escapeHtml(seg.color)}"></span>
              <span class="text-slate-600 dark:text-slate-300 truncate">${escapeHtml(seg.label)}</span>
            </div>
            <span class="font-mono font-semibold text-slate-900 dark:text-white ml-2">${seg.value}</span>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;
}
