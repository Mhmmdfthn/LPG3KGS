# Spesifikasi & Rencana Implementasi: Pemesanan (Ambil/Antar) dan Payment (PG-16, PG-17, PG-26, PG-27)

**Proyek:** Sistem Pemesanan dan Manajemen Pangkalan LPG (`LPG3KGS`)  
**Tanggal:** 12 Desember 2026  
**Status Dokumen:** Disetujui untuk tahap persiapan implementasi (*belum diimplementasikan ke kode*)  
**Acuan Utama:** `AGENTS.md`, `docs/prd-sistem-pemesanan-manajemen-lpg.md`, `docs/backend-api.md`, `docs/frontend/02-page-specifications.md`

---

## 1. Tujuan & Persetujuan Perubahan Ruang Lingkup

Dokumen ini menjadi panduan teknis sebelum pengubahan kode untuk menuntaskan dua fokus utama:
1. **Alur Pemesanan Barang dengan Opsi Pengambilan di Keranjang (`/retailer/cart`):**
   - Pengecer memilih metode pengambilan: **`Dikirim dari Pihak Pangkalan`** (`DELIVERY`) atau **`Ambil Sendiri di Pangkalan`** (`PICKUP`).
   - Dilanjutkan dengan langkah pemilihan rencana metode pembayaran (**Tunai**, **Transfer Bank Manual**, atau **Bon / Bayar Bertahap**) sebelum pengajuan pesanan.
2. **Penuntasan Modul Payment & Penjualan pada Frontend:**
   - **PG-17 — Pembayaran Bon, Cicilan & Pelunasan** (Admin & Karyawan).
   - **PG-26 & PG-27 — Transaksi Saya & Tagihan Bon Saya** (Pengecer, baca-saja).
   - **PG-16 — Penjualan Langsung Tunai** (Admin & Karyawan).
   - **PG-18 & PG-20 — Laporan Penjualan & Laporan Piutang** (Khusus Admin).

### Addendum Ruang Lingkup terhadap PRD & `AGENTS.md`
* **Addendum `NG-07` PRD:** Pada PRD awal, aspek pengantaran di luar cakupan V1. Berdasarkan praktik operasional pangkalan LPG (sebagian besar pesanan diantar ke warung pengecer dan sebagian diambil sendiri), pemilik proyek menyetujui penambahan pilihan pengambilan barang (**Dikirim** vs **Ambil Sendiri**) beserta alamat pengantaran.
* **Batasan yang Tetap Dipertahankan:**
  * **Tanpa ongkos kirim otomatis & pelacakan kurir GPS (`NG-07` parsial):** Total transaksi tetap murni `sum(quantity * unit_price)` untuk tabung; pengantaran armada pangkalan tidak menambahkan ongkir otomatis ke total nota sistem.
  * **Tanpa payment gateway otomatis (`NG-04`):** Tidak ada pemrosesan dana otomatis, virtual account otomatis, atau verifikasi mutasi bank otomatis. Seluruh pencatatan pembayaran resmi (`LUNAS`, `DIBAYAR_SEBAGIAN`, `BELUM_DIBAYAR`) tetap disahkan oleh Admin/Karyawan melalui API backend.
  * **Izin Perubahan Backend & Database (`AGENTS.md` Bagian 4):** Pemilik proyek telah memberikan izin eksplisit untuk memodifikasi `database/` dan `server/` pada fitur ini dengan syarat seluruh pengujian (`typecheck`, `test`, `build`, dan verifikasi alur) dijalankan dan lulus tanpa error sebelum deploy.

---

## 2. Alur Operasional End-to-End

```text
[Katalog / Detail Produk]
   │ klik "Tambah ke Keranjang" / "Beli Sekarang"
   ▼
[Keranjang & Checkout Pengecer (/retailer/cart)]
   ├─ Langkah 1: Review item, kuantitas, & stok tersedia
   ├─ Langkah 2: Pilih Metode Pengambilan Barang
   │     ├─ "Dikirim dari Pihak Pangkalan" (DELIVERY)
   │     │     └─ Wajib isi Alamat Pengantaran + Catatan Pengantaran (opsional)
   │     └─ "Ambil Sendiri di Pangkalan" (PICKUP)
   │           └─ Info alamat/jam pangkalan + Catatan Pengambilan (opsional)
   └─ Langkah 3: Pilih Rencana Pembayaran (Preferensi Checkout)
         ├─ TUNAI    (bayar tunai saat serah-terima / COD)
         ├─ TRANSFER (transfer manual ke rekening pangkalan, verifikasi petugas)
         └─ BON      (ajukan bon / bayar bertahap sesuai persetujuan pangkalan)
   │
   │ klik "Ajukan Pesanan" -> POST /api/orders
   ▼
[Order Terbentuk: MENUNGGU_KONFIRMASI]
   │ Belum memotong stok, belum reservasi, belum membuat sale/payment
   ▼
[Antrean & Detail Order Internal (/admin/orders & /staff/orders)]
   ├─ Terlihat badge metode ambil/antar, alamat pengantaran, & rencana bayar
   ├─ Tolak (alasan wajib) -> DITOLAK
   └─ Konfirmasi -> DIKONFIRMASI (reservasi stok atomik)
         │
         ├─ (Jika batal sebelum serah-terima) -> DIBATALKAN (lepas reservasi)
         └─ Barang diantar kurir / diambil pengecer di pangkalan
               │
               ▼
[Modal Serah-Terima & Pembayaran (/admin/orders/:id & /staff/orders/:id)]
   │ Default tipe/metode mengikuti preferensi order, tetap dapat disesuaikan petugas
   │ Input tabung kosong aktual + konfirmasi TUNAI/BON & nominal diterima
   │ POST /api/orders/:id/complete
   ▼
[Order: SELESAI + Sale Terbentuk Tepat Satu Kali]
   ├─ Jika LUNAS -> selesai tercatat di Transaksi
   └─ Jika BON / DIBAYAR_SEBAGIAN -> masuk daftar piutang
         │
         ├─ Petugas mencatat cicilan/pelunasan di PG-17 (POST /api/sales/:id/payments)
         └─ Pengecer memantau transaksi, sisa bon, & riwayat cicilan di PG-26/PG-27
```

### Aturan Bisnis yang Tetap Berlaku Ketat
1. **Order ≠ Penjualan:** Pengajuan di `/retailer/cart` hanya membuat `orders` berstatus `MENUNGGU_KONFIRMASI`, **tidak** mengurangi stok, **tidak** mereservasi stok, dan **tidak** membuat baris di `sales` maupun `payments`.
2. **Rencana Pembayaran ≠ Pembayaran Sah:** Pilihan `TUNAI` / `TRANSFER` / `BON` saat checkout oleh pengecer disimpan sebagai `preferred_payment_method` pada `orders` sebagai informasi operasional petugas. Pencatatan uang masuk yang sah hanya terjadi saat `POST /api/orders/:id/complete` atau `POST /api/sales/:id/payments`.
3. **Stok Penuh & Kosong Terpisah:** Baik saat diantar maupun diambil sendiri, jumlah tabung kosong yang diterima kembali (`empty_returned`) diinput berdasarkan jumlah aktual saat serah-terima selesai.

---

## 3. Rancangan Perubahan Database (`database/`)

Tambahkan berkas migrasi baru agar aman dan idempoten saat dijalankan dengan `npm run db:migrate` (`scripts/migrate.ts`):

**Berkas target:** `database/migrations/004_order_delivery_and_payment_plan.sql`

### 3.1 Perubahan Skema Tabel

1. **Tabel `users`** (menyimpan alamat default pengecer agar checkout lebih cepat):
   ```sql
   ALTER TABLE users
     ADD COLUMN address varchar(500);
   ```
2. **Tabel `orders`** (menyimpan metode pengambilan, alamat snapshot, catatan, dan rencana bayar):
   ```sql
   ALTER TABLE orders
     ADD COLUMN delivery_method text NOT NULL DEFAULT 'PICKUP'
       CHECK (delivery_method IN ('DELIVERY', 'PICKUP')),
     ADD COLUMN delivery_address varchar(500),
     ADD COLUMN delivery_note varchar(500),
     ADD COLUMN preferred_payment_method text NOT NULL DEFAULT 'TUNAI'
       CHECK (preferred_payment_method IN ('TUNAI', 'TRANSFER', 'BON')),
     ADD CONSTRAINT orders_delivery_address_chk CHECK (
       (delivery_method = 'PICKUP' AND delivery_address IS NULL)
       OR (delivery_method = 'DELIVERY' AND delivery_address IS NOT NULL AND char_length(btrim(delivery_address)) >= 5)
     );

   CREATE INDEX orders_delivery_method_idx ON orders(delivery_method, created_at);
   ```

### 3.2 Catatan Kompatibilitas & Keamanan
* Nilai default `PICKUP` dan `TUNAI` memastikan seluruh baris `orders` historis sebelum migrasi tetap valid terhadap constraint `orders_delivery_address_chk`.
* Tidak ada tabel baru yang dibuat, dan hak akses Supabase (`REVOKE ALL ON TABLE ... FROM PUBLIC, anon, authenticated` pada `002_backend_only.sql`) tetap melindungi `users` dan `orders`.
* Tidak ada kolom NIK/KTP atau informasi sensitif pembayaran kartu/rekening pribadi yang ditambahkan (`BR-08` tetap terjaga).

---

## 4. Rancangan Perubahan Backend (`server/`)

### 4.1 Validasi Input (`server/lib/validation.ts`)
1. **Profil & Akun (`account`, `accountPatch`, `profile`):**
   * Tambahkan field opsional:
     ```ts
     address: z.string().trim().min(5).max(500).optional(),
     ```
   * Pada `profile` / `accountPatch`, pertimbangkan dukungan `address` agar pengecer atau admin dapat mengisi/memperbarui alamat usaha/pengantaran.
2. **Pengajuan Order (`orderBody`):**
   * Perluas schema `.strict()` menjadi:
     ```ts
     export const orderBody = z.object({
       items: z.array(orderItem).min(1).max(50).refine(uniqueItems, 'Produk tidak boleh berulang.'),
       delivery_method: z.enum(['DELIVERY', 'PICKUP']).default('PICKUP'),
       delivery_address: z.string().trim().min(5).max(500).optional(),
       delivery_note: z.string().trim().max(500).optional(),
       preferred_payment_method: z.enum(['TUNAI', 'TRANSFER', 'BON']).default('TUNAI'),
       save_address: z.boolean().optional(),
     }).strict().superRefine((val, ctx) => {
       if (val.delivery_method === 'DELIVERY' && (!val.delivery_address || val.delivery_address.trim().length < 5)) {
         ctx.addIssue({
           code: 'custom',
           path: ['delivery_address'],
           message: 'Alamat pengantaran wajib diisi minimal 5 karakter untuk opsi dikirim pangkalan.',
         })
       }
       if (val.delivery_method === 'PICKUP' && val.delivery_address) {
         ctx.addIssue({
           code: 'custom',
           path: ['delivery_address'],
           message: 'Alamat pengantaran tidak diperlukan untuk pengambilan langsung di pangkalan.',
         })
       }
     })
     ```
   * *Catatan:* Default `'PICKUP'` dan `'TUNAI'` pada `orderBody` membuat test lama (`tests/backend.test.ts`) yang hanya mengirim `{ items }` tetap kompatibel 100%.
3. **Filter Query (`filters`):**
   * Tambahkan `delivery_method: z.enum(['DELIVERY', 'PICKUP']).optional()` untuk memfilter daftar order.

### 4.2 Core & Layanan Akun (`server/lib/core.ts`, `server/services/auth.ts`, `server/services/accounts.ts`)
* `safeUser(u)` di `server/lib/core.ts`: sertakan `address: u.address ?? null`.
* `createAccount` di `server/services/auth.ts`: sertakan kolom `address` saat `INSERT INTO users` (`data.address ?? null`).
* `updateAccount` & `updateOwnProfile` di `server/services/accounts.ts`: sudah memproses field dari schema `patch` secara dinamis sehingga otomatis mendukung pembaruan `address`.

### 4.3 Layanan Order, Penjualan, & Query (`server/services/commerce.ts`, `server/services/queries.ts`, `server/lib/api.ts`)
1. **`submitOrder` (`server/services/commerce.ts`):**
   * Simpan `delivery_method`, `delivery_address` (`body.delivery_method === 'DELIVERY' ? body.delivery_address!.trim() : null`), `delivery_note` (`body.delivery_note?.trim() || null`), dan `preferred_payment_method`.
   * Jika `body.delivery_method === 'DELIVERY'` dan `body.save_address` bernilai `true` (atau bila `users.address` saat ini masih kosong), perbarui `users.address` milik `actor.id` dalam transaksi yang sama.
   * Catat `delivery_method`, `delivery_address`, `delivery_note`, dan `preferred_payment_method` pada payload `audit_logs` (`ORDER_SUBMITTED`).
2. **`orderDetail` & `queries.orders`:**
   * Karena memakai `SELECT o.*`, kolom `delivery_method`, `delivery_address`, `delivery_note`, dan `preferred_payment_method` otomatis tersedia di `GET /api/orders`, `GET /api/orders/my`, dan `GET /api/orders/:id`.
   * Pada `queries.orders`: tambahkan filter `if (f.delivery_method) w.add('o.delivery_method=?', f.delivery_method)`.
   * Tambahkan `u.address AS retailer_address` di `orderDetail` & `queries.orders` sebagai konteks tambahan petugas bila diperlukan.
3. **Peningkatan Query untuk Modul Payment Frontend (`PG-16`, `PG-17`, `PG-26`, `PG-27`):**
   * **Enrich `queries.sales` dan `commerce.saleDetail` (`server/services/queries.ts` & `server/services/commerce.ts`):**
     * Lakukan `LEFT JOIN users u ON u.id = s.retailer_id` dan `LEFT JOIN orders o ON o.id = s.order_id` pada `sale_balances s` agar setiap item pada `/sales`, `/receivables`, `/my/transactions`, `/my/receivables`, dan `/sales/:id` menyertakan:
       * `retailer_name`, `business_name`, `retailer_contact` (jika `retailer_id` tidak null),
       * `order_number`, `delivery_method` (jika `source = 'ORDER'`).
     * Tetap pertahankan aturan keamanan karyawan pada `GET /api/sales`: karyawan tetap **tidak** menerima kolom agregat/saldo (`paid`, `balance`, `payment_status`) pada daftar `/sales`.
   * **Enrich `queries.payments` (`server/services/queries.ts`):**
     * Tambahkan `u.name AS retailer_name, u.business_name, au.name AS actor_name` via `LEFT JOIN` agar riwayat pembayaran di UI mudah dibaca tanpa query tambahan per baris.
   * **Lookup Pengecer Operasional untuk Karyawan (`server/lib/api.ts` & `server/services/queries.ts`):**
     * *Temuan gap saat ini:* `GET /api/receivables` mewajibkan karyawan mengirim `retailer_id` atau `q` nomor nota lengkap (`SAL-...`), namun `GET /api/retailers` dibatasi khusus `admin`.
     * *Solusi:* Tambahkan endpoint ringan `GET /api/retailers/options` untuk `admin` dan `karyawan` yang hanya mengembalikan `{ id, name, business_name, contact }` dari akun pengecer berstatus `ACTIVE` (tanpa daftar status akun/manajemen user dan tanpa agregat piutang seluruh usaha), sehingga halaman **PG-17** pada peran Karyawan dapat menyediakan pilihan pengecer saat mencari bon.

---

## 5. Rancangan Perubahan Frontend (`app/`)

### 5.1 Tipe Data & Composable
1. **`app/types/models.ts` & `app/types/orders.ts`:**
   * Tambahkan `address?: string | null` pada `User`.
   * Tambahkan `delivery_method: 'DELIVERY' | 'PICKUP'`, `delivery_address?: string | null`, `delivery_note?: string | null`, `preferred_payment_method: 'TUNAI' | 'TRANSFER' | 'BON'`, `retailer_address?: string | null` pada `Order`.
   * Buat tipe `Sale`, `SaleItem`, `PaymentRecord`, `ReceivableSummary` (atau file baru `app/types/sales.ts`) sesuai response `sale_balances`, `payments`, dan `/reports/*`.
2. **`app/composables/useOrders.ts`:**
   * Perbarui `createOrder(payload: SubmitOrderPayload)` untuk menerima `delivery_method`, `delivery_address`, `delivery_note`, `preferred_payment_method`, dan `save_address`, lalu mengirimnya ke `POST /api/orders`.
   * Pertahankan penyaringan/validasi stok sebelum submit dan kosongkan keranjang hanya setelah API mengembalikan `200`.
3. **`app/composables/useSalesPayments.ts` (BARU):**
   * Memusatkan panggilan API pembayaran, piutang, dan penjualan langsung melalui `useApi()`:
     * `fetchSales(filters)` -> `GET /api/sales`
     * `fetchSaleDetail(id)` -> `GET /api/sales/:id`
     * `createDirectSale(payload)` -> `POST /api/sales/direct`
     * `fetchReceivables(filters)` -> `GET /api/receivables`
     * `recordSalePayment(saleId, payload)` -> `POST /api/sales/:id/payments`
     * `fetchPayments(filters)` -> `GET /api/payments`
     * `fetchRetailerOptions()` -> `GET /api/retailers/options`
     * `fetchMyTransactions(filters)` -> `GET /api/my/transactions`
     * `fetchMyReceivables(filters)` -> `GET /api/my/receivables`
     * `fetchSalesReport(filters)` -> `GET /api/reports/sales`
     * `fetchReceivablesReport(filters)` -> `GET /api/reports/receivables`

### 5.2 Pembaruan Halaman Pemesanan & Pengambilan Barang
1. **`app/components/product/ProductInfo.vue`:**
   * Ubah keterangan statis *"Ambil di pangkalan"* menjadi informasi akurat bahwa tersedia **Ambil di Pangkalan atau Diantar Pangkalan** (dipilih saat di keranjang/checkout).
   * Tombol **`Beli Sekarang`** tetap memasukkan produk ke keranjang lalu mengarahkan ke `/retailer/cart`.
2. **`app/pages/retailer/cart.vue` (Alur Checkout: Pilihan Pengambilan + Rencana Payment):**
   * Pertahankan daftar item keranjang, penyesuaian kuantitas, dan deteksi konflik stok.
   * Tambahkan **Panel Opsi Pengambilan Barang** (sebelum/di bagian ringkasan checkout):
     * Kartu pilihan radio visual:
       1. **`Dikirim dari Pihak Pangkalan` (`DELIVERY`)** — menampilkan form wajib **Alamat Pengantaran Lengkap** (otomatis terisi dari `currentUser.address` jika tersedia), checkbox opsional *"Simpan sebagai alamat default profil"*, dan input **Catatan Pengantaran** (opsional).
       2. **`Ambil Sendiri di Pangkalan` (`PICKUP`)** — menampilkan ringkasan lokasi/jam operasional pangkalan, pengingat membawa tabung kosong, dan input **Catatan Pengambilan** (opsional).
   * Tambahkan **Panel Rencana Pembayaran** (bagian *Fitur Payment* tahap checkout):
     * Pilihan metode pembayaran yang direncanakan pengecer:
       1. **Tunai (`TUNAI`)** — *Bayar tunai saat serah-terima (COD saat diantar / di kasir pangkalan).*
       2. **Transfer Bank Manual (`TRANSFER`)** — *Menampilkan informasi panduan transfer manual pangkalan (tanpa verifikasi otomatis; konfirmasi bukti ke petugas saat serah-terima).*
       3. **Bon / Bayar Bertahap (`BON`)** — *Ajukan pencatatan bon/DP; saldo bon resmi dihitung saat serah-terima selesai.*
   * Tombol **`Lanjut ke Konfirmasi Pesanan`** / **`Ajukan Pesanan Sekarang`** memvalidasi:
     * Keranjang tidak kosong & tidak ada konflik stok.
     * Jika `DELIVERY`, alamat pengantaran terisi minimal 5 karakter.
   * **Modal Konfirmasi Checkout** menampilkan ringkasan lengkap: daftar produk + total Rupiah + metode pengambilan (+ alamat jika dikirim) + rencana pembayaran, sebelum mengirim `POST /api/orders`.
   * Setelah sukses, arahkan ke `/retailer/orders/:id` (atau `/retailer/orders`) dengan pesan status `MENUNGGU_KONFIRMASI`.
3. **`app/pages/retailer/orders/index.vue` & `app/pages/retailer/orders/[id].vue`:**
   * Tampilkan badge metode pengambilan (`Diantar Pangkalan` / `Ambil di Pangkalan`), alamat pengantaran (jika `DELIVERY`), catatan, dan rencana pembayaran (`preferred_payment_method`).
   * Pada detail order yang berstatus `SELESAI`, tambahkan tautan langsung ke detail transaksi/tagihan pada halaman **Transaksi / Tagihan Saya** (`PG-26`/`PG-27`) dan tampilkan ringkasan status bayar (`LUNAS` / `DIBAYAR_SEBAGIAN` / `BELUM_DIBAYAR`) bila tersedia.
4. **`app/pages/profile.vue`:**
   * Tambahkan input **Alamat Pengantaran Default** (`address`) khusus untuk akun pengecer agar sinkron dengan form checkout di `/retailer/cart`.
5. **Antrean & Detail Order Internal (`app/components/orders/OrderQueueTable.vue` & `app/components/orders/OrderDetailManager.vue`):**
   * Di `OrderQueueTable.vue`: tambahkan badge metode pengambilan (`Diantar` / `Ambil Sendiri`) + filter metode pengambilan agar petugas cepat membedakan pesanan yang harus diantar armada pangkalan.
   * Di `OrderDetailManager.vue`:
     * Tampilkan blok **Informasi Pengambilan & Rencana Bayar** (metode pengambilan, alamat lengkap pengantaran + catatan, serta rencana bayar pengecer).
     * Pada modal **`Selesaikan Serah-Terima & Pembayaran`**, jadikan `preferred_payment_method` dari order sebagai **default awal** pilihan `paymentType` & `paymentMethod` (mis. `BON` -> `BON`, `TRANSFER` -> `TUNAI` + `TRANSFER`, `TUNAI` -> `TUNAI` + `TUNAI`), namun petugas tetap bebas mengubah ke pembayaran aktual yang terjadi.
     * Jika status order `SELESAI` dan `relatedSale.balance > 0`, sediakan tombol shortcut **`Catat Pembayaran Bon`** yang mengarah ke detail tagihan di PG-17.

### 5.3 Halaman Baru Modul Payment, Penjualan, & Laporan
1. **PG-17 — Pembayaran Bon / Piutang (`Admin` & `Karyawan`):**
   * Route Admin: `/admin/receivables` (`app/pages/admin/receivables/index.vue`) & `/admin/receivables/[id]` (`app/pages/admin/receivables/[id].vue`).
   * Route Karyawan: `/staff/payments` (`app/pages/staff/payments/index.vue`) & `/staff/payments/[id]` (`app/pages/staff/payments/[id].vue`).
   * Komponen bersama: misalnya `app/components/payments/ReceivablesManager.vue` dan `app/components/payments/ReceivableDetailManager.vue`.
   * **Perilaku per Role (sesuai `backend-api.md`):**
     * **Admin:** langsung dapat melihat daftar tagihan belum lunas (`GET /api/receivables`), memfilter berdasarkan status (`BELUM_DIBAYAR`, `DIBAYAR_SEBAGIAN`, `LUNAS`), pengecer, rentang tanggal, atau nomor transaksi, serta melihat riwayat pembayaran (`GET /api/payments`).
     * **Karyawan:** halaman menampilkan pencarian terarah sesuai aturan backend — pilih pengecer (menggunakan `GET /api/retailers/options`) **atau** masukkan nomor transaksi lengkap (`SAL-...`) untuk memuat tagihan dari `GET /api/receivables`. Tidak menampilkan agregat total piutang seluruh usaha.
   * **Form Catat Pembayaran (`POST /api/sales/:id/payments`):**
     * Tampilkan total transaksi, total sudah dibayar, dan sisa tagihan saat ini.
     * Input nominal bayar (`> 0` dan `<= balance`), tombol cepat *"Lunasi Penuh"*, pilihan metode (`TUNAI`, `TRANSFER`, `LAINNYA`), tanggal bayar opsional (`paid_at`, default waktu sekarang dan tidak boleh di masa depan / sebelum tanggal transaksi), catatan opsional.
     * Panel **Ringkasan Sebelum Simpan** menampilkan saldo sebelum, nominal bayar, dan perkiraan saldo sesudah pembayaran.
     * Menggunakan `Idempotency-Key` stabil untuk satu sesi submit guna mencegah double payment jika terjadi retry/klik ganda, serta mencegah klik ganda selama request berlangsung.
     * Setelah backend mengonfirmasi sukses, tampilkan nomor referensi pembayaran (`PAY-...`), perbarui saldo, riwayat pembayaran, dan status (`DIBAYAR_SEBAGIAN` / `LUNAS`).
   * Aktifkan tombol **"Pencatatan Bon"** di `app/pages/staff/index.vue` untuk mengarah ke `/staff/payments`.

2. **PG-16 — Penjualan Langsung Tunai (`Admin` & `Karyawan`):**
   * Route Admin: `/admin/sales/direct` (`app/pages/admin/sales/direct.vue`) dan daftar transaksi `/admin/sales` (`app/pages/admin/sales/index.vue`).
   * Route Karyawan: `/staff/sales/direct` (`app/pages/staff/sales/direct.vue`).
   * Komponen bersama: `app/components/sales/DirectSaleForm.vue`.
   * **Perilaku sesuai PRD & Backend (`POST /api/sales/direct`):**
     * Pilih produk aktif (menampilkan stok tersedia non-reserved), jumlah tabung penuh keluar, dan jumlah tabung kosong aktual yang diterima (tidak diasumsikan 1:1).
     * Tidak meminta akun pembeli dan tidak ada field NIK/KTP (`BR-08`).
     * Total dihitung dari harga produk aktif; pembayaran wajib penuh (`amount_paid === total`) dengan pilihan metode (`TUNAI`, `TRANSFER`, `LAINNYA`) dan catatan opsional.
     * Modal/panel konfirmasi sebelum kirim; setelah sukses tampilkan nomor bukti penjualan resmi (`SAL-...`).

3. **PG-26 & PG-27 — Transaksi Saya & Tagihan Bon Saya (`Pengecer`):**
   * Route Pengecer:
     * `/retailer/transactions` (`app/pages/retailer/transactions/index.vue`) — daftar & detail transaksi (`GET /api/my/transactions` & `GET /api/sales/:id`).
     * `/retailer/receivables` (`app/pages/retailer/receivables/index.vue`) — daftar tagihan/bon aktif & riwayat pelunasan (`GET /api/my/receivables`, `GET /api/payments`, `GET /api/sales/:id`).
     * *(Bisa berbagi komponen detail read-only untuk rincian item, total, daftar pembayaran tercatat, metode, tanggal bayar, dan sisa tagihan).*
   * Perbarui menu navigasi di `RetailerHeader.vue` (dropdown akun) dan `app/layouts/retailer.vue` (bottom navigation mobile / akses cepat) agar pengecer mudah membuka **Transaksi & Bon Saya**.
   * Seluruh tampilan pengecer bersifat **read-only** dan hanya menampilkan data milik pengecer yang login.

4. **PG-18 & PG-20 — Laporan Penjualan & Piutang (`Khusus Admin`):**
   * Route Admin:
     * `/admin/reports/sales` (`app/pages/admin/reports/sales.vue`) -> `GET /api/reports/sales`. Memisahkan jelas `total_sales` (omzet pada periode tanggal penjualan), `cumulative_payments`, `remaining_balance`, dan `cash_received_in_period` (kas masuk pada tanggal bayar).
     * `/admin/reports/receivables` (`app/pages/admin/reports/receivables.vue`) -> `GET /api/reports/receivables`. Menampilkan ringkasan `principal`, `paid`, `balance` total maupun per pengecer.
   * Perbarui sidebar di `app/layouts/admin.vue` dan `app/layouts/staff.vue` sesuai hak akses masing-masing role.

---

## 6. Rencana Tahapan Eksekusi & Verifikasi Pengujian

Agar implementasi terkontrol, bebas regresi, dan mudah ditinjau, pengerjaan dibagi per tahap:

1. **Tahap A — Migrasi DB & Backend (`database/` + `server/` + `tests/backend.test.ts`):**
   * Buat `004_order_delivery_and_payment_plan.sql`.
   * Perbarui `validation.ts`, `core.ts`, `auth.ts`, `commerce.ts`, `queries.ts`, dan `api.ts`.
   * Tambahkan unit/integration test di `tests/backend.test.ts` untuk:
     * Pengajuan order `DELIVERY` (wajib alamat, simpan ke DB, opsional simpan ke profil) vs `PICKUP` (tolak alamat).
     * Validasi penolakan `DELIVERY` tanpa alamat / alamat < 5 karakter (HTTP 422).
     * Filter `delivery_method` pada `/orders` & `/orders/my`.
     * Simpan & tampil `preferred_payment_method` (`TUNAI`/`TRANSFER`/`BON`).
     * Endpoint `GET /api/retailers/options` untuk `admin`/`karyawan` dan penolakan untuk `pengecer` (403).
     * Pengayaan field `retailer_name`, `business_name`, `order_number`, `delivery_method` pada `sales`/`receivables`/`payments` tanpa membocorkan saldo pada `GET /api/sales` untuk karyawan.
   * Jalankan `npm.cmd run db:migrate` (jika DB target terhubung), `npm.cmd run typecheck`, dan `npm.cmd test`.

2. **Tahap B — Alur Checkout Pengecer (`PG-23`, `PG-24`, `PG-25`, `PG-28`) & Pemrosesan Order Internal (`PG-14`, `PG-15`):**
   * Update `ProductInfo.vue`, `retailer/cart.vue`, `retailer/orders/`, `profile.vue`, `OrderQueueTable.vue`, `OrderDetailManager.vue`.
   * Verifikasi `typecheck` dan `build`.

3. **Tahap C — Fitur Payment & Penjualan Frontend (`PG-17`, `PG-26`, `PG-27`, `PG-16`, `PG-18`, `PG-20`):**
   * Buat `useSalesPayments.ts` dan seluruh halaman transaksi, bon/cicilan, penjualan langsung, dan laporan admin.
   * Perbarui navigasi `admin.vue`, `staff.vue`, `retailer.vue`, `RetailerHeader.vue`, dan tombol *Pencatatan Bon* di `staff/index.vue`.
   * Verifikasi `typecheck`, `build`, `npm.cmd test`, serta uji browser (desktop & mobile viewport 360px) pada seluruh alur tiga role (`admin`, `karyawan`, `pengecer`).

4. **Tahap D — Pembaruan Dokumentasi Akhir:**
   * Setelah seluruh kode dan tes lulus, perbarui `docs/backend-api.md`, `docs/frontend/implementation-log.md`, dan centang item teruji di `docs/frontend/05-acceptance-checklist.md`.
