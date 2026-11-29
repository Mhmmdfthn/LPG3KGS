# Laporan Optimasi Website
## Sistem Pemesanan dan Manajemen Pangkalan LPG (LPG3KGS)

| Keterangan | Detail |
|---|---|
| **Nama Proyek** | Website Sistem Pemesanan dan Manajemen Pangkalan LPG Resmi Berkah Jaya |
| **Kelompok / Kelas** | Kelompok 7 (5IKRA) |
| **Anggota Kelompok** | 1. Dimas Wahyu Pratama (240202858)<br>2. Febri Muhsinin (240202835)<br>3. Muhammad Nuur Fathan (240202840)<br>4. Handika Dwi Ardiyanto (240202863) |
| **Program Studi / Institusi** | Ilmu Komputer — Universitas Putra Bangsa |
| **Tanggal Laporan** | 28 November 2026 |
| **Cakupan Evaluasi** | Hasil pembaruan tampilan antarmuka pada 2 *commit* terakhir (`4deaa27` pada 18 November 2026 dan `79a39cb` pada 22 November 2026) |

---

## Ringkasan Eksekutif

Sebagai tindak lanjut tugas optimasi website, kelompok kami telah melakukan perbaikan menyeluruh pada bagian tampilan depan (*frontend*) website **Sistem Pemesanan dan Manajemen Pangkalan LPG**. Fokus utama optimasi yang sudah dijalankan adalah membuat tampilan website lebih modern, seragam di seluruh halaman, nyaman diakses melalui telepon genggam (*mobile-first*), serta lebih andal saat memuat aset gambar tanpa bergantung pada situs pihak ketiga.

Perbaikan tersebut telah tercatat pada dua pembaruan terakhir di repositori proyek, yaitu pembaruan halaman publik (Beranda, Masuk, dan Pendaftaran Mitra) serta penyeragaman seluruh antarmuka operasional untuk peran **Admin/Pemilik**, **Karyawan**, dan **Mitra Pengecer**. Selain melaporkan hasil optimasi yang sudah dilakukan, dokumen ini juga memuat **rekomendasi optimasi lanjutan** agar website semakin cepat, ringan di jaringan seluler, dan siap digunakan secara nyata oleh mitra pangkalan.

---

## 1. Optimasi Website yang Sudah Dilakukan

Berdasarkan riwayat pengembangan terbaru, terdapat dua tahap optimasi utama yang telah diselesaikan pada antarmuka website:

### 1.1 Penyempurnaan Halaman Utama, Login, dan Pendaftaran Mitra
*(Pembaruan tanggal 18 November 2026 — 13 berkas diperbarui)*

Pada tahap ini, optimasi difokuskan pada halaman-halaman yang pertama kali dilihat oleh pengguna dan calon mitra pengecer:

1. **Tampilan Beranda yang Lebih Informatif dan Terstruktur**
   - Halaman awal yang sebelumnya hanya berfungsi sebagai pengalih halaman sederhana diperbarui menjadi halaman utama yang menjelaskan profil layanan pangkalan secara lengkap.
   - Pengunjung dapat langsung melihat tiga varian produk yang dilayani (LPG 3 kg subsidi, Bright Gas 5,5 kg, dan Bright Gas 12 kg), alur pemesanan dalam 4 langkah, jadwal kedatangan pasokan agen (Rabu & Sabtu), jam operasional pangkalan, serta informasi batas layanan LPG 3 kg (menegaskan bahwa website tidak mengumpulkan NIK/KTP).
   - Ditambahkan jendela *pop-up* (modal) untuk masuk ke sistem secara cepat langsung dari beranda tanpa harus berpindah halaman terlebih dahulu.
2. **Penataan Ulang Halaman Masuk (Login) dan Pendaftaran Pengecer**
   - Halaman masuk dan pendaftaran dirancang dengan tata letak dua kolom pada layar lebar (sisi informasi panduan di kiri dan formulir di kanan) serta otomatis menyesuaikan menjadi satu kolom yang rapi pada layar ponsel.
   - Formulir dilengkapi pemeriksaan isian secara langsung (misalnya kesesuaian kata sandi minimal 10 karakter, format nomor kontak, dan format username) sehingga pengguna segera mendapat pesan yang jelas jika ada kekeliruan pengisian.
   - Tombol bantuan uji coba/demo dirapikan ke dalam panel lipat agar tidak mengganggu fokus pengguna utama saat mengisi formulir.
3. **Peningkatan Kenyamanan Baca dan Kestabilan Formulir**
   - Jenis huruf global disesuaikan menggunakan *Plus Jakarta Sans* beserta optimasi koneksi awal ke penyedia huruf agar teks tampil lebih bersih dan mudah dibaca di layar ponsel maupun komputer.
   - Diperbaiki mekanisme penamaan elemen input pada komponen formulir agar selalu konsisten saat halaman pertama kali dibuka oleh server maupun browser, sehingga mencegah gangguan tampilan pada label dan kotak isian.
   - Alur setelah keluar akun (*logout*) diarahkan kembali ke halaman beranda agar transisi penggunaan terasa lebih wajar.

### 1.2 Penyeragaman Seluruh Antarmuka Aplikasi dan Penguatan Aset Lokal
*(Pembaruan tanggal 22 November 2026 — 42 berkas diperbarui)*

Pada tahap kedua, tampilan seluruh halaman operasional di dalam sistem diselaraskan agar konsisten dengan halaman beranda:

1. **Penyatuan Gaya Visual di Semua Peran Pengguna**
   - Seluruh halaman internal untuk **Admin/Pemilik**, **Karyawan**, dan **Pengecer** kini menggunakan satu panduan warna yang sama (nuansa hijau *emerald* dan netral bersih), ukuran kontainer yang seragam, serta gaya kartu statistik, tabel, dan notifikasi yang konsisten.
   - Pengguna tidak lagi merasa berpindah ke sistem yang berbeda ketika masuk dari beranda ke halaman dashboard atau katalog.
2. **Penggantian Emoji dengan Ikon Grafis yang Konsisten**
   - Sebelumnya, berbagai menu, tombol, dan pesan peringatan menggunakan karakter emoji yang tampilannya bisa berbeda-beda antara ponsel Android, iPhone, dan komputer Windows.
   - Kini seluruh aplikasi menggunakan komponen ikon grafis vektor terpusat (`AppIcon`) sehingga tampilan menu, status, dan tombol aksi terlihat rapi, tajam, dan seragam di semua perangkat.
3. **Perbaikan Akses Navigasi pada Layar Ponsel**
   - Tombol menu samping (*drawer*) untuk tampilan ponsel pada bagian kepala halaman yang sebelumnya belum aktif telah diaktifkan kembali, dilengkapi navigasi bawah (*bottom navigation*) yang ringkas untuk pengecer beserta penanda jumlah barang di keranjang.
   - Ditambahkan dukungan bagi pengguna yang mengaktifkan pengaturan pengurangan efek gerak (*reduced motion*) pada perangkatnya agar animasi halaman tidak mengganggu kenyamanan mata.
4. **Penyimpanan Gambar Produk secara Lokal & Cadangan Otomatis**
   - Foto produk tabung LPG dan foto pangkalan yang sebelumnya diambil dari tautan internet luar (Unsplash) telah dipindahkan ke penyimpanan internal website sendiri (`public/images/`), disertai catatan sumber gambar pada dokumentasi proyek.
   - Langkah ini membuat gambar tidak mudah gagal tampil apabila layanan luar bermasalah. Selain itu, disiapkan gambar cadangan otomatis apabila suatu saat berkas foto gagal dimuat.
5. **Penyempurnaan Halaman Katalog Pengecer dan Perpindahan Halaman**
   - Halaman katalog pengecer diselaraskan dengan tampilan beranda dan dilengkapi pencarian cepat, tombol filter ukuran tabung (3 kg, 5,5 kg, 12 kg), label status ketersediaan stok (*Tersedia*, *Stok Terbatas*, *Stok Habis*), pembatasan jumlah pesan sesuai stok yang tersedia, serta pemuatan gambar bertahap (*lazy loading*) agar penggunaan kuota internet lebih hemat.
   - Diperbaiki pula fungsi perpindahan halaman (*pagination*) pada daftar riwayat pesanan pengecer agar daftar pesanan yang panjang dapat ditelusuri dengan benar.

---

## 2. Ringkasan Dampak Optimasi

| Aspek | Kondisi Sebelum Optimasi | Kondisi Setelah Optimasi | Manfaat bagi Pengguna & Mitra |
|---|---|---|---|
| **Konsistensi Tampilan** | Halaman depan dan halaman operasional masih memakai gaya warna dan tata letak berbeda | Seluruh halaman publik dan internal seragam dalam satu tema visual | Pengguna lebih cepat memahami alur kerja dan website terlihat profesional |
| **Tampilan di Ponsel** | Tombol menu ponsel di header belum aktif dan halaman publik masih sederhana | Navigasi ponsel aktif, tata letak responsif di HP dan desktop | Pengecer dan pemilik dapat memantau stok dan memesan langsung dari HP dengan nyaman |
| **Kualitas Ikon & Teks** | Mengandalkan emoji standar perangkat dan font bawaan | Memakai ikon vektor seragam dan huruf *Plus Jakarta Sans* | Tampilan rapi di semua perangkat (Android, iOS, Windows) serta lebih mudah dibaca |
| **Keandalan Gambar** | Foto bergantung pada tautan situs eksternal | Foto tersimpan lokal di proyek dengan cadangan otomatis dan *lazy loading* di katalog | Risiko gambar gagal tampil berkurang dan pemuatan halaman katalog lebih hemat kuota |
| **Kestabilan Formulir** | Penanda input dibuat secara acak di browser | Penanda input seragam antara server dan browser, disertai validasi isian | Mengurangi kesalahan tampilan formulir dan membantu pengguna mengisi data dengan benar |

---

## 3. Rekomendasi Optimasi Lanjutan

Berdasarkan pemeriksaan terhadap kondisi website saat ini, berikut adalah rekomendasi perbaikan lanjutan yang disarankan untuk tahap pengembangan berikutnya agar website semakin cepat, stabil, dan siap dipakai secara operasional:

### Prioritas Tinggi (Disarankan Segera Dikerjakan)

1. **Pengecilan Ukuran dan Pembaruan Format Gambar Produk**
   - **Kondisi saat ini:** Keempat foto di penyimpanan lokal masih memakai format `.jpg` dengan total ukuran sekitar **1,04 MB** (masing-masing berkas berukuran antara 117 KB hingga 396 KB).
   - **Rekomendasi:** Mengonversi foto ke format gambar web modern yang jauh lebih ringan (seperti **WebP**) dan menyesuaikan resolusinya dengan ukuran tampilan kartu di layar.
   - **Manfaat:** Halaman beranda dan katalog akan terbuka jauh lebih cepat serta lebih hemat kuota data, terutama bagi pemilik warung yang mengakses dari ponsel dengan sinyal seluler terbatas.

2. **Menjaga Tata Letak Tidak Bergeser Saat Gambar Dimuat**
   - **Kondisi saat ini:** Elemen gambar pada beranda dan katalog belum mencantumkan ukuran dimensi tetap (`width` dan `height`), serta foto produk di beranda belum menggunakan pemuatan bertahap (*lazy loading*).
   - **Rekomendasi:** Menetapkan ukuran rasio gambar sejak awal, memprioritaskan pemuatan foto utama di bagian atas beranda, dan menunda pemuatan foto di bagian bawah sampai pengguna menggulir halaman.
   - **Manfaat:** Tampilan halaman tidak akan "melompat" atau bergeser mendadak saat gambar baru selesai dimuat pada koneksi lambat.

3. **Penambahan Indikator Memuat dan Penanganan Gangguan Koneksi pada Dashboard**
   - **Kondisi saat ini:** Halaman dashboard Admin dan Karyawan langsung mengambil data setelah halaman dibuka, namun belum menampilkan animasi/kerangka tunggu (*loading*) maupun pesan error dengan tombol *Coba Lagi* apabila jaringan terputus.
   - **Rekomendasi:** Menambahkan tampilan status sedang memuat dan peringatan ramah jika pengambilan data gagal.
   - **Manfaat:** Pengguna tidak salah mengira bahwa stok atau nilai penjualan bernilai nol ketika jaringan sedang lambat atau terganggu.

4. **Menyembunyikan Tombol Uji Coba Ketika Website Dipakai Secara Resmi**
   - **Kondisi saat ini:** Tombol masuk demo sekali klik, alat bantu isi otomatis pada form registrasi, serta tombol menuju halaman *Galeri Komponen* masih terlihat pada antarmuka utama meskipun nantinya website masuk ke lingkungan operasional resmi.
   - **Rekomendasi:** Mengatur agar seluruh tombol demo dan alat bantu pengembang hanya muncul saat masa pengujian (*development*), dan otomatis tersembunyi ketika website dijalankan secara resmi (*production*).
   - **Manfaat:** Meningkatkan keamanan operasional serta menjaga tampilan tetap bersih bagi mitra pangkalan yang sebenarnya.

5. **Penuntasan Halaman Fitur yang Belum Selesai & Penyelarasan Tombol Menu**
   - **Kondisi saat ini:** Berdasarkan catatan implementasi proyek, beberapa halaman lanjutan (seperti *Penjualan Langsung*, *Pembayaran & Pelunasan Bon*, *Laporan Usaha & Audit*, serta *Riwayat Transaksi & Tagihan Pengecer*) belum selesai dibangun. Sebagai contoh, tombol **"Pencatatan Bon"** di dashboard Karyawan saat ini baru menampilkan pesan notifikasi sementara dan belum mengarah ke halaman pencatatan sebenarnya.
   - **Rekomendasi:** Menyelesaikan halaman operasional yang tersisa sesuai rencana awal atau menonaktifkan sementara tombol yang belum memiliki halaman tujuan.
   - **Manfaat:** Pengguna tidak menemui tombol yang belum berfungsi saat mengoperasikan sistem.

### Prioritas Sedang & Pendukung

6. **Menyimpan Jenis Huruf (Font) Secara Mandiri di Dalam Website**
   - **Kondisi saat ini:** Jenis huruf *Plus Jakarta Sans* masih diunduh dari server luar (Google Fonts) setiap kali pengguna membuka website pertama kali.
   - **Rekomendasi:** Menyertakan berkas huruf langsung di dalam aplikasi website (*self-hosting*).
   - **Manfaat:** Teks halaman muncul lebih cepat dan website tetap tampil konsisten meski koneksi ke server eksternal terhambat.

7. **Merapikan dan Memecah Kode Halaman yang Terlalu Panjang**
   - **Kondisi saat ini:** Beberapa berkas halaman tumbuh sangat besar karena menggabungkan seluruh logika, tampilan, dan ratusan hingga ribuan baris aturan gaya dalam satu berkas (misalnya halaman beranda yang mencapai 2.964 baris dan komponen rincian pesanan 1.829 baris), serta terdapat pengulangan komponen kepala/kaki halaman di beberapa tempat.
   - **Rekomendasi:** Memecah bagian-bagian yang berulang menjadi komponen terpisah yang ringkas (seperti komponen header publik, footer, dan logo) serta memanfaatkan aturan gaya terpusat.
   - **Manfaat:** Memperkecil ukuran berkas yang harus diunduh browser serta mempermudah anggota tim saat memperbaiki atau menambah fitur baru.

8. **Penyempurnaan Aksesibilitas dan Pembaruan Dokumen Panduan Desain**
   - **Rekomendasi:** Memastikan seluruh tombol/tautan memiliki penanda fokus yang jelas saat diakses lewat tombol keyboard, memeriksa kembali keterbacaan teks keterangan berwarna abu-abu lembut, menerapkan pengaturan pengurangan gerak (*reduced motion*) secara menyeluruh di semua halaman, serta memperbarui dokumen panduan desain (`docs/frontend/03-design-system.md`) agar sesuai dengan tema hijau *emerald* terbaru.
   - **Manfaat:** Menjamin website nyaman diakses oleh berbagai kalangan pengguna dan menjaga dokumentasi proyek tetap akurat sebagai acuan kerja tim.

---

## 4. Lampiran: Ringkasan Singkat untuk Pelaporan E-Learning

> **Ringkasan Laporan Optimasi Website — Kelompok 7 (5IKRA)**
>
> Kelompok kami telah melakukan optimasi pada sisi antarmuka depan (*frontend*) website **Sistem Pemesanan dan Manajemen Pangkalan LPG (LPG3KGS)** yang tercatat pada dua pembaruan terakhir. Optimasi yang sudah diselesaikan meliputi: (1) redesain halaman beranda, login, dan pendaftaran mitra pengecer agar lebih informatif, tervalidasi, dan nyaman dibaca; (2) penyeragaman desain visual di seluruh halaman Admin, Karyawan, dan Pengecer ke dalam satu sistem desain yang konsisten; (3) penggantian emoji dengan ikon vektor terpusat serta perbaikan navigasi menu pada layar ponsel; dan (4) pemindahan foto produk ke penyimpanan lokal website dilengkapi gambar cadangan serta pemuatan gambar bertahap (*lazy loading*) pada katalog pengecer.
>
> Untuk pengembangan selanjutnya, kami merekomendasikan optimasi lanjutan berupa kompresi gambar ke format web yang lebih ringan (WebP) untuk menghemat kuota pengguna, penetapan dimensi gambar dan indikator *loading*/*error* di dashboard, penyembunyian tombol demo pada mode operasional resmi, perapihan struktur halaman berukuran besar menjadi komponen modular, serta penuntasan modul penjualan langsung, pencatatan bon, dan laporan usaha.
