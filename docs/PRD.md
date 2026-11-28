# PRD.md — Product Requirements Document

## 1. Ringkasan Produk
**Nama:** Sistem Informasi Manajemen Kegiatan Ekstrakurikuler Pramuka  
**Platform:** Website  
**Fokus tahap ini:** Front-end UI/UX dengan React + Vite dan data dummy lokal.  
**Bahasa:** Indonesia  
**Gaya:** Modern Futuristic SaaS Dashboard.

## 2. Masalah dan Tujuan
Pengelolaan anggota, jadwal, absensi, kegiatan, penilaian, laporan, dan pengumuman membutuhkan antarmuka terpusat. Produk ini bertujuan membuat prototipe yang konsisten, responsif, mudah dipahami, dan dapat menjadi dasar implementasi lanjutan.

## 3. Peran Pengguna
### Admin
Melihat dashboard dan seluruh modul, mengelola data pengguna/anggota, dan melihat rekap.
### Pembina
Mengelola anggota, regu, jadwal, kegiatan, absensi, penilaian, pengumuman, dan laporan.
### Anggota
Melihat jadwal, absensi pribadi, informasi kegiatan, pengumuman, dan perkembangan penilaian.

> Hak akses dalam prototipe adalah simulasi UI, bukan kontrol keamanan produksi.

## 4. Ruang Lingkup
### Termasuk
- Login/logout simulasi dan tampilan sesuai peran.
- Dashboard statistik, grafik sederhana, jadwal terdekat, pengumuman.
- Manajemen anggota: lihat, cari, filter, tambah, edit, hapus, detail.
- Jadwal latihan: daftar dan kalender visual, tambah/edit/hapus.
- Absensi: hadir, izin, sakit, alpa; riwayat dan persentase.
- Kegiatan: Persami, perkemahan, lomba, peserta, foto placeholder/dummy, riwayat.
- Penilaian: keterampilan, materi, SKU, SKK, rekap perkembangan.
- Laporan: anggota, absensi, kegiatan, penilaian; tampilan cetak browser.
- Pengumuman: daftar dan simulasi pembuatan.
- Data dummy lokal, interaksi UI, responsive layout.

### Tidak termasuk
- Backend, REST API, database, autentikasi produksi.
- Penyimpanan file ke server atau upload permanen.
- Pengiriman notifikasi WhatsApp/email.
- Pembuatan PDF server-side.
- Integrasi layanan pihak ketiga.
- Klaim bahwa perubahan data disimpan permanen.

## 5. Kebutuhan Fungsional
- **FR-01 Login & akses:** form login demo, role admin/pembina/anggota, logout, navigasi sesuai role.
- **FR-02 Anggota:** nama, NIS, kelas, jenis kelamin, nomor HP, regu, status aktif; pencarian, filter, CRUD demo.
- **FR-03 Jadwal:** tanggal, waktu, lokasi, materi; daftar/kalender, CRUD demo.
- **FR-04 Absensi:** hadir/izin/sakit/alpa, filter tanggal/regu/anggota, riwayat, persentase otomatis dari data dummy.
- **FR-05 Kegiatan:** tanggal, tempat, deskripsi, peserta, dokumentasi dummy, status mendatang/selesai.
- **FR-06 Penilaian:** nilai keterampilan dan materi, pencapaian SKU/SKK, perkembangan dan rekap.
- **FR-07 Laporan:** rekap anggota, absensi, kegiatan, penilaian; filter periode dan print browser sebagai simulasi ekspor.
- **FR-08 Pengumuman:** pengumuman terbaru, perubahan jadwal, perlengkapan yang dibawa; pembuatan/edit demo untuk admin/pembina.

## 6. Dashboard
- Sidebar, header, profil/role.
- Kartu statistik anggota aktif, kehadiran, kegiatan, dan pencapaian.
- Grafik kehadiran sederhana.
- Jadwal latihan terdekat.
- Pengumuman terbaru dan aktivitas.

## 7. Prinsip UX
- Navigasi konsisten, label jelas, feedback aksi, form berlabel.
- Status dibedakan dengan teks dan warna, bukan warna saja.
- Empty state, pencarian/filter, validasi dasar, modal/dialog konfirmasi.
- Responsif untuk desktop, tablet, dan ponsel.
- Aksesibilitas dasar: kontras, fokus keyboard, label input, tombol semantik.

## 8. Kriteria Penerimaan
1. Dapat dijalankan dengan `npm install` dan `npm run dev`.
2. Login demo tersedia untuk ketiga role.
3. Delapan kelompok fitur punya halaman/area UI.
4. Aksi demo yang disediakan merespons dan mengubah state lokal.
5. Data grafik dan statistik bersumber dari data dummy yang konsisten.
6. Tidak ada backend/API/database.
7. Layout tetap usable pada viewport desktop dan mobile.
8. Tombol utama tidak inert; aksi yang belum diimplementasikan diberi keterangan.
9. Dokumen dan implementasi mengikuti SOT.

## 9. Batas Perubahan
Penambahan fitur, backend, database, API, atau perubahan stack harus disetujui pemilik proyek dan diperbarui pada SOT terlebih dahulu.
