// COLORCODE 2027 - Core 3-Column Shell, Auth Gate (pending/viewer/admin), Supabase Sync
(function () {
  'use strict';

  try {
    if (localStorage.getItem('colorcode_theme') === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}

  const PAGES = [
    { id: 'overview', file: 'index.html', label: 'Ringkasan', icon: '<path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1z"/>' },
    { id: 'schedule', file: 'schedule.html', label: 'Schedule', icon: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>' },
    { id: 'masterplan', file: 'masterplan.html', label: 'Master Plan', icon: '<path d="M3 6h18M3 12h12M3 18h8"/><circle cx="19" cy="12" r="2"/><circle cx="15" cy="18" r="2"/>' },
    { id: 'budget', file: 'budget.html', label: 'KPI Scorecard', icon: '<path d="M4 19h16M7 15v-4M12 15V7M17 15v-6"/>' },
    { id: 'finance', file: 'finance.html', label: 'Finance', icon: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/><path d="M6 15h4"/>' },
  ];
  const ADMIN_PAGE = { id: 'admin', file: 'admin.html', label: 'Admin', icon: '<circle cx="9" cy="8" r="3.5"/><path d="M3 19a6 6 0 0 1 12 0"/><path d="M16 11h5M18.5 8.5v5"/>' };

  const STORAGE_KEY = 'colorcode_2027_state_v4';
  const SUPABASE_ROW_ID = 'master-2027';

  const STATUS_CLASS = {
    'Terkonfirmasi': 'st-badge st-terkonfirmasi',
    'Terjadwal': 'st-badge st-dalam-rencana',
    'Dalam Rencana': 'st-badge st-dalam-rencana',
    'Berjalan': 'st-badge st-berjalan',
    'Butuh Approval': 'st-badge st-butuh-approval',
    'Selesai': 'st-badge st-selesai',
    'Batal': 'st-badge st-butuh-approval',
  };

  const TRACK_LIST = ['Musik & Rilisan', 'Panggung & Tur', 'Konten & Digital', 'Merch & IP', 'PR & Sponsorship'];
  const CATEGORY_LIST = ['Live Experience', 'Digital & Konten', 'Komunitas', 'Merch Drop', 'Brand Partnership'];

  const PLATFORM_LOGOS = {
    spotify: {
      name: 'Spotify',
      color: '#1DB954',
      svg: '<svg viewBox="0 0 24 24" class="w-5 h-5 flex-shrink-0" fill="#1DB954" aria-hidden="true"><path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/></svg>',
    },
    instagram: {
      name: 'Instagram',
      color: '#E4405F',
      svg: '<svg viewBox="0 0 24 24" class="w-5 h-5 flex-shrink-0" fill="#E4405F" aria-hidden="true"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/></svg>',
    },
    youtube: {
      name: 'YouTube',
      color: '#FF0000',
      svg: '<svg viewBox="0 0 24 24" class="w-5 h-5 flex-shrink-0" fill="#FF0000" aria-hidden="true"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>',
    },
    tiktok: {
      name: 'TikTok',
      color: '#25F4EE',
      svg: '<svg viewBox="0 0 24 24" class="w-5 h-5 flex-shrink-0" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>',
    },
  };

  let state = deepClone(window.COLORCODE_DEFAULT_STATE || {});
  let supabaseClient = null;
  let supabaseUser = null;
  let userProfile = null;
  let supabaseChannel = null;
  let roleChannel = null;
  let scheduleTableChannel = null;
  let kpiTableChannel = null;
  let financeTableChannel = null;
  let scheduleTableReady = false;
  let kpiTableReady = false;
  let financeTableReady = false;
  let financeTableError = '';
  let financeRows = [];
  let lastAutoSyncAt = 0;
  let cloudTimer = null;
  let pendingWrite = false;
  let lastSavedTime = null;
  let currentPageId = 'overview';
  let pendingUsersCount = 0;

  function deepClone(o) { return JSON.parse(JSON.stringify(o)); }
  function esc(v) {
    return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function fmtNum(n, d = 1) {
    const num = Number(n);
    if (isNaN(num)) return '0';
    if (Number.isInteger(num)) return num.toLocaleString('id-ID');
    return num.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function isAdmin() { return userProfile?.role === 'admin'; }
  function requireAdmin(silent = false) {
    if (isAdmin()) return true;
    if (!silent) showToast('Akun Viewer hanya bisa melihat data.', 'info');
    return false;
  }

  function getDefaultState() { return deepClone(window.COLORCODE_DEFAULT_STATE || {}); }

  function createClient() {
    const cfg = window.COLORCODE_SUPABASE_CONFIG || {};
    if (!cfg.url || !cfg.anonKey || typeof window.supabase === 'undefined') return null;
    return window.supabase.createClient(cfg.url, cfg.anonKey);
  }

  function getPlatform(pid) {
    if (!pid || !PLATFORM_LOGOS[pid]) return null;
    const def = getDefaultState().platforms?.[pid] || {};
    const cur = state.platforms?.[pid] || {};
    return {
      ...def,
      ...cur,
      id: pid,
      name: PLATFORM_LOGOS[pid].name,
      color: PLATFORM_LOGOS[pid].color,
      svg: PLATFORM_LOGOS[pid].svg,
    };
  }

  function mergeState(raw) {
    const def = getDefaultState();
    if (!raw || typeof raw !== 'object') return def;
    const defaultMonth = { Q1: 'Jan', Q2: 'Apr', Q3: 'Jul', Q4: 'Okt' };
    const mergedKpis = (Array.isArray(raw.kpis) ? raw.kpis : def.kpis).map((k) => {
      const dk = (def.kpis || []).find((x) => x.id === k.id);
      return { ...k, platformId: k.platformId || dk?.platformId || '' };
    });
    (def.kpis || []).forEach((dk) => {
      if (!mergedKpis.some((k) => k.id === dk.id)) mergedKpis.push(deepClone(dk));
    });
    return {
      _meta: {
        schemaVersion: 5,
        revision: Number(raw._meta?.revision) || 1,
        updatedAt: raw._meta?.updatedAt || new Date(0).toISOString(),
        note: raw._meta?.note || '',
      },
      meta: { ...def.meta, ...(raw.meta || {}) },
      platforms: {
        spotify: { ...(def.platforms?.spotify || {}), ...(raw.platforms?.spotify || {}) },
        instagram: { ...(def.platforms?.instagram || {}), ...(raw.platforms?.instagram || {}) },
        youtube: { ...(def.platforms?.youtube || {}), ...(raw.platforms?.youtube || {}) },
        tiktok: { ...(def.platforms?.tiktok || {}), ...(raw.platforms?.tiktok || {}) },
      },
      kpis: mergedKpis,
      schedules: Array.isArray(raw.schedules) ? raw.schedules : (def.schedules || []),
      roadmap: (Array.isArray(raw.roadmap) ? raw.roadmap : def.roadmap).map((m) => ({
        ...m,
        month: m.month || defaultMonth[m.quarter] || 'Jan',
      })),
      activations: (Array.isArray(raw.activations) ? raw.activations : def.activations).map((a) => ({
        ...a,
        checklist: Array.isArray(a.checklist) ? a.checklist : [],
      })),
      budget: {
        expenses: Array.isArray(raw.budget?.expenses) ? raw.budget.expenses : def.budget.expenses,
        revenues: Array.isArray(raw.budget?.revenues) ? raw.budget.revenues : def.budget.revenues,
      },
    };
  }

  function showToast(msg, type = 'success') {
    const wrap = document.getElementById('toast-container');
    if (!wrap) return;
    const color = type === 'error' ? '#ef4444' : type === 'info' ? '#f59e0b' : '#22c55e';
    const el = document.createElement('div');
    el.className = 'pointer-events-auto ui-card rounded-xl px-4 py-2.5 text-xs font-medium shadow-lg flex items-center gap-2.5';
    el.innerHTML = `<span class="w-2 h-2 rounded-full flex-shrink-0" style="background:${color}"></span><span class="flex-1">${esc(msg)}</span>`;
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 2800);
  }

  function openModal(html) {
    const b = document.getElementById('modal-backdrop');
    const c = document.getElementById('modal-content');
    if (!b || !c) return;
    c.innerHTML = html;
    b.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    document.getElementById('modal-backdrop')?.classList.add('hidden');
    document.body.style.overflow = '';
  }

  function setSyncIcon(mode) {
    const btn = document.getElementById('btn-cloud-sync');
    const dot = document.getElementById('sync-status-dot');
    if (!btn || !dot) return;
    const timeStr = lastSavedTime ? lastSavedTime.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '';
    if (mode === 'saving') {
      dot.style.background = '#F59E0B';
      btn.title = 'Menyimpan ke cloud...';
      btn.setAttribute('aria-label', 'Menyimpan ke cloud');
    } else if (mode === 'error') {
      dot.style.background = '#EF4444';
      btn.title = 'Sinkronisasi gagal. Klik untuk coba lagi.';
      btn.setAttribute('aria-label', 'Sinkronisasi gagal');
    } else {
      dot.style.background = '#22C55E';
      btn.title = timeStr ? `Tersinkron ke cloud (${timeStr}). Klik untuk muat ulang.` : 'Tersinkron ke cloud. Klik untuk muat ulang.';
      btn.setAttribute('aria-label', 'Sinkronisasi cloud');
    }
  }

  async function pushToCloud(silent = true) {
    if (!supabaseClient || !supabaseUser || !isAdmin()) return false;
    setSyncIcon('saving');
    try {
      const { error } = await supabaseClient.from('colorcode_dashboards').upsert({
        id: SUPABASE_ROW_ID,
        payload: state,
        revision: Number(state._meta?.revision) || 1,
        updated_at: state._meta?.updatedAt || new Date().toISOString(),
        updated_by: supabaseUser.email || supabaseUser.id,
      }, { onConflict: 'id' });
      if (error) {
        setSyncIcon('error');
        if (!silent) showToast('Gagal menyimpan ke cloud.', 'error');
        return false;
      }
      pendingWrite = false;
      lastSavedTime = new Date();
      setSyncIcon('ok');
      if (!silent) showToast('Tersimpan ke cloud.');
      return true;
    } catch (e) {
      setSyncIcon('error');
      return false;
    }
  }

  async function pullFromCloud(silent = true, forceCloud = false) {
    if (!supabaseClient || !supabaseUser) return false;
    setSyncIcon('saving');
    try {
      const { data, error } = await supabaseClient
        .from('colorcode_dashboards')
        .select('*')
        .eq('id', SUPABASE_ROW_ID)
        .maybeSingle();
      if (error) {
        setSyncIcon('error');
        if (!silent) showToast('Gagal memuat data cloud.', 'error');
        return false;
      }
      if (data?.payload?.meta) {
        const rt = Date.parse(data.payload._meta?.updatedAt || '') || 0;
        const lt = Date.parse(state._meta?.updatedAt || '') || 0;
        if (forceCloud || rt >= lt) {
          const prevSchedules = scheduleTableReady ? state.schedules : null;
          const prevKpis = kpiTableReady ? state.kpis : null;
          const prevPlatforms = kpiTableReady ? state.platforms : null;
          state = mergeState(data.payload);
          if (prevSchedules) state.schedules = prevSchedules;
          if (prevKpis) state.kpis = prevKpis;
          if (prevPlatforms) state.platforms = { ...state.platforms, ...prevPlatforms };
          lastSavedTime = state._meta?.updatedAt ? new Date(state._meta.updatedAt) : new Date();
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
          if (!silent) showToast('Data terbaru dimuat.');
        } else if (isAdmin()) {
          await pushToCloud(true);
        }
      } else if (isAdmin()) {
        await pushToCloud(true);
      }
      setSyncIcon('ok');
      return true;
    } catch (e) {
      setSyncIcon('error');
      return false;
    }
  }

  function saveState(reason = 'Edit') {
    if (!requireAdmin(false)) return false;
    state._meta = state._meta || { schemaVersion: 4, revision: 0, updatedAt: '' };
    state._meta.revision = (Number(state._meta.revision) || 0) + 1;
    state._meta.updatedAt = new Date().toISOString();
    state._meta.note = reason;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    pendingWrite = true;
    setSyncIcon('saving');
    clearTimeout(cloudTimer);
    cloudTimer = setTimeout(() => pushToCloud(true), 400);
    renderRightPanel();
    return true;
  }

  function renderRightPanel() {
    const right = document.getElementById('app-right');
    if (!right) return;

    const userName = userProfile?.full_name || supabaseUser?.email?.split('@')[0] || 'Pengguna';
    const userEmail = supabaseUser?.email || '';
    const roleLabel = isAdmin() ? 'Admin' : 'Viewer';
    const avatarHtml = userProfile?.avatar_url
      ? `<img src="${esc(userProfile.avatar_url)}" alt="${esc(userName)}" width="36" height="36" class="w-9 h-9 rounded-full object-cover flex-shrink-0" />`
      : `<div class="w-9 h-9 rounded-full ui-subtle font-bold text-xs flex items-center justify-center flex-shrink-0">${esc(userName.charAt(0).toUpperCase())}</div>`;

    const todayIso = new Date().toISOString().slice(0, 10);
    const allSchedules = Array.isArray(state.schedules) ? state.schedules : [];
    const upcomingSchedules = allSchedules
      .filter((s) => s.status !== 'Batal' && s.status !== 'Selesai' && (!s.date || s.date >= todayIso))
      .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
    const nextAgenda = upcomingSchedules.slice(0, 4);
    const nextShow = upcomingSchedules.find((s) => (s.category || '').toLowerCase() === 'panggungan') || upcomingSchedules[0];

    const anchorTitle = nextShow ? nextShow.title : state.meta.anchorTitle;
    const anchorDate = nextShow ? `${nextShow.date}${nextShow.location ? ', ' + nextShow.location : ''}` : state.meta.anchorDate;
    const anchorIso = nextShow?.date || state.meta.anchorIsoDate;

    let countdownText = anchorDate || 'Agustus 2027';
    try {
      const days = Math.ceil((new Date(anchorIso + 'T00:00:00+07:00').getTime() - Date.now()) / 86400000);
      if (days > 0) countdownText = `H-${days} menuju agenda`;
      else if (days === 0) countdownText = 'Hari ini';
    } catch (e) {}

    const topMilestones = (state.roadmap || []).slice(0, 3);

    right.innerHTML = `
      <!-- Top Bar: Cloud Sync Icon + Theme Toggle + User Profile/Logout -->
      <div class="flex items-center justify-between gap-2 pb-5">
        <div class="flex items-center gap-1.5">
          <button id="btn-cloud-sync" type="button" onclick="CC.syncNow()" aria-label="Sinkronisasi cloud" title="Tersinkron ke cloud" class="relative w-10 h-10 rounded-full ui-subtle flex items-center justify-center hover:opacity-80 transition">
            <svg class="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M17.5 19H7a5 5 0 0 1-.5-9.98A6 6 0 0 1 18.2 10 4.5 4.5 0 0 1 17.5 19z"/>
            </svg>
            <span id="sync-status-dot" class="absolute top-2 right-2 w-2 h-2 rounded-full" style="background:#22C55E;"></span>
          </button>
          <button type="button" onclick="CC.toggleTheme()" aria-label="Ganti tema gelap atau terang" title="Ganti tema" class="w-10 h-10 rounded-full ui-subtle flex items-center justify-center hover:opacity-80 transition">
            <svg class="w-[17px] h-[17px] hidden dark:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l1.41 1.41"/></svg>
            <svg class="w-[17px] h-[17px] block dark:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
          </button>
        </div>

        <!-- Simple User Menu: Who is logged in + Logout only -->
        <div class="relative min-w-0">
          <button id="btn-user-menu" type="button" onclick="CC.toggleUserMenu()" class="flex items-center gap-2 rounded-full ui-subtle pl-1 pr-2.5 py-1 max-w-full hover:opacity-90 transition">
            ${avatarHtml}
            <span class="text-xs font-semibold truncate max-w-[96px]">${esc(userName)}</span>
            <svg class="w-3.5 h-3.5 flex-shrink-0 txt-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          <div id="user-menu" class="hidden absolute right-0 mt-2 w-60 ui-card rounded-2xl shadow-xl p-2 z-50 text-xs">
            <div class="px-3 py-2.5 border-b mb-1.5" style="border-color: var(--border);">
              <p class="font-bold truncate">${esc(userName)}</p>
              <p class="txt-muted truncate mt-0.5">${esc(userEmail)}</p>
              <p class="mt-1.5 inline-flex rounded-md ui-subtle px-2 py-0.5 text-[10px] font-semibold">${roleLabel}</p>
            </div>
            <button type="button" onclick="CC.logout()" class="w-full text-left rounded-xl px-3 py-2.5 font-semibold text-red-500 hover:bg-red-500/10 transition">
              Logout
            </button>
          </div>
        </div>
      </div>

      <!-- Anchor Event Card -->
      <div class="ui-subtle rounded-2xl p-4 space-y-1.5 mb-5">
        <p class="text-[11px] font-medium txt-muted">Jadwal Utama</p>
        <p class="font-display font-bold text-sm">${esc(anchorTitle)}</p>
        <p class="text-xs txt-sub">${esc(anchorDate)}</p>
        <p class="font-mono text-xs pt-1" style="color: var(--text-main);">${esc(countdownText)}</p>
      </div>

      ${isAdmin() && pendingUsersCount > 0 ? `
      <a href="admin.html" class="block rounded-2xl p-3.5 mb-5 border text-xs transition hover:opacity-90" style="background: var(--badge-running-bg); color: var(--badge-running-fg); border-color: transparent;">
        <p class="font-bold">${pendingUsersCount} akun menunggu approval</p>
        <p class="opacity-90 mt-0.5">Buka Panel Admin</p>
      </a>` : ''}

      <!-- Agenda List (connected to Schedule) -->
      <div class="space-y-3 mb-6">
        <div class="flex items-center justify-between">
          <h3 class="font-display font-bold text-sm">Agenda Terdekat</h3>
          <a href="schedule.html" class="text-[11px] txt-muted hover:underline">Schedule</a>
        </div>
        <div class="space-y-2.5">
          ${nextAgenda.length
            ? nextAgenda.map((s) => `
              <a href="schedule.html" class="flex items-start justify-between gap-2 rounded-xl px-2.5 py-2 hover:opacity-80 transition ui-card">
                <div class="min-w-0">
                  <p class="text-xs font-semibold truncate">${esc(s.title)}</p>
                  <p class="text-[11px] txt-muted truncate">${esc(s.category || 'Agenda')}${s.location ? ', ' + esc(s.location) : ''}</p>
                </div>
                <span class="text-[10px] font-mono txt-muted flex-shrink-0 pt-0.5">${esc(String(s.date || '').slice(5))}</span>
              </a>`).join('')
            : `<p class="text-xs txt-muted px-1">Belum ada agenda mendatang.</p>`
          }
        </div>
      </div>

      <!-- Master Plan Preview -->
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="font-display font-bold text-sm">Master Plan</h3>
          <a href="masterplan.html" class="text-[11px] txt-muted hover:underline">Semua</a>
        </div>
        <div class="space-y-2">
          ${topMilestones.map((m) => `
            <a href="masterplan.html?q=${encodeURIComponent(m.quarter || 'Q1')}" class="block rounded-xl px-2.5 py-2 ui-card hover:opacity-80 transition">
              <p class="text-xs font-semibold truncate">${esc(m.title)}</p>
              <p class="text-[11px] txt-muted truncate">${esc(m.month || m.quarter)} 2027, ${esc(m.track)}</p>
            </a>`).join('')}
        </div>
      </div>
    `;
    setSyncIcon(pendingWrite ? 'saving' : 'ok');
  }

  function renderShell() {
    const navList = isAdmin() ? [...PAGES, ADMIN_PAGE] : PAGES;

    const sidebar = document.getElementById('app-sidebar');
    if (sidebar) {
      sidebar.className = 'app-sidebar hidden lg:flex flex-col w-[220px] flex-shrink-0 border-r p-5';
      sidebar.innerHTML = `
        <a href="index.html" class="block px-2 py-2 mb-7" aria-label="COLORCODE">
          <img src="assets/colorcode-logo.png" alt="COLORCODE" width="142" height="65" class="cc-logo-auto w-[142px] h-auto object-contain" />
        </a>
        <nav aria-label="Menu Utama" class="flex flex-col gap-1.5 flex-1">
          ${navList.map((p) => {
            const active = p.id === currentPageId;
            return `<a href="${p.file}" ${active ? 'aria-current="page"' : ''} class="min-h-[44px] flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition ${active ? 'nav-item-active' : 'nav-item'}">
              <svg class="w-[18px] h-[18px] flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p.icon}</svg>
              <span>${esc(p.label)}</span>
            </a>`;
          }).join('')}
        </nav>
        <div class="pt-4 border-t text-[11px] txt-muted px-2" style="border-color: var(--border);">
          COLORCODE 2027
        </div>`;
    }

    // Mobile header bar
    const mobileHeader = document.getElementById('mobile-header');
    if (mobileHeader) {
      const userName = userProfile?.full_name || supabaseUser?.email?.split('@')[0] || 'Akun';
      mobileHeader.className = 'lg:hidden flex items-center justify-between gap-2 px-4 py-3 border-b app-sidebar';
      mobileHeader.innerHTML = `
        <a href="index.html" aria-label="COLORCODE">
          <img src="assets/colorcode-logo.png" alt="COLORCODE" width="96" height="44" class="cc-logo-auto w-[96px] h-auto object-contain" />
        </a>
        <div class="flex items-center gap-2">
          <button type="button" onclick="CC.syncNow()" aria-label="Sinkronisasi cloud" class="w-10 h-10 rounded-full ui-subtle flex items-center justify-center">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M17.5 19H7a5 5 0 0 1-.5-9.98A6 6 0 0 1 18.2 10 4.5 4.5 0 0 1 17.5 19z"/></svg>
          </button>
          <button type="button" onclick="CC.toggleTheme()" aria-label="Ganti tema" class="w-10 h-10 rounded-full ui-subtle flex items-center justify-center">
            <svg class="w-4 h-4 hidden dark:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l1.41 1.41"/></svg>
            <svg class="w-4 h-4 block dark:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
          </button>
          <button type="button" onclick="CC.logout()" aria-label="Logout ${esc(userName)}" title="Logout (${esc(userName)})" class="w-10 h-10 rounded-full ui-subtle flex items-center justify-center text-red-500">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          </button>
        </div>`;
    }

    // Mobile bottom nav
    if (!document.getElementById('mobile-nav')) {
      const mnav = document.createElement('nav');
      mnav.id = 'mobile-nav';
      mnav.setAttribute('aria-label', 'Navigasi Mobile');
      mnav.className = 'lg:hidden fixed bottom-0 inset-x-0 z-40 app-sidebar border-t flex items-center px-1 pb-[env(safe-area-inset-bottom,0px)] no-print';
      mnav.innerHTML = navList.map((p) => {
        const active = p.id === currentPageId;
        return `<a href="${p.file}" ${active ? 'aria-current="page"' : ''} class="flex-1 min-h-[52px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${active ? 'txt-main font-bold' : 'txt-muted'}">
          <svg class="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">${p.icon}</svg>
          <span class="truncate max-w-[68px]">${esc(p.label === 'KPI Scorecard' ? 'KPI' : p.label)}</span>
        </a>`;
      }).join('');
      document.body.appendChild(mnav);
    }

    renderRightPanel();

    if (!document.getElementById('toast-container')) {
      const tc = document.createElement('div');
      tc.id = 'toast-container';
      tc.className = 'fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-xs w-[calc(100%-2rem)] pointer-events-none no-print';
      document.body.appendChild(tc);
    }
    if (!document.getElementById('modal-backdrop')) {
      const mb = document.createElement('div');
      mb.id = 'modal-backdrop';
      mb.className = 'hidden fixed inset-0 z-[70] bg-black/60 flex items-center justify-center p-4';
      mb.onclick = (e) => { if (e.target.id === 'modal-backdrop') closeModal(); };
      mb.innerHTML = '<div id="modal-content" class="ui-card w-full max-w-xl max-h-[88dvh] overflow-y-auto rounded-2xl shadow-2xl p-6"></div>';
      document.body.appendChild(mb);
    }
  }

  function toggleUserMenu() { document.getElementById('user-menu')?.classList.toggle('hidden'); }
  function closeUserMenu() { document.getElementById('user-menu')?.classList.add('hidden'); }

  document.addEventListener('click', (e) => {
    const m = document.getElementById('user-menu'), b = document.getElementById('btn-user-menu');
    if (m && b && !m.contains(e.target) && !b.contains(e.target)) m.classList.add('hidden');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeModal(); closeUserMenu(); }
  });

  let themeFadeTimer = null;
  function toggleTheme() {
    const root = document.documentElement;
    root.classList.add('theme-animating');
    const isDark = root.classList.toggle('dark');
    try { localStorage.setItem('colorcode_theme', isDark ? 'dark' : 'light'); } catch (e) {}
    clearTimeout(themeFadeTimer);
    themeFadeTimer = setTimeout(() => root.classList.remove('theme-animating'), 420);
  }

  // Batched full-table reader: fetches all columns (*) and all rows across pages of batchSize
  async function fetchAllRows(table, orderCol = null, ascending = true, batchSize = 500) {
    if (!supabaseClient) return { data: null, error: { message: 'No Supabase client' } };
    const all = [];
    let from = 0;
    const maxBatches = 50; // up to 25,000 rows safety cap
    for (let b = 0; b < maxBatches; b++) {
      let q = supabaseClient.from(table).select('*');
      if (orderCol) q = q.order(orderCol, { ascending });
      if (typeof q.range === 'function') q = q.range(from, from + batchSize - 1);
      const { data, error } = await q;
      if (error) return { data: null, error };
      const chunk = Array.isArray(data) ? data : [];
      all.push(...chunk);
      if (chunk.length < batchSize) break;
      from += batchSize;
    }
    return { data: all, error: null };
  }

  async function syncSchedulesFromDb() {
    if (!supabaseClient || !supabaseUser) return false;
    try {
      const { data, error } = await fetchAllRows('schedules', 'event_date', true, 500);
      if (error) { scheduleTableReady = false; return false; }
      scheduleTableReady = true;
      state.schedules = (data || []).map((r) => ({
        id: r.id,
        title: r.title || '',
        category: r.category || 'Panggungan',
        date: r.event_date || '',
        time: r.event_time || '',
        location: r.location || '',
        status: r.status || 'Terjadwal',
        pic: r.pic || '',
        notes: r.notes || '',
      }));
      if (!scheduleTableChannel) {
        scheduleTableChannel = supabaseClient
          .channel('cc_schedules_live')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'schedules' }, async () => {
            await syncSchedulesFromDb();
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
            if (typeof window.renderCurrentPage === 'function') window.renderCurrentPage();
            renderRightPanel();
          })
          .subscribe();
      }
      return true;
    } catch (e) {
      scheduleTableReady = false;
      return false;
    }
  }

  async function syncKpisFromDb() {
    if (!supabaseClient || !supabaseUser) return false;
    try {
      const { data, error } = await fetchAllRows('platform_kpis', 'sort_order', true, 500);
      if (error) { kpiTableReady = false; return false; }
      kpiTableReady = true;
      if (Array.isArray(data) && data.length) {
        state.kpis = data.map((r) => ({
          id: r.id,
          platformId: r.platform_id || '',
          label: r.label || '',
          source: r.source || '',
          unit: r.unit || '',
          baseline: Number(r.baseline) || 0,
          target: Number(r.target) || 0,
          current: Number(r.current_value) || 0,
          sortOrder: Number(r.sort_order) || 0,
        }));
        state.platforms = state.platforms || {};
        data.forEach((r) => {
          if (r.platform_id && PLATFORM_LOGOS[r.platform_id]) {
            state.platforms[r.platform_id] = {
              ...(state.platforms[r.platform_id] || {}),
              ...(r.platform_handle ? { handle: r.platform_handle } : {}),
              ...(r.platform_url ? { url: r.platform_url } : {}),
            };
          }
        });
      }
      if (!kpiTableChannel) {
        kpiTableChannel = supabaseClient
          .channel('cc_kpis_live')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'platform_kpis' }, async () => {
            await syncKpisFromDb();
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
            if (typeof window.renderCurrentPage === 'function') window.renderCurrentPage();
          })
          .subscribe();
      }
      return true;
    } catch (e) {
      kpiTableReady = false;
      return false;
    }
  }

  async function syncFinanceFromDb() {
    if (!supabaseClient || !supabaseUser) return false;
    try {
      const { data, error } = await fetchAllRows('finance_transactions', 'tx_date', false, 500);
      if (error) {
        financeTableReady = false;
        financeTableError = error.message || 'Gagal memuat finance';
        financeRows = [];
        return false;
      }
      financeTableReady = true;
      financeTableError = '';
      financeRows = (data || []).map((r) => ({ ...r, amount: Number(r.amount) || 0 }));
      if (!financeTableChannel) {
        financeTableChannel = supabaseClient
          .channel('cc_finance_live')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'finance_transactions' }, async () => {
            await syncFinanceFromDb();
            if (typeof window.renderCurrentPage === 'function') window.renderCurrentPage();
          })
          .subscribe();
      }
      return true;
    } catch (e) {
      financeTableReady = false;
      financeTableError = String(e?.message || e);
      return false;
    }
  }

  async function syncAllFromSupabase(silent = true) {
    // Strict sequence: pull master dashboard first, then overlay dedicated tables so nothing gets overwritten
    await pullFromCloud(silent, true);
    await Promise.all([syncSchedulesFromDb(), syncKpisFromDb(), syncFinanceFromDb()]);
    lastSavedTime = new Date();
    lastAutoSyncAt = Date.now();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    setSyncIcon('ok');
  }

  async function syncNow() {
    if (pendingWrite && isAdmin()) await pushToCloud(false);
    await syncAllFromSupabase(false);
    if (typeof window.renderCurrentPage === 'function') window.renderCurrentPage();
    renderRightPanel();
  }

  async function bootPage(pageId, onReady) {
    currentPageId = pageId;
    const gate = document.getElementById('auth-gate-screen');
    const wrap = document.getElementById('app-wrapper');
    const nextFile = pageId === 'admin' ? 'admin.html' : (PAGES.find((p) => p.id === pageId) || PAGES[0]).file;

    supabaseClient = createClient();
    if (!supabaseClient) { window.location.replace(`login.html?next=${encodeURIComponent(nextFile)}`); return; }

    try {
      const { data: sd, error } = await supabaseClient.auth.getSession();
      if (error || !sd?.session?.user) { window.location.replace(`login.html?next=${encodeURIComponent(nextFile)}`); return; }
      supabaseUser = sd.session.user;

      const { data: prof, error: pErr } = await supabaseClient
        .from('user_profiles')
        .select('id, email, full_name, avatar_url, role')
        .eq('id', supabaseUser.id)
        .maybeSingle();

      if (pErr || !prof || !['viewer', 'admin'].includes(prof.role)) {
        window.location.replace(`login.html?next=${encodeURIComponent(nextFile)}`);
        return;
      }
      userProfile = prof;
      if (pageId === 'admin' && !isAdmin()) { window.location.replace('index.html'); return; }
      document.body.classList.toggle('role-admin', isAdmin());
      document.body.classList.toggle('role-viewer', !isAdmin());
    } catch (e) {
      window.location.replace(`login.html?next=${encodeURIComponent(nextFile)}`);
      return;
    }

    supabaseClient.auth.onAuthStateChange((ev) => {
      if (ev === 'SIGNED_OUT') window.location.replace('login.html');
    });

    if (roleChannel) { try { supabaseClient.removeChannel(roleChannel); } catch (e) {} }
    roleChannel = supabaseClient.channel('self_role_' + supabaseUser.id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_profiles', filter: 'id=eq.' + supabaseUser.id }, (ch) => {
        if (ch.eventType === 'DELETE') {
          supabaseClient.auth.signOut().finally(() => window.location.replace('login.html'));
          return;
        }
        const nr = ch.new?.role;
        if (!nr || nr === 'pending') window.location.replace('login.html');
        else if (nr !== userProfile.role) window.location.reload();
      }).subscribe();

    // Seed baseline from local cache as fallback if offline, then wait for full batched Supabase sync while showing plain "Loading..."
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      state = raw ? mergeState(JSON.parse(raw)) : getDefaultState();
    } catch (e) {
      state = getDefaultState();
    }

    const adminCountTask = isAdmin()
      ? supabaseClient
          .from('user_profiles')
          .select('id', { count: 'exact', head: true })
          .eq('role', 'pending')
          .then(({ count }) => { pendingUsersCount = count || 0; })
          .catch(() => {})
      : Promise.resolve();

    let bootTimedOut = false;
    await Promise.race([
      Promise.all([syncAllFromSupabase(true), adminCountTask]),
      new Promise((resolve) => setTimeout(() => { bootTimedOut = true; resolve(); }, 12000)),
    ]);

    renderShell();
    gate?.classList.add('hidden');
    wrap?.classList.remove('hidden');
    if (typeof onReady === 'function') onReady();
    if (bootTimedOut) showToast('Sebagian data cloud masih dimuat di latar belakang.', 'info');

    supabaseChannel = supabaseClient.channel('cc_dash_live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'colorcode_dashboards', filter: 'id=eq.' + SUPABASE_ROW_ID }, (ch) => {
        const inc = ch.new?.payload;
        if (!inc?.meta) return;
        const it = Date.parse(inc._meta?.updatedAt || '') || 0;
        const ct = Date.parse(state._meta?.updatedAt || '') || 0;
        if (it > ct) {
          const prevSchedules = scheduleTableReady ? state.schedules : null;
          const prevKpis = kpiTableReady ? state.kpis : null;
          const prevPlatforms = kpiTableReady ? state.platforms : null;
          state = mergeState(inc);
          if (prevSchedules) state.schedules = prevSchedules;
          if (prevKpis) state.kpis = prevKpis;
          if (prevPlatforms) state.platforms = { ...state.platforms, ...prevPlatforms };
          lastSavedTime = new Date();
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
          if (typeof window.renderCurrentPage === 'function') window.renderCurrentPage();
          renderRightPanel();
          setSyncIcon('ok');
        }
      }).subscribe();

    // Auto-refresh silently when user returns to this browser tab (e.g. after editing in Supabase)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && Date.now() - lastAutoSyncAt > 5000) {
        syncAllFromSupabase(true).then(() => {
          if (typeof window.renderCurrentPage === 'function') window.renderCurrentPage();
          renderRightPanel();
        });
      }
    });
  }

  async function logout() {
    if (isAdmin() && pendingWrite) await pushToCloud(true);
    if (roleChannel && supabaseClient) { try { supabaseClient.removeChannel(roleChannel); } catch (e) {} }
    if (supabaseChannel && supabaseClient) { try { supabaseClient.removeChannel(supabaseChannel); } catch (e) {} }
    if (scheduleTableChannel && supabaseClient) { try { supabaseClient.removeChannel(scheduleTableChannel); } catch (e) {} }
    if (kpiTableChannel && supabaseClient) { try { supabaseClient.removeChannel(kpiTableChannel); } catch (e) {} }
    if (financeTableChannel && supabaseClient) { try { supabaseClient.removeChannel(financeTableChannel); } catch (e) {} }
    if (supabaseClient) { try { await supabaseClient.auth.signOut(); } catch (e) {} }
    window.location.replace('login.html');
  }

  window.CC = {
    PAGES, STATUS_CLASS, TRACK_LIST, CATEGORY_LIST, PLATFORM_LOGOS,
    getState: () => state,
    getUser: () => supabaseUser,
    getProfile: () => userProfile,
    getClient: () => supabaseClient,
    fetchAllRows,
    hasScheduleTable: () => scheduleTableReady,
    hasKpiTable: () => kpiTableReady,
    hasFinanceTable: () => financeTableReady,
    getFinanceError: () => financeTableError,
    getFinanceRows: () => financeRows,
    syncSchedulesFromDb,
    syncKpisFromDb,
    syncFinanceFromDb,
    syncAllFromSupabase,
    getPlatform,
    isAdmin, requireAdmin,
    esc, fmtNum, showToast, openModal, closeModal,
    saveState, bootPage, logout, syncNow,
    toggleTheme, toggleUserMenu, closeUserMenu,
    renderRightPanel,
  };
})();
