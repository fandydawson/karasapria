# Karasapria E-commerce

Implementasi full-stack berdasarkan referensi desain Karasapria (12 halaman PDF/Figma). Stack: React + Vite, Tailwind CSS, Node.js + Express, Prisma ORM, PostgreSQL (Supabase), dan Vercel untuk deployment.

## Production

- Frontend: https://karasapria-web.vercel.app
- Backend API: https://karasapria-api.vercel.app/api
- Repository: https://github.com/fandydawson/karasapria

Push ke branch `main` memicu deploy otomatis kedua project Vercel.

## Fitur

- Beranda, katalog, filter kategori/harga, pengurutan, detail produk dan pilihan volume.
- Keranjang belanja berbasis localStorage.
- Registrasi, login JWT, profil sesi, role CUSTOMER/ADMIN.
- Checkout data pengiriman dan pilihan kurir.
- Integrasi Midtrans Snap Sandbox melalui backend; status pembayaran diperbarui melalui notifikasi server yang diverifikasi.
- Pembuatan pesanan, pengurangan stok secara transaksional, dan pengembalian stok untuk transaksi yang kedaluwarsa/dibatalkan.
- Admin dapat melihat produk aktif/nonaktif, mengaktifkan kembali produk, memeriksa detail pesanan pelanggan, dan memperbarui status pesanan.
- Dashboard admin: ringkasan, daftar/tambah/edit/nonaktifkan/aktifkan produk, pengelolaan stok, detail pesanan, dan perubahan status pesanan.
- Foto produk dan kategori dari folder `frontend/public/images`; banner beranda menggunakan `beranda.png`.
- Halaman Tentang, Kontak dan penyimpanan pesan kontak.
- Layout responsif desktop, tablet, dan mobile.

## Persyaratan

- Node.js 20 atau lebih baru
- Akun Supabase dan project PostgreSQL
- npm 10+

## 1. Siapkan database Supabase

1. Buat project di [Supabase Dashboard](https://supabase.com/dashboard). Pilih region terdekat, misalnya Singapore.
2. Buka menu **Connect** dan salin dua connection string:
   - Transaction pooler port `6543` untuk `DATABASE_URL`; tambahkan `?pgbouncer=true&connection_limit=1`.
   - Session pooler port `5432` untuk `DIRECT_URL`; dipakai saat migration.
3. Gunakan user `postgres` bawaan Supabase. Tidak ada SQL tambahan yang perlu dijalankan. Username pada connection string pooler berbentuk `postgres.[PROJECT-REF]`.

Jika password mengandung karakter khusus, URL-encode password tersebut sebelum dimasukkan ke connection string.

Untuk production, disarankan membuat user database khusus Prisma. Contoh SQL-nya ada di `AGENTS.md` bagian Fase 2.

## 2. Konfigurasi environment

Salin `backend/.env.example` menjadi `backend/.env`, lalu isi `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, kredensial admin, serta konfigurasi Midtrans Sandbox. Jangan salin file `.env` yang pernah terunggah dari arsip lama jika berisi kredensial yang sudah dibagikan. Salin `frontend/.env.example` menjadi `frontend/.env`.

> Ganti password admin contoh sebelum menjalankan seed. Jangan commit file `.env`.

## 3. Instalasi dan migrasi

Dari direktori utama proyek:

```bash
npm install
npm run db:generate
npm run db:migrate:deploy
npm run db:seed
```

`db:migrate:deploy` menerapkan migration PostgreSQL yang sudah ada ke Supabase. Saat mengubah `schema.prisma` di lingkungan pengembangan, buat migration baru dengan `npm run db:migrate`, lalu commit file migration yang dihasilkan. Jangan menjalankan migration dari serverless function.

## 4. Jalankan aplikasi

```bash
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:4000/api
- Health check: http://localhost:4000/api/health

Atau jalankan masing-masing dari folder `backend` (`npm run dev`) dan `frontend` (`npm run dev`).

## 5. Deploy ke Vercel

Deployment memakai dua project Vercel dari repo yang sama.

**Backend**

- Root Directory: `backend`
- Framework Preset: Express
- Region: Tokyo (`hnd1`), samakan dengan region Supabase `ap-northeast-1`.
- Build Command: biarkan default; script `vercel-build` menjalankan `prisma generate`.
- Function Max Duration: `60` detik (sudah diset di `backend/vercel.json`).
- Environment Variables: `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, dan seluruh variabel `MIDTRANS_*`.
- Migration dan seed dijalankan sekali dari lokal, bukan dari function Vercel.

**Frontend**

- Root Directory: `frontend`
- Framework Preset: Vite
- Output Directory: `dist`
- Environment Variable: `VITE_API_URL=https://<domain-backend>/api`

Setelah backend deploy, salin domain backend ke `VITE_API_URL` frontend, lalu set `CLIENT_URL` backend ke domain frontend. Perbarui juga URL notifikasi Midtrans ke `https://<domain-backend>/api/payment/midtrans/notification`.

## Akun admin awal

Email dan password admin dibaca dari `backend/.env` (`ADMIN_EMAIL`, `ADMIN_PASSWORD`). Seed default memakai `admin@karasapria.local` dan password `ChangeThisAdminPassword123!`. Ubah nilainya sebelum seed dan jangan gunakan password contoh untuk deployment.

> Sebelum production, rotasi `JWT_SECRET`, `ADMIN_PASSWORD`, dan key Midtrans jika pernah dibagikan. Simpan nilai production di Environment Variables Vercel, bukan di file `.env` yang ikut ter-commit.

## Konfigurasi Midtrans Snap

1. Isi `MIDTRANS_IS_PRODUCTION=false`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, dan `MIDTRANS_SIGNATURE_SECRET` di `backend/.env` menggunakan kredensial Sandbox yang sah. Jangan pernah memasukkan Server Key atau Signature Secret ke frontend.
2. Jalankan `npm install` dari direktori utama agar dependency `midtrans-client` dan lockfile tersinkron.
3. Jalankan `npm run db:generate`, kemudian `npm run dev`.
4. Atur URL notifikasi di konfigurasi merchant Midtrans menjadi `https://<domain-backend>/api/payment/midtrans/notification`. Server lokal `localhost` tidak dapat menerima webhook dari server Midtrans tanpa endpoint HTTPS yang dapat dijangkau publik.
5. Gunakan kredensial dan lingkungan Sandbox untuk pengujian. Jangan aktifkan mode produksi sebelum integrasi diuji dan pengelolaan merchant disetujui pihak yang berwenang.

Backend membuat Snap token, sedangkan frontend hanya menggunakan Client Key untuk memuat Snap.js. Callback browser tidak dianggap sebagai bukti pembayaran. Status `PAID` diperbarui dari data server Midtrans, baik melalui notifikasi bertanda tangan maupun pemeriksaan status langsung ke API Midtrans. Halaman pesanan berhasil memeriksa status secara berkala dan dapat memicu `sync-payment`, sehingga perubahan status tetap terlihat di lokal meskipun webhook belum dapat menjangkau `localhost`. Status transaksi gagal/kedaluwarsa mengembalikan stok yang sebelumnya dicadangkan. Untuk merchant yang menggunakan skema key terbaru, `MIDTRANS_SIGNATURE_SECRET` harus diisi dengan Signature Secret Key yang terpisah dari Server Key.

## Aset gambar

Semua 23 aset visual tersedia di `frontend/public/images/`. Banner utama menggunakan `beranda.png`; kategori menggunakan `woody.jpg`, `fresh.jpg`, `oriental.jpg`, dan `sporty.jpg`. Delapan produk awal dipasangkan berdasarkan slug melalui `frontend/src/lib/productImages.js`. Sepuluh foto produk lainnya juga tersedia di folder tersebut, tetapi belum dibuat menjadi produk database karena nama, harga, deskripsi, dan stoknya perlu dikonfirmasi terlebih dahulu. Produk baru yang dibuat melalui admin dapat menampilkan foto otomatis jika slug-nya cocok dengan mapping aset yang tersedia.

Warna utama mengikuti PDF: kuning muda `#FFFFB5`, kuning aksen `#D6CB18`, hitam `#111111`, dan putih. Foto produk menggunakan `object-fit` yang responsif untuk menjaga proporsi gambar di desktop dan mobile.

## Endpoint utama

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | `/api/health` | Publik | Health check |
| POST | `/api/auth/register` | Publik | Registrasi |
| POST | `/api/auth/login` | Publik | Login |
| GET | `/api/auth/me` | Login | Sesi pengguna |
| GET | `/api/categories` | Publik | Daftar kategori |
| GET | `/api/products` | Publik | Daftar produk aktif + filter |
| GET | `/api/admin/products` | Admin | Daftar produk aktif dan nonaktif |
| GET | `/api/payment/config` | Publik | Client Key dan status konfigurasi Snap |
| POST | `/api/payment/midtrans/notification` | Midtrans | Webhook status pembayaran dengan validasi signature |
| GET | `/api/products/:slug` | Publik | Detail produk |
| POST | `/api/products` | Admin | Tambah produk |
| PATCH | `/api/products/:id` | Admin | Edit produk |
| DELETE | `/api/products/:id` | Admin | Nonaktifkan produk |
| POST | `/api/orders` | Login | Buat pesanan |
| GET | `/api/orders` | Login/Admin | Pesanan pengguna / semua pesanan |
| GET | `/api/orders/:id` | Login/Admin | Detail satu pesanan |
| POST | `/api/orders/:id/sync-payment` | Login/Admin | Sinkronkan status pembayaran dari API Midtrans |
| PATCH | `/api/orders/:id/status` | Admin | Perbarui status pesanan |
| POST | `/api/contact` | Publik | Simpan pesan kontak |

## Sebelum production

Untuk pengembangan lanjutan, tambahkan pengujian otomatis, upload gambar produk, edit kategori, pagination server-side, email notifikasi, integrasi ongkir, CSRF strategy bila memakai cookie, audit log, backup database, serta konfigurasi HTTPS dan secret manager.


## Pembaruan UI dan fitur

- Wordmark header/footer dipisah menjadi `karasa` dan `pria`; bagian `pria` memakai warna `#B1AD3F`. Tagline kecil pada header dihilangkan dan ukuran navigasi diperbesar.
- Halaman detail produk memakai bidang gambar yang lebih terang, ukuran visual lebih ringkas, dan gambar parfum menggunakan `object-fit: contain`.
- Ditambahkan halaman Riwayat Pesanan pada `/riwayat-pesanan`, mengambil data dari endpoint `GET /api/orders` untuk akun yang sedang masuk.
- Checkout menyediakan pilihan transfer BCA, Mandiri, BNI, BRI, serta DANA, OVO, GoPay, dan ShopeePay. QRIS dihapus dari pilihan baru.
- Pembayaran masih dalam mode demo; aplikasi menyimpan metode pilihan pada pesanan tetapi belum memproses transaksi uang sungguhan.

Setelah mengganti file proyek, jalankan kembali backend dan frontend. Tidak perlu menjalankan migration karena kolom `paymentMethod` sudah berupa `String` dan tidak ada perubahan struktur database.
