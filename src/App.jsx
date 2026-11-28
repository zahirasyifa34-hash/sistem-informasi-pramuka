import React, { useMemo, useState, useRef, useCallback } from 'react';
import {
  LayoutDashboard, Users, CalendarDays, ClipboardCheck, TentTree, Award,
  FileBarChart, Megaphone, Search, Bell, ChevronDown, Menu, X, LogOut,
  Plus, ArrowUpRight, ArrowRight, MapPin, Clock3, MoreHorizontal,
  CheckCircle2, CircleAlert, Download, Filter, ShieldCheck, Sprout,
  CalendarCheck, TrendingUp, BookOpenCheck, Trash2, Pencil, Eye, Send,
  ListChecks, UserRound, Sparkles, Upload, Image, FileText, AlertCircle,
  Printer, Star, Camera, EyeOff
} from 'lucide-react';
import {
  initialMembers, initialSchedule, initialAnnouncements,
  initialActivities, initialAssessments, SCHOOL_IDENTITY
} from './data/mockData.js';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import JSZip from 'jszip';
import {
  extractPdfPages,
  runOcrPages,
  parseStructuredPages,
} from './utils/documentParser.js';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

// ── Helper: Extract ordered embedded images from DOCX ───────────────────────
async function extractImagesFromDocx(arrayBuffer) {
  const zip = await JSZip.loadAsync(arrayBuffer);
  const mediaFiles = Object.keys(zip.files).filter(
    name => /^word\/media\/.+\.(png|jpe?g|bmp|webp)$/i.test(name) && !zip.files[name].dir
  );
  if (mediaFiles.length === 0) return [];

  // Try to preserve document order via document.xml + document.xml.rels
  let orderedPaths = [];
  try {
    const docXmlFile = zip.file('word/document.xml');
    const relsFile = zip.file('word/_rels/document.xml.rels');
    if (docXmlFile && relsFile) {
      const docXml = await docXmlFile.async('string');
      const relsXml = await relsFile.async('string');
      const relMap = {};
      const relRegex = /Id="(rId\d+)"[^>]*Target="([^"]+)"/g;
      let m;
      while ((m = relRegex.exec(relsXml)) !== null) {
        const target = m[2].startsWith('media/') ? `word/${m[2]}` : m[2].replace(/^\/+/, '');
        relMap[m[1]] = target;
      }
      const embedRegex = /r:(?:embed|link)="(rId\d+)"/g;
      while ((m = embedRegex.exec(docXml)) !== null) {
        const path = relMap[m[1]];
        if (path && mediaFiles.includes(path) && !orderedPaths.includes(path)) {
          orderedPaths.push(path);
        }
      }
    }
  } catch {
    // fallback to natural sort below
  }

  // Append any remaining media files in natural numeric order
  const remaining = mediaFiles
    .filter(p => !orderedPaths.includes(p))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
  orderedPaths = [...orderedPaths, ...remaining];

  const blobs = [];
  for (const path of orderedPaths) {
    const blob = await zip.file(path).async('blob');
    blobs.push(blob);
  }
  return blobs;
}

// ─── CONSTANTS ─────────────────────────────────────────────────────────────
const navItems = [
  { id: 'dashboard',    label: 'Dashboard',      icon: LayoutDashboard, roles: ['Admin','Anggota'] },
  { id: 'members',      label: 'Data Anggota',   icon: Users,           roles: ['Admin'] },
  { id: 'schedule',     label: 'Jadwal Latihan', icon: CalendarDays,    roles: ['Admin','Anggota'] },
  { id: 'attendance',   label: 'Absensi',        icon: ClipboardCheck,  roles: ['Admin','Anggota'] },
  { id: 'activities',   label: 'Kegiatan',       icon: TentTree,        roles: ['Admin','Anggota'] },
  { id: 'assessments',  label: 'Penilaian',      icon: Award,           roles: ['Admin','Anggota'] },
  { id: 'reports',      label: 'Laporan',        icon: FileBarChart,    roles: ['Admin'] },
  { id: 'announcements',label: 'Pengumuman',     icon: Megaphone,       roles: ['Admin','Anggota'] },
];

const pageTitles = {
  dashboard:    ['Dashboard',             'Ringkasan aktivitas ekstrakurikuler Pramuka.'],
  members:      ['Data Anggota',          'Kelola anggota, sangga, dan informasi keanggotaan.'],
  schedule:     ['Jadwal Latihan',        'Atur jadwal rutin dan agenda latihan mendatang.'],
  attendance:   ['Absensi Anggota',       'Pantau kehadiran dan riwayat absensi anggota.'],
  activities:   ['Kegiatan Pramuka',      'Kelola kegiatan, agenda, dan dokumentasi foto.'],
  assessments:  ['Penilaian Anggota',     'Pantau keterampilan, materi, serta progres SKU, SKK, dan Pramuka Garuda.'],
  reports:      ['Laporan & Rekapitulasi','Ringkasan data untuk evaluasi kegiatan Pramuka.'],
  announcements:['Pengumuman',            'Sampaikan informasi dan pengingat untuk anggota.'],
};

const todayLabel = 'Jumat, 9 Oktober 2026';
const adminDemoAccount = { username: 'admin@pramuka.local', password: 'admin123' };

// ─── TINY COMPONENTS ───────────────────────────────────────────────────────
function Badge({ children, tone = 'gray' }) {
  return <span className={`badge badge-${tone}`}><span className="badge-dot" />{children}</span>;
}
function Button({ children, variant = 'primary', onClick, icon: Icon, type = 'button', disabled }) {
  return (
    <button type={type} className={`btn btn-${variant}`} onClick={onClick} disabled={disabled}>
      {Icon && <Icon size={16} />}{children}
    </button>
  );
}
function StatCard({ title, value, note, icon: Icon, tint, trend }) {
  return (
    <article className="stat-card">
      <div className="stat-top">
        <span className={`stat-icon ${tint}`}><Icon size={19}/></span>
        <span className="stat-trend"><TrendingUp size={13}/>{trend}</span>
      </div>
      <p className="stat-label">{title}</p>
      <div className="stat-value">{value}</div>
      <p className="stat-note">{note}</p>
    </article>
  );
}
function Empty({ title, text }) {
  return (
    <div className="empty">
      <Sparkles size={23}/>
      <strong>{title}</strong>
      <span>{text}</span>
    </div>
  );
}

// ─── LOGIN PAGE ─────────────────────────────────────────────────────────────
function Login({ onLogin }) {
  const [loginId, setLoginId] = useState(adminDemoAccount.username);
  const [role, setRole] = useState('Admin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  return (
    <main className="login-page">
      <div className="login-art">
        <div className="login-brand">
          <img src={SCHOOL_IDENTITY.logoAmbalan} alt="Logo Ambalan Wana Kencana" className="login-logo-ambalan" />
          <div>
            <span style={{fontFamily:'Manrope,sans-serif',fontWeight:800,fontSize:17}}>Pramuka<span className="brand-dot">.</span></span>
            <small style={{display:'block',fontSize:9,letterSpacing:'1.2px',fontWeight:700,color:'#c5d0c1',marginTop:2}}>WANA KENCANA</small>
          </div>
        </div>
        <div className="login-art-copy">
          <span className="eyebrow light">TUMBUH · BERKARYA · BERDAMPAK</span>
          <h1>Siap, sedia,<br/><em>beraksi.</em></h1>
          <p>Satu ruang untuk mengelola semangat, kegiatan, dan perjalanan setiap anggota Pramuka.</p>
        </div>
        <div className="camp-illustration">
          <div className="sun"/><div className="hill hill-back"/><div className="hill hill-front"/>
          <div className="tent"><span/></div><div className="camp-pole"/>
        </div>
        <div className="login-art-footer"><ShieldCheck size={15}/> Ruang digital kegiatan Pramuka</div>
      </div>
      <div className="login-form-wrap">
        <form className="login-form" onSubmit={e=>{
          e.preventDefault();
          setError('');
          if (!onLogin({loginId:loginId.trim(),password,role})) setError('Username/NTA atau kata sandi tidak sesuai.');
        }}>
          <span className="eyebrow">SELAMAT DATANG KEMBALI</span>
          <h2>Masuk ke akunmu</h2>
          <p className="muted">Gunakan akun demo untuk menjelajahi prototipe.</p>
          <label>{role==='Admin'?'Email Admin':'Username / NTA'}
            <input value={loginId} onChange={e=>setLoginId(e.target.value)} type="text" autoComplete="username" placeholder={role==='Admin'?'admin@pramuka.local':'Masukkan username atau NTA'} required/>
          </label>
          <label>Password
            <div className="password-input-wrap">
              <input value={password} onChange={e=>setPassword(e.target.value)} type={showPassword?'text':'password'} autoComplete="current-password" placeholder="Masukkan kata sandi" required/>
              <button type="button" className="password-toggle" aria-label={showPassword?'Sembunyikan kata sandi':'Lihat kata sandi'} aria-pressed={showPassword} onClick={()=>setShowPassword(value=>!value)}>
                {showPassword?<EyeOff size={17}/>:<Eye size={17}/>}
              </button>
            </div>
          </label>
          <label>Masuk sebagai
            <select value={role} onChange={e=>{
              const nextRole=e.target.value;
              setRole(nextRole);
              setLoginId(nextRole==='Admin'?adminDemoAccount.username:'');
              setPassword('');
              setError('');
            }}>
              <option>Admin</option><option>Anggota</option>
            </select>
          </label>
          {error && <p className="login-error" role="alert">{error}</p>}
          <Button type="submit" icon={ArrowRight}>Masuk ke Dashboard</Button>
          <div className="demo-note"><CircleAlert size={15}/><span>{role==='Admin'?'Demo Admin: admin@pramuka.local · admin123':'Gunakan username/NTA dan kata sandi yang diatur Admin.'} Data tidak tersimpan permanen.</span></div>
        </form>
      </div>
    </main>
  );
}

// ─── MAIN APP ───────────────────────────────────────────────────────────────
function App() {
  const [user, setUser]               = useState(null);
  const [page, setPage]               = useState('dashboard');
  const [mobileOpen, setMobileOpen]   = useState(false);
  const [members, setMembers]         = useState(initialMembers);
  const [schedule, setSchedule]       = useState(initialSchedule);
  const [announcements, setAnnouncements] = useState(initialAnnouncements);
  const [activities, setActivities]   = useState(initialActivities);
  const [assessments, setAssessments] = useState(initialAssessments);

  // Document sets for SKU/SKK/Garuda
  const [skuItems,    setSkuItems]    = useState([]); // [{id,text,note}]
  const [skkItems,    setSkkItems]    = useState([]);
  const [garudaItems, setGarudaItems] = useState([]);

  // Assessment checklist per-anggota per-type
  const [checklistData, setChecklistData] = useState({});
  // shape: { [memberId]: { sku: [{...item, done, catatan}], skk:[], garuda:[] } }

  const [query, setQuery]             = useState('');
  const [modal, setModal]             = useState(null);
  const [toast, setToast]             = useState('');
  const [attendance, setAttendance]   = useState({1:'Hadir',2:'Hadir',3:'Izin',4:'Hadir',5:'Sakit',6:'Hadir'});

  const [memberForm, setMemberForm]   = useState({name:'',nta:'',username:'',password:'',className:'',gender:'Laki-laki',phone:'',team:'Melati'});
  const [scheduleForm, setScheduleForm] = useState({title:'',date:'2026-10-18',time:'15.30–17.00',location:'Lapangan Sekolah',material:''});
  const [announcementForm, setAnnouncementForm] = useState({title:'',category:'Informasi',date:'09 Okt 2026',text:''});

  const notify = msg => { setToast(msg); window.setTimeout(()=>setToast(''), 2600); };
  const visibleNav = navItems.filter(n=>user && n.roles.includes(user.role));
  const title = pageTitles[page] || pageTitles.dashboard;
  const filteredMembers = useMemo(()=>members.filter(m=>`${m.name} ${m.nta} ${m.username} ${m.team} ${m.className}`.toLowerCase().includes(query.toLowerCase())),[members,query]);
  const avgAttendance = Math.round(Object.values(attendance).filter(v=>v==='Hadir').length / Math.max(Object.keys(attendance).length,1)*100);
  const go = id => { setPage(id);setMobileOpen(false);setQuery(''); };

  const authenticate = ({loginId,password,role}) => {
    if (role==='Admin') {
      if (loginId.toLowerCase()!==adminDemoAccount.username || password!==adminDemoAccount.password) return false;
      setUser({role:'Admin',name:'Administrator'});
      return true;
    }
    const member=members.find(item=>
      item.status==='Aktif' &&
      (item.username.toLowerCase()===loginId.toLowerCase() || item.nta===loginId) &&
      item.password===password
    );
    if (!member) return false;
    setUser({role:'Anggota',name:member.name,memberId:member.id});
    return true;
  };
  if (!user) return <Login onLogin={authenticate}/>;
  const activeMember = user.role==='Anggota' ? members.find(member=>member.id===user.memberId) : null;
  const visibleMembers = activeMember ? [activeMember] : members;
  const visibleAttendance = activeMember ? {[activeMember.id]:attendance[activeMember.id]} : attendance;
  const visibleAttendanceRate = Math.round(Object.values(visibleAttendance).filter(value=>value==='Hadir').length / Math.max(Object.keys(visibleAttendance).length,1)*100);
  const visibleAssessments = activeMember ? assessments.filter(item=>item.nta===activeMember.nta) : assessments;

  // ── Member CRUD
  const openMember = (member=null) => {
    setMemberForm(member ? {...member,password:''} : {name:'',nta:'',username:'',password:'',className:'',gender:'Laki-laki',phone:'',team:'Melati'});
    setModal({type:'member', item:member});
  };
  const saveMember = e => {
    e.preventDefault();
    const username=memberForm.username.trim();
    const duplicate=members.some(member=>
      member.id!==modal.item?.id &&
      (member.username.toLowerCase()===username.toLowerCase() ||
       member.nta.toLowerCase()===username.toLowerCase() ||
       member.nta.toLowerCase()===memberForm.nta.trim().toLowerCase())
    );
    if (duplicate) {
      notify('Username atau NTA sudah digunakan anggota lain.');
      return;
    }
    if (modal.item && memberForm.password && memberForm.password.length<6) {
      notify('Kata sandi harus terdiri dari minimal 6 karakter.');
      return;
    }
    if(modal.item) setMembers(prev=>prev.map(m=>m.id===modal.item.id?{...memberForm,username,password:memberForm.password||m.password,id:m.id,status:m.status||'Aktif'}:m));
    else setMembers(prev=>[...prev,{...memberForm,username,id:Math.max(0,...prev.map(m=>m.id))+1,status:'Aktif'}]);
    setModal(null); notify(modal.item?'Data anggota diperbarui':'Anggota berhasil ditambahkan (demo)');
  };

  // ── Schedule CRUD
  const openSchedule = (item=null) => {
    setScheduleForm(item?{...item}:{title:'',date:'2026-10-18',time:'15.30–17.00',location:'Lapangan Sekolah',material:''});
    setModal({type:'schedule',item});
  };
  const saveSchedule = e => {
    e.preventDefault();
    if(modal.item) setSchedule(p=>p.map(x=>x.id===modal.item.id?{...scheduleForm,id:x.id}:x));
    else setSchedule(p=>[...p,{...scheduleForm,id:Math.max(0,...p.map(x=>x.id))+1}]);
    setModal(null); notify('Jadwal diperbarui (demo)');
  };

  // ── Announcement CRUD
  const openAnnouncement = () => {
    setAnnouncementForm({title:'',category:'Informasi',date:'09 Okt 2026',text:''});
    setModal({type:'announcement'});
  };
  const saveAnnouncement = e => {
    e.preventDefault();
    setAnnouncements(p=>[{...announcementForm,id:Math.max(0,...p.map(x=>x.id))+1},...p]);
    setModal(null); notify('Pengumuman diterbitkan (demo)');
  };

  // ── Checklist helpers
  const getChecklist = (memberId, type) => checklistData[memberId]?.[type] || [];
  const setChecklist = (memberId, type, items) => {
    setChecklistData(prev => ({
      ...prev,
      [memberId]: { ...prev[memberId], [type]: items }
    }));
  };

  return (
    <div className="app-shell">
      {mobileOpen && <button className="mobile-scrim" aria-label="Tutup menu" onClick={()=>setMobileOpen(false)}/>}

      {/* ── SIDEBAR ── */}
      <aside className={`sidebar ${mobileOpen?'sidebar-open':''}`}>
        <div className="sidebar-brand">
          <img src={SCHOOL_IDENTITY.logoAmbalan} alt="Logo Ambalan" className="sidebar-logo-ambalan" />
          <div className="sidebar-brand-text">
            <strong>Wana<span className="brand-dot">.</span>Kencana</strong>
            <small>MANAJEMEN PRAMUKA</small>
            <small className="sidebar-gudep">{SCHOOL_IDENTITY.gugusDepan}</small>
          </div>
          <button className="mobile-close" onClick={()=>setMobileOpen(false)}><X size={19}/></button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-list">
          {visibleNav.map(item=>(
            <button key={item.id} onClick={()=>go(item.id)} className={`nav-item ${page===item.id?'active':''}`}>
              <item.icon size={18}/><span>{item.label}</span>
              {item.id==='announcements'&&<span className="nav-count">3</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="scout-card">
            <div className="scout-card-icon"><TentTree size={19}/></div>
            <strong>Terus bertumbuh!</strong>
            <p>Setiap langkah kecil membentuk Pramuka tangguh.</p>
            <div className="scout-progress"><span/></div>
            <small>SEMANGAT REGU HARI INI</small>
          </div>
          <button className="nav-item logout" onClick={()=>{setUser(null);setPage('dashboard')}}>
            <LogOut size={18}/><span>Keluar akun</span>
          </button>
          <div className="sidebar-version">PRAMUKA UI <span>v0.2.0</span></div>
        </div>
      </aside>

      {/* ── MAIN AREA ── */}
      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu" onClick={()=>setMobileOpen(true)}><Menu size={21}/></button>
          <div className="breadcrumb">
            <span>Workspace</span><span className="crumb-slash">/</span><strong>{title[0]}</strong>
          </div>
          <div className="topbar-actions">
            <div className="date-chip"><CalendarDays size={15}/>{todayLabel}</div>
            <button className="icon-button notification" aria-label="Notifikasi" onClick={()=>go('announcements')}>
              <Bell size={18}/><i/>
            </button>
            <div className="user-menu">
              <div className="avatar">{user.name.split(' ').map(s=>s[0]).slice(0,2).join('')}</div>
              <div className="user-copy"><strong>{user.name}</strong><span>{user.role}</span></div>
              <ChevronDown size={15}/>
            </div>
          </div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">{page==='dashboard'?'OVERVIEW / PRAMUKA':`MANAJEMEN / ${title[0].toUpperCase()}`}</div>
              <h1>{title[0]}</h1>
              <p>{title[1]}</p>
            </div>
            <div className="heading-actions">
              {page==='members'&&user.role!=='Anggota'&&<Button icon={Plus} onClick={()=>openMember()}>Tambah Anggota</Button>}
              {page==='schedule'&&user.role!=='Anggota'&&<Button icon={Plus} onClick={()=>openSchedule()}>Tambah Jadwal</Button>}
              {page==='announcements'&&user.role!=='Anggota'&&<Button icon={Plus} onClick={openAnnouncement}>Buat Pengumuman</Button>}
            </div>
          </div>

          {page==='dashboard'    && <Dashboard user={user} members={visibleMembers} schedule={schedule} announcements={announcements} attendance={visibleAttendance} avgAttendance={visibleAttendanceRate} assessment={visibleAssessments[0]} go={go}/>}
          {page==='members'      && <Members members={filteredMembers} query={query} setQuery={setQuery} onAdd={()=>openMember()} onEdit={openMember} onDelete={m=>setModal({type:'deleteMember',item:m})}/>}
          {page==='schedule'     && <Schedule schedule={schedule} onAdd={()=>openSchedule()} onEdit={openSchedule} onDelete={item=>setModal({type:'deleteSchedule',item})} role={user.role}/>}
          {page==='attendance'   && <Attendance members={visibleMembers} attendance={visibleAttendance} setAttendance={setAttendance} role={user.role} notify={notify}/>}
          {page==='activities'   && <Activities activities={activities} setActivities={setActivities} role={user.role} notify={notify}/>}
          {page==='assessments'  && (
            <Assessments
              assessments={visibleAssessments}
              members={visibleMembers}
              role={user.role}
              notify={notify}
              skuItems={skuItems} setSkuItems={setSkuItems}
              skkItems={skkItems} setSkkItems={setSkkItems}
              garudaItems={garudaItems} setGarudaItems={setGarudaItems}
              checklistData={checklistData}
              getChecklist={getChecklist}
              setChecklist={setChecklist}
            />
          )}
          {page==='reports'      && <Reports members={members} activities={activities} attendance={attendance} avgAttendance={avgAttendance} notify={notify} assessments={assessments}/>}
          {page==='announcements'&& <Announcements announcements={announcements} role={user.role} onAdd={openAnnouncement}/>}

          <footer className="page-footer">
            <span>© 2026 {SCHOOL_IDENTITY.schoolName}</span>
            <span><span className="footer-status"/> Prototipe UI · Data dummy</span>
          </footer>
        </div>
      </main>

      {toast && <div className="toast"><CheckCircle2 size={18}/>{toast}</div>}

      {modal && (
        <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(null)}}>
          <div className="modal">
            <div className="modal-head">
              <div>
                <span className="eyebrow">FORM DEMO</span>
                <h2>
                  {modal.type==='member'?(modal.item?'Edit Anggota':'Tambah Anggota')
                   :modal.type==='schedule'?(modal.item?'Edit Jadwal':'Tambah Jadwal')
                   :modal.type==='announcement'?'Buat Pengumuman'
                   :'Konfirmasi Hapus'}
                </h2>
              </div>
              <button className="icon-button" onClick={()=>setModal(null)}><X size={18}/></button>
            </div>

            {modal.type==='member' && (
              <form className="form-grid" onSubmit={saveMember}>
                <label className="full">Nama lengkap<input required value={memberForm.name} onChange={e=>setMemberForm({...memberForm,name:e.target.value})}/></label>
                <label>NTA<input required value={memberForm.nta} onChange={e=>setMemberForm({...memberForm,nta:e.target.value})}/></label>
                <label>Kelas<input required value={memberForm.className} onChange={e=>setMemberForm({...memberForm,className:e.target.value})}/></label>
                <label>Jenis kelamin
                  <select value={memberForm.gender} onChange={e=>setMemberForm({...memberForm,gender:e.target.value})}>
                    <option>Laki-laki</option><option>Perempuan</option>
                  </select>
                </label>
                <label>Nomor HP<input value={memberForm.phone} onChange={e=>setMemberForm({...memberForm,phone:e.target.value})}/></label>
                <label>Sangga<input required value={memberForm.team} placeholder="Contoh: Perintis, Pencoba, Pendobrak" onChange={e=>setMemberForm({...memberForm,team:e.target.value})}/></label>
                <label>Username login<input required autoComplete="off" value={memberForm.username} placeholder="Contoh: NTA atau username" onChange={e=>setMemberForm({...memberForm,username:e.target.value})}/></label>
                <label>Kata sandi login<input type="password" autoComplete="new-password" required={!modal.item} minLength="6" value={memberForm.password} placeholder={modal.item?'Kosongkan jika tidak diubah':'Minimal 6 karakter'} onChange={e=>setMemberForm({...memberForm,password:e.target.value})}/></label>
                {modal.item&&<p className="form-hint full">Username anggota dapat diperbarui. Kosongkan kata sandi bila ingin mempertahankan kata sandi saat ini.</p>}
                <div className="modal-actions">
                  <Button variant="secondary" onClick={()=>setModal(null)}>Batal</Button>
                  <Button type="submit">Simpan Anggota</Button>
                </div>
              </form>
            )}

            {modal.type==='schedule' && (
              <form className="form-grid" onSubmit={saveSchedule}>
                <label className="full">Nama latihan<input required value={scheduleForm.title} onChange={e=>setScheduleForm({...scheduleForm,title:e.target.value})}/></label>
                <label>Tanggal<input type="date" required value={scheduleForm.date} onChange={e=>setScheduleForm({...scheduleForm,date:e.target.value})}/></label>
                <label>Waktu<input required value={scheduleForm.time} onChange={e=>setScheduleForm({...scheduleForm,time:e.target.value})}/></label>
                <label>Lokasi<input required value={scheduleForm.location} onChange={e=>setScheduleForm({...scheduleForm,location:e.target.value})}/></label>
                <label>Materi<input required value={scheduleForm.material} onChange={e=>setScheduleForm({...scheduleForm,material:e.target.value})}/></label>
                <div className="modal-actions">
                  <Button variant="secondary" onClick={()=>setModal(null)}>Batal</Button>
                  <Button type="submit">Simpan Jadwal</Button>
                </div>
              </form>
            )}

            {modal.type==='announcement' && (
              <form className="form-grid" onSubmit={saveAnnouncement}>
                <label className="full">Judul pengumuman<input required value={announcementForm.title} onChange={e=>setAnnouncementForm({...announcementForm,title:e.target.value})}/></label>
                <label>Kategori
                  <select value={announcementForm.category} onChange={e=>setAnnouncementForm({...announcementForm,category:e.target.value})}>
                    <option>Informasi</option><option>Jadwal</option><option>Kegiatan</option><option>Pengingat</option>
                  </select>
                </label>
                <label>Tanggal<input required value={announcementForm.date} onChange={e=>setAnnouncementForm({...announcementForm,date:e.target.value})}/></label>
                <label className="full">Isi pengumuman<textarea required rows="4" value={announcementForm.text} onChange={e=>setAnnouncementForm({...announcementForm,text:e.target.value})}/></label>
                <div className="modal-actions">
                  <Button variant="secondary" onClick={()=>setModal(null)}>Batal</Button>
                  <Button type="submit" icon={Send}>Terbitkan</Button>
                </div>
              </form>
            )}

            {(modal.type==='deleteMember'||modal.type==='deleteSchedule') && (
              <div className="confirm-body">
                <p>Yakin ingin menghapus <strong>{modal.item?.name||modal.item?.title}</strong>? Aksi ini hanya mengubah data demo di halaman ini.</p>
                <div className="modal-actions">
                  <Button variant="secondary" onClick={()=>setModal(null)}>Batal</Button>
                  <Button variant="danger" icon={Trash2} onClick={()=>{
                    if(modal.type==='deleteMember') setMembers(p=>p.filter(x=>x.id!==modal.item.id));
                    else setSchedule(p=>p.filter(x=>x.id!==modal.item.id));
                    setModal(null); notify('Data demo dihapus');
                  }}>Hapus</Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// DASHBOARD
// ═══════════════════════════════════════════════════════════════════════════
function Dashboard({user,members,schedule,announcements,attendance,avgAttendance,assessment,go}) {
  const isMember=user.role==='Anggota';
  const memberAttendance=attendance[members[0]?.id];
  const bars=[38,56,45,72,60,84,67,92,76,88,69,95];
  return (
    <div className="dashboard-grid">
      <section className="welcome-banner">
        <div className="welcome-copy">
          <span className="welcome-pill"><span/> SEMANGAT PRAMUKA</span>
          <h2>Halo, {user.name.split(' ')[0]}! <span>✦</span></h2>
          <p>Langkah kecil hari ini, membentuk pemimpin hebat esok hari. Yuk, cek aktivitas Pramuka minggu ini.</p>
          <div className="welcome-meta">
            <span><CalendarDays size={15}/> Minggu ke-2 Oktober</span>
            <span><Users size={15}/>{isMember?`${members[0]?.className} · Sangga ${members[0]?.team}`:`${members.length} anggota aktif`}</span>
          </div>
        </div>

        {/* Logo Ambalan di dashboard */}
        <div className="welcome-logo-ambalan">
          <img src={SCHOOL_IDENTITY.logoAmbalan} alt="Logo Ambalan Wana Kencana" />
          <div className="welcome-logo-label">
            <span>{SCHOOL_IDENTITY.ambalanName}</span>
            <small>{SCHOOL_IDENTITY.gugusDepan}</small>
          </div>
        </div>

        <div className="welcome-art">
          <div className="sun-orb"/><div className="flag flag-one"/><div className="flag flag-two"/>
          <div className="mountain mountain-one"/><div className="mountain mountain-two"/>
          <div className="mini-tent"/>
        </div>
      </section>

      <div className="stats-grid">
        {isMember ? <>
          <StatCard title="Status Saya" value={members[0]?.status||'—'} note="Status keanggotaan" icon={Users} tint="yellow" trend="Anggota"/>
          <StatCard title="Absensi Saya" value={memberAttendance||'Belum diisi'} note="Latihan rutin terakhir" icon={CalendarCheck} tint="green" trend="Pribadi"/>
          <StatCard title="Agenda Kegiatan" value={schedule.length.toString().padStart(2,'0')} note="Jadwal latihan bersama" icon={TentTree} tint="purple" trend="Agenda"/>
          <StatCard title="Nilai Keterampilan Saya" value={assessment?.skill??'—'} note="Skala penilaian 0–100" icon={Award} tint="blue" trend="Pribadi"/>
        </> : <>
          <StatCard title="Anggota Aktif" value={members.length.toString().padStart(2,'0')} note="Anggota terdaftar dalam demo" icon={Users} tint="yellow" trend="+2.4%"/>
          <StatCard title="Kehadiran Hari Ini" value={`${avgAttendance}%`} note="Berdasarkan status absensi demo" icon={CalendarCheck} tint="green" trend="+4.8%"/>
          <StatCard title="Agenda Kegiatan" value="03" note="Agenda aktif dan riwayat" icon={TentTree} tint="purple" trend="+1 agenda"/>
          <StatCard title="Rata-rata Penilaian" value="86,5" note="Nilai keterampilan & materi" icon={Award} tint="blue" trend="+3.2%"/>
        </>}
      </div>

      <section className="panel chart-panel">
        <div className="panel-heading">
          <div><h3>{isMember?'Absensi Saya':'Statistik Kehadiran'}</h3><p>{isMember?'Status kehadiran pribadi pada latihan terakhir':'Ringkasan aktivitas latihan mingguan'}</p></div>
          <button className="select-chip" onClick={()=>go('attendance')}>{isMember?'Detail absensi':'Lihat absensi'} <ArrowUpRight size={14}/></button>
        </div>
        {isMember ? (
          <div className="chart-summary">
            <strong>{memberAttendance||'Belum diisi'}</strong>
            <span className="positive"><CalendarCheck size={14}/> Status pribadi <small>latihan terakhir</small></span>
          </div>
        ) : <>
          <div className="chart-summary">
            <strong>86,4%</strong>
            <span className="positive"><TrendingUp size={14}/> 8,2% <small>dari periode lalu</small></span>
          </div>
          <div className="bar-chart">
            {bars.map((h,i)=>(
              <div className="bar-column" key={i}>
                <div className={`bar ${i===11?'bar-highlight':''}`} style={{height:`${h}%`}} title={`${h}%`}/>
                <span>{['S','S','R','K','J','S','M','S','S','R','K','J'][i]}</span>
              </div>
            ))}
          </div>
          <div className="chart-legend">
            <span><i/> Persentase kehadiran</span><span>12 hari terakhir</span>
          </div>
        </>}
      </section>

      <section className="panel schedule-panel">
        <div className="panel-heading">
          <div><h3>Jadwal Terdekat</h3><p>Jangan sampai terlewat, ya!</p></div>
          <button className="text-link" onClick={()=>go('schedule')}>Semua jadwal <ArrowRight size={14}/></button>
        </div>
        <div className="schedule-list">
          {schedule.slice(0,3).map((s,i)=>(
            <div className="schedule-row" key={s.id}>
              <div className="date-tile">
                <strong>{s.date.slice(8,10)}</strong>
                <span>{new Date(s.date+'T00:00:00').toLocaleDateString('id-ID',{month:'short'})}</span>
              </div>
              <div className="schedule-info">
                <strong>{s.title}</strong>
                <span><Clock3 size={13}/>{s.time}<i/> <MapPin size={13}/>{s.location}</span>
              </div>
              <button className="more-button" onClick={()=>go('schedule')}><ArrowUpRight size={16}/></button>
            </div>
          ))}
        </div>
      </section>

      <section className="panel announcements-panel">
        <div className="panel-heading">
          <div><h3>Pengumuman</h3><p>Informasi terbaru dari pembina</p></div>
          <button className="text-link" onClick={()=>go('announcements')}>Lihat semua <ArrowRight size={14}/></button>
        </div>
        <div className="announcement-list">
          {announcements.slice(0,3).map((a,i)=>(
            <button className="announcement-row" key={a.id} onClick={()=>go('announcements')}>
              <span className={`announcement-icon ann-${i%3}`}><Megaphone size={17}/></span>
              <span className="announcement-copy">
                <strong>{a.title}</strong><small>{a.date} · {a.category}</small>
              </span>
              <ArrowUpRight size={15}/>
            </button>
          ))}
        </div>
      </section>

      <section className="quote-strip">
        <span className="quote-mark">"</span>
        <div>
          <strong>Ikhlas bakti bina bangsa, berbudi bawa laksana.</strong>
          <p>Terus belajar, terus berbuat baik, dan tumbuh bersama.</p>
        </div>
        <Sprout size={28}/>
      </section>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// MEMBERS — NIS→NTA, Regu→Sangga, Kolom Nomor Otomatis
// ═══════════════════════════════════════════════════════════════════════════
function Members({members,query,setQuery,onAdd,onEdit,onDelete}) {
  return (
    <>
      <div className="toolbar">
        <div className="search-box">
          <Search size={17}/>
          <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cari nama, NTA, username, kelas, atau sangga..."/>
        </div>
        <button className="btn btn-secondary" onClick={()=>setQuery('')}><Filter size={15}/> Reset filter</button>
        <span className="results-count">{members.length} anggota ditemukan</span>
      </div>
      <section className="panel table-panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{width:44}}>NO.</th>
                <th>ANGGOTA</th>
                <th>NTA</th>
                <th>USERNAME LOGIN</th>
                <th>KELAS</th>
                <th>SANGGA</th>
                <th>STATUS</th>
                <th className="align-right">AKSI</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m,idx)=>(
                <tr key={m.id}>
                  <td className="col-no">{idx+1}</td>
                  <td>
                    <div className="person-cell">
                      <div className="avatar avatar-table">{m.name.split(' ').map(x=>x[0]).slice(0,2).join('')}</div>
                      <div><strong>{m.name}</strong><small>{m.phone}</small></div>
                    </div>
                  </td>
                  <td>{m.nta}</td>
                  <td>{m.username}</td>
                  <td>{m.className}</td>
                  <td><span className="team-label">{m.team}</span></td>
                  <td><Badge tone="green">{m.status}</Badge></td>
                  <td>
                    <div className="row-actions">
                      <button title="Lihat detail" onClick={()=>alert(`${m.name}\nNTA: ${m.nta}\nKelas: ${m.className}\nSangga: ${m.team}`)}>
                        <Eye size={15}/>
                      </button>
                      <button title="Edit" onClick={()=>onEdit(m)}><Pencil size={15}/></button>
                      <button title="Hapus" onClick={()=>onDelete(m)}><Trash2 size={15}/></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {members.length===0 && <Empty title="Anggota tidak ditemukan" text="Coba kata kunci lain atau reset pencarian."/>}
        </div>
        <div className="table-footer">
          <span>Menampilkan {members.length} data dummy</span>
          <span className="pagination">
            <button disabled>‹</button>
            <button className="current-page">1</button>
            <button disabled>›</button>
          </span>
        </div>
      </section>
      <div className="info-banner">
        <CircleAlert size={17}/>
        <span>Perubahan data hanya berlaku selama sesi prototipe ini dan tidak disimpan ke server.</span>
      </div>
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// SCHEDULE
// ═══════════════════════════════════════════════════════════════════════════
function Schedule({schedule,onAdd,onEdit,onDelete,role}) {
  const [mode,setMode]=useState('list');
  return (
    <>
      <div className="toolbar">
        <div className="segmented">
          <button className={mode==='list'?'selected':''} onClick={()=>setMode('list')}>Daftar</button>
          <button className={mode==='calendar'?'selected':''} onClick={()=>setMode('calendar')}>Kalender</button>
        </div>
        <span className="results-count">{schedule.length} agenda terjadwal</span>
      </div>
      {mode==='list' ? (
        <div className="schedule-cards">
          {schedule.map(s=>(
            <article className="panel schedule-card" key={s.id}>
              <div className="schedule-card-date">
                <CalendarDays size={17}/>
                <strong>{new Date(s.date+'T00:00:00').toLocaleDateString('id-ID',{day:'2-digit',month:'short'})}</strong>
                <span>{new Date(s.date+'T00:00:00').toLocaleDateString('id-ID',{weekday:'long'})}</span>
              </div>
              <div className="schedule-card-main">
                <Badge tone="yellow">Latihan</Badge>
                <h3>{s.title}</h3>
                <p>{s.material}</p>
                <div className="meta-line">
                  <span><Clock3 size={14}/>{s.time}</span>
                  <span><MapPin size={14}/>{s.location}</span>
                </div>
              </div>
              {role!=='Anggota' && (
                <div className="row-actions">
                  <button onClick={()=>onEdit(s)} title="Edit"><Pencil size={15}/></button>
                  <button onClick={()=>onDelete(s)} title="Hapus"><Trash2 size={15}/></button>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="panel calendar-panel">
          <div className="calendar-title">
            <button className="icon-button">‹</button>
            <h3>Oktober 2026</h3>
            <button className="icon-button">›</button>
          </div>
          <div className="calendar-grid">
            {['Min','Sen','Sel','Rab','Kam','Jum','Sab'].map(d=><span className="calendar-day-label" key={d}>{d}</span>)}
            {Array.from({length:35},(_,i)=>{
              const day=i-3; const valid=day>0&&day<=31;
              const has=schedule.some(s=>Number(s.date.slice(8,10))===day);
              return (
                <button key={i} className={`calendar-date ${!valid?'outside':''} ${has?'has-event':''}`}
                  onClick={()=>has&&onEdit(schedule.find(s=>Number(s.date.slice(8,10))===day))}>
                  {valid?day:day<=0?30+day:day-31}{has&&<i/>}
                </button>
              );
            })}
          </div>
          <p className="calendar-note"><i/> Hari dengan titik memiliki jadwal latihan. Pilih tanggal bertanda untuk melihat detail.</p>
        </div>
      )}
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ATTENDANCE
// ═══════════════════════════════════════════════════════════════════════════
function Attendance({members,attendance,setAttendance,role,notify}) {
  const [filter,setFilter]=useState('Semua');
  const counts=['Hadir','Izin','Sakit','Alpa'].map(s=>({s,n:Object.values(attendance).filter(v=>v===s).length}));
  const list=members.filter(m=>filter==='Semua'||attendance[m.id]===filter);
  return (
    <>
      <div className="stats-grid attendance-stats">
        <StatCard title="Hadir" value={counts[0].n} note="Status kehadiran" icon={CheckCircle2} tint="green" trend="Hari ini"/>
        <StatCard title="Izin" value={counts[1].n} note="Dengan keterangan" icon={BookOpenCheck} tint="blue" trend="Hari ini"/>
        <StatCard title="Sakit" value={counts[2].n} note="Dengan keterangan" icon={CircleAlert} tint="yellow" trend="Hari ini"/>
        <StatCard title="Alpa" value={counts[3].n} note="Tanpa keterangan" icon={Users} tint="purple" trend="Hari ini"/>
      </div>
      <section className="panel table-panel">
        <div className="panel-heading inner-heading">
          <div><h3>Absensi Latihan Rutin</h3><p>Sabtu, 10 Oktober 2026 · Data simulasi</p></div>
          <select className="filter-select" value={filter} onChange={e=>setFilter(e.target.value)}>
            <option>Semua</option><option>Hadir</option><option>Izin</option><option>Sakit</option><option>Alpa</option>
          </select>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>NAMA ANGGOTA</th><th>SANGGA</th><th>STATUS KEHADIRAN</th></tr>
            </thead>
            <tbody>
              {list.map(m=>(
                <tr key={m.id}>
                  <td>
                    <div className="person-cell">
                      <div className="avatar avatar-table">{m.name.split(' ').map(x=>x[0]).slice(0,2).join('')}</div>
                      <div><strong>{m.name}</strong><small>{m.className}</small></div>
                    </div>
                  </td>
                  <td>{m.team}</td>
                  <td>
                    {role==='Anggota'
                      ? <Badge tone={attendance[m.id]==='Hadir'?'green':'yellow'}>{attendance[m.id]||'Belum diisi'}</Badge>
                      : <select className={`attendance-select status-${(attendance[m.id]||'').toLowerCase()}`}
                          value={attendance[m.id]||'Hadir'}
                          onChange={e=>setAttendance(p=>({...p,[m.id]:e.target.value}))}>
                          <option>Hadir</option><option>Izin</option><option>Sakit</option><option>Alpa</option>
                        </select>
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>{role==='Anggota'?'Status absensi pribadi':'Persentase hadir'}: <strong>{role==='Anggota'?(attendance[members[0]?.id]||'Belum diisi'):`${Math.round(Object.values(attendance).filter(v=>v==='Hadir').length/Math.max(members.length,1)*100)}%`}</strong></span>
          {role!=='Anggota'&&<Button variant="secondary" onClick={()=>notify('Absensi demo ditandai tersimpan')}>Simpan Absensi</Button>}
        </div>
      </section>
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ACTIVITIES — with photo documentation
// ═══════════════════════════════════════════════════════════════════════════
function Activities({activities, setActivities, role, notify}) {
  const [detailId, setDetailId] = useState(null);
  const detailActivity = activities.find(a=>a.id===detailId);

  if (detailId && detailActivity) {
    return (
      <ActivityDetail
        activity={detailActivity}
        role={role}
        notify={notify}
        onBack={()=>setDetailId(null)}
        onUpdate={updated=>setActivities(prev=>prev.map(a=>a.id===updated.id?updated:a))}
      />
    );
  }

  return (
    <div className="activity-grid">
      {activities.map((a,i)=>(
        <article className="panel activity-card" key={a.id}>
          <div className={`activity-cover cover-${i}`}>
            <span className="cover-badge"><TentTree size={14}/> PRAMUKA</span>
            {a.photos && a.photos.length > 0 ? (
              <img src={a.photos[0].url} alt={a.photos[0].name} className="activity-cover-photo"/>
            ) : (
              <div className="cover-illustration">
                <div className="cover-sun"/><div className="cover-hill"/><div className="cover-tent"/>
              </div>
            )}
            <Badge tone={a.status==='Selesai'?'green':'yellow'}>{a.status}</Badge>
            {a.photos && a.photos.length > 0 && (
              <span className="photo-count-badge"><Camera size={11}/> {a.photos.length}</span>
            )}
          </div>
          <div className="activity-body">
            <div className="activity-date">
              <CalendarDays size={14}/>{new Date(a.date+'T00:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})}
            </div>
            <h3>{a.title}</h3>
            <p>{a.description}</p>
            <div className="meta-line">
              <span><MapPin size={14}/>{a.place}</span>
              <span><Users size={14}/>{a.participants} peserta</span>
            </div>
            <button className="text-link" onClick={()=>setDetailId(a.id)}>
              Lihat detail & foto <ArrowRight size={14}/>
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}

// ── Activity Detail with Photo Gallery ──────────────────────────────────────
function ActivityDetail({activity, role, notify, onBack, onUpdate}) {
  const fileInputRef = useRef(null);
  const [lightbox, setLightbox] = useState(null); // photo index

  const canEdit = role !== 'Anggota';

  const handlePhotoUpload = (e) => {
    const files = Array.from(e.target.files);
    const allowed = files.filter(f=>['image/jpeg','image/png','image/jpg'].includes(f.type));
    if (allowed.length !== files.length) {
      notify('Hanya file JPG, JPEG, dan PNG yang didukung.');
    }
    if (allowed.length === 0) return;

    const readers = allowed.map(file => new Promise(resolve=>{
      const reader = new FileReader();
      reader.onload = ev => resolve({ id: Date.now()+Math.random(), name: file.name, url: ev.target.result });
      reader.readAsDataURL(file);
    }));
    Promise.all(readers).then(newPhotos => {
      onUpdate({...activity, photos:[...activity.photos, ...newPhotos]});
      notify(`${newPhotos.length} foto berhasil ditambahkan`);
    });
    e.target.value = '';
  };

  const deletePhoto = (photoId) => {
    if (!window.confirm('Hapus foto ini?')) return;
    onUpdate({...activity, photos: activity.photos.filter(p=>p.id!==photoId)});
    notify('Foto dihapus');
    if (lightbox !== null) setLightbox(null);
  };

  const replacePhoto = (photoId) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/jpeg,image/png,image/jpg';
    input.onchange = e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        onUpdate({...activity, photos: activity.photos.map(p=>p.id===photoId?{...p,url:ev.target.result,name:file.name}:p)});
        notify('Foto berhasil diganti');
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  return (
    <div className="activity-detail">
      <button className="back-link" onClick={onBack}><ArrowRight size={16} style={{transform:'rotate(180deg)'}}/> Kembali ke daftar kegiatan</button>

      <div className="activity-detail-header panel">
        <div>
          <Badge tone={activity.status==='Selesai'?'green':'yellow'}>{activity.status}</Badge>
          <h2>{activity.title}</h2>
          <div className="meta-line" style={{marginTop:10}}>
            <span><CalendarDays size={14}/>{new Date(activity.date+'T00:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})}</span>
            <span><MapPin size={14}/>{activity.place}</span>
            <span><Users size={14}/>{activity.participants} peserta</span>
          </div>
          <p style={{marginTop:12,color:'#8e958a',fontSize:13}}>{activity.description}</p>
        </div>
      </div>

      {/* Photo Gallery */}
      <div className="panel photo-section">
        <div className="panel-heading" style={{padding:'18px 18px 0'}}>
          <div>
            <h3>Dokumentasi Foto</h3>
            <p>{activity.photos.length > 0 ? `${activity.photos.length} foto tersedia` : 'Belum ada dokumentasi foto'}</p>
          </div>
          {canEdit && (
            <>
              <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/jpg" multiple style={{display:'none'}} onChange={handlePhotoUpload}/>
              <Button icon={Upload} onClick={()=>fileInputRef.current?.click()}>Upload Foto</Button>
            </>
          )}
        </div>

        {activity.photos.length === 0 ? (
          <div className="photo-empty">
            <Image size={36}/>
            <strong>Dokumentasi belum tersedia</strong>
            <span>
              {canEdit ? 'Klik tombol "Upload Foto" untuk menambahkan dokumentasi kegiatan ini.' : 'Pembina belum menambahkan foto untuk kegiatan ini.'}
            </span>
          </div>
        ) : (
          <div className="photo-gallery">
            {activity.photos.map((photo,idx)=>(
              <div className="photo-item" key={photo.id}>
                <img src={photo.url} alt={photo.name} onClick={()=>setLightbox(idx)}/>
                <div className="photo-item-name">{photo.name}</div>
                {canEdit && (
                  <div className="photo-item-actions">
                    <button onClick={()=>replacePhoto(photo.id)} title="Ganti foto"><Pencil size={13}/></button>
                    <button onClick={()=>deletePhoto(photo.id)} title="Hapus foto" className="danger"><Trash2 size={13}/></button>
                  </div>
                )}
              </div>
            ))}
            {canEdit && (
              <button className="photo-add-tile" onClick={()=>fileInputRef.current?.click()}>
                <Plus size={24}/>
                <span>Tambah foto</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Lightbox */}
      {lightbox !== null && (
        <div className="lightbox-backdrop" onClick={()=>setLightbox(null)}>
          <div className="lightbox" onClick={e=>e.stopPropagation()}>
            <button className="lightbox-close" onClick={()=>setLightbox(null)}><X size={20}/></button>
            <button className="lightbox-nav lightbox-prev" disabled={lightbox===0} onClick={()=>setLightbox(l=>l-1)}>‹</button>
            <img src={activity.photos[lightbox]?.url} alt={activity.photos[lightbox]?.name}/>
            <button className="lightbox-nav lightbox-next" disabled={lightbox===activity.photos.length-1} onClick={()=>setLightbox(l=>l+1)}>›</button>
            <div className="lightbox-caption">{activity.photos[lightbox]?.name} · {lightbox+1}/{activity.photos.length}</div>
            {canEdit && (
              <button className="lightbox-delete" onClick={()=>deletePhoto(activity.photos[lightbox]?.id)}>
                <Trash2 size={15}/> Hapus foto
              </button>
            )}
          </div>
        </div>
      )}

      <div className="info-banner">
        <CircleAlert size={17}/>
        <span>Foto disimpan sementara di browser (session). Upload ke server membutuhkan integrasi backend.</span>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ASSESSMENTS — Upload SKU/SKK/Garuda + Checklist + Print Document
// ═══════════════════════════════════════════════════════════════════════════
function Assessments({assessments, members, role, notify,
  skuItems, setSkuItems, skkItems, setSkkItems, garudaItems, setGarudaItems,
  checklistData, getChecklist, setChecklist
}) {
  const [tab, setTab] = useState('overview');         // overview | sku | skk | garuda | print
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [printModal, setPrintModal] = useState(null); // { member, type }

  const selectedMember = members.find(m=>m.id===Number(selectedMemberId));
  const selectedAssessment = assessments.find(a=>a.name===selectedMember?.name);

  return (
    <>
      {/* Tab Nav */}
      <div className="assessment-tabs">
        {[
          {id:'overview', label:'Ringkasan'},
          {id:'sku',      label:'Upload SKU'},
          {id:'skk',      label:'Upload SKK'},
          {id:'garuda',   label:'Pramuka Garuda'},
          {id:'print',    label:'Cetak Penilaian'},
        ].map(t=>(
          <button key={t.id} className={`assessment-tab-btn${tab===t.id?' active':''}`} onClick={()=>setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab==='overview' && (
        <>
          <div className="stats-grid">
            {role==='Anggota' ? <>
              <StatCard title="Keterampilan Saya" value={assessments[0]?.skill??'—'} note="Skala 0–100" icon={Award} tint="yellow" trend="Pribadi"/>
              <StatCard title="Materi Saya" value={assessments[0]?.material??'—'} note="Skala 0–100" icon={BookOpenCheck} tint="green" trend="Pribadi"/>
              <StatCard title="Progres SKU Saya" value={assessments[0]?`${assessments[0].sku}%`:'—'} note="Progres pribadi" icon={ShieldCheck} tint="blue" trend="Pribadi"/>
              <StatCard title="Progres SKK Saya" value={assessments[0]?`${assessments[0].skk}%`:'—'} note="Progres pribadi" icon={Sprout} tint="purple" trend="Pribadi"/>
            </> : <>
              <StatCard title="Rata-rata Keterampilan" value="86" note="Skala 0–100" icon={Award} tint="yellow" trend="Baik"/>
              <StatCard title="Rata-rata Materi" value="87" note="Skala 0–100" icon={BookOpenCheck} tint="green" trend="Baik"/>
              <StatCard title="Progres SKU" value="68%" note="Rata-rata penyelesaian" icon={ShieldCheck} tint="blue" trend="+8%"/>
              <StatCard title="Progres SKK" value="46%" note="Rata-rata penyelesaian" icon={Sprout} tint="purple" trend="+5%"/>
            </>}
          </div>
          <section className="panel table-panel">
            <div className="panel-heading inner-heading">
              <div><h3>{role==='Anggota'?'Penilaian Saya':'Perkembangan Anggota'}</h3><p>{role==='Anggota'?'Nilai dan pencapaian akun Anda':'Rekap penilaian keterampilan dan pencapaian'}</p></div>
              <Badge tone="green">Semester Ganjil</Badge>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>NO.</th><th>NAMA</th><th>KETERAMPILAN</th><th>MATERI</th><th>SKU</th><th>SKK</th><th>STATUS</th></tr>
                </thead>
                <tbody>
                  {assessments.map((a,idx)=>(
                    <tr key={a.id}>
                      <td className="col-no">{idx+1}</td>
                      <td>
                        <div className="person-cell">
                          <div className="avatar avatar-table">{a.name.split(' ').map(x=>x[0]).slice(0,2).join('')}</div>
                          <div><strong>{a.name}</strong><small>Sangga {a.team}</small></div>
                        </div>
                      </td>
                      <td><div className="score-cell"><strong>{a.skill}</strong><div className="mini-progress"><span style={{width:`${a.skill}%`}}/></div></div></td>
                      <td><div className="score-cell"><strong>{a.material}</strong><div className="mini-progress"><span style={{width:`${a.material}%`}}/></div></div></td>
                      <td><div className="score-cell"><strong>{a.sku}%</strong><div className="mini-progress sku"><span style={{width:`${a.sku}%`}}/></div></div></td>
                      <td><div className="score-cell"><strong>{a.skk}%</strong><div className="mini-progress skk"><span style={{width:`${a.skk}%`}}/></div></div></td>
                      <td><Badge tone={a.skill>=85?'green':'yellow'}>{a.skill>=85?'Sangat baik':'Berkembang'}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {assessments.length===0&&<Empty title="Penilaian belum tersedia" text="Data penilaian untuk akun Anda belum ditambahkan."/>}
            </div>
            <div className="info-banner">
              <Award size={17}/>
              <span>Nilai dan progres SKU/SKK merupakan data contoh untuk kebutuhan visualisasi.</span>
            </div>
          </section>
        </>
      )}

      {/* Upload SKU */}
      {tab==='sku' && (
        <DocumentUploadPanel
          title="Upload Dokumen SKU"
          subtitle="Syarat Kecakapan Umum (SKU) Penegak"
          items={skuItems}
          setItems={setSkuItems}
          notify={notify}
          role={role}
          members={members}
          assessments={assessments}
          getChecklist={getChecklist}
          setChecklist={setChecklist}
          docType="sku"
          selectedMemberId={selectedMemberId}
          setSelectedMemberId={setSelectedMemberId}
          onPrint={(member)=>setPrintModal({member, type:'sku'})}
        />
      )}

      {/* Upload SKK */}
      {tab==='skk' && (
        <DocumentUploadPanel
          title="Upload Dokumen SKK"
          subtitle="Syarat Kecakapan Khusus (SKK)"
          items={skkItems}
          setItems={setSkkItems}
          notify={notify}
          role={role}
          members={members}
          assessments={assessments}
          getChecklist={getChecklist}
          setChecklist={setChecklist}
          docType="skk"
          selectedMemberId={selectedMemberId}
          setSelectedMemberId={setSelectedMemberId}
          onPrint={(member)=>setPrintModal({member, type:'skk'})}
        />
      )}

      {/* Upload Garuda */}
      {tab==='garuda' && (
        <DocumentUploadPanel
          title="Upload Persyaratan Pramuka Garuda"
          subtitle="Daftar persyaratan Pramuka Garuda Tingkat Penegak"
          items={garudaItems}
          setItems={setGarudaItems}
          notify={notify}
          role={role}
          members={members}
          assessments={assessments}
          getChecklist={getChecklist}
          setChecklist={setChecklist}
          docType="garuda"
          selectedMemberId={selectedMemberId}
          setSelectedMemberId={setSelectedMemberId}
          onPrint={(member)=>setPrintModal({member, type:'garuda'})}
        />
      )}

      {/* Print Tab */}
      {tab==='print' && (
        <PrintDocumentSelector
          members={members}
          assessments={assessments}
          skuItems={skuItems}
          skkItems={skkItems}
          garudaItems={garudaItems}
          getChecklist={getChecklist}
          notify={notify}
        />
      )}

      {/* Print Modal */}
      {printModal && (
        <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setPrintModal(null)}}>
          <div className="modal modal-print-preview">
            <div className="modal-head">
              <div>
                <span className="eyebrow">PRATINJAU DOKUMEN</span>
                <h2>Lembar Penilaian {printModal.type.toUpperCase()}</h2>
              </div>
              <button className="icon-button" onClick={()=>setPrintModal(null)}><X size={18}/></button>
            </div>
            <div className="modal-actions" style={{borderTop:'none',paddingTop:0,marginTop:0,marginBottom:12}}>
              <Button variant="secondary" onClick={()=>setPrintModal(null)}>Tutup</Button>
              <Button icon={Printer} onClick={()=>window.print()}>Cetak Dokumen</Button>
            </div>
            <div className="print-preview-scroll">
              <AssessmentDocument
                member={printModal.member}
                assessment={assessments.find(a=>a.name===printModal.member?.name)}
                items={printModal.type==='sku'?skuItems:printModal.type==='skk'?skkItems:garudaItems}
                checklist={getChecklist(printModal.member?.id, printModal.type)}
                docType={printModal.type}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ── Document Upload Panel ─────────────────────────────────────────────────
function DocumentUploadPanel({title,subtitle,items,setItems,notify,role,members,assessments,getChecklist,setChecklist,docType,selectedMemberId,setSelectedMemberId,onPrint}) {
  const [preview,  setPreview]  = useState(null);  // parsed items before confirm
  const [previewHeading, setPreviewHeading] = useState('');
  const [loading,  setLoading]  = useState(false);
  const [ocrStatus, setOcrStatus] = useState('');
  const [ocrProgress, setOcrProgress] = useState(0);
  const [warnMsg,  setWarnMsg]  = useState('');
  const [errMsg,   setErrMsg]   = useState('');
  const fileRef = useRef(null);

  const selectedMember = members.find(m=>m.id===Number(selectedMemberId));
  const checklist = getChecklist(Number(selectedMemberId), docType);

  const updateOcrProgress = (statusText, pct) => {
    if (statusText) setOcrStatus(statusText);
    if (typeof pct === 'number') setOcrProgress(pct);
  };

  const applyParsedPages = (pages) => {
    const { docHeading, items: structured } = parseStructuredPages(pages);
    if (structured.length === 0) {
      setErrMsg('Tidak ada poin persyaratan yang dapat diekstrak dari dokumen. Pastikan dokumen berisi daftar persyaratan yang terbaca.');
      return;
    }
    const reviewCount = structured.filter(it => it.needsReview).length;
    if (reviewCount > 0) {
      setWarnMsg(prev => prev ? `${prev} (${reviewCount} poin ditandai "Perlu diperiksa").` : `${reviewCount} poin memiliki tingkat keyakinan OCR rendah dan ditandai "Perlu diperiksa". Silakan periksa sebelum menyimpan.`);
    }
    setPreviewHeading(docHeading || '');
    setPreview(structured);
  };

  const applyOcrPagesResult = (ocrRes, sourceLabel) => {
    const totalLines = ocrRes.pages.reduce((s, p) => s + p.lines.length, 0);
    if (totalLines === 0) {
      setErrMsg(`OCR tidak menemukan tulisan yang dapat dibaca pada ${sourceLabel}. Pastikan gambar jelas, tidak buram, dan memiliki kontras yang cukup.`);
      return;
    }
    if (ocrRes.lowConfPages.length > 0 || ocrRes.avgConfidence < 60) {
      setWarnMsg(
        `Sebagian tulisan pada ${sourceLabel} (halaman/bagian ${ocrRes.lowConfPages.join(', ') || 'tertentu'}) kurang jelas terbaca (akurasi OCR ~${ocrRes.avgConfidence}%). Harap periksa hasil pratinjau sebelum menyimpan.`
      );
    }
    applyParsedPages(ocrRes.pages);
  };

  const parsePdf = async (file) => {
    setLoading(true); setErrMsg(''); setWarnMsg(''); setOcrStatus('Membaca struktur halaman PDF...'); setOcrProgress(0);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({data: new Uint8Array(arrayBuffer)}).promise;
      const textPages = await extractPdfPages(pdf);
      const totalChars = textPages.reduce((sum, p) => sum + p.lines.map(l => l.text).join('').length, 0);

      if (totalChars >= 20) {
        applyParsedPages(textPages);
      } else {
        // PDF is scanned / image-based -> render each page to canvas and run OCR per page
        setOcrStatus(`PDF hasil scan terdeteksi (${pdf.numPages} halaman). Menyiapkan gambar untuk OCR...`);
        const canvases = [];
        for (let i = 1; i <= pdf.numPages; i++) {
          setOcrStatus(`Merender halaman PDF ${i} dari ${pdf.numPages}...`);
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale: 2.5 });
          const canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext('2d');
          await page.render({ canvasContext: ctx, viewport }).promise;
          canvases.push(canvas);
        }
        const ocrRes = await runOcrPages(canvases, 'halaman', updateOcrProgress);
        applyOcrPagesResult(ocrRes, 'PDF scan');
      }
    } catch(err) {
      setErrMsg('Gagal membaca file PDF. Pastikan file tidak terproteksi sandi. Error: ' + err.message);
    }
    setLoading(false); setOcrStatus(''); setOcrProgress(0);
  };

  const parseDocx = async (file) => {
    setLoading(true); setErrMsg(''); setWarnMsg(''); setOcrStatus('Membaca dokumen DOCX...'); setOcrProgress(0);
    try {
      const mammoth = await import('mammoth');
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({arrayBuffer});
      if (result.value && result.value.trim().length >= 20) {
        const lines = result.value.split(/\r?\n/).map(t => t.trim()).filter(Boolean).map(t => ({
          text: t, colNo: '', confidence: 100, needsReview: false
        }));
        applyParsedPages([{ page: 1, lines }]);
      } else {
        setOcrStatus('Tidak ada teks langsung di DOCX. Mengekstrak gambar hasil scan...');
        const imageBlobs = await extractImagesFromDocx(arrayBuffer);
        if (imageBlobs.length === 0) {
          setErrMsg('Dokumen Word kosong dan tidak mengandung gambar yang dapat dibaca.');
          setLoading(false); setOcrStatus(''); return;
        }
        const ocrRes = await runOcrPages(imageBlobs, 'gambar DOCX', updateOcrProgress);
        applyOcrPagesResult(ocrRes, 'gambar di dalam DOCX');
      }
    } catch(err) {
      setErrMsg('Gagal membaca file DOCX. Error: ' + err.message);
    }
    setLoading(false); setOcrStatus(''); setOcrProgress(0);
  };

  const parseImage = async (file) => {
    setLoading(true); setErrMsg(''); setWarnMsg(''); setOcrStatus('Menyiapkan gambar untuk OCR...'); setOcrProgress(0);
    try {
      const ocrRes = await runOcrPages([file], 'gambar', updateOcrProgress);
      applyOcrPagesResult(ocrRes, 'gambar');
    } catch(err) {
      setErrMsg('Gagal membaca tulisan dari gambar. Error: ' + err.message);
    }
    setLoading(false); setOcrStatus(''); setOcrProgress(0);
  };

  const updatePreviewItem = (id, field, value) => {
    setPreview(prev => prev.map(item => item.id === id ? { ...item, [field]: value, needsReview: field === 'text' ? false : item.needsReview } : item));
  };

  const updatePreviewGroup = (oldNumber, oldTopic, field, value) => {
    setPreview(prev => prev.map(item =>
      (item.number === oldNumber && (item.topic || 'Persyaratan') === oldTopic)
        ? { ...item, [field]: value }
        : item
    ));
  };

  const removePreviewItem = (id) => {
    setPreview(prev => prev.filter(item => item.id !== id));
  };

  const removePreviewGroup = (number, topic) => {
    setPreview(prev => prev.filter(item => !(item.number === number && (item.topic || 'Persyaratan') === topic)));
  };

  const movePreviewItem = (id, direction) => {
    setPreview(prev => {
      const idx = prev.findIndex(item => item.id === id);
      const target = idx + direction;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPreview(null); setErrMsg(''); setWarnMsg('');
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.pdf')) parsePdf(file);
    else if (lower.endsWith('.docx')) parseDocx(file);
    else if (/\.(jpe?g|png)$/.test(lower) || ['image/jpeg','image/png'].includes(file.type)) parseImage(file);
    else { setErrMsg('Format tidak didukung. Gunakan file PDF, DOCX, JPG, atau PNG.'); }
    e.target.value='';
  };

  const confirmPreview = () => {
    setItems(preview);
    setPreview(null);
    notify(`${preview.length} poin berhasil disimpan sebagai daftar ${docType.toUpperCase()}`);
  };

  const toggleCheck = (itemId) => {
    if(!selectedMemberId) return;
    const updated = checklist.map(c=>c.id===itemId?{...c,done:!c.done}:c);
    setChecklist(Number(selectedMemberId), docType, updated);
  };

  const setCatatan = (itemId, catatan) => {
    if(!selectedMemberId) return;
    const updated = checklist.map(c=>c.id===itemId?{...c,catatan}:c);
    setChecklist(Number(selectedMemberId), docType, updated);
  };

  // When items change and member is selected, initialize checklist
  const initChecklist = useCallback(() => {
    if(!selectedMemberId || items.length===0) return;
    const existing = getChecklist(Number(selectedMemberId), docType);
    // Merge existing status with current items
    const merged = items.map(item=>{
      const ex = existing.find(e=>e.id===item.id);
      return { ...item, done: ex?.done||false, catatan: ex?.catatan||'' };
    });
    setChecklist(Number(selectedMemberId), docType, merged);
  }, [selectedMemberId, items, docType]);

  const handleMemberChange = (e) => {
    setSelectedMemberId(e.target.value);
    // Auto-init checklist
    if(e.target.value && items.length>0){
      const memberId = Number(e.target.value);
      const existing = getChecklist(memberId, docType);
      const merged = items.map(item=>{
        const ex = existing.find(ee=>ee.id===item.id);
        return {...item, done:ex?.done||false, catatan:ex?.catatan||''};
      });
      setChecklist(memberId, docType, merged);
    }
  };

  const doneCount = checklist.filter(c=>c.done).length;

  return (
    <div className="doc-upload-panel">
      {/* Upload Zone */}
      <div className="panel upload-zone-card">
        <div className="upload-zone-header">
          <div>
            <h3>{title}</h3>
            <p>{subtitle}</p>
          </div>
          {items.length > 0 && role!=='Anggota' && (
            <button className="btn btn-danger" style={{fontSize:11}} onClick={()=>{if(window.confirm('Hapus semua poin '+docType.toUpperCase()+'?'))setItems([])}}>
              <Trash2 size={14}/> Hapus Dokumen
            </button>
          )}
        </div>

        {role !== 'Anggota' && (
          <>
            <div className="upload-drop-zone" onClick={()=>fileRef.current?.click()}>
              <input ref={fileRef} type="file" accept=".pdf,.docx,.jpg,.jpeg,.png,image/jpeg,image/png" style={{display:'none'}} onChange={handleFile}/>
              <Upload size={28}/>
              <strong>Klik untuk memilih file PDF, DOCX, JPG, atau PNG</strong>
              <span>Mendukung dokumen teks maupun hasil scan (otomatis diproses dengan OCR) menjadi daftar checklist</span>
            </div>
            {loading && (
              <div className="upload-loading-box">
                <div className="upload-loading">
                  <div className="spinner"/>
                  <span>{ocrStatus || 'Membaca dokumen...'}</span>
                </div>
                {ocrProgress > 0 && (
                  <div className="ocr-progress-bar">
                    <div style={{width:`${ocrProgress}%`}}/>
                  </div>
                )}
              </div>
            )}
            {warnMsg && <div className="upload-warning"><CircleAlert size={16}/><span>{warnMsg}</span></div>}
            {errMsg  && <div className="upload-error"><AlertCircle size={16}/><span>{errMsg}</span></div>}
          </>
        )}

        {/* Preview before confirm (grouped, editable & reorderable) */}
        {preview && (
          <div className="upload-preview">
            <div className="upload-preview-header">
              {previewHeading && <div className="preview-doc-title-badge">{previewHeading}</div>}
              <div>
                <strong>Pratinjau Hasil Ekstraksi — {preview.length} persyaratan</strong>
                <p>Periksa, koreksi teks/materi, hapus duplikat atau urutkan poin sebelum menyimpan ke daftar penilaian.</p>
              </div>
            </div>
            <div className="checklist-preview-list">
              {Object.entries(
                preview.reduce((acc, item) => {
                  const key = `${item.number || ''}||${item.topic || 'Persyaratan'}`;
                  if (!acc[key]) acc[key] = { number: item.number, topic: item.topic || 'Persyaratan', rows: [] };
                  acc[key].rows.push(item);
                  return acc;
                }, {})
              ).map(([groupKey, group]) => (
                <div className="preview-group" key={groupKey}>
                  <div className="preview-group-head">
                    <input
                      type="text"
                      className="preview-num-input"
                      value={group.number}
                      aria-label="Nomor materi"
                      title="Edit nomor materi"
                      onChange={e => updatePreviewGroup(group.number, group.topic, 'number', e.target.value)}
                    />
                    <input
                      type="text"
                      className="preview-topic-input"
                      value={group.topic}
                      aria-label="Nama bidang atau materi"
                      title="Edit nama materi"
                      onChange={e => updatePreviewGroup(group.number, group.topic, 'topic', e.target.value)}
                    />
                    <button
                      type="button"
                      className="preview-item-del"
                      title="Hapus seluruh kelompok ini"
                      onClick={() => removePreviewGroup(group.number, group.topic)}
                    >
                      <Trash2 size={13}/>
                    </button>
                  </div>
                  <div className="preview-group-items">
                    {group.rows.map(item => {
                      const flatIndex = preview.findIndex(p => p.id === item.id);
                      return (
                        <div className="checklist-preview-item editable" key={item.id}>
                          <span className="item-bullet">-</span>
                          <input
                            type="text"
                            className="preview-item-input"
                            value={item.text}
                            aria-label="Teks persyaratan"
                            onChange={e => updatePreviewItem(item.id, 'text', e.target.value)}
                          />
                          {item.needsReview && <span className="preview-review-badge">Perlu diperiksa</span>}
                          <div className="preview-item-controls">
                            <button
                              type="button"
                              className="preview-item-btn"
                              title="Geser ke atas"
                              disabled={flatIndex <= 0}
                              onClick={() => movePreviewItem(item.id, -1)}
                            >↑</button>
                            <button
                              type="button"
                              className="preview-item-btn"
                              title="Geser ke bawah"
                              disabled={flatIndex >= preview.length - 1}
                              onClick={() => movePreviewItem(item.id, 1)}
                            >↓</button>
                            <button
                              type="button"
                              className="preview-item-del"
                              title="Hapus baris ini"
                              onClick={() => removePreviewItem(item.id)}
                            >
                              <Trash2 size={13}/>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="upload-preview-actions">
              <Button variant="secondary" onClick={()=>{setPreview(null);setPreviewHeading('');}}>Batalkan</Button>
              <Button icon={CheckCircle2} disabled={preview.length===0} onClick={confirmPreview}>Konfirmasi & Simpan ({preview.length} poin)</Button>
            </div>
          </div>
        )}

        {items.length === 0 && !preview && !loading && (
          <div className="photo-empty" style={{paddingBottom:28}}>
            <FileText size={32}/>
            <strong>Belum ada dokumen {docType.toUpperCase()}</strong>
            <span>{role!=='Anggota'?`Upload dokumen ${docType.toUpperCase()} dalam format PDF atau DOCX untuk memulai penilaian.`:'Pembina belum mengupload dokumen penilaian ini.'}</span>
          </div>
        )}

        {items.length > 0 && (
          <div className="upload-info-bar">
            <CheckCircle2 size={15}/> {items.length} poin {docType.toUpperCase()} tersedia
          </div>
        )}
      </div>

      {/* Checklist Panel */}
      {items.length > 0 && (
        <div className="panel checklist-panel">
          <div className="panel-heading inner-heading">
            <div>
              <h3>Checklist Penilaian Anggota</h3>
              <p>Pilih anggota lalu tandai poin yang sudah tercapai</p>
            </div>
            {selectedMember && (
              <button className="btn btn-secondary" style={{fontSize:11}} onClick={()=>onPrint(selectedMember)}>
                <Printer size={14}/> Cetak Dokumen
              </button>
            )}
          </div>

          <div style={{padding:'0 18px 14px'}}>
            <label style={{fontSize:11,fontWeight:700,color:'#61695c',display:'grid',gap:6}}>
              Pilih Anggota
              <select className="filter-select" value={selectedMemberId} onChange={handleMemberChange} style={{maxWidth:280}}>
                <option value="">— Pilih anggota —</option>
                {members.map(m=><option key={m.id} value={m.id}>{m.name} · {m.team}</option>)}
              </select>
            </label>
          </div>

          {selectedMemberId && checklist.length > 0 && (
            <>
              <div className="checklist-progress-bar-wrap">
                <div className="checklist-progress-bar">
                  <div style={{width:`${Math.round(doneCount/checklist.length*100)}%`}}/>
                </div>
                <span>{doneCount}/{checklist.length} poin tercapai ({Math.round(doneCount/checklist.length*100)}%)</span>
              </div>
              <div className="checklist-list">
                {Object.entries(
                  checklist.reduce((acc, item) => {
                    const key = `${item.number || ''}||${item.topic || 'Persyaratan'}`;
                    if (!acc[key]) acc[key] = { number: item.number, topic: item.topic || 'Persyaratan', rows: [] };
                    acc[key].rows.push(item);
                    return acc;
                  }, {})
                ).map(([groupKey, group]) => (
                  <div className="checklist-group" key={groupKey}>
                    <div className="checklist-group-header">
                      <span className="preview-group-badge">Nomor {group.number || '—'}</span>
                      <strong>{group.topic}</strong>
                    </div>
                    {group.rows.map(item => (
                      <div className={`checklist-item${item.done?' done':''}`} key={item.id}>
                        <input type="checkbox" id={`chk-${docType}-${item.id}`} checked={item.done}
                          onChange={()=>toggleCheck(item.id)} disabled={role==='Anggota'}/>
                        <label htmlFor={`chk-${docType}-${item.id}`}>
                          <span className="ci-num">-</span>
                          <span className="ci-text">{item.text}</span>
                        </label>
                        {role!=='Anggota' && (
                          <input
                            type="text"
                            className="ci-catatan"
                            placeholder="Catatan pembina..."
                            value={item.catatan||''}
                            onChange={e=>setCatatan(item.id, e.target.value)}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </>
          )}
          {selectedMemberId && checklist.length===0 && items.length>0 && (
            <div style={{padding:'0 18px 18px'}}>
              <button className="btn btn-primary" style={{fontSize:11}} onClick={()=>handleMemberChange({target:{value:selectedMemberId}})}>
                <ListChecks size={14}/> Muat Checklist untuk Anggota Ini
              </button>
            </div>
          )}
          {!selectedMemberId && (
            <div className="photo-empty" style={{paddingBottom:28}}>
              <Users size={28}/>
              <strong>Pilih anggota terlebih dahulu</strong>
              <span>Gunakan dropdown di atas untuk memilih anggota yang akan dinilai.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Print Document Selector ───────────────────────────────────────────────
function PrintDocumentSelector({members,assessments,skuItems,skkItems,garudaItems,getChecklist,notify}) {
  const [selMember, setSelMember] = useState('');
  const [selType,   setSelType]   = useState('sku');
  const member = members.find(m=>m.id===Number(selMember));
  const assessment = assessments.find(a=>a.name===member?.name);
  const items = selType==='sku'?skuItems:selType==='skk'?skkItems:garudaItems;
  const checklist = getChecklist(Number(selMember), selType);

  return (
    <div className="doc-upload-panel">
      <div className="panel upload-zone-card">
        <h3 style={{marginBottom:4}}>Cetak Dokumen Penilaian</h3>
        <p style={{fontSize:12,color:'#8e958a',marginBottom:16}}>Pilih anggota dan jenis penilaian untuk mencetak lembar penilaian formal.</p>
        <div className="form-grid" style={{maxWidth:480}}>
          <label>Anggota
            <select className="filter-select" value={selMember} onChange={e=>setSelMember(e.target.value)}>
              <option value="">— Pilih anggota —</option>
              {members.map(m=><option key={m.id} value={m.id}>{m.name} · {m.team}</option>)}
            </select>
          </label>
          <label>Jenis Penilaian
            <select className="filter-select" value={selType} onChange={e=>setSelType(e.target.value)}>
              <option value="sku">SKU</option>
              <option value="skk">SKK</option>
              <option value="garuda">Pramuka Garuda</option>
            </select>
          </label>
        </div>
        {member && (
          <div style={{marginTop:16,display:'flex',gap:10}}>
            <Button icon={Printer} onClick={()=>window.print()}>Cetak (Browser Print)</Button>
          </div>
        )}
      </div>

      {member && (
        <div className="panel" style={{padding:0,overflow:'hidden'}}>
          <div style={{padding:'14px 18px',borderBottom:'1px solid #eee',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <strong style={{fontSize:13}}>Pratinjau Dokumen</strong>
            <Button icon={Printer} onClick={()=>window.print()}>Cetak</Button>
          </div>
          <div style={{padding:16,background:'#f6f7f4'}}>
            <div className="print-only-container">
              <AssessmentDocument
                member={member}
                assessment={assessment}
                items={items}
                checklist={checklist}
                docType={selType}
              />
            </div>
          </div>
        </div>
      )}
      {!member && (
        <div className="photo-empty">
          <FileText size={32}/>
          <strong>Pilih anggota dan jenis penilaian</strong>
          <span>Dokumen penilaian akan ditampilkan di sini sebelum dicetak.</span>
        </div>
      )}
    </div>
  );
}

// ── Assessment Print Document ─────────────────────────────────────────────
function AssessmentDocument({member, assessment, items, checklist, docType}) {
  const docTypeLabel = docType==='sku'?'SKU (Syarat Kecakapan Umum)':docType==='skk'?'SKK (Syarat Kecakapan Khusus)':'Pramuka Garuda';
  const docTitle = docType==='garuda'?'LEMBAR PENILAIAN PRAMUKA GARUDA':`LEMBAR PENILAIAN ${docType.toUpperCase()} DAN PENCAPAIAN`;

  return (
    <div className="assessment-print-doc" id="assessment-doc">
      {/* Header */}
      <div className="doc-header">
        {/* Left logo: WOSM */}
        <div className="doc-logo-left">
          <img src={SCHOOL_IDENTITY.logoWosm} alt="Logo WOSM" className="doc-logo-img"/>
        </div>

        {/* Center identity */}
        <div className="doc-identity">
          <div className="doc-identity-top">GERAKAN PRAMUKA</div>
          <div className="doc-school-name">{SCHOOL_IDENTITY.schoolName}</div>
          <div className="doc-ambalan">AMBALAN {SCHOOL_IDENTITY.ambalanName}</div>
          <div className="doc-gudep">GUGUS DEPAN {SCHOOL_IDENTITY.gugusDepan}</div>
          <div className="doc-address">{SCHOOL_IDENTITY.address}</div>
        </div>

        {/* Right logo: Tunas Kelapa */}
        <div className="doc-logo-right">
          <img src={SCHOOL_IDENTITY.logoTunasKelapa} alt="Logo Tunas Kelapa" className="doc-logo-img"/>
        </div>
      </div>

      <div className="doc-divider"/>
      <div className="doc-title">{docTitle}</div>
      <div className="doc-subtitle">{docTypeLabel}</div>
      <div className="doc-divider doc-divider-thin"/>

      {/* Member Info */}
      <div className="doc-member-info">
        <table className="doc-member-table">
          <tbody>
            <tr>
              <td>Nama</td><td>:</td><td><strong>{member?.name || '—'}</strong></td>
              <td>Sangga</td><td>:</td><td><strong>{member?.team || '—'}</strong></td>
            </tr>
            <tr>
              <td>NTA</td><td>:</td><td>{member?.nta || '—'}</td>
              <td>Jenis Kelamin</td><td>:</td><td>{member?.gender || '—'}</td>
            </tr>
            <tr>
              <td>Kelas</td><td>:</td><td>{member?.className || '—'}</td>
              <td>Tahun Pelajaran</td><td>:</td><td>2026/2027</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Checklist Table */}
      <table className="doc-checklist-table">
        <thead>
          <tr>
            <th style={{width:'7%'}}>No.</th>
            <th style={{width:'20%'}}>Bidang / Materi</th>
            <th style={{width:'38%'}}>Daftar Persyaratan {docTypeLabel}</th>
            <th style={{width:'13%'}}>Status</th>
            <th style={{width:'22%'}}>Catatan Pembina</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && (
            <tr><td colSpan={5} style={{textAlign:'center',color:'#888',padding:'20px'}}>Belum ada dokumen {docType.toUpperCase()} yang diunggah.</td></tr>
          )}
          {items.map((item,i)=>{
            const cl = checklist.find(c=>c.id===item.id);
            return (
              <tr key={item.id}>
                <td style={{textAlign:'center'}}>{item.number || (i+1)}</td>
                <td><strong>{item.topic || '—'}</strong></td>
                <td>- {item.text}</td>
                <td style={{textAlign:'center'}}>
                  {cl?.done ? <span className="doc-status-done">✓ Tercapai</span> : <span className="doc-status-no">○ Belum</span>}
                </td>
                <td>{cl?.catatan || ''}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Signature */}
      <div className="doc-signature-area">
        <div className="doc-sig-block">
          <div className="doc-sig-title">Pembina,</div>
          <div className="doc-sig-space"/>
          <div className="doc-sig-name">{SCHOOL_IDENTITY.pembina}</div>
          <div className="doc-sig-role">Pembina Pramuka</div>
        </div>
        <div className="doc-sig-block">
          <div className="doc-sig-title">Kak Mabigus,</div>
          <div className="doc-sig-space"/>
          <div className="doc-sig-name">{SCHOOL_IDENTITY.mabigus}</div>
          <div className="doc-sig-role">Majelis Pembimbing Gugus Depan</div>
        </div>
      </div>

      <div className="doc-footer-note">
        * Dokumen ini dicetak oleh Sistem Informasi Manajemen Ekstrakurikuler Pramuka {SCHOOL_IDENTITY.schoolName}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// REPORTS
// ═══════════════════════════════════════════════════════════════════════════
function Reports({members,activities,attendance,avgAttendance,notify,assessments}) {
  const [selectedReport, setSelectedReport] = useState('anggota');
  const reports=[
    {id:'anggota',   icon:Users,         title:'Laporan Data Anggota',  desc:'Data anggota aktif, kelas, sangga, dan status.',      count:`${members.length} anggota`,    tone:'yellow'},
    {id:'absensi',   icon:ClipboardCheck,title:'Rekapitulasi Absensi',  desc:'Ringkasan kehadiran berdasarkan periode.',              count:`${avgAttendance}% kehadiran`,  tone:'green'},
    {id:'kegiatan',  icon:TentTree,      title:'Laporan Kegiatan',      desc:'Riwayat kegiatan dan jumlah peserta.',                 count:`${activities.length} kegiatan`,tone:'purple'},
    {id:'penilaian', icon:Award,         title:'Rekap Penilaian',       desc:'Nilai keterampilan, materi, SKU, dan SKK.',            count:`${assessments.length} data`,   tone:'blue'},
  ];

  const activeMeta = reports.find(r=>r.id===selectedReport) || reports[0];

  return (
    <>
      <div className="report-intro">
        <div>
          <span className="eyebrow">PUSAT LAPORAN</span>
          <h2>Semua rekap dalam satu tempat.</h2>
          <p>Pilih jenis laporan di bawah untuk melihat dokumen rekapan atau mencetaknya.</p>
        </div>
        <Button icon={Download} onClick={()=>{window.print();notify('Dialog cetak browser dibuka')}}>Cetak / Simpan PDF</Button>
      </div>

      <div className="report-grid">
        {reports.map(r=>(
          <article
            className={`panel report-card ${selectedReport===r.id?'report-card-active':''}`}
            key={r.id}
            onClick={()=>setSelectedReport(r.id)}
            style={{cursor:'pointer'}}
          >
            <span className={`report-icon ${r.tone}`}><r.icon size={21}/></span>
            <h3>{r.title}</h3>
            <p>{r.desc}</p>
            <div className="report-card-footer">
              <Badge tone={selectedReport===r.id?'green':'gray'}>{r.count}</Badge>
              <button
                className="icon-button"
                title={`Tampilkan ${r.title}`}
                onClick={e=>{e.stopPropagation();setSelectedReport(r.id);notify(`Menampilkan: ${r.title}`)}}
              >
                <ArrowUpRight size={17}/>
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Dokumen Rekapan Formal */}
      <div className="panel report-doc-section">
        <div className="panel-heading inner-heading" style={{borderBottom:'1px solid #eef0e9'}}>
          <div>
            <h3>Dokumen: {activeMeta.title}</h3>
            <p>Pratinjau dokumen rekapan resmi siap cetak (format A4)</p>
          </div>
          <Button icon={Printer} onClick={()=>{window.print();notify('Dialog cetak browser dibuka')}}>Cetak Dokumen</Button>
        </div>
        <div className="report-doc-wrap">
          <div className="print-only-container">
            <ReportDocument
              reportType={selectedReport}
              title={activeMeta.title.toUpperCase()}
              members={members}
              activities={activities}
              attendance={attendance}
              avgAttendance={avgAttendance}
              assessments={assessments}
            />
          </div>
        </div>
      </div>

      <div className="info-banner">
        <CircleAlert size={17}/>
        <span>Fitur cetak menggunakan dialog browser. File PDF bukan hasil generator server dan dapat berbeda menurut pengaturan perangkat.</span>
      </div>
    </>
  );
}

function ReportDocument({reportType, title, members, activities, attendance, avgAttendance, assessments}) {
  const hadirCount = Object.values(attendance||{}).filter(v=>v==='Hadir').length;
  const izinCount  = Object.values(attendance||{}).filter(v=>v==='Izin').length;
  const sakitCount = Object.values(attendance||{}).filter(v=>v==='Sakit').length;
  const alpaCount  = Object.values(attendance||{}).filter(v=>v==='Alpa').length;

  return (
    <div className="assessment-print-doc" id="report-doc">
      {/* Header Resmi */}
      <div className="doc-header">
        <div className="doc-logo-left">
          <img src={SCHOOL_IDENTITY.logoWosm} alt="Logo WOSM" className="doc-logo-img"/>
        </div>
        <div className="doc-identity">
          <div className="doc-identity-top">GERAKAN PRAMUKA</div>
          <div className="doc-school-name">{SCHOOL_IDENTITY.schoolName}</div>
          <div className="doc-ambalan">AMBALAN {SCHOOL_IDENTITY.ambalanName}</div>
          <div className="doc-gudep">GUGUS DEPAN {SCHOOL_IDENTITY.gugusDepan}</div>
          <div className="doc-address">{SCHOOL_IDENTITY.address}</div>
        </div>
        <div className="doc-logo-right">
          <img src={SCHOOL_IDENTITY.logoTunasKelapa} alt="Logo Tunas Kelapa" className="doc-logo-img"/>
        </div>
      </div>

      <div className="doc-divider"/>
      <div className="doc-title">{title}</div>
      <div className="doc-subtitle">Tahun Pelajaran 2026/2027 · {todayLabel}</div>
      <div className="doc-divider doc-divider-thin"/>

      {reportType==='anggota' && (
        <>
          <p className="doc-summary-line">Total Anggota Terdaftar: <strong>{members.length} anggota</strong></p>
          <table className="doc-checklist-table">
            <thead>
              <tr>
                <th style={{width:'6%'}}>No.</th>
                <th style={{width:'14%'}}>NTA</th>
                <th style={{width:'26%'}}>Nama Lengkap</th>
                <th style={{width:'16%'}}>Kelas</th>
                <th style={{width:'14%'}}>Sangga</th>
                <th style={{width:'14%'}}>Jenis Kelamin</th>
                <th style={{width:'10%'}}>Status</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m,i)=>(
                <tr key={m.id}>
                  <td style={{textAlign:'center'}}>{i+1}</td>
                  <td>{m.nta}</td>
                  <td><strong>{m.name}</strong></td>
                  <td>{m.className}</td>
                  <td>{m.team}</td>
                  <td>{m.gender}</td>
                  <td style={{textAlign:'center'}}><span className="doc-status-done">{m.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {reportType==='absensi' && (
        <>
          <p className="doc-summary-line">
            Persentase Kehadiran: <strong>{avgAttendance}%</strong> &nbsp;|&nbsp;
            Hadir: <strong>{hadirCount}</strong> · Izin: <strong>{izinCount}</strong> · Sakit: <strong>{sakitCount}</strong> · Alpa: <strong>{alpaCount}</strong>
          </p>
          <table className="doc-checklist-table">
            <thead>
              <tr>
                <th style={{width:'7%'}}>No.</th>
                <th style={{width:'16%'}}>NTA</th>
                <th style={{width:'32%'}}>Nama Lengkap</th>
                <th style={{width:'15%'}}>Kelas</th>
                <th style={{width:'15%'}}>Sangga</th>
                <th style={{width:'15%'}}>Status Kehadiran</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m,i)=>(
                <tr key={m.id}>
                  <td style={{textAlign:'center'}}>{i+1}</td>
                  <td>{m.nta}</td>
                  <td><strong>{m.name}</strong></td>
                  <td>{m.className}</td>
                  <td>{m.team}</td>
                  <td style={{textAlign:'center'}}><strong>{attendance?.[m.id] || 'Belum diisi'}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {reportType==='kegiatan' && (
        <>
          <p className="doc-summary-line">Total Agenda Kegiatan: <strong>{activities.length} kegiatan</strong></p>
          <table className="doc-checklist-table">
            <thead>
              <tr>
                <th style={{width:'6%'}}>No.</th>
                <th style={{width:'24%'}}>Nama Kegiatan</th>
                <th style={{width:'16%'}}>Tanggal</th>
                <th style={{width:'22%'}}>Tempat</th>
                <th style={{width:'10%'}}>Peserta</th>
                <th style={{width:'12%'}}>Status</th>
                <th style={{width:'10%'}}>Foto</th>
              </tr>
            </thead>
            <tbody>
              {activities.map((a,i)=>(
                <tr key={a.id}>
                  <td style={{textAlign:'center'}}>{i+1}</td>
                  <td><strong>{a.title}</strong><br/><small style={{color:'#666'}}>{a.description}</small></td>
                  <td>{new Date(a.date+'T00:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})}</td>
                  <td>{a.place}</td>
                  <td style={{textAlign:'center'}}>{a.participants}</td>
                  <td style={{textAlign:'center'}}>{a.status}</td>
                  <td style={{textAlign:'center'}}>{a.photos?.length || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {reportType==='penilaian' && (
        <>
          <p className="doc-summary-line">Total Data Penilaian: <strong>{assessments.length} anggota</strong></p>
          <table className="doc-checklist-table">
            <thead>
              <tr>
                <th style={{width:'6%'}}>No.</th>
                <th style={{width:'14%'}}>NTA</th>
                <th style={{width:'24%'}}>Nama Anggota</th>
                <th style={{width:'14%'}}>Sangga</th>
                <th style={{width:'10%'}}>Keterampilan</th>
                <th style={{width:'10%'}}>Materi</th>
                <th style={{width:'11%'}}>SKU (%)</th>
                <th style={{width:'11%'}}>SKK (%)</th>
              </tr>
            </thead>
            <tbody>
              {assessments.map((a,i)=>(
                <tr key={a.id}>
                  <td style={{textAlign:'center'}}>{i+1}</td>
                  <td>{a.nta || '—'}</td>
                  <td><strong>{a.name}</strong></td>
                  <td>{a.team}</td>
                  <td style={{textAlign:'center'}}>{a.skill}</td>
                  <td style={{textAlign:'center'}}>{a.material}</td>
                  <td style={{textAlign:'center'}}>{a.sku}%</td>
                  <td style={{textAlign:'center'}}>{a.skk}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {/* Tanda Tangan */}
      <div className="doc-signature-area">
        <div className="doc-sig-block">
          <div className="doc-sig-title">Pembina,</div>
          <div className="doc-sig-space"/>
          <div className="doc-sig-name">{SCHOOL_IDENTITY.pembina}</div>
          <div className="doc-sig-role">Pembina Pramuka</div>
        </div>
        <div className="doc-sig-block">
          <div className="doc-sig-title">Kak Mabigus,</div>
          <div className="doc-sig-space"/>
          <div className="doc-sig-name">{SCHOOL_IDENTITY.mabigus}</div>
          <div className="doc-sig-role">Majelis Pembimbing Gugus Depan</div>
        </div>
      </div>

      <div className="doc-footer-note">
        * Dokumen rekapan ini dicetak oleh Sistem Informasi Manajemen Ekstrakurikuler Pramuka {SCHOOL_IDENTITY.schoolName}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ANNOUNCEMENTS
// ═══════════════════════════════════════════════════════════════════════════
function Announcements({announcements,role,onAdd}) {
  return (
    <>
      <div className="announcement-highlight">
        <div className="highlight-icon"><Megaphone size={22}/></div>
        <div>
          <span className="eyebrow">PAPAN INFORMASI</span>
          <h2>Informasi penting untuk seluruh regu.</h2>
          <p>Pastikan kamu selalu membaca pengumuman sebelum mengikuti kegiatan.</p>
        </div>
        {role!=='Anggota' && <Button icon={Plus} onClick={onAdd}>Buat baru</Button>}
      </div>
      <div className="announcement-page-list">
        {announcements.map((a,i)=>(
          <article className="panel announcement-card" key={a.id}>
            <div className={`announcement-icon ann-${i%3}`}><Megaphone size={19}/></div>
            <div className="announcement-card-main">
              <div className="announcement-meta">
                <Badge tone={a.category==='Jadwal'?'yellow':a.category==='Kegiatan'?'green':'gray'}>{a.category}</Badge>
                <span>{a.date}</span>
              </div>
              <h3>{a.title}</h3>
              <p>{a.text}</p>
              <span className="announcement-by"><UserRound size={13}/> Pembina Pramuka · Dibagikan untuk semua anggota</span>
            </div>
            <button className="icon-button" title="Detail" onClick={()=>alert(`${a.title}\n\n${a.text}`)}><ArrowUpRight size={17}/></button>
          </article>
        ))}
      </div>
    </>
  );
}

export default App;
