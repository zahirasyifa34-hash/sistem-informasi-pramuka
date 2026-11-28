# IMPLEMENTATION_PLAN.md — UI Implementation Plan

## 1. Prinsip
Implementasi hanya front-end React + Vite, data dummy lokal, tanpa backend/API/database. SOT menjadi acuan utama. Kerjakan dalam irisan kecil dan verifikasi setiap fase.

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
- Tidak ada klaim backend/persistensi.
- Layout diuji pada desktop dan mobile.
- Semua perubahan mengikuti PRD dan UI-GUIDELINE.

## 6. Risiko dan Batas
- State lokal akan hilang saat reload.
- Login demo bukan sistem keamanan.
- Foto adalah placeholder/dummy.
- Cetak PDF bergantung pada dialog print browser.
- Tidak ada upload permanen atau sinkronisasi multi-pengguna.

## 7. Protokol Perubahan
Jika implementasi membutuhkan fitur/teknologi di luar SOT, hentikan perubahan terkait, jelaskan alasan dan dampaknya, lalu minta persetujuan pemilik proyek.
