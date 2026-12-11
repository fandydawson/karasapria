# Panduan menerapkan update Karasapria

## Perubahan pada versi ini

- Memasang 23 aset gambar ke `frontend/public/images/`.
- Banner halaman beranda menggunakan `beranda.png`.
- Kategori Woody, Fresh, Oriental, dan Sporty memakai foto kategori.
- Delapan produk yang sudah ada di seed dipasangkan dengan foto berdasarkan slug.
- Kartu produk, detail produk, dan keranjang menampilkan foto asli dengan ukuran responsif.
- Katalog mendapat pencarian nama/deskripsi dan filter kategori/harga.
- Produk unggulan yang gagal dimuat tidak lagi diganti data produk demo.
- Dashboard Admin memakai endpoint khusus untuk melihat produk aktif dan nonaktif, mengaktifkan kembali produk, memantau stok menipis, melihat rincian pesanan, dan memperbarui status pesanan.
- Checkout terhubung ke Midtrans Snap Sandbox melalui backend dan webhook dengan verifikasi signature.
- Login dan registrasi memiliki tombol show/hide password.
- Backend menangani error dari controller async Express 4 melalui middleware error.
- Tidak ada perubahan pada `schema.prisma`; migration dan seed yang sudah berhasil tidak perlu diulang.

## Cara memasang

1. Buat salinan cadangan folder proyek lama.
2. Ekstrak ZIP update ini ke folder baru.
3. Salin `backend/.env` dan `frontend/.env` dari proyek lama ke folder baru. Jangan membagikan kedua file tersebut. Jika tidak menyimpannya, buat ulang berdasarkan file `.env.example`. Karena arsip proyek yang dikirim sebelumnya menyertakan `backend/.env`, ganti `JWT_SECRET` dan `ADMIN_PASSWORD` dengan nilai baru. Setelah mengganti password admin, jalankan `npm run db:seed`; seed sekarang memperbarui hash password akun admin yang sudah ada.
4. Buka terminal pada folder `karasapria-project`, lalu jalankan `npm install`.
5. Jalankan `npm run db:generate` untuk membangkitkan Prisma Client sesuai instalasi lokal. Migration tidak perlu dijalankan ulang karena skema database tidak berubah.
6. Isi variabel Midtrans di `backend/.env` memakai kredensial Sandbox yang sah. Jangan bagikan Server Key atau Signature Secret.
7. Jalankan `npm run dev`.
8. Uji halaman `/`, `/produk`, detail produk, keranjang, login, registrasi, dan `/admin`. Untuk webhook, konfigurasi URL HTTPS publik `/api/payment/midtrans/notification` pada pengaturan notifikasi Midtrans; localhost tidak dapat menerima notifikasi eksternal secara langsung.

## Catatan katalog

Database seed saat ini memiliki 8 produk. Delapan foto yang cocok sudah dihubungkan. Sepuluh foto produk lain tetap berada di `frontend/public/images/`, tetapi belum ditambahkan sebagai produk karena harga, stok, deskripsi, dan nama katalog resminya belum dikonfirmasi.

## Batasan yang masih berlaku

- Pembayaran memakai integrasi Midtrans Snap; transaksi harus diuji di Sandbox terlebih dahulu dan membutuhkan kredensial merchant yang valid. Notifikasi membutuhkan endpoint HTTPS publik.
- Ongkos kirim masih tarif demo tetap.
- Foto produk baru dari Admin belum diunggah melalui form; foto otomatis tersedia jika slug cocok dengan mapping di `frontend/src/lib/productImages.js`.
- Build produksi belum dapat diverifikasi di lingkungan penyusunan ZIP karena instalasi dependency tidak selesai (timeout jaringan). Jalankan `npm install`, `npm run db:generate`, dan `npm run build` di komputer pengembang.
