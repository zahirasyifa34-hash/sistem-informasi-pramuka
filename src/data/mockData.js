// =====================================================================
// SCHOOL & AMBALAN IDENTITY
// =====================================================================
export const SCHOOL_IDENTITY = {
  schoolName: 'SMA RIMBA MADYA KOTA BOGOR',
  ambalanName: 'WANA KENCANA',
  gugusDepan: '04.007 - 04.008',
  address: 'Jl. Rimba Mulya II, RT 03/RW 03, Kelurahan Pasir Mulya, Kecamatan Bogor Barat, Kota Bogor, Jawa Barat 16118',
  logoAmbalan: '/logo-ambalan.png',
  logoWosm: '/logo-wosm.png',
  logoTunasKelapa: '/logo-tunas-kelapa.png',
  pembina: 'M. Wahjudi, S.Pd',
  mabigus: 'Pajar Hariyanto, S.Pd',
};

// =====================================================================
// MEMBERS (NIS → NTA, Regu → Sangga)
// =====================================================================
export const initialMembers = [
  { id: 1, name: 'Alya Putri',      nta: '240101', username: '240101', password: 'alyaputri240101', className: 'XI RPL 1', gender: 'Perempuan', phone: '0812-1100-2233', team: 'Melati', status: 'Aktif' },
  { id: 2, name: 'Rafi Pratama',    nta: '240102', username: '240102', password: 'rafipratama240102', className: 'XI RPL 1', gender: 'Laki-laki', phone: '0813-2200-3344', team: 'Garuda', status: 'Aktif' },
  { id: 3, name: 'Nadia Safitri',   nta: '240103', username: '240103', password: 'nadiasafitri240103', className: 'X DKV 2',  gender: 'Perempuan', phone: '0812-3300-4455', team: 'Melati', status: 'Aktif' },
  { id: 4, name: 'Fajar Ramadhan',  nta: '240104', username: '240104', password: 'fajarramadhan240104', className: 'X RPL 2', gender: 'Laki-laki', phone: '0857-4400-5566', team: 'Elang',  status: 'Aktif' },
  { id: 5, name: 'Dimas Saputra',   nta: '240105', username: '240105', password: 'dimassaputra240105', className: 'XI TKJ 1', gender: 'Laki-laki', phone: '0819-5500-6677', team: 'Garuda', status: 'Aktif' },
  { id: 6, name: 'Salsabila Nur',   nta: '240106', username: '240106', password: 'salsabilanur240106', className: 'X DKV 1',  gender: 'Perempuan', phone: '0821-6600-7788', team: 'Melati', status: 'Aktif' },
];

// =====================================================================
// SCHEDULE
// =====================================================================
export const initialSchedule = [
  { id: 1, title: 'Latihan Rutin Mingguan', date: '2026-10-10', time: '15.30–17.00', location: 'Lapangan Sekolah',  material: 'PBB dan kedisiplinan' },
  { id: 2, title: 'Materi Tali-temali',     date: '2026-10-14', time: '15.30–17.00', location: 'Aula Sekolah',     material: 'Simpul dan ikatan' },
  { id: 3, title: 'Persiapan Persami',      date: '2026-10-17', time: '08.00–11.00', location: 'Lapangan Utama',   material: 'Perlengkapan dan pembagian regu' },
];

// =====================================================================
// ANNOUNCEMENTS
// =====================================================================
export const initialAnnouncements = [
  { id: 1, title: 'Latihan Sabtu dimulai pukul 15.30', category: 'Jadwal',    date: '09 Okt 2026', text: 'Seluruh anggota hadir 15 menit sebelum latihan dimulai.' },
  { id: 2, title: 'Persiapan kegiatan Persami',         category: 'Kegiatan',  date: '08 Okt 2026', text: 'Bawa alat tulis, botol minum, dan perlengkapan pribadi.' },
  { id: 3, title: 'Pengumpulan buku SKU',               category: 'Pengingat', date: '07 Okt 2026', text: 'Buku SKU dikumpulkan kepada pembina saat latihan berikutnya.' },
];

// =====================================================================
// ACTIVITIES (with photos support)
// =====================================================================
export const initialActivities = [
  {
    id: 1,
    title: 'Persami Ceria',
    date: '2026-10-24',
    place: 'Bumi Perkemahan Cibubur',
    status: 'Akan datang',
    participants: 32,
    description: 'Perkemahan Sabtu-Minggu dengan kegiatan keterampilan dan kerja sama regu.',
    photos: [], // array of { id, name, url (data URL) }
  },
  {
    id: 2,
    title: 'Lomba Ketangkasan Pramuka',
    date: '2026-09-12',
    place: 'Lapangan Kecamatan',
    status: 'Selesai',
    participants: 18,
    description: 'Lomba ketangkasan dan pengetahuan kepramukaan antarsekolah.',
    photos: [],
  },
  {
    id: 3,
    title: 'Aksi Bersih Lingkungan',
    date: '2026-08-22',
    place: 'Lingkungan Sekolah',
    status: 'Selesai',
    participants: 27,
    description: 'Aksi gotong royong menjaga kebersihan lingkungan sekolah.',
    photos: [],
  },
];

// =====================================================================
// ASSESSMENTS
// =====================================================================
export const initialAssessments = [
  { id: 1, name: 'Alya Putri',     nta: '240101', className: 'XI RPL 1', team: 'Melati', skill: 92, material: 88, sku: 75, skk: 50, garuda: 0 },
  { id: 2, name: 'Rafi Pratama',   nta: '240102', className: 'XI RPL 1', team: 'Garuda', skill: 84, material: 91, sku: 60, skk: 40, garuda: 0 },
  { id: 3, name: 'Nadia Safitri',  nta: '240103', className: 'X DKV 2',  team: 'Melati', skill: 90, material: 86, sku: 80, skk: 65, garuda: 0 },
  { id: 4, name: 'Fajar Ramadhan', nta: '240104', className: 'X RPL 2',  team: 'Elang',  skill: 78, material: 82, sku: 55, skk: 30, garuda: 0 },
];
