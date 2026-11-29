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
### Anggota
Melihat jadwal, absensi pribadi, informasi kegiatan, pengumuman, dan perkembangan penilaian.

> Hak akses dalam prototipe adalah simulasi UI, bukan kontrol keamanan produksi.

## 4. Ruang Lingkup
### Termasuk
- Login/logout simulasi untuk Admin dan akun individual Anggota.
- Pengaturan username/NTA dan kata sandi dummy anggota oleh Admin.
- Tampilan dan rekap Anggota difilter ke identitas anggota yang sedang login; jadwal dan pengumuman latihan berlaku bersama.
- Dashboard statistik, grafik sederhana, jadwal terdekat, pengumuman.
- Manajemen anggota: lihat, cari, filter, tambah, edit, hapus, detail.
- Jadwal latihan: daftar dan kalender visual, tambah/edit/hapus.
- Absensi: hadir, izin, sakit, alpa; riwayat dan persentase.
- Kegiatan: Persami, perkemahan, lomba, peserta, foto placeholder/dummy, riwayat.
- Penilaian: keterampilan, materi, SKU, SKK, rekap perkembangan.
- Master Data kecakapan: Admin memasukkan persyaratan SKU Penegak Bantara, SKU Penegak Laksana, SKK, dan Pramuka Garuda secara manual; setiap jenis memiliki pengelompokan master tersendiri.
- Penilaian SKU, SKK, dan Pramuka Garuda membaca persyaratan dari master dan menyimpan status secara terpisah per anggota.
- Penyimpanan browser lokal untuk seluruh master kecakapan dan status pencapaian agar data prototipe bertahan setelah halaman dimuat ulang.
- Laporan: anggota, absensi, kegiatan, penilaian; tampilan cetak browser.
- Pengumuman: daftar dan simulasi pembuatan.
- Data dummy lokal, interaksi UI, responsive layout.

### Tidak termasuk
- Backend, REST API, database, autentikasi produksi.
- Penyimpanan file ke server atau upload permanen.
- Sinkronisasi data browser lokal, persistensi produksi, atau jaminan pencadangan.
- Pengiriman notifikasi WhatsApp/email.
- Pembuatan PDF server-side.
- Integrasi layanan pihak ketiga.
- Klaim bahwa perubahan data disimpan permanen.

## 5. Kebutuhan Fungsional
- **FR-01 Login & akses:** form login demo untuk Admin dan akun individual Anggota, username/NTA dan kata sandi, kontrol lihat/sembunyikan kata sandi, validasi kredensial lokal, logout, navigasi sesuai role.
- **FR-02 Anggota:** nama, NTA unik, username login unik, kata sandi demo, kelas, jenis kelamin, nomor HP, sangga, status aktif; Admin dapat mencari, memfilter, menambah, mengedit data dan kredensial, serta menghapus data demo.
- **FR-02a Data pribadi Anggota:** dashboard, absensi, dan penilaian anggota dibatasi ke data dengan identitas/NTA anggota yang sedang login; jadwal latihan dan pengumuman adalah informasi bersama.
- **FR-03 Jadwal:** tanggal, waktu, lokasi, materi; daftar/kalender, CRUD demo.
- **FR-04 Absensi:** hadir/izin/sakit/alpa, filter tanggal/regu/anggota, riwayat, persentase otomatis dari data dummy.
- **FR-05 Kegiatan:** tanggal, tempat, deskripsi, peserta, dokumentasi dummy, status mendatang/selesai.
- **FR-06 Penilaian:** nilai keterampilan dan materi, pencapaian SKU/SKK, perkembangan dan rekap.
- **FR-06a Master Data SKU:** Admin dapat melihat, menambah, mengedit, dan menghapus persyaratan berdasarkan golongan Penegak, tingkatan Bantara/Laksana, kategori, nomor, dan isi. Penilaian anggota membaca butir dari master tanpa menghapusnya.
- **FR-06b Master Data SKK/Garuda:** Admin dapat melihat, menambah, mengedit, dan menghapus persyaratan SKK serta Pramuka Garuda secara manual. Setiap master dikelompokkan terpisah berdasarkan kategori, nomor, dan isi; tidak ada OCR atau ekstraksi otomatis dari PDF.
- **FR-06c Status Kecakapan:** Admin dapat menandai status pencapaian per butir SKU, SKK, dan Pramuka Garuda untuk setiap anggota. Master dan status disimpan terpisah per jenis dokumen dan per anggota pada localStorage browser; data tidak tersinkron antarperangkat dan bukan penyimpanan produksi.
- **FR-07 Laporan:** rekap anggota, absensi, kegiatan, penilaian; filter periode dan print browser sebagai simulasi ekspor.
- **FR-08 Pengumuman:** pengumuman terbaru, perubahan jadwal, perlengkapan yang dibawa; pembuatan/edit demo untuk Admin.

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
2. Login demo tersedia untuk role Admin dan Anggota.
3. Admin dapat mengatur username/NTA dan kata sandi akun setiap anggota tanpa username duplikat.
4. Login dengan kredensial anggota menampilkan nama anggota yang cocok dengan data anggota.
5. Anggota hanya dapat melihat data absensi dan penilaian miliknya; jadwal/pengumuman tetap informasi bersama.
6. Delapan kelompok fitur punya halaman/area UI.
7. Aksi demo yang disediakan merespons dan mengubah state lokal.
8. Tidak ada backend/API/database atau OCR/ekstraksi dokumen untuk persyaratan; seluruh persyaratan SKU, SKK, dan Pramuka Garuda dimasukkan manual dan master/status prototipe disimpan di localStorage browser, tanpa klaim persistensi produksi.
9. Layout tetap usable pada viewport desktop dan mobile.
10. Tombol utama tidak inert; aksi yang belum diimplementasikan diberi keterangan.
11. Dokumen dan implementasi mengikuti SOT.

### Kredensial Uji Demo
- Admin: `admin@pramuka.local` / `admin123`.
- Anggota awal: username adalah NTA; kata sandi awal berupa nama anggota huruf kecil tanpa spasi diikuti NTA (contoh: `240101` / `alyaputri240101`).

## 9. Batas Perubahan
Penambahan fitur, backend, database, API, atau perubahan stack harus disetujui pemilik proyek dan diperbarui pada SOT terlebih dahulu.
Kredensial prototipe berada di data/front-end dan bukan mekanisme autentikasi aman untuk produksi.
