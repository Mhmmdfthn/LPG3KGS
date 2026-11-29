# Ringkasan Laporan Optimasi Website (LPG3KGS)

* **Proyek:** Website Sistem Pemesanan dan Manajemen Pangkalan LPG Resmi Berkah Jaya
* **Penyusun:** Kelompok 7 (5IKRA) — Ilmu Komputer, Universitas Putra Bangsa
* **Tanggal & Cakupan:** 28 November 2026 (Evaluasi 2 *commit* terakhir pada 18 & 22 November 2026)

---

## 1. Gambaran Umum
Optimasi difokuskan pada pembaruan menyeluruh antarmuka depan (*frontend*) agar tampil lebih modern, konsisten di seluruh peran pengguna, ramah perangkat seluler (*mobile-first*), serta lebih andal karena tidak lagi bergantung pada aset gambar eksternal.

---

## 2. Optimasi yang Sudah Dilakukan

### A. Pembaruan Halaman Publik & Autentikasi (18 November 2026 — 13 berkas)
* **Beranda Lebih Informatif:** Menampilkan informasi varian produk (LPG 3 kg subsidi, Bright Gas 5,5 kg, dan 12 kg), alur pemesanan 4 langkah, jadwal pasokan agen (Rabu & Sabtu), jam operasional, keterangan tanpa pengumpulan NIK/KTP, serta pop-up (*modal*) login cepat.
* **Penataan Login & Pendaftaran Mitra:** Tata letak responsif (2 kolom di layar lebar, 1 kolom di ponsel), validasi formulir secara langsung (seperti minimal kata sandi 10 karakter dan format kontak), serta merapikan tombol bantuan demo ke dalam panel lipat.
* **Kenyamanan Baca & Kestabilan Sistem:** Penggunaan jenis huruf *Plus Jakarta Sans*, perbaikan konsistensi penamaan elemen input antara server dan browser, serta pengalihan otomatis ke beranda setelah *logout*.

### B. Penyeragaman Antarmuka & Aset Lokal (22 November 2026 — 42 berkas)
* **Konsistensi Desain Semua Peran:** Menyelaraskan tampilan halaman Admin/Pemilik, Karyawan, dan Mitra Pengecer dalam satu tema visual bernuansa hijau *emerald*.
* **Ikon Grafis Terpusat:** Mengganti penggunaan emoji standar perangkat dengan ikon vektor terpusat (`AppIcon`) agar tampilan seragam di Android, iOS, maupun Windows.
* **Perbaikan Navigasi Ponsel & Aksesibilitas:** Mengaktifkan menu samping (*drawer*) di ponsel, menambahkan navigasi bawah (*bottom navigation*) dengan indikator keranjang untuk pengecer, serta mendukung mode pengurangan animasi (*reduced motion*).
* **Penyimpanan Gambar Lokal:** Memindahkan foto produk dan pangkalan dari tautan luar ke penyimpanan internal proyek (`public/images/`) yang dilengkapi gambar cadangan otomatis.
* **Peningkatan Katalog Pengecer:** Penambahan fitur pencarian, filter ukuran tabung, label status stok, pembatasan jumlah pesan sesuai stok, *lazy loading* gambar untuk menghemat kuota, serta perbaikan *pagination* pada riwayat pesanan.

---

## 3. Rencana Pembaruan Interface & Rekomendasi Optimasi Lanjutan

### Prioritas Tinggi (Fokus Pembaruan Alur & Antarmuka Utama)
1. **Pembaruan Proses *Checkout* (Peran Pengecer dan Admin):** Menyederhanakan dan memperjelas alur *checkout* pemesanan pada sisi Pengecer (ringkasan keranjang, konfirmasi jumlah tabung, dan rincian tagihan) sekaligus menyelaraskan alur verifikasi, persetujuan, dan pemrosesan pesanan pada sisi Admin agar transaksi lebih cepat dan minim kesalahan.
2. ***Redesign* UI Pengecer yang Lebih Familiar:** Merancang ulang antarmuka pengguna (*User Interface*) pada halaman Pengecer agar mengadopsi tata letak, alur navigasi, dan pola interaksi yang lebih akrab bagi pengguna umum (menyerupai aplikasi pemesanan/belanja sehari-hari), sehingga mitra pengecer lebih mudah memahami cara penggunaan tanpa perlu adaptasi yang rumit.
3. **Penuntasan Fitur Operasional:** Menyelesaikan halaman yang masih tertunda (Penjualan Langsung, Pembayaran & Pelunasan Bon, Laporan Usaha, dan Riwayat Transaksi Pengecer) serta menyelaraskan tombol navigasi agar seluruh menu berfungsi penuh.
4. **Menyembunyikan Fitur Uji Coba:** Menonaktifkan tombol login demo, pengisian otomatis, dan galeri komponen saat website masuk ke mode operasional resmi (*production*).

### Prioritas Sedang & Pendukung (Performa & Kualitas Teknis)
1. **Kompresi & Konversi Gambar:** Mengubah format foto lokal dari `.jpg` (total ~1,04 MB) ke format **WebP** agar pemuatan halaman lebih cepat dan hemat kuota seluler.
2. **Mencegah Pergeseran Tata Letak:** Menetapkan dimensi ukuran gambar (`width` & `height`) serta menerapkan *lazy loading* di beranda agar tampilan tidak melompat saat gambar dimuat.
3. **Indikator *Loading* & Penanganan *Error*:** Menambahkan animasi tunggu (*skeleton/loading*) dan tombol *Coba Lagi* pada dashboard Admin dan Karyawan saat koneksi jaringan melambat atau terputus.
4. **Self-Hosting Font & Modularisasi Kode:** Menyimpan berkas huruf *Plus Jakarta Sans* secara lokal di dalam proyek serta memecah berkas halaman yang terlalu panjang menjadi komponen-komponen kecil yang lebih rapi.
5. **Aksesibilitas & Dokumentasi:** Menyempurnakan navigasi *keyboard*, kontras teks, serta memperbarui dokumen panduan desain (`docs/frontend/03-design-system.md`).