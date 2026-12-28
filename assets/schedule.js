// COLORCODE 2027 - Schedule Calendar & Operational Tracker (Cloud Sync via Supabase)
(function () {
  'use strict';

  const DEFAULT_CATEGORIES = ['Panggungan', 'Event', 'Meeting', 'Latihan', 'Rilis / Konten'];
  const STATUS_LIST = ['Terjadwal', 'Terkonfirmasi', 'Berjalan', 'Selesai', 'Batal'];
  const OTHER_VALUE = '__OTHER__';
  const MONTH_NAMES = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  const CAT_COLORS = {
    'Panggungan': '#22C55E',
    'Event': '#F59E0B',
    'Meeting': '#8286F4',
    'Latihan': '#06B6D4',
    'Rilis / Konten': '#EC4899',
  };

  let calYear = new Date().getFullYear();
  let calMonth = new Date().getMonth(); // 0..11
  let filters = { category: 'ALL', status: 'ALL', search: '' };

  const S = () => CC.getState();
  const esc = (v) => CC.esc(v);
  const canEdit = () => CC.isAdmin();

  function getSchedules() {
    const st = S();
    if (!Array.isArray(st.schedules)) st.schedules = [];
    return st.schedules;
  }

  function formatDateID(iso) {
    if (!iso) return '-';
    const d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return iso;
    return `${d.getDate()} ${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
  }

  function isRevenueCategory(cat) {
    const c = String(cat || '').toLowerCase();
    return c.includes('panggung') || c.includes('event') || c.includes('gig') || c.includes('show') || c.includes('festival');
  }

  function statusPill(status) {
    return `<span class="${CC.STATUS_CLASS[status] || 'st-badge st-dalam-rencana'}">${esc(status || 'Terjadwal')}</span>`;
  }

  function renderCategoryFilter() {
    const sel = document.getElementById('sc-category');
    if (!sel) return;
    const allCats = Array.from(new Set([
      ...DEFAULT_CATEGORIES,
      ...getSchedules().map((x) => x.category).filter(Boolean),
    ]));
    const cur = filters.category;
    sel.innerHTML = `<option value="ALL">Semua kategori</option>` +
      allCats.map((c) => `<option value="${esc(c)}" ${cur === c ? 'selected' : ''}>${esc(c)}</option>`).join('');
  }

  function renderCalendar() {
    const titleEl = document.getElementById('sc-cal-title');
    const gridEl = document.getElementById('sc-cal-grid');
    if (!titleEl || !gridEl) return;

    titleEl.textContent = `${MONTH_NAMES[calMonth]} ${calYear}`;
    const todayIso = new Date().toISOString().slice(0, 10);
    const firstDay = new Date(calYear, calMonth, 1);
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    // Monday=0 .. Sunday=6
    const startOffset = (firstDay.getDay() + 6) % 7;

    const list = getSchedules();
    const cells = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push(`<div class="min-h-[72px] sm:min-h-[86px] rounded-xl opacity-30 ui-subtle"></div>`);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayItems = list.filter((s) => s.date === iso).sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
      const isToday = iso === todayIso;
      const borderStyle = isToday ? 'border: 1.5px solid var(--accent-solid);' : 'border: 1px solid var(--border);';

      cells.push(`
        <div class="min-h-[72px] sm:min-h-[86px] rounded-xl p-1.5 flex flex-col gap-1 overflow-hidden" style="${borderStyle}">
          <div class="flex items-center justify-between gap-1">
            <span class="font-mono text-[11px] font-semibold ${isToday ? 'underline' : 'txt-muted'}">${day}</span>
            ${canEdit() ? `<button type="button" onclick="SC.openModalForm(null, '${iso}')" title="Tambah di ${iso}" aria-label="Tambah jadwal tanggal ${iso}" class="text-[11px] leading-none txt-muted hover:opacity-80 px-1">+</button>` : ''}
          </div>
          <div class="space-y-1 overflow-hidden">
            ${dayItems.slice(0, 2).map((ev) => {
              const dot = CAT_COLORS[ev.category] || '#94A3B8';
              return `<button type="button" onclick="SC.openModalForm('${esc(ev.id)}')" class="w-full text-left rounded-md px-1.5 py-0.5 text-[10px] font-semibold truncate ui-subtle hover:opacity-85 transition" title="${esc(ev.title)} (${esc(ev.category)})">
                <span class="inline-block w-1.5 h-1.5 rounded-full mr-1 align-middle" style="background:${dot};"></span>${esc(ev.title)}
              </button>`;
            }).join('')}
            ${dayItems.length > 2 ? `<p class="text-[9px] font-mono txt-muted px-1">+${dayItems.length - 2} lagi</p>` : ''}
          </div>
        </div>`);
    }
    gridEl.innerHTML = cells.join('');
  }

  function renderSchedule() {
    const list = getSchedules();
    const todayIso = new Date().toISOString().slice(0, 10);

    document.getElementById('sc-stat-total').textContent = list.length;
    document.getElementById('sc-stat-upcoming').textContent = list.filter((s) => s.status !== 'Batal' && s.status !== 'Selesai' && (!s.date || s.date >= todayIso)).length;
    document.getElementById('sc-stat-gigs').textContent = list.filter((s) => isRevenueCategory(s.category)).length;
    document.getElementById('sc-stat-done').textContent = list.filter((s) => s.status === 'Selesai').length;

    renderCategoryFilter();
    renderCalendar();

    const q = (filters.search || '').trim().toLowerCase();
    const filtered = list.filter((s) => {
      if (filters.category !== 'ALL' && s.category !== filters.category) return false;
      if (filters.status !== 'ALL' && s.status !== filters.status) return false;
      if (q && !`${s.title} ${s.category} ${s.location || ''} ${s.pic || ''} ${s.notes || ''}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => {
      const cmp = String(a.date || '').localeCompare(String(b.date || ''));
      return cmp !== 0 ? cmp : String(a.time || '').localeCompare(String(b.time || ''));
    });

    document.getElementById('sc-table-count').textContent = `${filtered.length} jadwal`;

    const tbody = document.getElementById('sc-tbody');
    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="py-10 text-center text-xs txt-muted">Belum ada jadwal yang cocok dengan filter ini.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map((s) => {
      const dot = CAT_COLORS[s.category] || '#94A3B8';
      const showIncomeBtn = isRevenueCategory(s.category);
      return `
        <tr class="border-b" style="border-color: var(--border);">
          <td class="py-3 pr-3 font-mono text-xs whitespace-nowrap">
            <p class="font-semibold">${esc(formatDateID(s.date))}</p>
            ${s.time ? `<p class="text-[11px] txt-muted">${esc(s.time)}</p>` : ''}
          </td>
          <td class="py-3 px-2 min-w-[180px]">
            <p class="font-semibold text-xs sm:text-sm">${esc(s.title)}</p>
            ${s.notes ? `<p class="text-[11px] txt-muted truncate max-w-[260px]">${esc(s.notes)}</p>` : ''}
          </td>
          <td class="py-3 px-2 whitespace-nowrap text-xs">
            <span class="inline-flex items-center gap-1.5">
              <span class="w-2 h-2 rounded-full flex-shrink-0" style="background:${dot};"></span>
              <span>${esc(s.category || 'Agenda')}</span>
            </span>
          </td>
          <td class="py-3 px-2 text-xs">
            <p class="truncate max-w-[180px]">${esc(s.location || '-')}</p>
            ${s.pic ? `<p class="text-[11px] txt-muted truncate max-w-[180px]">PIC: ${esc(s.pic)}</p>` : ''}
          </td>
          <td class="py-3 px-2 whitespace-nowrap">
            ${canEdit()
              ? `<select onchange="SC.quickStatus('${esc(s.id)}', this.value)" aria-label="Status ${esc(s.title)}" class="rounded-lg px-2 py-1 text-[11px] font-semibold">
                  ${STATUS_LIST.map((st) => `<option value="${st}" ${s.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                </select>`
              : statusPill(s.status)
            }
          </td>
          <td class="py-3 pl-2 text-right whitespace-nowrap">
            <div class="inline-flex items-center gap-1">
              ${showIncomeBtn && canEdit() ? `<a href="finance.html?event=${encodeURIComponent(s.id)}" class="ui-btn-outline rounded-lg px-2 py-1 text-[11px] font-semibold" title="Catat pemasukan di Finance">+ Pemasukan</a>` : ''}
              ${canEdit()
                ? `<button type="button" onclick="SC.openModalForm('${esc(s.id)}')" class="ui-btn-outline rounded-lg px-2 py-1 text-[11px] font-semibold">Edit</button>
                   <button type="button" onclick="SC.confirmDelete('${esc(s.id)}')" class="rounded-lg px-2 py-1 text-[11px] font-semibold text-red-500 hover:bg-red-500/10">Hapus</button>`
                : `<button type="button" onclick="SC.openModalForm('${esc(s.id)}')" class="ui-btn-outline rounded-lg px-2 py-1 text-[11px] font-semibold">Detail</button>`
              }
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  function shiftMonth(delta) {
    calMonth += delta;
    if (calMonth < 0) { calMonth = 11; calYear -= 1; }
    if (calMonth > 11) { calMonth = 0; calYear += 1; }
    renderCalendar();
  }

  function jumpToday() {
    const now = new Date();
    calYear = now.getFullYear();
    calMonth = now.getMonth();
    renderCalendar();
  }

  function openModalForm(id = null, presetDate = '') {
    const existing = id ? getSchedules().find((x) => x.id === id) : null;
    if (!canEdit()) {
      if (!existing) return;
      CC.openModal(`
        <div class="space-y-4">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="font-mono text-xs txt-muted">${esc(formatDateID(existing.date))}${existing.time ? ' ' + esc(existing.time) : ''} | ${esc(existing.category)}</p>
              <h3 class="font-display font-bold text-lg mt-1">${esc(existing.title)}</h3>
            </div>
            <button type="button" onclick="CC.closeModal()" aria-label="Tutup" class="w-9 h-9 rounded-full ui-subtle">✕</button>
          </div>
          <div>${statusPill(existing.status)}</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div class="ui-subtle rounded-xl p-3"><p class="txt-muted">Lokasi</p><p class="font-semibold mt-0.5">${esc(existing.location || '-')}</p></div>
            <div class="ui-subtle rounded-xl p-3"><p class="txt-muted">PIC</p><p class="font-semibold mt-0.5">${esc(existing.pic || '-')}</p></div>
          </div>
          ${existing.notes ? `<p class="text-sm txt-sub leading-relaxed">${esc(existing.notes)}</p>` : ''}
          <div class="flex justify-end"><button type="button" onclick="CC.closeModal()" class="ui-btn-outline rounded-xl px-4 py-2 text-xs font-semibold">Tutup</button></div>
        </div>`);
      return;
    }

    const todayIso = new Date().toISOString().slice(0, 10);
    const sc = existing || {
      id: '',
      title: '',
      category: 'Panggungan',
      date: presetDate || todayIso,
      time: '',
      location: '',
      status: 'Terjadwal',
      pic: '',
      notes: '',
    };
    const isCustomCat = sc.category && !DEFAULT_CATEGORIES.includes(sc.category);

    CC.openModal(`
      <div class="flex items-center justify-between mb-4">
        <h3 class="font-display font-bold text-lg">${existing ? 'Edit Jadwal' : 'Tambah Jadwal'}</h3>
        <button type="button" onclick="CC.closeModal()" aria-label="Tutup" class="w-9 h-9 rounded-full ui-subtle">✕</button>
      </div>
      <form onsubmit="SC.saveItem(event, '${esc(id || '')}')" class="space-y-3 text-sm">
        <div>
          <label for="sc-title" class="block text-xs txt-sub mb-1">Nama agenda</label>
          <input id="sc-title" required value="${esc(sc.title)}" placeholder="Contoh: Festival Jogja, Meeting Sponsor" class="w-full min-h-[42px] rounded-xl px-3" />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label for="sc-cat" class="block text-xs txt-sub mb-1">Kategori</label>
            <select id="sc-cat" onchange="SC.onCategoryChange(this.value)" class="w-full min-h-[42px] rounded-xl px-3">
              ${DEFAULT_CATEGORIES.map((c) => `<option value="${esc(c)}" ${!isCustomCat && sc.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              <option value="${OTHER_VALUE}" ${isCustomCat ? 'selected' : ''}>Lainnya (isi sendiri)</option>
            </select>
          </div>
          <div>
            <label for="sc-status-in" class="block text-xs txt-sub mb-1">Status</label>
            <select id="sc-status-in" class="w-full min-h-[42px] rounded-xl px-3">
              ${STATUS_LIST.map((st) => `<option value="${st}" ${sc.status === st ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
          </div>
        </div>
        <div id="sc-cat-custom-wrap" class="${isCustomCat ? '' : 'hidden'}">
          <label for="sc-cat-custom" class="block text-xs txt-sub mb-1">Kategori lainnya</label>
          <input id="sc-cat-custom" ${isCustomCat ? 'required' : ''} value="${isCustomCat ? esc(sc.category) : ''}" placeholder="Contoh: Interview, Pemotretan, Press Junket" class="w-full min-h-[42px] rounded-xl px-3" />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label for="sc-date" class="block text-xs txt-sub mb-1">Tanggal</label>
            <input id="sc-date" type="date" required value="${esc(sc.date)}" class="w-full min-h-[42px] rounded-xl px-3" />
          </div>
          <div>
            <label for="sc-time" class="block text-xs txt-sub mb-1">Jam (opsional)</label>
            <input id="sc-time" type="time" value="${esc(sc.time || '')}" class="w-full min-h-[42px] rounded-xl px-3" />
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label for="sc-loc" class="block text-xs txt-sub mb-1">Lokasi / link</label>
            <input id="sc-loc" value="${esc(sc.location || '')}" placeholder="Venue atau Google Meet" class="w-full min-h-[42px] rounded-xl px-3" />
          </div>
          <div>
            <label for="sc-pic" class="block text-xs txt-sub mb-1">PIC</label>
            <input id="sc-pic" value="${esc(sc.pic || '')}" placeholder="Nama penanggung jawab" class="w-full min-h-[42px] rounded-xl px-3" />
          </div>
        </div>
        <div>
          <label for="sc-notes" class="block text-xs txt-sub mb-1">Catatan (opsional)</label>
          <textarea id="sc-notes" rows="2" class="w-full rounded-xl px-3 py-2">${esc(sc.notes || '')}</textarea>
        </div>
        <div class="flex items-center justify-between pt-3 border-t" style="border-color: var(--border);">
          ${existing && isRevenueCategory(sc.category)
            ? `<a href="finance.html?event=${encodeURIComponent(existing.id)}" class="text-xs font-semibold hover:underline">+ Catat pemasukan di Finance</a>`
            : '<span></span>'}
          <div class="flex gap-2">
            <button type="button" onclick="CC.closeModal()" class="ui-btn-outline rounded-xl px-4 py-2 text-xs font-semibold">Batal</button>
            <button type="submit" class="ui-btn-primary rounded-xl px-4 py-2 text-xs font-semibold">Simpan</button>
          </div>
        </div>
      </form>`);
  }

  function onCategoryChange(val) {
    const wrap = document.getElementById('sc-cat-custom-wrap');
    const inp = document.getElementById('sc-cat-custom');
    if (!wrap || !inp) return;
    const isOther = val === OTHER_VALUE;
    wrap.classList.toggle('hidden', !isOther);
    inp.required = isOther;
    if (isOther) inp.focus();
    else inp.value = '';
  }

  async function saveItem(e, id) {
    e.preventDefault();
    if (!CC.requireAdmin(false)) return;
    const selectedCat = document.getElementById('sc-cat').value;
    let finalCategory = selectedCat;
    if (selectedCat === OTHER_VALUE) {
      const customInp = document.getElementById('sc-cat-custom');
      finalCategory = (customInp ? customInp.value : '').trim();
      if (!finalCategory) {
        CC.showToast('Isi nama kategori lainnya.', 'error');
        if (customInp) customInp.focus();
        return;
      }
    }

    const payload = {
      id: id || 'sch_' + Date.now(),
      title: document.getElementById('sc-title').value.trim(),
      category: finalCategory,
      status: document.getElementById('sc-status-in').value,
      date: document.getElementById('sc-date').value,
      time: document.getElementById('sc-time').value,
      location: document.getElementById('sc-loc').value.trim(),
      pic: document.getElementById('sc-pic').value.trim(),
      notes: document.getElementById('sc-notes').value.trim(),
    };

    const list = getSchedules();
    if (id) {
      const i = list.findIndex((x) => x.id === id);
      if (i !== -1) list[i] = payload;
    } else {
      list.push(payload);
    }

    // Jump calendar to the saved item's month if newly added
    if (!id && payload.date) {
      const d = new Date(payload.date + 'T00:00:00');
      if (!isNaN(d.getTime())) { calYear = d.getFullYear(); calMonth = d.getMonth(); }
    }

    CC.saveState('Simpan schedule');
    if (CC.hasScheduleTable() && CC.getClient()) {
      const { error } = await CC.getClient().from('schedules').upsert({
        id: payload.id,
        title: payload.title,
        category: payload.category,
        event_date: payload.date,
        event_time: payload.time || '',
        location: payload.location || '',
        status: payload.status,
        pic: payload.pic || '',
        notes: payload.notes || '',
        updated_at: new Date().toISOString(),
        updated_by: CC.getUser()?.email || '',
      }, { onConflict: 'id' });
      if (error) CC.showToast('Sync tabel schedules gagal: ' + error.message, 'error');
    }
    renderSchedule();
    CC.closeModal();
    CC.showToast('Jadwal disimpan.');
  }

  async function quickStatus(id, status) {
    if (!CC.requireAdmin(false)) return;
    const sc = getSchedules().find((x) => x.id === id);
    if (!sc) return;
    sc.status = status;
    CC.saveState('Status schedule');
    if (CC.hasScheduleTable() && CC.getClient()) {
      await CC.getClient().from('schedules').update({
        status,
        updated_at: new Date().toISOString(),
        updated_by: CC.getUser()?.email || '',
      }).eq('id', id);
    }
    renderSchedule();
    CC.showToast(`Status: ${status}`);
  }

  function confirmDelete(id) {
    if (!CC.requireAdmin(false)) return;
    const sc = getSchedules().find((x) => x.id === id);
    if (!sc) return;
    CC.openModal(`
      <div class="space-y-4">
        <h3 class="font-display font-bold text-lg">Hapus jadwal ini?</h3>
        <p class="text-sm txt-sub"><strong>${esc(sc.title)}</strong> (${esc(formatDateID(sc.date))}) akan dihapus dari Schedule dan cloud.</p>
        <div class="flex justify-end gap-2 pt-3 border-t" style="border-color: var(--border);">
          <button type="button" onclick="CC.closeModal()" class="ui-btn-outline rounded-xl px-4 py-2 text-xs font-semibold">Batal</button>
          <button type="button" onclick="SC.deleteItem('${esc(sc.id)}')" class="rounded-xl bg-red-600 text-white px-4 py-2 text-xs font-semibold">Ya, hapus</button>
        </div>
      </div>`);
  }

  async function deleteItem(id) {
    if (!CC.requireAdmin(false)) return;
    S().schedules = getSchedules().filter((x) => x.id !== id);
    CC.saveState('Hapus schedule');
    if (CC.hasScheduleTable() && CC.getClient()) {
      await CC.getClient().from('schedules').delete().eq('id', id);
    }
    renderSchedule();
    CC.closeModal();
    CC.showToast('Jadwal dihapus.', 'info');
  }

  window.SC = {
    setFilter: (k, v) => { filters[k] = v; renderSchedule(); },
    resetFilters: () => {
      filters = { category: 'ALL', status: 'ALL', search: '' };
      document.getElementById('sc-category').value = 'ALL';
      document.getElementById('sc-status').value = 'ALL';
      document.getElementById('sc-search').value = '';
      renderSchedule();
    },
    shiftMonth,
    jumpToday,
    openModalForm,
    onCategoryChange,
    saveItem,
    quickStatus,
    confirmDelete,
    deleteItem,
  };

  document.addEventListener('DOMContentLoaded', () => {
    window.renderCurrentPage = () => renderSchedule();
    CC.bootPage('schedule', () => renderSchedule());
  });
})();
