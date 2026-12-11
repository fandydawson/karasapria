# Pembaruan Riwayat Pesanan Karasapria

Halaman `/riwayat-pesanan` sekarang memiliki tampilan daftar pesanan bergaya marketplace dengan:
- Filter Semua, Belum Bayar, Diproses, Dikirim, Selesai, dan Dibatalkan.
- Jumlah pesanan per kategori.
- Nomor dan tanggal pesanan, ringkasan produk, total, dan status.
- Detail pesanan yang dapat dibuka/tutup.
- Tahapan proses pesanan, alamat pengiriman, kurir, metode pembayaran, ongkir, subtotal, dan total.
- Tombol perbarui dan tautan Beli lagi ke katalog.

## Cara memasang
1. Backup folder proyek yang sedang digunakan.
2. Ekstrak ZIP pembaruan.
3. Salin folder `karasapria-project` ke lokasi proyek atau salin file yang berubah.
4. File utama yang berubah:
   - `frontend/src/pages/OrderHistory.jsx`
   - `frontend/src/styles.css`
5. Pertahankan file `.env` lokal milikmu; ZIP ini tidak menyertakan `.env` atau `node_modules`.
6. Dari folder utama yang memiliki `package.json`, jalankan `npm install` bila diperlukan, lalu `npm run dev`.
7. Login sebagai pelanggan dan buka `http://localhost:5173/riwayat-pesanan`.

Catatan: halaman ini menggunakan endpoint pesanan yang sudah ada (`GET /api/orders`) dan data alamat/pesanan dari database. Status pembayaran Midtrans tetap bergantung pada konfigurasi dan notifikasi server Midtrans; tampilan riwayat tidak membuat pembayaran menjadi aktif.
