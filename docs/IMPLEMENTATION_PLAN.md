# IMPLEMENTATION_PLAN.md — UI Implementation Plan

## 1. Prinsip
Implementasi hanya front-end React + Vite, data dummy lokal, tanpa backend/API/database. Master Data SKU, SKK, Pramuka Garuda, dan status pencapaian masing-masing boleh disimpan di localStorage browser khusus prototipe; data tidak tersinkron dan bukan persistensi produksi. Persyaratan dimasukkan manual, tanpa OCR atau ekstraksi otomatis dokumen. SOT menjadi acuan utama. Kerjakan dalam irisan kecil dan verifikasi setiap fase.

## 2. Stack
- React + Vite
- JavaScript (ES modules)
- CSS biasa dengan custom properties
- SVG/CSS untuk ikon/grafik sederhana bila dibutuhkan
- `window.print()` untuk simulasi cetak laporan
- Tidak menambah dependency besar tanpa kebutuhan dan persetujuan.

## 3. Struktur Folder
```text
src/
  components/
    AppShell.jsx
    Sidebar.jsx
    Header.jsx
    StatCard.jsx
    Badge.jsx
    Modal.jsx
  data/
    mockData.js
  pages/
    Dashboard.jsx
    Members.jsx
    Schedule.jsx
    Attendance.jsx
    Activities.jsx
    Assessments.jsx
    Reports.jsx
    Announcements.jsx
    Login.jsx
  App.jsx
  main.jsx
  styles.css
docs/
  PRD.md
  UI-GUIDELINE.md
  IMPLEMENTATION_PLAN.md
AGENTS.md
prompts/EXECUTION_PROMPT.md
```
Struktur dapat disederhanakan bila sesuai, tanpa menghilangkan pemisahan data, komponen, dan halaman.

## 4. Tahapan
### Step 1 — Foundation
- Buat shell aplikasi, palet, tipografi, sidebar, header, responsive grid.
- Siapkan data dummy terpusat.
- Buat login simulasi untuk Admin dan akun individual Anggota; validasi kredensial dari data dummy dan sediakan kontrol lihat/sembunyikan kata sandi.

### Step 2 — Dashboard
- Kartu statistik, grafik kehadiran sederhana, jadwal terdekat, pengumuman.
- Statistik dihitung dari data dummy, bukan angka yang saling bertentangan.

### Step 3 — Anggota
- Tabel anggota, pencarian, filter regu/status.
- Form tambah/edit mencakup username unik dan pengaturan kata sandi akun; konfirmasi hapus berbasis state lokal.

### Step 4 — Jadwal dan Absensi
- Daftar jadwal, kalender visual, form jadwal.
- Tabel absensi, pilihan status, riwayat, persentase kehadiran; akun Anggota hanya melihat absensinya sendiri.

### Step 5 — Kegiatan dan Penilaian
- Kartu/daftar kegiatan dan dokumentasi placeholder.
- Rekap penilaian, SKU/SKK, indikator progres; akun Anggota hanya melihat penilaian miliknya.
- Master Data manual untuk SKU Penegak Bantara/Laksana, SKK, dan Pramuka Garuda; persyaratan dikelompokkan sesuai jenis dokumen.
- Simpan setiap Master Data dan status pencapaian secara lokal di browser, terpisah per jenis dokumen dan per anggota; jangan menghapus master ketika status anggota diubah.
- Nonaktifkan OCR/ekstraksi otomatis untuk seluruh persyaratan kecakapan.

### Step 6 — Laporan dan Pengumuman
- Filter laporan dan tampilan print browser.
- Daftar dan form pengumuman demo.

### Step 7 — Quality Pass
- Uji akun Admin dan beberapa akun Anggota, isolasi data berdasarkan NTA, navigasi, form, search/filter, konfirmasi, responsive.
- Periksa console error, overflow, empty state, fokus keyboard.
- Perbarui README bila instruksi berubah.

## 5. Definisi Selesai
- `npm run dev` berhasil.
- Tidak ada error runtime yang diketahui pada alur utama.
- Setiap item navigasi utama membuka konten yang sesuai.
- Interaksi yang disediakan benar-benar bekerja pada state lokal.
- Tidak ada backend/API/database/OCR persyaratan atau klaim persistensi produksi; master dan status kecakapan prototipe bertahan melalui localStorage browser.
- Layout diuji pada desktop dan mobile.
- Semua perubahan mengikuti PRD dan UI-GUIDELINE.

## 6. Risiko dan Batas
- Master dan status SKU, SKK, serta Pramuka Garuda pada localStorage hanya tersedia di browser/perangkat yang sama; menghapus data browser akan menghapusnya dan tidak ada sinkronisasi/pencadangan.
- Login demo bukan sistem keamanan.
- Foto adalah placeholder/dummy.
- Cetak PDF bergantung pada dialog print browser.
- Tidak ada upload permanen atau sinkronisasi multi-pengguna.

## 7. Protokol Perubahan
Jika implementasi membutuhkan fitur/teknologi di luar SOT, hentikan perubahan terkait, jelaskan alasan dan dampaknya, lalu minta persetujuan pemilik proyek.
