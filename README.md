# Stock Opname Gudang (Web App + Google Apps Script)

Aplikasi Stock Opname Gudang berbasis Web Mobile-First yang terintegrasi dengan **Google Spreadsheet**, **Google Drive**, dan siap di-host secara gratis di **GitHub Pages**.

## Struktur File
- `index.html` — Antarmuka utama aplikasi (Splash, Login, Home, Cari Barang, Input Qty + Foto, Konfirmasi Simpan, Hasil + Export Excel, Selesai, Laporan, Pengaturan, Tentang).
- `css/styles.css` — Styling responsif mobile-first sesuai desain mockup.
- `js/config.js` — Konfigurasi Spreadsheet ID, URL Web App `Code.gs`, dan akun operator default.
- `js/api.js` — Integrasi `fetch` ke Google Apps Script, kompresi gambar kamera, dan mode pratinjau lokal.
- `js/app.js` — Logika alur kerja stok opname, pencarian, unggah foto ke Drive, dan ekspor Excel (`.xlsx`).
- `gas/Code.gs` — Kode backend Google Apps Script.

---

## 1. Setup Backend Google Apps Script (`Code.gs`)

1. Buka Google Spreadsheet Anda dengan ID:
   `1pUUqbX6HMqMo6AgFxlAAwiA4thmx_RKtJsRwChXxqeM`
2. Klik menu **Ekstensi (Extensions) → Apps Script**.
3. Hapus isi editor yang ada, lalu salin seluruh isi file [`gas/Code.gs`](./gas/Code.gs) ke dalamnya dan simpan (**Ctrl + S**).
4. Pilih fungsi **`setupDatabase`** di toolbar atas lalu klik **Jalankan (Run)** dan berikan izin akses Spreadsheet & Google Drive.
   - Script akan otomatis memastikan 2 sheet tersedia (jika belum ada akan dibuatkan):
     - **`Daftar_Barang`** dengan header: `Nama Barang`, `Satuan`, `Link Gambar`
     - **`Hasil_Stok_Opname`** dengan header: `Tanggal Input`, `No`, `Nama Barang`, `Qty`
   - Script juga otomatis membuat folder Google Drive bernama **`Dokumentasi Stok Opname`**.
5. Klik **Deploy → New deployment** (atau **Terapkan → Deployment baru**):
   - **Select type**: `Web app`
   - **Execute as**: `Me` (Saya)
   - **Who has access**: `Anyone` (Siapa saja)
6. Klik **Deploy**, lalu salin **Web App URL** (`https://script.google.com/macros/s/.../exec`).

---

## 2. Hosting Frontend di GitHub Pages

1. Buat repository baru di GitHub (misalnya `stock-opname-gudang`).
2. *(Opsional)* Buka file [`js/config.js`](./js/config.js) dan tempelkan Web App URL Anda pada `GAS_WEB_APP_URL` agar otomatis terhubung untuk semua perangkat.
3. Upload seluruh file proyek (`index.html`, `manifest.json`, `css/`, `js/`) ke repository GitHub tersebut (**Catatan**: folder `gas/` boleh ikut disimpan sebagai arsip).
4. Buka **Settings → Pages** di repository GitHub:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` / `/ (root)`
5. Klik **Save**, lalu buka URL GitHub Pages Anda.
6. Jika belum mengisi `GAS_WEB_APP_URL` di `js/config.js`, Anda bisa login (`operator` / `123456`), masuk ke menu **Pengaturan**, tempelkan URL Web App `Code.gs`, lalu klik **Simpan URL** dan **Uji & Buat Sheet**.

---

## 3. Fitur Utama
- **Login Operator** (default: `operator` / `123456`, dapat diubah di menu Pengaturan).
- **Cari Barang** langsung dari sheet `Daftar_Barang` lengkap dengan tampilan thumbnail dari kolom `Link Gambar`.
- **Input Qty & Dokumentasi Foto**:
  - Data teks (`Tanggal Input`, `No`, `Nama Barang`, `Qty`) disimpan ke sheet `Hasil_Stok_Opname`.
  - Lampiran foto otomatis dikompres dan diunggah ke folder Google Drive **`Dokumentasi Stok Opname`**.
- **Lihat Hasil & Export Excel**:
  - Ringkasan `Total Item` dan `Total Qty`.
  - Tombol **Download** mengekspor file `.xlsx` dengan kolom **`No`**, **`Nama Barang`**, **`Qty`**.
  - Tombol **Cetak** mencetak laporan rapi.
