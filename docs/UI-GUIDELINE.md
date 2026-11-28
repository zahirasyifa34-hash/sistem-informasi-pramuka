# UI-GUIDELINE.md — Design System

## 1. Arah Visual
Modern Futuristic SaaS: dashboard rapi, ruang putih cukup, permukaan kartu lembut, aksen kuning-hijau, tipografi tegas, garis batas halus, dan navigasi yang mudah dipindai. Hindari efek neon berlebihan, gradient mencolok, dan dekorasi yang mengurangi keterbacaan.

## 2. Warna
- Brand yellow: `#F5C928` — CTA utama, highlight.
- Brand green: `#377A46` — sukses, aksen sekunder.
- Dark: `#171A1C` — teks utama/sidebar.
- Gray: `#8B929B` — teks sekunder.
- Canvas: `#F6F7F4` — latar aplikasi.
- White: `#FFFFFF` — permukaan kartu.
- Border: `#E5E8E2`.
- Warning: `#D98B16`; danger: `#C64545`; info: `#3576B8`.

Pastikan teks di atas kuning menggunakan warna gelap untuk kontras.

## 3. Tipografi
Gunakan font system stack: `Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`.  
- H1 halaman: 26–32px, weight 700.
- H2/card title: 15–18px, weight 650.
- Body: 14px, line-height 1.5.
- Label/meta: 12–13px.
Hindari ukuran teks terlalu kecil.

## 4. Layout
- Desktop: sidebar 248px, area konten fleksibel, header sticky opsional.
- Tablet: sidebar dapat dipadatkan atau menjadi drawer.
- Mobile: sidebar berubah menjadi panel navigasi sederhana; tabel dapat digulir horizontal.
- Lebar konten maksimum tidak wajib, tetapi pertahankan ritme spasi.
- Gunakan grid responsif dan jarak konsisten 4/8/12/16/24/32px.

## 5. Komponen
- **Sidebar:** logo/monogram, label menu, item aktif dengan latar kuning lembut.
- **Header:** breadcrumb/judul, pencarian opsional, notifikasi visual, avatar.
- **Stat card:** label ringkas, nilai besar, keterangan perubahan jika tersedia.
- **Table:** header jelas, row hover, badge status, aksi yang mudah ditemukan.
- **Badge:** teks status + warna; jangan hanya mengandalkan warna.
- **Form:** label di atas field, placeholder sebagai petunjuk tambahan, pesan validasi.
- **Modal:** judul, konten, aksi batal dan simpan; fokus pada tugas.
- **Button:** primary kuning dengan teks gelap; secondary putih berbatas; danger merah.
- **Chart:** label dan nilai terbaca; selalu sertakan konteks teks.
- **Empty state:** jelaskan kondisi dan tindakan berikutnya.

## 6. Navigasi dan Peran
- Admin: Dashboard, Anggota, Jadwal, Absensi, Kegiatan, Penilaian, Laporan, Pengumuman.
- Pembina: Dashboard, Anggota, Jadwal, Absensi, Kegiatan, Penilaian, Laporan, Pengumuman.
- Anggota: Dashboard, Jadwal, Absensi Saya, Kegiatan, Penilaian Saya, Pengumuman.
UI boleh menyembunyikan menu berdasarkan role, tetapi hal ini hanya simulasi front-end.

## 7. Interaksi
- Hover/focus terlihat.
- Tombol punya label aksi yang spesifik.
- Form memberi feedback sukses/gagal lokal.
- Hapus memerlukan konfirmasi.
- Filter/search memperbarui tampilan.
- Untuk fungsi yang tidak didukung server, tampilkan keterangan bahwa ini demo.

## 8. Aksesibilitas
- Kontras warna yang layak.
- Gunakan elemen button untuk aksi dan label untuk input.
- Semua aksi penting dapat dicapai dengan keyboard.
- Jangan mengkomunikasikan status hanya melalui warna.
- Sediakan teks alternatif untuk gambar yang bermakna.

## 9. Responsivitas
- Desktop ≥ 1024px: sidebar penuh dan grid 2–4 kolom.
- Tablet 768–1023px: grid 2 kolom, sidebar ringkas.
- Mobile < 768px: satu kolom, header ringkas, tabel overflow horizontal, modal hampir selebar layar.
