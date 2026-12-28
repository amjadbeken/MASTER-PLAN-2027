// COLORCODE 2027 - Finance Ledger (Supabase + Realtime + KAS/Credit + CSV Export)
(function () {
  'use strict';

  const INCOME_CATEGORIES = ['Panggung / Event', 'Penjualan Merch', 'Royalti Digital'];
  const EXPENSE_CATEGORIES = ['Produksi & MV', 'Fee & Latihan', 'Operasional & Konsumsi', 'Transport & Logistik', 'Alat & Merch'];
  const OTHER_CATEGORY_VALUE = '__OTHER__';
  const MONTH_NAMES = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  let transactions = [];
  let dbReady = true;
  let dbErrorMsg = '';
  let financeChannel = null;

  let filters = {
    year: 'ALL',      // 'ALL' or 'YYYY'
    month: 'ALL',     // 'ALL' or '01'..'12'
    type: 'ALL',      // 'ALL' | 'income' | 'expense'
    category: 'ALL',
    status: 'ALL',    // 'ALL' | 'kas' | 'credit'
    search: '',
  };
  let sortState = { key: 'tx_date', dir: 'desc' };

  const esc = (v) => CC.esc(v);
  const canEdit = () => CC.isAdmin();

  function rp(n) {
    const num = Number(n) || 0;
    const sign = num < 0 ? '-' : '';
    return sign + 'Rp ' + Math.abs(Math.round(num)).toLocaleString('id-ID');
  }

  function formatDateID(iso) {
    if (!iso) return '-';
    const d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return iso;
    return `${d.getDate()} ${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
  }

  function monthKeyFromDate(iso) {
    return String(iso || '').slice(0, 7);
  }

  function yearFromDate(iso) {
    return String(iso || '').slice(0, 4);
  }

  function monthNumFromDate(iso) {
    return String(iso || '').slice(5, 7);
  }

  function formatMonthLabel(ym) {
    const [y, m] = String(ym || '').split('-');
    const idx = Number(m) - 1;
    if (!y || idx < 0 || idx > 11) return ym;
    return `${MONTH_NAMES[idx]} ${y}`;
  }

  async function loadTransactions() {
    const client = CC.getClient();
    const statusBanner = document.getElementById('fin-db-banner');
    if (!client) return;

    const { data, error } = await client
      .from('finance_transactions')
      .select('id, tx_type, category, wallet_status, title, amount, tx_date, notes, updated_by, updated_at')
      .order('tx_date', { ascending: false });

    if (error) {
      dbReady = false;
      dbErrorMsg = error.message;
      transactions = [];
      if (statusBanner) {
        statusBanner.classList.remove('hidden');
        statusBanner.innerHTML = `Tabel <code>public.finance_transactions</code> belum aktif di Supabase. Jalankan file <strong>supabase_finance_setup.sql</strong> di SQL Editor Supabase, lalu muat ulang halaman ini. <span class="font-mono text-[11px] opacity-80">(${esc(error.message)})</span>`;
      }
      renderFinance();
      return;
    }

    dbReady = true;
    dbErrorMsg = '';
    if (statusBanner) statusBanner.classList.add('hidden');
    transactions = (data || []).map((r) => ({ ...r, amount: Number(r.amount) || 0 }));
    renderPeriodOptions();
    renderFinance();

    if (!financeChannel) {
      financeChannel = client
        .channel('finance_tx_live')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'finance_transactions' }, () => {
          loadTransactions();
        })
        .subscribe();
    }
  }

  function renderPeriodOptions() {
    const yearSel = document.getElementById('fin-year');
    if (yearSel) {
      const years = Array.from(new Set(transactions.map((t) => yearFromDate(t.tx_date)).filter((y) => /^\d{4}$/.test(y)))).sort().reverse();
      const curY = filters.year;
      yearSel.innerHTML = `<option value="ALL">Semua tahun</option>` +
        years.map((y) => `<option value="${y}" ${curY === y ? 'selected' : ''}>${y}</option>`).join('');
    }
    const monthSel = document.getElementById('fin-month');
    if (monthSel) {
      const curM = filters.month;
      monthSel.innerHTML = `<option value="ALL">Semua bulan</option>` +
        MONTH_NAMES.map((name, idx) => {
          const val = String(idx + 1).padStart(2, '0');
          return `<option value="${val}" ${curM === val ? 'selected' : ''}>${name}</option>`;
        }).join('');
    }
  }

  function renderCategoryOptions() {
    const sel = document.getElementById('fin-category');
    if (!sel) return;
    const allCats = Array.from(new Set([
      ...INCOME_CATEGORIES,
      ...EXPENSE_CATEGORIES,
      ...transactions.map((t) => t.category).filter(Boolean),
    ]));
    const cur = filters.category;
    sel.innerHTML = `<option value="ALL">Semua kategori</option>` +
      allCats.map((c) => `<option value="${esc(c)}" ${cur === c ? 'selected' : ''}>${esc(c)}</option>`).join('');
  }

  function getMonthScopedRows() {
    return transactions.filter((t) => {
      if (filters.year !== 'ALL' && yearFromDate(t.tx_date) !== filters.year) return false;
      if (filters.month !== 'ALL' && monthNumFromDate(t.tx_date) !== filters.month) return false;
      return true;
    });
  }

  function getFilteredRows() {
    const q = (filters.search || '').trim().toLowerCase();
    const rows = getMonthScopedRows().filter((t) => {
      if (filters.type !== 'ALL' && t.tx_type !== filters.type) return false;
      if (filters.category !== 'ALL' && t.category !== filters.category) return false;
      if (filters.status !== 'ALL' && t.wallet_status !== filters.status) return false;
      if (q && !`${t.title} ${t.category} ${t.notes || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });

    rows.sort((a, b) => {
      let va = a[sortState.key];
      let vb = b[sortState.key];
      if (sortState.key === 'amount') { va = Number(va) || 0; vb = Number(vb) || 0; }
      else { va = String(va || '').toLowerCase(); vb = String(vb || '').toLowerCase(); }
      if (va < vb) return sortState.dir === 'asc' ? -1 : 1;
      if (va > vb) return sortState.dir === 'asc' ? 1 : -1;
      return 0;
    });
    return rows;
  }

  function renderFinance() {
    renderCategoryOptions();
    const scoped = getMonthScopedRows();

    const incKas = scoped.filter((t) => t.tx_type === 'income' && t.wallet_status === 'kas').reduce((s, t) => s + t.amount, 0);
    const incCredit = scoped.filter((t) => t.tx_type === 'income' && t.wallet_status === 'credit').reduce((s, t) => s + t.amount, 0);
    const totalExpense = scoped.filter((t) => t.tx_type === 'expense').reduce((s, t) => s + t.amount, 0);

    const saldoKas = incKas - totalExpense;
    const saldoCredit = incCredit;
    const saldoTotal = saldoKas + saldoCredit;
    const totalIncome = incKas + incCredit;

    document.getElementById('fin-saldo-kas').textContent = rp(saldoKas);
    document.getElementById('fin-saldo-kas-sub').textContent = `Masuk ${rp(incKas)} | Keluar ${rp(totalExpense)}`;
    document.getElementById('fin-saldo-credit').textContent = rp(saldoCredit);
    document.getElementById('fin-saldo-credit-sub').textContent = `${scoped.filter((t) => t.tx_type === 'income' && t.wallet_status === 'credit').length} transaksi DP belum cair`;
    document.getElementById('fin-saldo-total').textContent = rp(saldoTotal);
    document.getElementById('fin-saldo-total-sub').textContent = `Pemasukan ${rp(totalIncome)} | Pengeluaran ${rp(totalExpense)}`;

    // Monthly Income & Expense recap with category breakdown
    const recapEl = document.getElementById('fin-monthly-recap');
    if (recapEl) {
      if (!dbReady) {
        recapEl.innerHTML = `<p class="text-xs txt-muted">Database finance belum aktif.</p>`;
      } else {
        const monthKeys = Array.from(new Set(scoped.map((t) => monthKeyFromDate(t.tx_date)).filter(Boolean))).sort().reverse();
        if (!monthKeys.length) {
          recapEl.innerHTML = `<p class="text-xs txt-muted">Belum ada transaksi untuk diringkas.</p>`;
        } else {
          recapEl.innerHTML = monthKeys.map((ym, idx) => {
            const mRows = scoped.filter((t) => monthKeyFromDate(t.tx_date) === ym);
            const mIncRows = mRows.filter((t) => t.tx_type === 'income');
            const mExpRows = mRows.filter((t) => t.tx_type === 'expense');
            const mInc = mIncRows.reduce((s, t) => s + t.amount, 0);
            const mIncKas = mIncRows.filter((t) => t.wallet_status === 'kas').reduce((s, t) => s + t.amount, 0);
            const mIncCredit = mIncRows.filter((t) => t.wallet_status === 'credit').reduce((s, t) => s + t.amount, 0);
            const mExp = mExpRows.reduce((s, t) => s + t.amount, 0);
            const mNet = mInc - mExp;

            const groupByCat = (list) => {
              const map = {};
              list.forEach((t) => {
                const k = t.category || 'Lainnya';
                if (!map[k]) map[k] = { cat: k, total: 0, count: 0 };
                map[k].total += t.amount;
                map[k].count += 1;
              });
              return Object.values(map).sort((a, b) => b.total - a.total);
            };
            const incCats = groupByCat(mIncRows);
            const expCats = groupByCat(mExpRows);

            const catRowsHtml = (items, totalAmt, barColor) => {
              if (!items.length) return `<p class="text-xs txt-muted">Tidak ada transaksi.</p>`;
              return items.map((it) => {
                const pct = totalAmt > 0 ? Math.round((it.total / totalAmt) * 100) : 0;
                return `
                  <div class="space-y-1">
                    <div class="flex items-center justify-between gap-2 text-xs">
                      <span class="truncate">${esc(it.cat)} <span class="txt-muted">(${it.count})</span></span>
                      <span class="font-mono font-semibold flex-shrink-0">${rp(it.total)} <span class="txt-muted">${pct}%</span></span>
                    </div>
                    <div class="h-1.5 w-full rounded-full ui-subtle overflow-hidden">
                      <div class="h-full rounded-full" style="width:${pct}%; background:${barColor};"></div>
                    </div>
                  </div>`;
              }).join('');
            };

            const netCls = mNet >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400';
            return `
              <details ${idx === 0 ? 'open' : ''} class="rounded-xl border overflow-hidden" style="border-color: var(--border);">
                <summary class="cursor-pointer select-none px-4 py-3 flex flex-wrap items-center justify-between gap-3 ui-subtle">
                  <div class="min-w-0">
                    <p class="font-display font-bold text-sm">${esc(formatMonthLabel(ym))}</p>
                    <p class="text-[11px] font-mono txt-muted">${mRows.length} transaksi (${mIncRows.length} masuk, ${mExpRows.length} keluar)</p>
                  </div>
                  <div class="flex flex-wrap items-center gap-4 text-xs font-mono">
                    <div>
                      <span class="txt-muted block text-[10px]">Pemasukan</span>
                      <span class="font-semibold text-emerald-600 dark:text-emerald-400">${rp(mInc)}</span>
                    </div>
                    <div>
                      <span class="txt-muted block text-[10px]">Pengeluaran</span>
                      <span class="font-semibold text-red-600 dark:text-red-400">${rp(mExp)}</span>
                    </div>
                    <div>
                      <span class="txt-muted block text-[10px]">Selisih</span>
                      <span class="font-semibold ${netCls}">${mNet >= 0 ? '+' : ''}${rp(mNet)}</span>
                    </div>
                  </div>
                </summary>
                <div class="p-4 grid grid-cols-1 md:grid-cols-2 gap-5 border-t" style="border-color: var(--border);">
                  <div class="space-y-2.5">
                    <div class="flex items-center justify-between gap-2 pb-1.5 border-b" style="border-color: var(--border);">
                      <p class="text-xs font-bold">Rincian Pemasukan</p>
                      <p class="text-[11px] font-mono txt-muted">KAS ${rp(mIncKas)} | DP ${rp(mIncCredit)}</p>
                    </div>
                    <div class="space-y-2.5">${catRowsHtml(incCats, mInc, '#22C55E')}</div>
                  </div>
                  <div class="space-y-2.5">
                    <div class="flex items-center justify-between gap-2 pb-1.5 border-b" style="border-color: var(--border);">
                      <p class="text-xs font-bold">Rincian Pengeluaran</p>
                      <p class="text-[11px] font-mono txt-muted">100% dari KAS</p>
                    </div>
                    <div class="space-y-2.5">${catRowsHtml(expCats, mExp, '#EF4444')}</div>
                  </div>
                </div>
              </details>`;
          }).join('');
        }
      }
    }

    // Sort indicators
    document.querySelectorAll('[data-sort]').forEach((th) => {
      const arrow = th.querySelector('.sort-ind');
      if (!arrow) return;
      if (th.dataset.sort === sortState.key) arrow.textContent = sortState.dir === 'asc' ? ' ▲' : ' ▼';
      else arrow.textContent = '';
    });

    const rows = getFilteredRows();
    const sumFilteredInc = rows.filter((t) => t.tx_type === 'income').reduce((s, t) => s + t.amount, 0);
    const sumFilteredExp = rows.filter((t) => t.tx_type === 'expense').reduce((s, t) => s + t.amount, 0);
    document.getElementById('fin-table-summary').textContent = `${rows.length} baris | Masuk ${rp(sumFilteredInc)} | Keluar ${rp(sumFilteredExp)}`;

    const tbody = document.getElementById('fin-tbody');
    if (!dbReady) {
      tbody.innerHTML = `<tr><td colspan="6" class="py-10 text-center text-xs txt-muted">Database finance belum dibuat. Jalankan <code>supabase_finance_setup.sql</code> di Supabase.</td></tr>`;
      return;
    }
    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="py-10 text-center text-xs txt-muted">Belum ada transaksi yang cocok dengan filter ini.</td></tr>`;
      return;
    }

    tbody.innerHTML = rows.map((t) => {
      const isInc = t.tx_type === 'income';
      const isCredit = isInc && t.wallet_status === 'credit';
      const statusBadge = isCredit
        ? `<span class="st-badge st-berjalan">Credit / DP</span>`
        : `<span class="st-badge st-terkonfirmasi">KAS</span>`;
      const amtCls = isInc ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400';
      const statusToggleBtn = isInc
        ? (isCredit
            ? `<button type="button" onclick="FN.toggleStatus('${esc(t.id)}','kas')" class="ui-btn-outline rounded-lg px-2 py-1 text-[11px] font-semibold">Cairkan</button>`
            : `<button type="button" onclick="FN.toggleStatus('${esc(t.id)}','credit')" class="ui-btn-outline rounded-lg px-2 py-1 text-[11px] txt-muted" title="Pindah ke Credit/DP">DP</button>`)
        : '';
      return `
        <tr class="border-b" style="border-color: var(--border);">
          <td class="py-3 pr-3 font-mono text-xs txt-muted whitespace-nowrap">${esc(formatDateID(t.tx_date))}</td>
          <td class="py-3 px-2 min-w-[180px]">
            <p class="font-semibold text-xs sm:text-sm">${esc(t.title)}</p>
            ${t.notes ? `<p class="text-[11px] txt-muted truncate max-w-[260px]">${esc(t.notes)}</p>` : ''}
          </td>
          <td class="py-3 px-2 text-xs whitespace-nowrap">${esc(t.category)}</td>
          <td class="py-3 px-2 whitespace-nowrap">${statusBadge}</td>
          <td class="py-3 px-2 font-mono text-xs font-semibold text-right whitespace-nowrap ${amtCls}">${isInc ? '+' : '-'}${rp(t.amount)}</td>
          <td class="py-3 pl-2 text-right whitespace-nowrap">
            ${canEdit()
              ? `<div class="inline-flex items-center gap-1">
                  ${statusToggleBtn}
                  <button type="button" onclick="FN.openModalForm('${esc(t.id)}')" class="ui-btn-outline rounded-lg px-2 py-1 text-[11px] font-semibold">Edit</button>
                  <button type="button" onclick="FN.confirmDelete('${esc(t.id)}')" class="rounded-lg px-2 py-1 text-[11px] font-semibold text-red-500 hover:bg-red-500/10">Hapus</button>
                </div>`
              : `<span class="text-[11px] txt-muted">-</span>`
            }
          </td>
        </tr>`;
    }).join('');
  }

  function sortBy(key) {
    if (sortState.key === key) sortState.dir = sortState.dir === 'asc' ? 'desc' : 'asc';
    else { sortState.key = key; sortState.dir = key === 'tx_date' || key === 'amount' ? 'desc' : 'asc'; }
    renderFinance();
  }

  function getScheduleEvents() {
    const list = Array.isArray(CC.getState().schedules) ? CC.getState().schedules : [];
    return [...list].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  }

  function openModalForm(id = null, presetEventId = '') {
    if (!CC.requireAdmin(false)) return;
    const existing = id ? transactions.find((t) => t.id === id) : null;
    const events = getScheduleEvents();
    const presetEv = presetEventId ? events.find((ev) => ev.id === presetEventId) : null;
    const today = new Date().toISOString().slice(0, 10);
    const defaultYear = filters.year !== 'ALL' ? filters.year : today.slice(0, 4);
    const defaultDate = filters.month !== 'ALL' ? `${defaultYear}-${filters.month}-01` : (filters.year !== 'ALL' ? `${defaultYear}-${today.slice(5)}` : today);
    const tx = existing || {
      tx_type: 'income',
      category: 'Panggung / Event',
      wallet_status: 'kas',
      title: presetEv ? `Fee ${presetEv.title}` : '',
      amount: '',
      tx_date: presetEv?.date || defaultDate,
      notes: presetEv ? `Event: ${presetEv.title}${presetEv.location ? ' (' + presetEv.location + ')' : ''}` : '',
    };

    const cats = tx.tx_type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    const isCustomCat = tx.category && !cats.includes(tx.category);
    CC.openModal(`
      <div class="flex items-center justify-between mb-4">
        <h3 class="font-display font-bold text-lg">${existing ? 'Edit Transaksi' : 'Tambah Transaksi'}</h3>
        <button type="button" onclick="CC.closeModal()" aria-label="Tutup" class="w-9 h-9 rounded-full ui-subtle">✕</button>
      </div>
      <form onsubmit="FN.saveTx(event, '${esc(id || '')}')" class="space-y-3 text-sm">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label for="fx-type" class="block text-xs txt-sub mb-1">Jenis</label>
            <select id="fx-type" onchange="FN.onTypeChange(this.value)" class="w-full min-h-[42px] rounded-xl px-3">
              <option value="income" ${tx.tx_type === 'income' ? 'selected' : ''}>Pemasukan</option>
              <option value="expense" ${tx.tx_type === 'expense' ? 'selected' : ''}>Pengeluaran</option>
            </select>
          </div>
          <div>
            <label for="fx-cat" class="block text-xs txt-sub mb-1">Kategori</label>
            <select id="fx-cat" onchange="FN.onCategoryChange(this.value)" class="w-full min-h-[42px] rounded-xl px-3">
              ${cats.map((c) => `<option value="${esc(c)}" ${!isCustomCat && tx.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              <option value="${OTHER_CATEGORY_VALUE}" ${isCustomCat ? 'selected' : ''}>Lainnya (isi sendiri)</option>
            </select>
          </div>
        </div>
        <div id="fx-cat-custom-wrap" class="${isCustomCat ? '' : 'hidden'}">
          <label for="fx-cat-custom" class="block text-xs txt-sub mb-1">Kategori lainnya</label>
          <input id="fx-cat-custom" ${isCustomCat ? 'required' : ''} value="${isCustomCat ? esc(tx.category) : ''}" placeholder="Contoh: Endorsement, Sewa Studio, Donasi" class="w-full min-h-[42px] rounded-xl px-3" />
        </div>
        <div id="fx-schedule-wrap" class="${tx.tx_type === 'income' && events.length ? '' : 'hidden'}">
          <label for="fx-schedule-ev" class="block text-xs txt-sub mb-1">Terkait jadwal di Schedule (opsional)</label>
          <select id="fx-schedule-ev" onchange="FN.onScheduleEventChange(this.value)" class="w-full min-h-[42px] rounded-xl px-3">
            <option value="">-- Tidak terkait event tertentu --</option>
            ${events.map((ev) => `<option value="${esc(ev.id)}" ${presetEventId === ev.id ? 'selected' : ''}>[${esc(ev.category || 'Agenda')}] ${esc(ev.title)} (${esc(ev.date || '-')})</option>`).join('')}
          </select>
        </div>
        <div>
          <label for="fx-title" class="block text-xs txt-sub mb-1">Nama transaksi</label>
          <input id="fx-title" required value="${esc(tx.title)}" placeholder="Contoh: DP Festival, Royalti, Mixing" class="w-full min-h-[42px] rounded-xl px-3" />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label for="fx-amount" class="block text-xs txt-sub mb-1">Nominal (Rp)</label>
            <input id="fx-amount" type="number" min="0" step="1" required value="${tx.amount}" class="w-full min-h-[42px] rounded-xl px-3 font-mono" />
          </div>
          <div>
            <label for="fx-date" class="block text-xs txt-sub mb-1">Tanggal</label>
            <input id="fx-date" type="date" required value="${esc(tx.tx_date)}" class="w-full min-h-[42px] rounded-xl px-3" />
          </div>
          <div>
            <label for="fx-status" class="block text-xs txt-sub mb-1">Status dana</label>
            <select id="fx-status" ${tx.tx_type === 'expense' ? 'disabled' : ''} class="w-full min-h-[42px] rounded-xl px-3 disabled:opacity-60">
              <option value="kas" ${tx.tx_type === 'expense' || tx.wallet_status === 'kas' ? 'selected' : ''}>KAS (cair)</option>
              <option value="credit" ${tx.tx_type === 'income' && tx.wallet_status === 'credit' ? 'selected' : ''}>Credit / DP</option>
            </select>
          </div>
        </div>
        <div>
          <label for="fx-notes" class="block text-xs txt-sub mb-1">Keterangan (opsional)</label>
          <input id="fx-notes" value="${esc(tx.notes || '')}" placeholder="Catatan event atau transfer" class="w-full min-h-[42px] rounded-xl px-3" />
        </div>
        <div class="flex justify-end gap-2 pt-3 border-t" style="border-color: var(--border);">
          <button type="button" onclick="CC.closeModal()" class="ui-btn-outline rounded-xl px-4 py-2 text-xs font-semibold">Batal</button>
          <button type="submit" class="ui-btn-primary rounded-xl px-4 py-2 text-xs font-semibold">Simpan</button>
        </div>
      </form>`);
  }

  function onTypeChange(val) {
    const sel = document.getElementById('fx-cat');
    if (sel) {
      const cats = val === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
      sel.innerHTML = cats.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('') +
        `<option value="${OTHER_CATEGORY_VALUE}">Lainnya (isi sendiri)</option>`;
      onCategoryChange(sel.value);
    }
    const statusSel = document.getElementById('fx-status');
    if (statusSel) {
      if (val === 'expense') {
        statusSel.value = 'kas';
        statusSel.disabled = true;
      } else {
        statusSel.disabled = false;
      }
    }
    const schWrap = document.getElementById('fx-schedule-wrap');
    if (schWrap) {
      const hasEvents = getScheduleEvents().length > 0;
      schWrap.classList.toggle('hidden', val !== 'income' || !hasEvents);
    }
  }

  function onScheduleEventChange(evId) {
    if (!evId) return;
    const ev = getScheduleEvents().find((x) => x.id === evId);
    if (!ev) return;
    const titleEl = document.getElementById('fx-title');
    const noteEl = document.getElementById('fx-notes');
    const catEl = document.getElementById('fx-cat');
    const dateEl = document.getElementById('fx-date');
    if (catEl && INCOME_CATEGORIES.includes('Panggung / Event')) {
      catEl.value = 'Panggung / Event';
      onCategoryChange('Panggung / Event');
    }
    if (titleEl && !titleEl.value.trim()) titleEl.value = `Fee ${ev.title}`;
    if (noteEl && !noteEl.value.trim()) noteEl.value = `Event: ${ev.title}${ev.location ? ' (' + ev.location + ')' : ''}`;
    if (dateEl && ev.date) dateEl.value = ev.date;
  }

  function onCategoryChange(val) {
    const wrap = document.getElementById('fx-cat-custom-wrap');
    const inp = document.getElementById('fx-cat-custom');
    if (!wrap || !inp) return;
    const isOther = val === OTHER_CATEGORY_VALUE;
    wrap.classList.toggle('hidden', !isOther);
    inp.required = isOther;
    if (isOther) inp.focus();
    else inp.value = '';
  }

  async function saveTx(e, id) {
    e.preventDefault();
    if (!CC.requireAdmin(false)) return;
    const selectedCat = document.getElementById('fx-cat').value;
    let finalCategory = selectedCat;
    if (selectedCat === OTHER_CATEGORY_VALUE) {
      const customInp = document.getElementById('fx-cat-custom');
      finalCategory = (customInp ? customInp.value : '').trim();
      if (!finalCategory) {
        CC.showToast('Isi nama kategori lainnya.', 'error');
        if (customInp) customInp.focus();
        return;
      }
    }
    const txType = document.getElementById('fx-type').value;
    const schEl = document.getElementById('fx-schedule-ev');
    const selectedScheduleId = (txType === 'income' && schEl && schEl.value) ? schEl.value : null;
    const payload = {
      id: id || 'tx_' + Date.now(),
      tx_type: txType,
      category: finalCategory,
      wallet_status: txType === 'expense' ? 'kas' : document.getElementById('fx-status').value,
      title: document.getElementById('fx-title').value.trim(),
      amount: Math.max(0, Math.round(Number(document.getElementById('fx-amount').value) || 0)),
      tx_date: document.getElementById('fx-date').value,
      notes: document.getElementById('fx-notes').value.trim(),
      updated_at: new Date().toISOString(),
      updated_by: CC.getUser()?.email || '',
    };
    if (selectedScheduleId && CC.hasScheduleTable()) payload.schedule_id = selectedScheduleId;
    let { error } = await CC.getClient().from('finance_transactions').upsert(payload, { onConflict: 'id' });
    if (error && payload.schedule_id && String(error.message || '').includes('schedule_id')) {
      delete payload.schedule_id;
      ({ error } = await CC.getClient().from('finance_transactions').upsert(payload, { onConflict: 'id' }));
    }
    if (error) { CC.showToast('Gagal menyimpan: ' + error.message, 'error'); return; }
    CC.closeModal();
    CC.showToast('Transaksi tersimpan.');
    await loadTransactions();
  }

  async function toggleStatus(id, targetStatus) {
    if (!CC.requireAdmin(false)) return;
    const tx = transactions.find((t) => t.id === id);
    if (tx && tx.tx_type === 'expense') return;
    const { error } = await CC.getClient()
      .from('finance_transactions')
      .update({ wallet_status: targetStatus, updated_at: new Date().toISOString(), updated_by: CC.getUser()?.email || '' })
      .eq('id', id);
    if (error) { CC.showToast('Gagal mengubah status.', 'error'); return; }
    CC.showToast(targetStatus === 'kas' ? 'Dana dicairkan ke KAS.' : 'Dipindahkan ke Credit / DP.');
    await loadTransactions();
  }

  function confirmDelete(id) {
    if (!CC.requireAdmin(false)) return;
    const t = transactions.find((x) => x.id === id);
    if (!t) return;
    CC.openModal(`
      <div class="space-y-4">
        <h3 class="font-display font-bold text-lg">Hapus transaksi?</h3>
        <p class="text-sm txt-sub"><strong>${esc(t.title)}</strong> (${rp(t.amount)}) akan dihapus dari database.</p>
        <div class="flex justify-end gap-2 pt-3 border-t" style="border-color: var(--border);">
          <button type="button" onclick="CC.closeModal()" class="ui-btn-outline rounded-xl px-4 py-2 text-xs font-semibold">Batal</button>
          <button type="button" onclick="FN.deleteTx('${esc(t.id)}')" class="rounded-xl bg-red-600 text-white px-4 py-2 text-xs font-semibold">Ya, hapus</button>
        </div>
      </div>`);
  }

  async function deleteTx(id) {
    if (!CC.requireAdmin(false)) return;
    const { error } = await CC.getClient().from('finance_transactions').delete().eq('id', id);
    CC.closeModal();
    if (error) { CC.showToast('Gagal menghapus.', 'error'); return; }
    CC.showToast('Transaksi dihapus.', 'info');
    await loadTransactions();
  }

  function csvCell(v) {
    return '"' + String(v ?? '').replace(/"/g, '""') + '"';
  }

  function exportMonthlyCsv() {
    const rows = getFilteredRows();
    if (!rows.length) { CC.showToast('Tidak ada data untuk diunduh.', 'info'); return; }

    const scoped = getMonthScopedRows();
    const incKas = scoped.filter((t) => t.tx_type === 'income' && t.wallet_status === 'kas').reduce((s, t) => s + t.amount, 0);
    const incCredit = scoped.filter((t) => t.tx_type === 'income' && t.wallet_status === 'credit').reduce((s, t) => s + t.amount, 0);
    const expTotal = scoped.filter((t) => t.tx_type === 'expense').reduce((s, t) => s + t.amount, 0);
    const periodLabel = filters.year !== 'ALL' && filters.month !== 'ALL'
      ? `${filters.year}-${filters.month}`
      : filters.year !== 'ALL'
        ? filters.year
        : filters.month !== 'ALL'
          ? `Bulan-${filters.month}`
          : 'Semua-Periode';

    const lines = [
      ['No', 'Tanggal', 'Jenis', 'Kategori', 'Status Dana', 'Nama', 'Nominal (Rp)', 'Keterangan'].map(csvCell).join(','),
      ...rows.map((t, i) => [
        i + 1,
        t.tx_date,
        t.tx_type === 'income' ? 'Pemasukan' : 'Pengeluaran',
        t.category,
        (t.tx_type === 'expense' || t.wallet_status === 'kas') ? 'KAS' : 'Credit / DP',
        t.title,
        t.amount,
        t.notes || '',
      ].map(csvCell).join(',')),
      '',
      ['', '', '', '', 'RINGKASAN', 'Pemasukan KAS', incKas, ''].map(csvCell).join(','),
      ['', '', '', '', 'RINGKASAN', 'Pemasukan Credit / DP', incCredit, ''].map(csvCell).join(','),
      ['', '', '', '', 'RINGKASAN', 'Total Pengeluaran', expTotal, ''].map(csvCell).join(','),
      ['', '', '', '', 'RINGKASAN', 'Saldo KAS', incKas - expTotal, ''].map(csvCell).join(','),
      ['', '', '', '', 'RINGKASAN', 'Total Saldo (KAS + Credit)', (incKas + incCredit) - expTotal, ''].map(csvCell).join(','),
    ];

    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `COLORCODE_Finance_${periodLabel}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    CC.showToast(`Rekap ${periodLabel} diunduh.`);
  }

  window.FN = {
    setFilter: (k, v) => { filters[k] = v; renderFinance(); },
    resetFilters: () => {
      filters = { year: 'ALL', month: 'ALL', type: 'ALL', category: 'ALL', status: 'ALL', search: '' };
      document.getElementById('fin-year').value = 'ALL';
      document.getElementById('fin-month').value = 'ALL';
      document.getElementById('fin-type').value = 'ALL';
      document.getElementById('fin-category').value = 'ALL';
      document.getElementById('fin-status').value = 'ALL';
      document.getElementById('fin-search').value = '';
      renderFinance();
    },
    sortBy,
    openModalForm,
    onTypeChange,
    onCategoryChange,
    onScheduleEventChange,
    saveTx,
    toggleStatus,
    confirmDelete,
    deleteTx,
    exportMonthlyCsv,
  };

  document.addEventListener('DOMContentLoaded', () => {
    window.renderCurrentPage = () => loadTransactions();
    CC.bootPage('finance', async () => {
      await loadTransactions();
      const evId = new URLSearchParams(window.location.search).get('event');
      if (evId && canEdit()) {
        openModalForm(null, evId);
      }
    });
  });
})();
