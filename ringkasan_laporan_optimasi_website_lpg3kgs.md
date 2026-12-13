# Ringkasan Laporan Optimasi Website (LPG3KGS)

* **Proyek:** Website Sistem Pemesanan dan Manajemen Pangkalan LPG Resmi Berkah Jaya
* **Penyusun:** Kelompok 7 (5IKRA) — Ilmu Komputer, Universitas Putra Bangsa
* **Tanggal & Cakupan:** 29 November 2026 (Evaluasi pembaruan pada 18, 22, dan 29 November 2026)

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

### C. Detail Produk & Layanan Pengecer (29 November 2026)
* **Halaman Detail Produk:** Memusatkan informasi pada produk yang dipilih, meliputi harga, stok tersedia, pilihan jumlah, spesifikasi, dan tombol pemesanan. Panduan pemasangan dan cara pesan ditampilkan sebagai informasi pendukung.
* **Navigasi Produk Lebih Ringkas:** Menghilangkan thumbnail varian di bawah foto utama agar fokus tetap pada produk yang sedang dilihat. Produk alternatif ditampilkan di bagian bawah detail, sebelum tautan keranjang.
* **Ulasan Produk:** Pengecer dapat memberi rating dan ulasan setelah pesanan yang memuat produk berstatus selesai. Ringkasan rating dan distribusi ulasan tersedia pada detail produk.
* **Pengajuan Komplain:** Pengecer dapat mengirim komplain terkait produk. Admin dapat memperbarui status dan menulis balasan dari halaman pengelolaan komplain.
* **Pusat Komplain Pengecer:** Menambahkan halaman **Komplain Saya** pada navigasi desktop dan ponsel. Pengecer dapat memantau status serta membaca balasan admin untuk komplain miliknya; data tiap pengecer tetap terisolasi.
* **Fokus Tampilan Detail:** Sidebar disembunyikan pada halaman detail produk untuk memberi ruang lebih pada informasi produk.

---

## 3. Rencana Pembaruan Interface & Rekomendasi Optimasi Lanjutan

### Prioritas Tinggi (Fokus Pembaruan Alur & Antarmuka Utama)
1. **Pembaruan Proses *Checkout* (Peran Pengecer dan Admin):** Menyederhanakan dan memperjelas alur *checkout* pemesanan pada sisi Pengecer (ringkasan keranjang, konfirmasi jumlah tabung, dan rincian tagihan) sekaligus menyelaraskan alur verifikasi, persetujuan, dan pemrosesan pesanan pada sisi Admin agar transaksi lebih cepat dan minim kesalahan.
2. ***Redesign* UI Pengecer yang Lebih Familiar:** Merancang ulang antarmuka pengguna (*User Interface*) pada halaman Pengecer agar mengadopsi tata letak, alur navigasi, dan pola interaksi yang lebih akrab bagi pengguna umum (menyerupai aplikasi pemesanan/belanja sehari-hari), sehingga mitra pengecer lebih mudah memahami cara penggunaan tanpa perlu adaptasi yang rumit.
3. **Penuntasan Fitur Operasional:** Menyelesaikan halaman yang masih tertunda (Penjualan Langsung, Pembayaran & Pelunasan Bon, Laporan Usaha, dan Riwayat Transaksi Pengecer) serta menyelaraskan tombol navigasi agar seluruh menu berfungsi penuh.
4. **Menyembunyikan Fitur Uji Coba:** Menonaktifkan tombol login demo, pengisian otomatis, dan galeri komponen saat website masuk ke mode operasional resmi (*production*).
