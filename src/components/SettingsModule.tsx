import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Settings, 
  User, 
  School, 
  Download, 
  RotateCcw, 
  Save, 
  Check, 
  ShieldAlert, 
  Layers,
  Sparkles,
  FileSpreadsheet
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { Student, CounselingSession } from '../types';
import { resetSystemDataToOriginal } from '../services/data.service';

interface SettingsModuleProps {
  students: Student[];
  sessions: CounselingSession[];
}

export function SettingsModule({ students, sessions }: SettingsModuleProps) {
  const { user, setUser } = useAuthStore();
  
  // Profile Parameters
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [role, setRole] = useState(user?.role || 'GURU_BK');
  const [photoURL, setPhotoURL] = useState(user?.photoURL || '');
  
  // School parameters
  const [schoolName, setSchoolName] = useState('SMP Merdeka');
  const [academicYear, setAcademicYear] = useState('2026/2027');

  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email) return;

    setUser({
      uid: user?.uid || 'bk_1',
      name,
      email,
      role,
      photoURL: photoURL || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200'
    });

    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  // CSV Exporter for Students
  const handleExportStudentsCSV = () => {
    if (students.length === 0) return alert('Tidak ada data siswa untuk diekspor!');
    
    const headers = ['nisn', 'fullName', 'gender', 'className', 'address', 'phone', 'parentName', 'status', 'createdAt'];
    const csvContent = [
      headers.join(','),
      ...students.map(s => [
        `"${s.nisn}"`,
        `"${s.fullName}"`,
        `"${s.gender}"`,
        `"${s.className}"`,
        `"${s.address.replace(/"/g, '""')}"`,
        `"${s.phone}"`,
        `"${s.parentName}"`,
        `"${s.status}"`,
        `"${s.createdAt}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `E-BK_Data_Siswa_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // CSV Exporter for Counseling Log
  const handleExportSessionsCSV = () => {
    if (sessions.length === 0) return alert('Tidak ada data bimbingan untuk diekspor!');

    const headers = ['id', 'studentName', 'className', 'date', 'type', 'problems', 'solutions', 'status', 'counselorName', 'createdAt'];
    const csvContent = [
      headers.join(','),
      ...sessions.map(s => [
        `"${s.id}"`,
        `"${s.studentName}"`,
        `"${s.className}"`,
        `"${s.date}"`,
        `"${s.type}"`,
        `"${s.problems.replace(/"/g, '""').replace(/\n/g, ' ')}"`,
        `"${s.solutions.replace(/"/g, '""').replace(/\n/g, ' ')}"`,
        `"${s.status}"`,
        `"${s.counselorName}"`,
        `"${s.createdAt}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `E-BK_Riwayat_Bimbingan_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8 page-fade-in text-slate-800">
      {/* Page Title */}
      <div>
        <h1 className="text-3xl font-bold font-display tracking-tight text-slate-900">Pengaturan & Backups</h1>
        <p className="text-slate-500 mt-1">Konfigurasi profil guru BK, identitas sekolah, dan backup spreadsheet</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Profile Card & Info Parameter Form */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200/50 shadow-sm rounded-3xl p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-5 tracking-tight flex items-center gap-2">
              <User size={18} className="text-indigo-600" />
              Profil Guru Konselor (Identitas Diri)
            </h3>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="flex flex-col sm:flex-row items-center gap-4 pb-4 border-b border-slate-100">
                <img 
                  src={photoURL || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200'} 
                  alt="Avatar" 
                  className="w-16 h-16 rounded-2xl object-cover border border-slate-150 shadow-sm"
                  referrerPolicy="no-referrer"
                />
                <div className="space-y-1 w-full sm:w-auto">
                  <label className="text-[11px] font-bold text-slate-400 font-mono tracking-wider uppercase block">Link Foto Profil/Avatar</label>
                  <input 
                    type="url" 
                    placeholder="Masukkan URL Gambar..."
                    value={photoURL}
                    onChange={(e) => setPhotoURL(e.target.value)}
                    className="w-full sm:w-[320px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-750">Nama Lengkap & Gelar</label>
                  <input 
                    type="text" 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-755">Surat Elektronik (Email)</label>
                  <input 
                    type="email" 
                    value={email}
                    disabled
                    className="w-full px-4 py-2.5 bg-slate-200 text-slate-500 border border-slate-200 rounded-xl text-xs"
                    title="Email disesuaikan dengan akun Google login"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-750 font-sans">Peran / Hak Akses Akun</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as any)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                >
                  <option value="GURU_BK">Guru BK (Bimbingan Konseling)</option>
                  <option value="ADMIN">Wakasek / Kepala Sekolah (Administrator)</option>
                </select>
              </div>

              {saveSuccess && (
                <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-2xl text-xs font-semibold">
                  <Check size={16} />
                  Profil konselor berhasil disimpan!
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  id="btn-save-profile"
                  type="submit"
                  className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-lg shadow-indigo-600/10 font-bold text-xs cursor-pointer"
                >
                  <Save size={14} />
                  Simpan Profil BK
                </button>
              </div>
            </form>
          </div>

          {/* School Identity config */}
          <div className="bg-white border border-slate-200/50 shadow-sm rounded-3xl p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-5 tracking-tight flex items-center gap-2">
              <School size={18} className="text-indigo-600" />
              Konfigurasi Sekolah
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-755">Nama Instansi Sekolah</label>
                <input 
                  type="text" 
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-220 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-755">Tahun Ajaran Aktif</label>
                <select
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                >
                  <option value="2025/2026">2025/2026</option>
                  <option value="2026/2027">2026/2027 (Berjalan)</option>
                  <option value="2027/2028">2027/2028</option>
                </select>
              </div>
            </div>
          </div>

        </div>

        {/* Enterprise Backup panel & recovery */}
        <div className="space-y-6">
          {/* Export Panel */}
          <div className="bg-white border border-slate-200/50 shadow-sm rounded-3xl p-6 flex flex-col justify-between">
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2 mb-2">
                <Download size={18} className="text-indigo-600" />
                Backup Data Sekolah
              </h3>
              
              <p className="text-xs text-slate-500 leading-relaxed">
                Unduh salinan cadangan instan seluruh berkas bimbingan dan registrasi siswa dalam format tabulasi CSV yang kompatibel penuh dengan Google Sheets atau Microsoft Excel.
              </p>

              <div className="space-y-2.5 pt-2">
                <button
                  id="btn-export-students"
                  onClick={handleExportStudentsCSV}
                  className="w-full flex items-center justify-between p-3 border border-slate-200 hover:bg-slate-50 text-slate-700 hover:text-slate-900 rounded-2xl text-xs font-semibold cursor-pointer transition-all"
                >
                  <span className="flex items-center gap-2">
                    <FileSpreadsheet className="text-indigo-600 shrink-0" size={16} />
                    Ekspor Data Siswa
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 font-bold uppercase">{students.length} baris</span>
                </button>

                <button
                  id="btn-export-sessions"
                  onClick={handleExportSessionsCSV}
                  className="w-full flex items-center justify-between p-3 border border-slate-200 hover:bg-slate-50 text-slate-700 hover:text-slate-900 rounded-2xl text-xs font-semibold cursor-pointer transition-all"
                >
                  <span className="flex items-center gap-2">
                    <FileSpreadsheet className="text-emerald-500 shrink-0" size={16} />
                    Ekspor Log Konseling
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 font-bold uppercase">{sessions.length} baris</span>
                </button>
              </div>
            </div>
          </div>

          {/* System Recovery, Seed Initializing */}
          <div className="bg-white border border-slate-200/50 shadow-sm rounded-3xl p-6 flex flex-col justify-between">
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2 text-rose-500 mb-2">
                <ShieldAlert size={18} />
                Pusat Pemulihan E-BK
              </h3>

              <p className="text-xs text-slate-500 leading-relaxed">
                Gunakan menu pemulihan jika Anda ingin membersihkan seluruh cache input di peramban, memuat ulang sample berkas resmi, atau mereset sistem dari awal secara instan.
              </p>

              <button
                id="btn-reset-cache-original"
                onClick={() => {
                  if (confirm('Apakah Anda yakin ingin mematikan database lokal dan memuat ulang sample data semula? Semua perubahan lokal akan terhapus.')) {
                    resetSystemDataToOriginal();
                  }
                }}
                className="w-full flex items-center gap-2 justify-center p-3.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-2xl text-xs font-bold cursor-pointer transition-colors"
              >
                <RotateCcw size={15} />
                Muat Ulang & Reset Sample Data
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
