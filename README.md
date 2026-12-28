# COLORCODE 2027 - Dashboard (Static Web)

Folder ini hanya berisi file produksi siap upload ke GitHub dan deploy di **Vercel**.

## Isi Folder
- `login.html` (Login Google OAuth)
- `index.html` (Ringkasan - 4 platform, saldo Finance live, agenda terdekat Schedule)
- `schedule.html` (Schedule - kalender & tracker operasional, terkonek ke Finance & Ringkasan)
- `masterplan.html` (Master Plan 2027)
- `activations.html` (Aktivasi)
- `budget.html` (KPI Scorecard - Spotify, Instagram, YouTube, TikTok)
- `finance.html` (Finance - KAS vs Credit/DP, rekap bulanan, ekspor CSV, terkonek ke Schedule)
- `admin.html` (Panel Admin)
- `assets/` (CSS, JS, logo)
- `vercel.json` (konfigurasi static site & header cache)

## Langkah Deploy di Vercel
1. Upload seluruh **isi** folder `deploy-github` ini ke repository GitHub (pastikan `index.html` ada di root repo).
2. Buka [vercel.com](https://vercel.com) → **Add New Project** → pilih repo GitHub tersebut.
3. Pengaturan build:
   - **Framework Preset:** `Other`
   - **Root Directory:** `./`
   - **Build Command:** *(kosongkan)*
   - **Output Directory:** *(kosongkan)*
4. Klik **Deploy** → catat domain hasil deploy (mis. `https://colorcode-2027.vercel.app`).

## Pengaturan Supabase (Wajib setelah dapat domain Vercel)
Di **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL:** `https://<domain-vercel-kamu>`
- **Redirect URLs:** tambahkan:
  - `https://<domain-vercel-kamu>/login.html`
  - `https://<domain-vercel-kamu>/**`

Pastikan juga `supabase_setup.sql` dan `supabase_finance_setup.sql` (ada di folder induk) sudah dijalankan di **Supabase SQL Editor**.
