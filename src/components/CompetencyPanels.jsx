import { useState } from 'react';
import { AlertCircle, CheckCircle2, FileText, Pencil, Plus, Printer, Trash2, Users } from 'lucide-react';
import { SKU_PROGRESS_STATUSES } from '../data/skuData.js';

const typeNames = {
  skk: 'SKK',
  garuda: 'Pramuka Garuda',
};

export function CompetencyMasterPanel({ type, items, onSave, storageError, notify }) {
  const [form, setForm] = useState(null);
  const title = typeNames[type];
  const sortedItems = [...items].sort((a, b) =>
    a.category.localeCompare(b.category, 'id') ||
    a.number.localeCompare(b.number, 'id', { numeric: true })
  );
  const groupedItems = sortedItems.reduce((groups, item) => {
    if (!groups[item.category]) groups[item.category] = [];
    groups[item.category].push(item);
    return groups;
  }, {});

  const startAdd = () => setForm({ id: '', category: '', number: '', text: '', demo: false });
  const startEdit = item => setForm({ ...item, demo: false });

  const saveItem = event => {
    event.preventDefault();
    const category = form.category.trim();
    const number = form.number.trim();
    const text = form.text.trim();
    if (!category || !number || !text) {
      notify('Kategori, nomor, dan isi persyaratan wajib diisi.');
      return;
    }
    const duplicate = items.some(item =>
      item.id !== form.id &&
      item.category.trim().toLocaleLowerCase('id-ID') === category.toLocaleLowerCase('id-ID') &&
      item.number.trim().toLocaleLowerCase('id-ID') === number.toLocaleLowerCase('id-ID')
    );
    if (duplicate) {
      notify('Nomor tersebut sudah digunakan pada kategori ini.');
      return;
    }

    const savedItem = {
      ...form,
      id: form.id || `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      category,
      number,
      text,
      demo: false,
    };
    const next = form.id
      ? items.map(item => item.id === form.id ? savedItem : item)
      : [...items, savedItem];
    if (!onSave(next)) {
      notify('Perubahan belum disimpan. Periksa pesan penyimpanan localStorage.');
      return;
    }
    setForm(null);
    notify(form.id ? `Persyaratan ${title} diperbarui di browser ini.` : `Persyaratan ${title} ditambahkan di browser ini.`);
  };

  const deleteItem = item => {
    if (!window.confirm(`Hapus persyaratan nomor ${item.number} dari kategori ${item.category}? Status anggota yang sudah tercatat tidak ikut dihapus.`)) return;
    if (!onSave(items.filter(entry => entry.id !== item.id))) {
      notify('Persyaratan belum dihapus. Periksa pesan penyimpanan localStorage.');
      return;
    }
    notify(`Persyaratan ${title} dihapus dari Master Data.`);
  };

  return (
    <div className="doc-upload-panel">
      <section className="panel upload-zone-card">
        <div className="upload-zone-header">
          <div>
            <h3>Master Data {title}</h3>
            <p>Masukkan dan kelompokkan persyaratan secara manual. Data disimpan pada localStorage browser ini.</p>
          </div>
          <button type="button" className="btn btn-primary" onClick={startAdd}><Plus size={15}/> Tambah Persyaratan</button>
        </div>
        <div className="sku-demo-note">Data demo bukan persyaratan resmi. Kelompok persyaratan menggunakan kategori.</div>
        {storageError && <div className="upload-error"><AlertCircle size={16}/><span>{storageError}</span></div>}

        {form && (
          <form className="panel sku-master-form" onSubmit={saveItem}>
            <div className="panel-heading">
              <div>
                <h3>{form.id ? 'Edit Persyaratan' : 'Tambah Persyaratan'}</h3>
                <p>Jenis dokumen: {title}</p>
              </div>
            </div>
            <div className="form-grid">
              <label>
                Kategori / kelompok
                <input className="filter-select" value={form.category} onChange={event=>setForm(current=>({...current,category:event.target.value}))} required/>
              </label>
              <label>
                Nomor persyaratan
                <input className="filter-select" value={form.number} onChange={event=>setForm(current=>({...current,number:event.target.value}))} required/>
              </label>
              <label className="full">
                Isi persyaratan
                <textarea className="sku-requirement-textarea" rows="3" value={form.text} onChange={event=>setForm(current=>({...current,text:event.target.value}))} required/>
              </label>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={()=>setForm(null)}>Batal</button>
              <button type="submit" className="btn btn-primary"><CheckCircle2 size={15}/> {form.id ? 'Simpan Perubahan' : 'Simpan Persyaratan'}</button>
            </div>
          </form>
        )}
      </section>

      <section className="panel table-panel">
        <div className="panel-heading inner-heading">
          <div>
            <h3>Persyaratan {title}</h3>
            <p>{items.length} persyaratan pada Master Data</p>
          </div>
        </div>
        {items.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th>KATEGORI / KELOMPOK</th><th>NO.</th><th>ISI PERSYARATAN</th><th>AKSI</th></tr></thead>
              <tbody>
                {Object.entries(groupedItems).map(([category, categoryItems])=>categoryItems.map(item=>(
                  <tr key={item.id}>
                    <td><strong>{category}</strong>{item.demo&&<small className="sku-demo-badge">Data demo</small>}</td>
                    <td>{item.number}</td>
                    <td className="sku-requirement-cell">{item.text}</td>
                    <td>
                      <div className="row-actions">
                        <button className="icon-button" aria-label={`Edit persyaratan ${item.number}`} onClick={()=>startEdit(item)}><Pencil size={14}/></button>
                        <button className="icon-button" aria-label={`Hapus persyaratan ${item.number}`} onClick={()=>deleteItem(item)}><Trash2 size={14}/></button>
                      </div>
                    </td>
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="photo-empty"><FileText size={32}/><strong>Belum ada persyaratan {title}</strong><span>Tambahkan persyaratan pertama pada Master Data.</span></div>
        )}
      </section>
    </div>
  );
}

export function CompetencyAssessmentPanel({ type, items, members, role, progressData, storageError, onStatusChange, onOpenMaster, onPrint, notify }) {
  const [selectedMemberId, setSelectedMemberId] = useState(() => role === 'Anggota' ? String(members[0]?.id || '') : '');
  const title = typeNames[type];
  const selectedMember = members.find(member => String(member.id) === selectedMemberId);
  const memberProgress = progressData[Number(selectedMemberId)] || {};
  const achievedCount = items.filter(item => memberProgress[item.id]?.status === 'Tercapai').length;
  const groupedItems = [...items]
    .sort((a, b) => a.category.localeCompare(b.category, 'id') || a.number.localeCompare(b.number, 'id', { numeric: true }))
    .reduce((groups, item) => {
      if (!groups[item.category]) groups[item.category] = [];
      groups[item.category].push(item);
      return groups;
    }, {});

  const updateStatus = (item, status) => {
    if (onStatusChange(Number(selectedMemberId), item.id, status)) {
      notify(`Status ${title} nomor ${item.number} diperbarui secara lokal.`);
    }
  };

  return (
    <div className="doc-upload-panel">
      <section className="panel upload-zone-card">
        <div className="upload-zone-header">
          <div>
            <h3>Penilaian {title}</h3>
            <p>Persyaratan diambil dari Master Data {title}; status disimpan terpisah untuk setiap anggota.</p>
          </div>
          {selectedMember&&<button className="btn btn-secondary" onClick={()=>onPrint(selectedMember)}><Printer size={14}/> Cetak</button>}
        </div>
        {storageError && <div className="upload-error"><AlertCircle size={16}/><span>{storageError}</span></div>}
        <div className="sku-master-controls competency-assessment-controls">
          <label>
            Anggota
            <select className="filter-select" value={selectedMemberId} onChange={event=>setSelectedMemberId(event.target.value)} disabled={role==='Anggota'}>
              <option value="">— Pilih anggota —</option>
              {members.map(member=><option key={member.id} value={member.id}>{member.name} · {member.team}</option>)}
            </select>
          </label>
          {selectedMember && items.length > 0 && <div className="sku-progress-summary"><strong>{achievedCount}/{items.length} tercapai</strong><span>{selectedMember.name}</span></div>}
        </div>
      </section>

      {!selectedMemberId && role !== 'Anggota' && (
        <div className="photo-empty"><Users size={28}/><strong>Pilih anggota</strong><span>Pilih anggota untuk melihat dan menilai persyaratan {title}.</span></div>
      )}
      {selectedMemberId && items.length === 0 && (
        <div className="photo-empty">
          <FileText size={28}/>
          <strong>Master Data {title} belum tersedia</strong>
          <span>{role==='Admin' ? `Tambahkan persyaratan pada Master Data ${title} terlebih dahulu.` : 'Admin belum menambahkan persyaratan untuk penilaian ini.'}</span>
          {role==='Admin'&&<button className="btn btn-primary" onClick={onOpenMaster}>Buka Master Data {title}</button>}
        </div>
      )}
      {selectedMember&&items.length>0&&Object.entries(groupedItems).map(([category, categoryItems])=>(
        <section className="panel sku-assessment-section" key={category}>
          <div className="checklist-group-header"><strong>{category}</strong><span>{categoryItems.length} persyaratan</span></div>
          <div className="sku-assessment-list">
            {categoryItems.map(item=>{
              const status=memberProgress[item.id]?.status||'Belum dinilai';
              return (
                <div className="sku-assessment-row" key={item.id}>
                  <span className="preview-group-badge">{item.number}</span>
                  <p>{item.text}{item.demo&&<small className="sku-demo-badge">Data demo</small>}</p>
                  <select
                    className="filter-select"
                    aria-label={`Status ${title} nomor ${item.number} untuk ${selectedMember.name}`}
                    value={status}
                    disabled={role!=='Admin'}
                    onChange={event=>updateStatus(item,event.target.value)}
                  >
                    {SKU_PROGRESS_STATUSES.map(value=><option key={value} value={value}>{value}</option>)}
                  </select>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
