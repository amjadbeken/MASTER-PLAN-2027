// COLORCODE 2027 - Page Renderers (Clean, High Contrast, Antislop Copy)
(function () {
  'use strict';

  const QUARTER_MONTHS = {
    Q1: ['Jan', 'Feb', 'Mar'],
    Q2: ['Apr', 'Mei', 'Jun'],
    Q3: ['Jul', 'Agu', 'Sep'],
    Q4: ['Okt', 'Nov', 'Des'],
  };
  const ALL_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const MONTH_QUARTER = {};
  Object.entries(QUARTER_MONTHS).forEach(([q, ms]) => ms.forEach((m) => { MONTH_QUARTER[m] = q; }));

  let selectedQuarter = 'ALL';
  let roadmapSearch = '';
  let roadmapTrack = 'ALL';
  let activationFilter = 'ALL';
  let activationSearch = '';
  let adminFilter = 'ALL';
  let adminUsers = [];
  let adminChannel = null;
  let debounceTimer = null;

  const S = () => CC.getState();
  const esc = (v) => CC.esc(v);
  const fmt = (n, d = 1) => CC.fmtNum(n, d);
  const canEdit = () => CC.isAdmin();

  function statusPill(status) {
    return `<span class="${CC.STATUS_CLASS[status] || 'st-badge st-dalam-rencana'}">${esc(status)}</span>`;
  }

  // =========================================================================
  // 01. RINGKASAN (index.html) - 3-Column Reference Layout
  // =========================================================================
  function rpShort(n) {
    const num = Number(n) || 0;
    const sign = num < 0 ? '-' : '';
    return sign + 'Rp ' + Math.abs(Math.round(num)).toLocaleString('id-ID');
  }

  async function loadOverviewFinance() {
    const client = CC.getClient();
    const kasEl = document.getElementById('ov-fin-kas');
    const credEl = document.getElementById('ov-fin-credit');
    const totEl = document.getElementById('ov-fin-total');
    if (!client || !kasEl) return;
    const { data, error } = await client.from('finance_transactions').select('tx_type, wallet_status, amount');
    if (error || !data) {
      kasEl.textContent = 'Belum aktif';
      credEl.textContent = '-';
      totEl.textContent = '-';
      return;
    }
    const incKas = data.filter((t) => t.tx_type === 'income' && t.wallet_status === 'kas').reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const incCredit = data.filter((t) => t.tx_type === 'income' && t.wallet_status === 'credit').reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const expTotal = data.filter((t) => t.tx_type === 'expense').reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const saldoKas = incKas - expTotal;
    kasEl.textContent = rpShort(saldoKas);
    credEl.textContent = rpShort(incCredit);
    totEl.textContent = rpShort(saldoKas + incCredit);
  }

  function renderOverview() {
    const st = S();
    const todayIso = new Date().toISOString().slice(0, 10);
    const upcomingSchedules = (st.schedules || [])
      .filter((s) => s.status !== 'Batal' && s.status !== 'Selesai' && (!s.date || s.date >= todayIso))
      .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
    const nextShow = upcomingSchedules.find((s) => (s.category || '').toLowerCase() === 'panggungan') || upcomingSchedules[0];

    // Hero card
    document.getElementById('hero-title').textContent = st.meta.headline;
    document.getElementById('hero-desc').textContent = st.meta.subtitle;
    document.getElementById('hero-anchor').textContent = nextShow
      ? `Terdekat: ${nextShow.title} (${nextShow.date}${nextShow.location ? ', ' + nextShow.location : ''})`
      : `${st.meta.anchorTitle}, ${st.meta.anchorDate}`;

    // 4 Platform Cards (Spotify, Instagram, YouTube, TikTok)
    const platCards = [
      {
        id: 'spotify',
        metric: `${fmt(st.kpis.find((k) => k.id === 'spotify_ml')?.current ?? st.kpis.find((k) => k.id === 'spotify_ml')?.baseline ?? 0)}K`,
        unitLabel: 'monthly listeners',
        sub: `${fmt(st.kpis.find((k) => k.id === 'spotify_fol')?.current ?? st.kpis.find((k) => k.id === 'spotify_fol')?.baseline ?? 0)}K followers`,
      },
      {
        id: 'instagram',
        metric: `${fmt(st.kpis.find((k) => k.id === 'ig_followers')?.current ?? st.kpis.find((k) => k.id === 'ig_followers')?.baseline ?? 0)}K`,
        unitLabel: 'followers',
        sub: st.platforms?.instagram?.handle || '@colorrrcode',
      },
      {
        id: 'youtube',
        metric: `${fmt(st.kpis.find((k) => k.id === 'yt_views')?.current ?? st.kpis.find((k) => k.id === 'yt_views')?.baseline ?? 0)}M`,
        unitLabel: 'views',
        sub: `${fmt(st.kpis.find((k) => k.id === 'yt_subs')?.current ?? st.kpis.find((k) => k.id === 'yt_subs')?.baseline ?? 0)}K subscribers`,
      },
      {
        id: 'tiktok',
        metric: `${fmt(st.kpis.find((k) => k.id === 'tiktok_followers')?.current ?? st.kpis.find((k) => k.id === 'tiktok_followers')?.baseline ?? 0)}K`,
        unitLabel: 'followers',
        sub: st.platforms?.tiktok?.handle || '@colorrrcode',
      },
    ];

    document.getElementById('platform-cards').innerHTML = platCards.map((c) => {
      const p = CC.getPlatform(c.id);
      if (!p) return '';
      return `
        <article class="ui-card rounded-2xl p-4 flex flex-col justify-between gap-4">
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-9 h-9 rounded-xl ui-subtle flex items-center justify-center flex-shrink-0">${p.svg}</div>
              <div class="min-w-0">
                <h3 class="font-display font-bold text-sm truncate">${esc(p.name)}</h3>
                <p class="text-[11px] txt-muted truncate">${esc(c.sub)}</p>
              </div>
            </div>
            ${canEdit() ? `<button type="button" onclick="PG.openPlatformModal('${c.id}')" class="text-[11px] font-medium txt-muted hover:underline flex-shrink-0 px-1.5 py-1">Edit</button>` : ''}
          </div>
          <div>
            <p class="font-display font-bold text-2xl tabular-nums">${esc(c.metric)}</p>
            <p class="text-xs txt-muted">${esc(c.unitLabel)}</p>
          </div>
          <a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" class="min-h-[40px] w-full inline-flex items-center justify-center gap-2 rounded-xl ui-btn-outline text-xs font-semibold transition">
            <span>Buka ${esc(p.name)}</span>
          </a>
        </article>`;
    }).join('');

    // Render live Finance snapshot
    loadOverviewFinance();

    // Upcoming schedule list
    renderOverviewScheduleRows(upcomingSchedules.slice(0, 5));
  }

  function renderOverviewScheduleRows(list) {
    const el = document.getElementById('ov-schedule-list');
    const countEl = document.getElementById('ov-schedule-count');
    if (countEl) countEl.textContent = list.length ? `${list.length} agenda` : '';
    if (!el) return;
    if (!list.length) {
      el.innerHTML = `<p class="text-xs txt-muted py-6 text-center">Belum ada agenda terjadwal.</p>`;
      return;
    }
    el.innerHTML = list.map((s) => `
      <div class="flex items-center justify-between gap-3 py-2.5 border-b last:border-b-0" style="border-color: var(--border);">
        <div class="min-w-0">
          <p class="text-sm font-semibold truncate">${esc(s.title)}</p>
          <p class="text-xs txt-muted truncate">${esc(s.date || '-')}${s.time ? ' ' + esc(s.time) : ''} | ${esc(s.category || 'Agenda')}${s.location ? ' | ' + esc(s.location) : ''}</p>
        </div>
        <div class="flex items-center gap-2 flex-shrink-0">
          ${statusPill(s.status || 'Terjadwal')}
        </div>
      </div>`).join('');
  }

  function handleOverviewSearch(val) {
    const q = (val || '').trim().toLowerCase();
    const list = (S().schedules || [])
      .filter((s) => !q || `${s.title} ${s.category} ${s.location} ${s.pic || ''} ${s.date || ''}`.toLowerCase().includes(q))
      .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')))
      .slice(0, 6);
    renderOverviewScheduleRows(list);
  }

  function openMetaModal() {
    if (!CC.requireAdmin(false)) return;
    const m = S().meta;
    CC.openModal(`
      <div class="flex items-center justify-between mb-4">
        <h3 class="font-display font-bold text-lg">Edit Info Utama</h3>
        <button type="button" onclick="CC.closeModal()" aria-label="Tutup" class="w-9 h-9 rounded-full ui-subtle">✕</button>
      </div>
      <form onsubmit="PG.saveMeta(event)" class="space-y-3 text-sm">
        <div><label for="meta-h" class="block text-xs txt-sub mb-1">Judul</label><input id="meta-h" required value="${esc(m.headline)}" class="w-full min-h-[42px] rounded-xl px-3 py-2" /></div>
        <div><label for="meta-s" class="block text-xs txt-sub mb-1">Deskripsi singkat</label><textarea id="meta-s" rows="2" required class="w-full rounded-xl px-3 py-2">${esc(m.subtitle)}</textarea></div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label for="meta-at" class="block text-xs txt-sub mb-1">Jadwal utama</label><input id="meta-at" required value="${esc(m.anchorTitle)}" class="w-full min-h-[42px] rounded-xl px-3 py-2" /></div>
          <div><label for="meta-iso" class="block text-xs txt-sub mb-1">Tanggal</label><input id="meta-iso" type="date" required value="${esc(m.anchorIsoDate)}" class="w-full min-h-[42px] rounded-xl px-3 py-2" /></div>
        </div>
        <div><label for="meta-ad" class="block text-xs txt-sub mb-1">Keterangan lokasi/waktu</label><input id="meta-ad" required value="${esc(m.anchorDate)}" class="w-full min-h-[42px] rounded-xl px-3 py-2" /></div>
        <div class="flex justify-end gap-2 pt-3 border-t" style="border-color: var(--border);">
          <button type="button" onclick="CC.closeModal()" class="ui-btn-outline rounded-xl px-4 py-2 text-xs font-semibold">Batal</button>
          <button type="submit" class="ui-btn-primary rounded-xl px-4 py-2 text-xs font-semibold">Simpan</button>
        </div>
      </form>`);
  }
  function saveMeta(e) {
    e.preventDefault();
    const m = S().meta;
    m.headline = document.getElementById('meta-h').value.trim();
    m.subtitle = document.getElementById('meta-s').value.trim();
    m.anchorTitle = document.getElementById('meta-at').value.trim();
    m.anchorDate = document.getElementById('meta-ad').value.trim();
    m.anchorIsoDate = document.getElementById('meta-iso').value;
    CC.saveState('Edit info utama');
    renderOverview();
    CC.closeModal();
    CC.showToast('Info utama disimpan.');
  }

  function openPlatformModal(pid) {
    if (!CC.requireAdmin(false)) return;
    const p = CC.getPlatform(pid);
    if (!p) return;
    CC.openModal(`
      <div class="flex items-center justify-between mb-4">
        <h3 class="font-display font-bold text-lg flex items-center gap-2">${p.svg} Edit Link ${esc(p.name)}</h3>
        <button type="button" onclick="CC.closeModal()" aria-label="Tutup" class="w-9 h-9 rounded-full ui-subtle">✕</button>
      </div>
      <form onsubmit="PG.savePlatform(event, '${esc(pid)}')" class="space-y-3 text-sm">
        <div>
          <label for="pl-handle" class="block text-xs txt-sub mb-1">Nama akun / handle</label>
          <input id="pl-handle" required value="${esc(p.handle || '')}" class="w-full min-h-[42px] rounded-xl px-3 py-2" />
        </div>
        <div>
          <label for="pl-url" class="block text-xs txt-sub mb-1">Link ${esc(p.name)}</label>
          <input id="pl-url" type="url" required value="${esc(p.url || '')}" placeholder="https://..." class="w-full min-h-[42px] rounded-xl px-3 py-2 font-mono text-xs" />
        </div>
        <div class="flex justify-end gap-2 pt-3 border-t" style="border-color: var(--border);">
          <button type="button" onclick="CC.closeModal()" class="ui-btn-outline rounded-xl px-4 py-2 text-xs font-semibold">Batal</button>
          <button type="submit" class="ui-btn-primary rounded-xl px-4 py-2 text-xs font-semibold">Simpan</button>
        </div>
      </form>`);
  }
  function savePlatform(e, pid) {
    e.preventDefault();
    const st = S();
    const handle = document.getElementById('pl-handle').value.trim();
    const url = document.getElementById('pl-url').value.trim();
    st.platforms = st.platforms || {};
    st.platforms[pid] = {
      ...(st.platforms[pid] || {}),
      handle,
      url,
    };
    CC.saveState(`Edit link ${pid}`);
    if (CC.hasKpiTable() && CC.getClient()) {
      CC.getClient()
        .from('platform_kpis')
        .update({ platform_handle: handle, platform_url: url, updated_at: new Date().toISOString(), updated_by: CC.getUser()?.email || '' })
        .eq('platform_id', pid)
        .then(() => {});
    }
    const page = document.body.dataset.page;
    if (page === 'overview') renderOverview();
    if (page === 'budget') renderBudgetAndKpi();
    CC.closeModal();
    CC.showToast('Link diperbarui.');
  }

  // =========================================================================
  // 02. MASTER PLAN (masterplan.html) - Clickable Quarter -> Monthly View
  // =========================================================================
  function renderMasterPlan() {
    const st = S();
    const qWrap = document.getElementById('quarter-selector');
    if (qWrap) {
      qWrap.innerHTML = ['ALL', 'Q1', 'Q2', 'Q3', 'Q4'].map((q) => {
        const active = selectedQuarter === q;
        const count = q === 'ALL' ? st.roadmap.length : st.roadmap.filter((m) => m.quarter === q).length;
        const text = q === 'ALL' ? `Semua (${count})` : `${q}: ${QUARTER_MONTHS[q].join(', ')} (${count})`;
        return `<button type="button" onclick="PG.selectQuarter('${q}')" class="min-h-[40px] whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition ${active ? 'nav-item-active' : 'ui-card hover:opacity-85'}">${esc(text)}</button>`;
      }).join('');
    }

    const q = (roadmapSearch || '').trim().toLowerCase();
    const filtered = st.roadmap.filter((m) =>
      (selectedQuarter === 'ALL' || m.quarter === selectedQuarter) &&
      (roadmapTrack === 'ALL' || m.track === roadmapTrack) &&
      (!q || `${m.title} ${m.owner} ${m.month} ${m.kpi}`.toLowerCase().includes(q))
    );

    const board = document.getElementById('roadmap-board');
    if (selectedQuarter === 'ALL') {
      board.innerHTML = `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${['Q1', 'Q2', 'Q3', 'Q4'].map((qt) => {
          const items = filtered.filter((m) => m.quarter === qt);
          const qBudget = items.reduce((a, m) => a + Number(m.budget || 0), 0);
          return `
            <div class="ui-card rounded-2xl p-4 space-y-3">
              <button type="button" onclick="PG.selectQuarter('${qt}')" class="w-full text-left flex items-center justify-between gap-2 pb-3 border-b hover:opacity-80" style="border-color: var(--border);">
                <div>
                  <h2 class="font-display font-bold text-lg">${qt} <span class="text-sm font-normal txt-muted">(${QUARTER_MONTHS[qt].join(', ')})</span></h2>
                  <p class="font-mono text-xs txt-muted mt-0.5">${items.length} item, Rp ${fmt(qBudget, 0)} Jt</p>
                </div>
                <span class="rounded-xl ui-subtle px-3 py-1.5 text-xs font-semibold">Per bulan</span>
              </button>
              <div class="space-y-2">
                ${items.length ? items.map(milestoneRow).join('') : `<p class="text-xs txt-muted py-4 text-center">Kosong.</p>`}
              </div>
            </div>`;
        }).join('')}
      </div>`;
    } else {
      const months = QUARTER_MONTHS[selectedQuarter] || [];
      board.innerHTML = `<div class="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        ${months.map((mo) => {
          const items = filtered.filter((m) => (m.month || months[0]) === mo);
          const mBudget = items.reduce((a, m) => a + Number(m.budget || 0), 0);
          return `
            <div class="ui-card rounded-2xl p-4 space-y-3">
              <div class="flex items-center justify-between gap-2 pb-3 border-b" style="border-color: var(--border);">
                <div>
                  <h2 class="font-display font-bold text-lg">${mo} 2027</h2>
                  <p class="font-mono text-xs txt-muted">${items.length} item, Rp ${fmt(mBudget, 0)} Jt</p>
                </div>
                ${canEdit() ? `<button type="button" onclick="PG.openMilestoneModal(null, '${selectedQuarter}', '${mo}')" class="min-h-[36px] rounded-xl ui-btn-outline px-3 text-xs font-semibold">+ Tambah</button>` : ''}
              </div>
              <div class="space-y-2">
                ${items.length ? items.map(milestoneRow).join('') : `<p class="text-xs txt-muted py-6 text-center ui-subtle rounded-xl">Belum ada agenda.</p>`}
              </div>
            </div>`;
        }).join('')}
      </div>`;
    }
  }

  function milestoneRow(m) {
    return `
      <div class="ui-subtle rounded-xl p-3 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono text-[11px] txt-muted">${esc(m.month || m.quarter)} | ${esc(m.track)}</span>
          ${canEdit()
            ? `<select onchange="PG.quickMilestoneStatus('${esc(m.id)}', this.value)" aria-label="Status ${esc(m.title)}" class="rounded-lg px-2 py-0.5 text-[11px] font-semibold">
                ${Object.keys(CC.STATUS_CLASS).map((st) => `<option value="${st}" ${m.status === st ? 'selected' : ''}>${st}</option>`).join('')}
              </select>`
            : statusPill(m.status)
          }
        </div>
        <button type="button" onclick="PG.openMilestoneModal('${esc(m.id)}')" class="w-full text-left hover:opacity-80 transition">
          <h3 class="font-display font-bold text-sm leading-snug">${esc(m.title)}</h3>
          <p class="text-xs txt-sub mt-0.5 line-clamp-2">${esc(m.kpi)}</p>
        </button>
        <div class="flex items-center justify-between gap-2 pt-1 border-t" style="border-color: var(--border);">
          <p class="font-mono text-[11px] txt-muted truncate">${esc(m.owner)} | Rp ${fmt(m.budget, 0)} Jt</p>
          ${canEdit() ? `<button type="button" onclick="PG.confirmDeleteMilestone('${esc(m.id)}')" class="text-[11px] font-semibold text-red-500 hover:bg-red-500/10 rounded-lg px-2 py-1 flex-shrink-0">Hapus</button>` : ''}
        </div>
      </div>`;
  }

  function quickMilestoneStatus(id, status) {
    if (!CC.requireAdmin(false)) return;
    const m = S().roadmap.find((x) => x.id === id);
    if (!m) return;
    m.status = status;
    CC.saveState('Status milestone');
    renderMasterPlan();
    CC.showToast(`Status: ${status}`);
  }

  function openMilestoneModal(id = null, presetQ = 'Q1', presetM = 'Jan') {
    const existing = id ? S().roadmap.find((x) => x.id === id) : null;
    if (!canEdit()) {
      if (!existing) return;
      CC.openModal(`
        <div class="space-y-4">
          <div class="flex items-start justify-between gap-3">
            <div><p class="font-mono text-xs txt-muted">${esc(existing.month || existing.quarter)} 2027, ${esc(existing.track)}</p><h3 class="font-display font-bold text-lg mt-1">${esc(existing.title)}</h3></div>
            <button type="button" onclick="CC.closeModal()" aria-label="Tutup" class="w-9 h-9 rounded-full ui-subtle">✕</button>
          </div>
          <div>${statusPill(existing.status)}</div>
          <p class="text-sm txt-sub leading-relaxed">${esc(existing.desc || '-')}</p>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <div class="ui-subtle rounded-xl p-3"><p class="txt-muted">PIC</p><p class="font-semibold mt-0.5">${esc(existing.owner)}</p></div>
            <div class="ui-subtle rounded-xl p-3"><p class="txt-muted">Budget</p><p class="font-mono font-semibold mt-0.5">Rp ${fmt(existing.budget, 0)} Jt</p></div>
            <div class="ui-subtle rounded-xl p-3"><p class="txt-muted">Target</p><p class="font-semibold mt-0.5">${esc(existing.kpi)}</p></div>
          </div>
          <div class="flex justify-end"><button type="button" onclick="CC.closeModal()" class="ui-btn-outline rounded-xl px-4 py-2 text-xs font-semibold">Tutup</button></div>
        </div>`);
      return;
    }

    const m = existing || { id: '', title: '', quarter: presetQ, month: presetM, track: 'Musik & Rilisan', status: 'Dalam Rencana', owner: 'Management', budget: 25, kpi: '', desc: '' };
    CC.openModal(`
      <div class="flex items-center justify-between mb-4">
        <h3 class="font-display font-bold text-lg">${existing ? 'Edit Milestone' : 'Tambah Milestone'}</h3>
        <button type="button" onclick="CC.closeModal()" aria-label="Tutup" class="w-9 h-9 rounded-full ui-subtle">✕</button>
      </div>
      <form onsubmit="PG.saveMilestone(event, '${esc(id || '')}')" class="space-y-3 text-sm">
        <div><label for="ms-title" class="block text-xs txt-sub mb-1">Judul</label><input id="ms-title" required value="${esc(m.title)}" class="w-full min-h-[42px] rounded-xl px-3 py-2" /></div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div><label for="ms-month" class="block text-xs txt-sub mb-1">Bulan</label><select id="ms-month" class="w-full min-h-[42px] rounded-xl px-3 py-2">${ALL_MONTHS.map((mo) => `<option value="${mo}" ${m.month === mo ? 'selected' : ''}>${mo} (${MONTH_QUARTER[mo]})</option>`).join('')}</select></div>
          <div><label for="ms-track" class="block text-xs txt-sub mb-1">Divisi</label><select id="ms-track" class="w-full min-h-[42px] rounded-xl px-3 py-2">${CC.TRACK_LIST.map((t) => `<option value="${t}" ${m.track === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
          <div><label for="ms-status" class="block text-xs txt-sub mb-1">Status</label><select id="ms-status" class="w-full min-h-[42px] rounded-xl px-3 py-2">${Object.keys(CC.STATUS_CLASS).map((s) => `<option value="${s}" ${m.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <div><label for="ms-owner" class="block text-xs txt-sub mb-1">PIC</label><input id="ms-owner" required value="${esc(m.owner)}" class="w-full min-h-[42px] rounded-xl px-3 py-2" /></div>
          <div><label for="ms-budget" class="block text-xs txt-sub mb-1">Budget (Jt)</label><input id="ms-budget" type="number" min="0" step="any" required value="${Number(m.budget || 0)}" class="w-full min-h-[42px] rounded-xl px-3 py-2 font-mono" /></div>
        </div>
        <div><label for="ms-kpi" class="block text-xs txt-sub mb-1">Target</label><input id="ms-kpi" required value="${esc(m.kpi)}" class="w-full min-h-[42px] rounded-xl px-3 py-2" /></div>
        <div><label for="ms-desc" class="block text-xs txt-sub mb-1">Catatan</label><textarea id="ms-desc" rows="2" class="w-full rounded-xl px-3 py-2">${esc(m.desc)}</textarea></div>
        <div class="flex items-center justify-between pt-3 border-t" style="border-color: var(--border);">
          ${existing ? `<button type="button" onclick="PG.deleteMilestone('${esc(m.id)}')" class="text-xs font-semibold text-red-500 px-3 py-2 rounded-xl hover:bg-red-500/10">Hapus</button>` : '<span></span>'}
          <div class="flex gap-2">
            <button type="button" onclick="CC.closeModal()" class="ui-btn-outline rounded-xl px-4 py-2 text-xs font-semibold">Batal</button>
            <button type="submit" class="ui-btn-primary rounded-xl px-4 py-2 text-xs font-semibold">Simpan</button>
          </div>
        </div>
      </form>`);
  }
  function saveMilestone(e, id) {
    e.preventDefault();
    if (!CC.requireAdmin(false)) return;
    const month = document.getElementById('ms-month').value;
    const payload = {
      id: id || 'm_' + Date.now(),
      title: document.getElementById('ms-title').value.trim(),
      month,
      quarter: MONTH_QUARTER[month] || 'Q1',
      track: document.getElementById('ms-track').value,
      status: document.getElementById('ms-status').value,
      owner: document.getElementById('ms-owner').value.trim(),
      budget: Number(document.getElementById('ms-budget').value) || 0,
      kpi: document.getElementById('ms-kpi').value.trim(),
      desc: document.getElementById('ms-desc').value.trim(),
    };
    const list = S().roadmap;
    if (id) { const i = list.findIndex((x) => x.id === id); if (i !== -1) list[i] = payload; }
    else list.push(payload);
    CC.saveState('Simpan milestone');
    renderMasterPlan();
    CC.closeModal();
    CC.showToast('Milestone disimpan.');
  }
  function confirmDeleteMilestone(id) {
    if (!CC.requireAdmin(false)) return;
    const m = S().roadmap.find((x) => x.id === id);
    if (!m) return;
    CC.openModal(`
      <div class="space-y-4">
        <h3 class="font-display font-bold text-lg">Hapus jadwal ini?</h3>
        <p class="text-sm txt-sub"><strong>${esc(m.title)}</strong> (${esc(m.month || m.quarter)} 2027) akan dihapus dari Master Plan dan cloud.</p>
        <div class="flex justify-end gap-2 pt-3 border-t" style="border-color: var(--border);">
          <button type="button" onclick="CC.closeModal()" class="ui-btn-outline rounded-xl px-4 py-2 text-xs font-semibold">Batal</button>
          <button type="button" onclick="PG.deleteMilestone('${esc(m.id)}')" class="rounded-xl bg-red-600 text-white px-4 py-2 text-xs font-semibold">Ya, hapus</button>
        </div>
      </div>`);
  }
  function deleteMilestone(id) {
    if (!CC.requireAdmin(false)) return;
    S().roadmap = S().roadmap.filter((m) => m.id !== id);
    CC.saveState('Hapus milestone');
    renderMasterPlan();
    CC.closeModal();
    CC.showToast('Milestone dihapus.', 'info');
  }

  // =========================================================================
  // 03. AKTIVASI (activations.html)
  // =========================================================================
  function renderActivations() {
    document.querySelectorAll('.afilter-btn').forEach((btn) => {
      const active = btn.dataset.afilter === activationFilter;
      btn.className = `afilter-btn min-h-[38px] whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${active ? 'nav-item-active' : 'ui-card hover:opacity-85'}`;
    });

    const q = (activationSearch || '').trim().toLowerCase();
    const list = S().activations.filter((a) =>
      (activationFilter === 'ALL' || a.category === activationFilter) &&
      (!q || `${a.title} ${a.brief} ${a.sponsorFit}`.toLowerCase().includes(q))
    );
    document.getElementById('activation-count').textContent = `${list.length} program`;

    const grid = document.getElementById('activations-grid');
    if (!list.length) {
      grid.innerHTML = `<div class="col-span-full ui-card rounded-2xl p-8 text-center text-sm txt-muted">Tidak ada program pada filter ini.</div>`;
      return;
    }

    grid.innerHTML = list.map((a) => {
      const tot = (a.checklist || []).length, done = (a.checklist || []).filter((c) => c.done).length;
      const pct = tot > 0 ? Math.round((done / tot) * 100) : 0;
      return `
        <article class="ui-card rounded-2xl p-4 flex flex-col justify-between gap-4">
          <div class="space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-mono txt-muted">${esc(a.quarter)} | ${esc(a.category)}</span>
              ${statusPill(a.status)}
            </div>
            <button type="button" onclick="PG.openActivationDetail('${esc(a.id)}')" class="w-full text-left space-y-1 hover:opacity-80 transition">
              <h2 class="font-display font-bold text-base leading-snug">${esc(a.title)}</h2>
              <p class="text-xs txt-sub line-clamp-2">${esc(a.brief)}</p>
            </button>
          </div>
          <button type="button" onclick="PG.openActivationDetail('${esc(a.id)}')" class="w-full text-left space-y-1.5 pt-3 border-t" style="border-color: var(--border);">
            <div class="flex justify-between text-xs txt-muted"><span>${esc(a.budgetTier)}</span><span class="font-mono">${done}/${tot}</span></div>
            <div class="h-1.5 w-full rounded-full ui-subtle overflow-hidden"><div class="h-full rounded-full" style="width:${pct}%; background: var(--accent-solid);"></div></div>
          </button>
        </article>`;
    }).join('');
  }

  function openActivationDetail(id) {
    const a = S().activations.find((x) => x.id === id);
    if (!a) return;
    CC.openModal(`
      <div class="space-y-4">
        <div class="flex items-start justify-between gap-3">
          <div><p class="text-xs font-mono txt-muted">${esc(a.quarter)} | ${esc(a.category)}</p><h3 class="font-display font-bold text-lg mt-1">${esc(a.title)}</h3></div>
          <button type="button" onclick="CC.closeModal()" aria-label="Tutup" class="w-9 h-9 rounded-full ui-subtle">✕</button>
        </div>
        <div>${statusPill(a.status)}</div>
        <p class="text-sm txt-sub leading-relaxed">${esc(a.brief)}</p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div class="ui-subtle rounded-xl p-3"><p class="txt-muted">Audiens</p><p class="font-semibold mt-0.5">${esc(a.audience)}</p></div>
          <div class="ui-subtle rounded-xl p-3"><p class="txt-muted">Kanal</p><p class="font-semibold mt-0.5">${esc(a.channel)}</p></div>
          <div class="ui-subtle rounded-xl p-3"><p class="txt-muted">Target</p><p class="font-semibold mt-0.5">${esc(a.impact)}</p></div>
          <div class="ui-subtle rounded-xl p-3"><p class="txt-muted">Sponsor & Biaya</p><p class="font-semibold mt-0.5">${esc(a.sponsorFit)} (${esc(a.budgetTier)})</p></div>
        </div>
        <div class="space-y-2">
          <h4 class="font-display font-bold text-sm">Checklist</h4>
          ${a.checklist.map((c, i) => `
            <div class="ui-subtle rounded-xl px-3 py-2 flex items-center gap-2 text-xs">
              <input type="checkbox" ${c.done ? 'checked' : ''} ${canEdit() ? '' : 'disabled'} onchange="PG.toggleCheck('${esc(a.id)}', ${i})" class="w-4 h-4" />
              <span class="flex-1 ${c.done ? 'line-through txt-muted' : ''}">${esc(c.text)}</span>
              ${canEdit() ? `<button type="button" onclick="PG.deleteCheck('${esc(a.id)}', ${i})" aria-label="Hapus item" class="text-red-500 px-1">✕</button>` : ''}
            </div>`).join('')}
          ${canEdit() ? `<form onsubmit="PG.addCheck(event, '${esc(a.id)}')" class="flex gap-2 pt-1">
            <input id="new-check-text" placeholder="Tambah langkah..." class="flex-1 min-h-[40px] rounded-xl px-3 text-xs" />
            <button type="submit" class="ui-btn-primary rounded-xl px-4 text-xs font-semibold">Tambah</button>
          </form>` : ''}
        </div>
        <div class="flex items-center justify-between pt-3 border-t" style="border-color: var(--border);">
          ${canEdit() ? `<button type="button" onclick="PG.deleteActivation('${esc(a.id)}')" class="text-xs font-semibold text-red-500 px-3 py-2 rounded-xl hover:bg-red-500/10">Hapus</button>` : '<span></span>'}
          <div class="flex gap-2">
            ${canEdit() ? `<button type="button" onclick="PG.openActivationModal('${esc(a.id)}')" class="ui-btn-outline rounded-xl px-4 py-2 text-xs font-semibold">Edit</button>` : ''}
            <button type="button" onclick="CC.closeModal()" class="ui-btn-primary rounded-xl px-4 py-2 text-xs font-semibold">Tutup</button>
          </div>
        </div>
      </div>`);
  }
  function toggleCheck(id, i) { if (!CC.requireAdmin(false)) return; const a = S().activations.find((x) => x.id === id); if (!a || !a.checklist[i]) return; a.checklist[i].done = !a.checklist[i].done; CC.saveState('Checklist'); renderActivations(); openActivationDetail(id); }
  function deleteCheck(id, i) { if (!CC.requireAdmin(false)) return; const a = S().activations.find((x) => x.id === id); if (!a) return; a.checklist.splice(i, 1); CC.saveState('Checklist'); renderActivations(); openActivationDetail(id); }
  function addCheck(e, id) { e.preventDefault(); if (!CC.requireAdmin(false)) return; const v = document.getElementById('new-check-text').value.trim(); if (!v) return; const a = S().activations.find((x) => x.id === id); if (!a) return; a.checklist.push({ text: v, done: false }); CC.saveState('Checklist'); renderActivations(); openActivationDetail(id); }

  function openActivationModal(id = null) {
    if (!CC.requireAdmin(false)) return;
    const a = id ? S().activations.find((x) => x.id === id) : { title: '', category: 'Live Experience', quarter: 'Q2', audience: '', channel: '', impact: '', budgetTier: 'Rp 25-40 Jt', status: 'Dalam Rencana', sponsorFit: '', brief: '' };
    CC.openModal(`
      <div class="flex items-center justify-between mb-4"><h3 class="font-display font-bold text-lg">${id ? 'Edit Aktivasi' : 'Tambah Aktivasi'}</h3><button type="button" onclick="CC.closeModal()" aria-label="Tutup" class="w-9 h-9 rounded-full ui-subtle">✕</button></div>
      <form onsubmit="PG.saveActivation(event, '${esc(id || '')}')" class="space-y-3 text-sm">
        <input id="act-title" required placeholder="Nama program" value="${esc(a.title)}" class="w-full min-h-[42px] rounded-xl px-3 py-2" />
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select id="act-cat" aria-label="Kategori" class="min-h-[42px] rounded-xl px-3">${CC.CATEGORY_LIST.map((c) => `<option value="${c}" ${a.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
          <select id="act-q" aria-label="Kuartal" class="min-h-[42px] rounded-xl px-3">${['Q1', 'Q2', 'Q3', 'Q4'].map((q) => `<option value="${q}" ${a.quarter === q ? 'selected' : ''}>${q}</option>`).join('')}</select>
          <select id="act-st" aria-label="Status" class="min-h-[42px] rounded-xl px-3">${Object.keys(CC.STATUS_CLASS).map((s) => `<option value="${s}" ${a.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <input id="act-aud" required placeholder="Audiens" value="${esc(a.audience)}" class="min-h-[42px] rounded-xl px-3" />
          <input id="act-chn" required placeholder="Kanal" value="${esc(a.channel)}" class="min-h-[42px] rounded-xl px-3" />
          <input id="act-tier" required placeholder="Budget" value="${esc(a.budgetTier)}" class="min-h-[42px] rounded-xl px-3" />
          <input id="act-spn" required placeholder="Sponsor" value="${esc(a.sponsorFit)}" class="min-h-[42px] rounded-xl px-3" />
        </div>
        <input id="act-impact" required placeholder="Target" value="${esc(a.impact)}" class="w-full min-h-[42px] rounded-xl px-3" />
        <textarea id="act-brief" rows="2" required placeholder="Ringkasan program" class="w-full rounded-xl px-3 py-2">${esc(a.brief)}</textarea>
        <div class="flex justify-end gap-2 pt-2"><button type="button" onclick="CC.closeModal()" class="ui-btn-outline rounded-xl px-4 py-2 text-xs font-semibold">Batal</button><button type="submit" class="ui-btn-primary rounded-xl px-4 py-2 text-xs font-semibold">Simpan</button></div>
      </form>`);
  }
  function saveActivation(e, id) {
    e.preventDefault();
    if (!CC.requireAdmin(false)) return;
    const list = S().activations;
    const ex = id ? list.find((x) => x.id === id) : null;
    const payload = { id: id || 'a_' + Date.now(), title: document.getElementById('act-title').value.trim(), category: document.getElementById('act-cat').value, quarter: document.getElementById('act-q').value, audience: document.getElementById('act-aud').value.trim(), channel: document.getElementById('act-chn').value.trim(), impact: document.getElementById('act-impact').value.trim(), budgetTier: document.getElementById('act-tier').value.trim(), status: document.getElementById('act-st').value, sponsorFit: document.getElementById('act-spn').value.trim(), brief: document.getElementById('act-brief').value.trim(), checklist: ex ? ex.checklist : [] };
    if (ex) list[list.findIndex((x) => x.id === id)] = payload; else list.unshift(payload);
    CC.saveState('Simpan aktivasi');
    renderActivations();
    CC.closeModal();
    CC.showToast('Aktivasi disimpan.');
  }
  function deleteActivation(id) {
    if (!CC.requireAdmin(false)) return;
    S().activations = S().activations.filter((a) => a.id !== id);
    CC.saveState('Hapus aktivasi');
    renderActivations();
    CC.closeModal();
    CC.showToast('Aktivasi dihapus.', 'info');
  }

  // =========================================================================
  // 04. KPI SCORECARD (budget.html) - Anggaran removed
  // =========================================================================
  function renderBudgetAndKpi() {
    const st = S();
    const dis = canEdit() ? '' : 'disabled';
    const updEl = document.getElementById('kpi-updated-label');
    if (updEl) {
      const ts = st._meta?.updatedAt ? new Date(st._meta.updatedAt) : null;
      updEl.textContent = ts && !isNaN(ts.getTime())
        ? `Update terakhir: ${ts.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })} ${ts.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`
        : '-';
    }

    document.getElementById('kpi-table-body').innerHTML = st.kpis.map((k, idx) => {
      const pct = k.target > 0 ? Math.min(100, Math.round((k.current / k.target) * 100)) : 0;
      const p = k.platformId ? CC.getPlatform(k.platformId) : null;
      return `
        <tr class="border-b" style="border-color: var(--border);">
          <td class="py-3 pr-3">
            <div class="flex items-center gap-2.5">
              ${p ? p.svg : '<span class="w-2.5 h-2.5 rounded-full flex-shrink-0" style="background: var(--accent-solid);"></span>'}
              <div class="min-w-0">
                <p class="font-semibold truncate">${esc(k.label)}</p>
                <p class="text-[11px] txt-muted">${esc(k.source)}</p>
              </div>
            </div>
          </td>
          <td class="py-3 px-2"><input ${dis} type="number" step="any" value="${k.baseline}" aria-label="Baseline ${esc(k.label)}" oninput="PG.updateKpi(${idx}, 'baseline', this.value)" class="w-20 rounded-lg px-2 py-1 font-mono text-xs" /><span class="text-[10px] font-mono txt-muted ml-1">${esc(k.unit)}</span></td>
          <td class="py-3 px-2"><input ${dis} type="number" step="any" value="${k.target}" aria-label="Target ${esc(k.label)}" oninput="PG.updateKpi(${idx}, 'target', this.value)" class="w-20 rounded-lg px-2 py-1 font-mono text-xs" /><span class="text-[10px] font-mono txt-muted ml-1">${esc(k.unit)}</span></td>
          <td class="py-3 px-2"><input ${dis} type="number" step="any" value="${k.current}" aria-label="Aktual ${esc(k.label)}" oninput="PG.updateKpi(${idx}, 'current', this.value)" class="w-20 rounded-lg px-2 py-1 font-mono text-xs" /><span class="text-[10px] font-mono txt-muted ml-1">${esc(k.unit)}</span></td>
          <td class="py-3 px-2">
            <div class="flex items-center gap-2">
              <div class="h-1.5 flex-1 rounded-full ui-subtle overflow-hidden"><div id="kpi-bar-${idx}" class="h-full rounded-full" style="width:${pct}%; background: var(--accent-solid);"></div></div>
              <span id="kpi-pct-${idx}" class="font-mono text-[11px] w-9 text-right">${pct}%</span>
            </div>
          </td>
          <td class="py-3 pl-2 text-right">
            ${p ? `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 rounded-xl ui-btn-outline px-2.5 py-1.5 text-[11px] font-semibold">${p.svg.replace('w-5 h-5', 'w-3.5 h-3.5')}<span>Buka</span></a>` : `<span class="text-[11px] txt-muted">-</span>`}
          </td>
        </tr>`;
    }).join('');
  }
  function updateKpi(idx, field, val) {
    if (!CC.requireAdmin(false)) return;
    const k = S().kpis[idx];
    if (!k) return;
    k[field] = Math.max(0, Number(val) || 0);
    const pct = k.target > 0 ? Math.min(100, Math.round((k.current / k.target) * 100)) : 0;
    const bar = document.getElementById(`kpi-bar-${idx}`), txt = document.getElementById(`kpi-pct-${idx}`);
    if (bar) bar.style.width = `${pct}%`;
    if (txt) txt.textContent = `${pct}%`;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      CC.saveState('Update KPI');
      if (CC.hasKpiTable() && CC.getClient()) {
        const p = k.platformId ? CC.getPlatform(k.platformId) : null;
        CC.getClient().from('platform_kpis').upsert({
          id: k.id,
          platform_id: k.platformId || '',
          label: k.label,
          source: k.source || '',
          unit: k.unit || '',
          baseline: Number(k.baseline) || 0,
          target: Number(k.target) || 0,
          current_value: Number(k.current) || 0,
          platform_handle: p?.handle || '',
          platform_url: p?.url || '',
          sort_order: Number(k.sortOrder) || (idx + 1),
          updated_at: new Date().toISOString(),
          updated_by: CC.getUser()?.email || '',
        }, { onConflict: 'id' }).then(() => {});
      }
    }, 250);
  }

  // =========================================================================
  // 05. PANEL ADMIN (admin.html)
  // =========================================================================
  async function loadAdminUsers() {
    const client = CC.getClient();
    if (!client || !CC.isAdmin()) return;
    const { data, error } = await client
      .from('user_profiles')
      .select('id, email, full_name, avatar_url, role, created_at')
      .order('created_at', { ascending: false });
    if (error) { CC.showToast('Gagal memuat daftar user.', 'error'); return; }
    adminUsers = data || [];
    drawAdminTable();
    if (!adminChannel) {
      adminChannel = client.channel('adm_users_v4')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'user_profiles' }, () => loadAdminUsers())
        .subscribe();
    }
  }
  function drawAdminTable() {
    document.getElementById('adm-pending').textContent = adminUsers.filter((u) => u.role === 'pending').length;
    document.getElementById('adm-viewer').textContent = adminUsers.filter((u) => u.role === 'viewer').length;
    document.getElementById('adm-admin').textContent = adminUsers.filter((u) => u.role === 'admin').length;
    document.getElementById('adm-total').textContent = adminUsers.length;

    document.querySelectorAll('.adm-filter-btn').forEach((b) => {
      const act = b.dataset.admfilter === adminFilter;
      b.className = `adm-filter-btn min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold ${act ? 'nav-item-active' : 'ui-subtle'}`;
    });

    const myId = CC.getUser()?.id;
    const rows = adminUsers.filter((u) => adminFilter === 'ALL' || u.role === adminFilter);
    const tbody = document.getElementById('admin-users-tbody');
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="3" class="py-8 text-center text-xs txt-muted">Tidak ada akun di filter ini.</td></tr>';
      return;
    }

    tbody.innerHTML = rows.map((u) => {
      const self = u.id === myId;
      const badgeCls = u.role === 'admin' ? 'st-badge st-terkonfirmasi' : u.role === 'pending' ? 'st-badge st-berjalan' : 'st-badge st-dalam-rencana';
      const av = u.avatar_url
        ? `<img src="${esc(u.avatar_url)}" alt="" width="36" height="36" class="w-9 h-9 rounded-full object-cover flex-shrink-0" />`
        : `<div class="w-9 h-9 rounded-full ui-subtle font-bold text-xs flex items-center justify-center flex-shrink-0">${esc((u.full_name || u.email || 'U').charAt(0).toUpperCase())}</div>`;
      return `
        <tr class="border-b" style="border-color: var(--border);">
          <td class="py-3 pr-3"><div class="flex items-center gap-3">${av}<div class="min-w-0"><p class="font-semibold truncate">${esc(u.full_name || u.email)}${self ? ' (Anda)' : ''}</p><p class="text-[11px] font-mono txt-muted truncate">${esc(u.email)}</p></div></div></td>
          <td class="py-3 px-2"><span class="${badgeCls}">${esc(u.role)}</span></td>
          <td class="py-3 pl-2 text-right">${self ? '<span class="text-xs txt-muted">Aktif</span>' : `
            <div class="inline-flex flex-wrap justify-end gap-1.5">
              ${u.role !== 'viewer' ? `<button type="button" onclick="PG.setUserRole('${esc(u.id)}','viewer')" class="ui-btn-outline rounded-xl px-3 py-1.5 text-xs font-semibold">${u.role === 'pending' ? 'Approve Viewer' : 'Viewer'}</button>` : ''}
              ${u.role !== 'admin' ? `<button type="button" onclick="PG.setUserRole('${esc(u.id)}','admin')" class="ui-btn-primary rounded-xl px-3 py-1.5 text-xs font-semibold">Admin</button>` : ''}
              ${u.role !== 'pending' ? `<button type="button" onclick="PG.setUserRole('${esc(u.id)}','pending')" class="rounded-xl px-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-500/10">Cabut</button>` : ''}
            </div>`}</td>
        </tr>`;
    }).join('');
  }
  async function setUserRole(id, role) {
    if (!CC.requireAdmin(false)) return;
    const { error } = await CC.getClient().from('user_profiles').update({ role, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) { CC.showToast('Gagal mengubah role.', 'error'); return; }
    CC.showToast(`Role diubah: ${role}`);
    loadAdminUsers();
  }

  const RENDERERS = {
    overview: renderOverview,
    masterplan: renderMasterPlan,
    activations: renderActivations,
    budget: renderBudgetAndKpi,
    admin: loadAdminUsers,
  };

  window.PG = {
    handleOverviewSearch,
    openMetaModal, saveMeta,
    openPlatformModal, savePlatform,
    selectQuarter: (q) => { selectedQuarter = q; renderMasterPlan(); },
    setRoadmapSearch: (v) => { roadmapSearch = v; renderMasterPlan(); },
    setRoadmapTrack: (v) => { roadmapTrack = v; renderMasterPlan(); },
    quickMilestoneStatus, openMilestoneModal, saveMilestone, confirmDeleteMilestone, deleteMilestone,
    setActivationFilter: (c) => { activationFilter = c; renderActivations(); },
    setActivationSearch: (v) => { activationSearch = v; renderActivations(); },
    openActivationDetail, toggleCheck, deleteCheck, addCheck, openActivationModal, saveActivation, deleteActivation,
    updateKpi,
    setAdminFilter: (f) => { adminFilter = f; drawAdminTable(); },
    setUserRole,
  };

  document.addEventListener('DOMContentLoaded', () => {
    const pageId = document.body.dataset.page;
    if (!pageId || !RENDERERS[pageId]) return;
    if (pageId === 'masterplan') {
      const pq = new URLSearchParams(window.location.search).get('q');
      if (pq && ['Q1', 'Q2', 'Q3', 'Q4'].includes(pq)) selectedQuarter = pq;
    }
    window.renderCurrentPage = () => RENDERERS[pageId]();
    CC.bootPage(pageId, () => RENDERERS[pageId]());
  });
})();
