# AGENTS.md — Migrasi MySQL ke PostgreSQL (Supabase) + Deploy Vercel

Status: **DISETUJUI — eksekusi kode dimulai**.
Keputusan: dua project Vercel, schema baru + seed, Supabase belum dibuat, kode dulu lalu migration setelah `backend/.env` diisi.
Dokumen ini adalah rencana kerja dan aturan eksekusi. Perubahan kode mengikuti fase di bawah.

## 1. Ringkasan proyek

- Monorepo npm workspaces: `frontend`, `backend`.
- Frontend: React 18 + Vite + Tailwind, memanggil API lewat `VITE_API_URL` (default `http://localhost:4000/api`).
- Backend: Express 4 + Prisma ORM 6 + MySQL.
- Autentikasi: JWT + bcrypt, token disimpan di `localStorage`.
- Pembayaran: Midtrans Snap Sandbox, webhook `POST /api/payment/midtrans/notification`.
- Database: 6 model (`User`, `Category`, `Product`, `Order`, `OrderItem`, `ContactMessage`) + 2 enum (`Role`, `OrderStatus`).
- Tidak ada raw SQL MySQL, stored procedure, atau fitur MySQL-specific di kode aplikasi. Migrasi ke PostgreSQL aman dari sisi query.
- Repo ini belum berupa git repository dan belum punya konfigurasi Vercel.

## 2. Temuan teknis yang memengaruhi migrasi

1. `backend/prisma/schema.prisma` masih `provider = "mysql"`.
2. `backend/prisma/migrations/` berisi satu migration MySQL dan `migration_lock.toml` dengan `provider = "mysql"`. Migration lama tidak bisa dipakai untuk PostgreSQL.
3. `backend/src/server.js` membuat Express app sekaligus menjalankan `app.listen`. Untuk Vercel, app perlu diekspor terpisah dari listener.
4. `backend/src/config/prisma.js` membuat `new PrismaClient()` langsung. Di serverless sebaiknya memakai singleton agar koneksi tidak bocor.
5. `backend/package.json` belum punya langkah `prisma generate` saat build/deploy.
6. `backend/.env` berisi kredensial Midtrans Sandbox dan `JWT_SECRET` placeholder. File ini tidak boleh di-commit dan nilainya harus diganti sebelum production.
7. Frontend memakai satu titik konfigurasi API (`frontend/src/lib/api.js`), jadi perubahan URL API hanya perlu lewat environment variable.
8. Semua route frontend memakai client-side routing; deployment Vercel perlu fallback ke `index.html`.

## 3. Keputusan yang perlu dikonfirmasi

Keputusan final:

- Topologi: **A. Dua project Vercel** (`frontend` dan `backend`).
- Data: **A. Schema baru + seed**; data MySQL lama tidak dibawa.
- Supabase: **B. Belum ada**; panduan pembuatan project disiapkan. Eksekusi memakai user `postgres` bawaan agar tidak perlu SQL tambahan; user `prisma` khusus bersifat opsional untuk production.
- Eksekusi: **B. Kode dulu**; migration + seed dijalankan setelah `backend/.env` diisi.

Pilihan lengkap tetap disimpan sebagai referensi:

1. **Topologi deploy**
   - A. Dua project Vercel: `frontend` dan `backend` (disarankan, paling sedikit risiko).
   - B. Satu domain Vercel: frontend + rewrite `/api/*` ke backend.
   - C. Frontend di Vercel, backend di Railway/Render, database di Supabase.

2. **Data MySQL lama**
   - A. Buat schema baru + jalankan seed (cocok jika data masih demo/seed).
   - B. Pindahkan seluruh data lama (user, kategori, produk, pesanan, item pesanan, pesan kontak) dengan script migrasi.
   - C. Pindahkan hanya kategori + produk, pesanan lama tidak dibawa.

3. **Status Supabase**
   - A. Project Supabase sudah ada; kamu akan mengisi `DATABASE_URL` dan `DIRECT_URL` sendiri di `backend/.env`.
   - B. Belum ada; perlu panduan pembuatan project dan role database.
   - C. Sudah ada, tetapi ingin memakai user `postgres` bawaan, bukan user `prisma` khusus.

4. **Batas eksekusi**
   - A. Saya hanya mengubah kode + konfigurasi + dokumentasi; migration, seed, dan deploy kamu jalankan sendiri.
   - B. Saya ubah kode, lalu menjalankan migration + seed setelah kamu mengisi `.env` lokal.
   - C. Saya ubah kode, menjalankan migration + seed, lalu membantu deploy lewat Vercel CLI.

## 4. Rencana kerja setelah disetujui

### Fase 0 — Backup dan titik aman

- [x] Migration MySQL lama dipindahkan ke `backend/prisma/migrations-mysql.backup/`.
- [x] Tidak perlu dump MySQL karena data lama tidak dibawa; schema baru akan di-seed.
- [x] `.env` tidak disalin ke dokumentasi, commit, atau chat.

### Fase 1 — Ubah Prisma ke PostgreSQL

- [x] Ubah `backend/prisma/schema.prisma`:

```prisma
generator client {
  provider      = "prisma-client-js"
  binaryTargets = ["native", "rhel-openssl-3.0.x"]
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}
```

- [x] Pindahkan migration MySQL lama keluar dari folder aktif, misalnya ke `backend/prisma/migrations-mysql.backup/`.
- [x] Buat migration PostgreSQL baru di `backend/prisma/migrations/20261211000000_init_postgres/` memakai `prisma migrate diff` (tanpa koneksi Supabase).
- [x] Pastikan `migration_lock.toml` berubah menjadi `provider = "postgresql"`.
- [x] Periksa isi `migration.sql`: memakai `CREATE TYPE`, `TEXT`, `TIMESTAMP(3)`, bukan backtick/`ENUM(...)` MySQL.
- [x] Jalankan `npx prisma generate`; Prisma Client berhasil dibuat.
- [ ] Terapkan migration ke Supabase dengan `npx prisma migrate deploy` setelah `DIRECT_URL` diisi.

Catatan: `@db.Text` tetap valid di PostgreSQL dan dipetakan ke `TEXT`. `cuid()`, enum, dan `@updatedAt` juga kompatibel.

### Fase 2 — Siapkan Supabase

> Supabase aktif. `backend/.env` sudah diisi, migration diterapkan, dan seed berhasil.

- [x] Buat project Supabase di region terdekat (misalnya Singapore).
- [x] Gunakan user `postgres` bawaan Supabase; tidak ada SQL role yang perlu dijalankan untuk demo.
- [ ] Opsional untuk production: buat user database khusus Prisma lewat SQL Editor:

```sql
create user "prisma" with password 'GANTI_PASSWORD_KUAT' bypassrls createdb;
grant "prisma" to "postgres";
grant usage on schema public to prisma;
grant create on schema public to prisma;
grant all on all tables in schema public to prisma;
grant all on all routines in schema public to prisma;
grant all on all sequences in schema public to prisma;
alter default privileges for role postgres in schema public grant all on tables to prisma;
alter default privileges for role postgres in schema public grant all on routines to prisma;
alter default privileges for role postgres in schema public grant all on sequences to prisma;
```

- [x] Ambil dua connection string dari dashboard Supabase:
  - Transaction pooler port `6543` → `DATABASE_URL`, tambahkan `?pgbouncer=true&connection_limit=1`.
  - Session pooler port `5432` → `DIRECT_URL`, dipakai untuk migration.
- [x] Isi `backend/.env` lokal:

```env
DATABASE_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"
DIRECT_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@[REGION].pooler.supabase.com:5432/postgres"
```

- [x] Jalankan `npx prisma migrate deploy` dari `backend` untuk menerapkan schema ke Supabase.
- [x] Jalankan `npm run db:seed` dari root proyek.
- [x] Tidak menjalankan script migrasi data lama; sesuai keputusan schema baru + seed.

### Fase 3 — Sesuaikan backend untuk Vercel

- [x] Pecah `backend/src/server.js` menjadi:
  - `backend/src/app.js`: membuat Express app, middleware, route, error handler, dan `export default app`.
  - `backend/src/server.js`: mengimpor app, menjalankan `app.listen`, dan menangani `SIGINT` untuk lokal.
- [x] Pindahkan `import 'dotenv/config'` ke `app.js` agar `vercel dev` dan lokal sama-sama membaca `.env`.
- [x] Ubah `backend/src/config/prisma.js` menjadi singleton:

```js
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis;
export const prisma = globalForPrisma.__karasapriaPrisma ?? new PrismaClient();
globalForPrisma.__karasapriaPrisma = prisma;
```

- [x] Tambahkan ke `backend/package.json`:
  - `"vercel-build": "prisma generate"`
  - `"engines": { "node": "22.x" }`
- [x] Tambahkan `backend/vercel.json`: region `hnd1` (Tokyo) dan `maxDuration` 60 detik agar dekat dengan Supabase `ap-northeast-1`.
- [ ] Pastikan `CLIENT_URL` di Vercel berisi domain frontend production. Jika preview deployment perlu mengakses API, tambahkan origin preview secara eksplisit atau ubah CORS menjadi allowlist callback.
- [x] Tidak perlu membuat `api/index.js`; Vercel mendeteksi Express dari `src/app.js` dan menjalankannya sebagai satu function.
- [ ] Set environment variables di project Vercel backend:
  - `DATABASE_URL`, `DIRECT_URL`
  - `JWT_SECRET` (minimal 32 karakter acak)
  - `JWT_EXPIRES_IN`
  - `CLIENT_URL`
  - `MIDTRANS_IS_PRODUCTION`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_SIGNATURE_SECRET`
  - `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` hanya diperlukan saat seed manual, bukan runtime.

### Fase 4 — Frontend di Vercel

- [ ] Buat project Vercel dengan Root Directory `frontend`, framework Vite.
- [ ] Build command `npm run build`, output directory `dist`.
- [ ] Set `VITE_API_URL=https://[domain-backend]/api` di environment Vercel frontend.
- [x] Tambahkan `frontend/vercel.json` untuk fallback SPA:

```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

- [ ] Verifikasi refresh langsung pada `/produk/:slug`, `/keranjang`, `/checkout`, `/riwayat-pesanan`, `/admin` tidak menghasilkan 404.

### Fase 5 — Migrasi data lama (tidak dipakai)

> Tidak dijalankan. Data MySQL lama tidak dibawa sesuai keputusan schema baru + seed.

- [ ] Tambahkan script sementara `backend/scripts/migrate-mysql-data.mjs`.
- [ ] Script membaca tabel MySQL lama dengan `mysql2`, lalu menulis ke PostgreSQL lewat Prisma.
- [ ] Urutan insert: `Category` → `User` → `Product` → `Order` → `OrderItem` → `ContactMessage`.
- [ ] Pertahankan `id`, `createdAt`, dan `updatedAt` sebisanya agar relasi dan riwayat pesanan tidak berubah.
- [ ] Jalankan dua kali untuk memastikan idempotent, atau gunakan `upsert`.
- [ ] Bandingkan jumlah baris per tabel antara MySQL dan PostgreSQL.
- [ ] Hapus dependency `mysql2` dan script setelah migrasi selesai, kecuali ingin menyimpannya sebagai utilitas.

### Fase 6 — Verifikasi

- [x] `npm run db:generate` berhasil tanpa error engine.
- [x] `npm run build` frontend berhasil (Vite production build).
- [x] Import `src/app.js` berhasil dan `export default app` tersedia.
- [x] `GET /api/health` mengembalikan `{ "status": "ok" }` saat diuji dengan server sementara.
- [ ] `npm run dev` lokal berjalan; frontend memanggil API lokal setelah Supabase aktif.
- [x] Login, `/auth/me`, dan endpoint admin terproteksi berhasil; logout adalah aksi frontend (`localStorage`).
- [x] Katalog, kategori, dan detail produk berjalan lewat API. Filter/pencarian/keranjang belum diuji manual di browser.
- [x] Checkout membuat order dan Snap token di Sandbox.
- [ ] Webhook Midtrans diarahkan ke `https://[domain-backend]/api/payment/midtrans/notification` dan signature valid.
- [ ] Stok berkurang saat order dibuat dan kembali saat pembayaran gagal/kedaluwarsa.
- [x] Admin dapat melihat produk aktif/nonaktif. Tambah/edit produk dan ubah status pesanan belum diuji manual.
- [ ] Riwayat pesanan tampil untuk user yang login.
- [ ] Form kontak menyimpan pesan.
- [x] `npx prisma migrate status` menunjukkan schema sudah up to date.
- [x] Tidak ada koneksi MySQL aktif di kode, schema, migration, atau dokumentasi. Folder `migrations-mysql.backup/` hanya arsip.

### Fase 7 — Dokumentasi

- [x] Perbarui `README.md`: stack PostgreSQL/Supabase, cara membuat database, connection string, migration, seed, dan deploy Vercel.
- [x] Perbarui `backend/.env.example` dengan `DATABASE_URL`, `DIRECT_URL`, dan contoh Supabase.
- [x] Perbarui `frontend/.env.example` bila perlu.
- [x] Tambahkan catatan bahwa webhook Midtrans memakai URL backend Vercel, bukan localhost.
- [x] Tambahkan catatan rotasi kredensial: `JWT_SECRET`, `ADMIN_PASSWORD`, dan key Midtrans jika pernah dibagikan.

### Catatan progres (11 Desember 2026)

- `npm run db:generate` berhasil; Prisma Client v6.19.3 tergenerate.
- `npx prisma validate` berhasil; schema valid.
- `npm run build` berhasil; frontend production build selesai.
- Health check `GET /api/health` berhasil (200) lewat server sementara.
- Migration PostgreSQL dibuat tanpa koneksi Supabase memakai `prisma migrate diff`; `migration_lock.toml` sudah `postgresql` dan tanpa BOM.
- Langkah SQL role dihapus; aplikasi memakai user `postgres` bawaan Supabase.
- `backend/.env` terverifikasi: `DATABASE_URL` port 6543 + `pgbouncer=true&connection_limit=1`, `DIRECT_URL` port 5432.
- `JWT_SECRET` dan `ADMIN_PASSWORD` placeholder sudah diganti dengan nilai acak kuat.
- `prisma migrate deploy` berhasil menerapkan `20261211000000_init_postgres`.
- Seed berhasil: 1 admin, 4 kategori, 8 produk, 0 pesanan.
- `GET /api/health`, `/api/categories`, `/api/products`, detail produk, login admin, `/api/auth/me`, `/api/admin/products`, dan `/api/orders` merespons 200.
- Latensi query pertama ke Supabase 2-5 detik dari jaringan lokal; bukan error aplikasi.
- Bug checkout ditemukan: interactive transaction Prisma timeout 5 detik karena latensi Supabase. `transactionOptions` dinaikkan ke `maxWait: 10000, timeout: 30000`.
- `POST /api/orders` diuji end-to-end: `201`, Snap token diterima, order percobaan berhasil dibersihkan dan stok kembali.
- `backend/vercel.json` memakai region Tokyo (`hnd1`) dan `maxDuration` 60 detik agar tidak timeout saat deploy.
- Status pembayaran kini ikut berubah otomatis: halaman pesanan berhasil memeriksa status berkala dan endpoint `POST /api/orders/:id/sync-payment` menanyakan status langsung ke API Midtrans. Webhook tetap menjadi jalur utama di production.
- Halaman pesanan berhasil menyimpan ID order terakhir di `localStorage` agar status tetap bisa dipulihkan setelah halaman di-refresh.
- Webhook dan sync diuji: `settlement` mengubah order menjadi `PAID`, signature tidak valid ditolak `401`, dan transaksi Midtrans yang tidak ada tetap membuat order `PENDING_PAYMENT`.
- Repo GitHub: `https://github.com/fandydawson/karasapria`; branch `main`.
- Deploy Vercel selesai: frontend `https://karasapria-web.vercel.app`, backend `https://karasapria-api.vercel.app`.
- Framework project Vercel diset eksplisit: `express` untuk backend dan `vite` untuk frontend.
- `.vercelignore` mengecualikan `.env` dan `.env.*` agar kredensial tidak ikut ter-upload.
- Root Directory Vercel: `backend` dan `frontend`; kedua project terhubung ke repo GitHub untuk deploy otomatis dari `main`.
- Verifikasi production: health `200`, products `8`, categories `4`, login admin `200`, CORS preflight `204` dari domain frontend.

## 5. File yang akan diubah atau ditambah

Diubah:

- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/` (diganti migration PostgreSQL)
- `backend/prisma/migrations/migration_lock.toml`
- `backend/package.json`
- `backend/src/server.js`
- `backend/src/config/prisma.js`
- `backend/.env.example`
- `README.md`

Ditambah:

- `backend/src/app.js`
- `frontend/vercel.json`
- `backend/scripts/migrate-mysql-data.mjs` (opsional, hanya jika data lama dibawa)

Tidak diubah tanpa alasan:

- Controller, route, middleware, halaman frontend, dan style.
- Format satu baris pada file yang sudah ada; jangan reformat seluruh file hanya demi kerapian.

## 6. Environment variables

Backend lokal dan Vercel:

```env
DATABASE_URL="postgresql://...:6543/postgres?pgbouncer=true&connection_limit=1"
DIRECT_URL="postgresql://...:5432/postgres"
PORT=4000
CLIENT_URL="http://localhost:5173"
JWT_SECRET="random-minimal-32-karakter"
JWT_EXPIRES_IN="7d"
ADMIN_NAME="Karasapria Admin"
ADMIN_EMAIL="admin@karasapria.local"
ADMIN_PASSWORD="ganti-password-kuat"
MIDTRANS_IS_PRODUCTION=false
MIDTRANS_SERVER_KEY=
MIDTRANS_CLIENT_KEY=
MIDTRANS_SIGNATURE_SECRET=
```

Frontend Vercel:

```env
VITE_API_URL=https://[domain-backend]/api
```

## 7. Deployment Vercel (opsi A, disarankan)

1. Push proyek ke GitHub/GitLab/Bitbucket.
2. Import repo sebagai project backend:
   - Root Directory: `backend`
   - Framework Preset: Express (auto-detect)
   - Build: gunakan `vercel-build` (`prisma generate`)
3. Import repo lagi sebagai project frontend:
   - Root Directory: `frontend`
   - Framework Preset: Vite
   - Output Directory: `dist`
4. Isi environment variables di kedua project.
5. Deploy backend terlebih dahulu, lalu salin domain backend ke `VITE_API_URL` frontend.
6. Set `CLIENT_URL` backend ke domain frontend.
7. Perbarui URL notifikasi Midtrans ke endpoint backend Vercel.
8. Jalankan migration dan seed sekali dari lokal terhadap Supabase; jangan jalankan migration otomatis di setiap request serverless.

## 8. Risiko dan catatan

- **PgBouncer**: `DATABASE_URL` runtime wajib memakai transaction pooler dan `?pgbouncer=true` agar prepared statement tidak bermasalah. URL-encode password jika mengandung karakter khusus.
- **Koneksi serverless**: gunakan `connection_limit=1` pada `DATABASE_URL` dan singleton Prisma.
- **Engine Prisma**: `binaryTargets` harus menyertakan `rhel-openssl-3.0.x` untuk runtime Vercel.
- **Monorepo**: jika Vercel gagal menemukan lockfile dari Root Directory `backend`, set install command dari root workspace atau gunakan lockfile workspace yang ada. Jangan membuat lockfile duplikat tanpa alasan.
- **CORS**: `CLIENT_URL` harus persis domain frontend; redirect dan trailing slash bisa menyebabkan preflight gagal.
- **Midtrans**: webhook tidak bisa mengarah ke localhost. Gunakan domain backend Vercel yang public HTTPS.
- **Kredensial**: `backend/.env` saat ini berisi key Sandbox dan `JWT_SECRET` placeholder. Rotasi sebelum production dan jangan commit.
- **User `postgres`**: memiliki akses penuh ke database. Cukup untuk demo, tetapi untuk production sebaiknya buat user `prisma` terpisah dengan hak terbatas.
- **Data**: jika memilih fresh seed, pesanan dan user lama tidak akan ada di Supabase. Pastikan ini disengaja.
- **Supabase free tier**: project bisa pause saat tidak aktif; bukan masalah untuk demo, tetapi perlu diperhatikan untuk production.

## 9. Definition of done

- Backend berjalan dengan PostgreSQL Supabase, bukan MySQL.
- Migration PostgreSQL tersimpan di repo dan bisa diterapkan ulang dari nol.
- Seed berhasil membuat admin, kategori, dan produk.
- Frontend production memanggil API Vercel dengan benar.
- Semua alur utama (auth, katalog, keranjang, checkout, pembayaran, admin, riwayat, kontak) lolos verifikasi.
- Dokumentasi dan `.env.example` tidak lagi menyebut MySQL sebagai database utama.
- Tidak ada secret yang masuk ke dokumen atau source control.

## 10. Aturan eksekusi

- Konfirmasi keputusan di bagian 3 sebelum mengubah kode.
- Perubahan sekecil mungkin; jangan refactor file yang tidak terkait.
- Jangan mengubah perilaku bisnis, format response API, atau alur pembayaran.
- Jangan menambah dependency baru kecuali untuk migrasi data atau kebutuhan deployment yang jelas.
- Jangan menyalin nilai secret dari `backend/.env` ke dokumen, log, atau jawaban.
- Setelah setiap fase, jalankan pengecekan yang relevan dan laporkan hasilnya secara singkat.
