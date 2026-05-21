import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  CheckCircle, 
  X, 
  FileText, 
  Clock, 
  AlertCircle, 
  BookOpen, 
  Users,
  Compass,
  ArrowRight,
  ClipboardList
} from 'lucide-react';
import { Student, CounselingSession } from '../types';
import { useAuthStore } from '../store/useAuthStore';

interface CounselingModuleProps {
  students: Student[];
  sessions: CounselingSession[];
  onAddSession: (session: Omit<CounselingSession, 'id' | 'createdAt'>) => Promise<any>;
  onUpdateSession: (id: string, session: Partial<Omit<CounselingSession, 'id' | 'createdAt'>>) => Promise<any>;
  onDeleteSession: (id: string) => Promise<any>;
  triggerAddFormOnLoad?: boolean;
}

export function CounselingModule({ 
  students, 
  sessions, 
  onAddSession, 
  onUpdateSession, 
  onDeleteSession,
  triggerAddFormOnLoad = false
}: CounselingModuleProps) {

  const { user } = useAuthStore();
  
  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'Semua' | 'Pribadi' | 'Sosial' | 'Belajar' | 'Karir'>('Semua');
  const [statusFilter, setStatusFilter] = useState<'Semua' | 'Direncana' | 'Sedang Berjalan' | 'Selesai'>('Semua');

  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(triggerAddFormOnLoad);
  const [selectedSessionForResolve, setSelectedSessionForResolve] = useState<CounselingSession | null>(null);

  // Form Fields State (Add)
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [sessionType, setSessionType] = useState<'Pribadi' | 'Sosial' | 'Belajar' | 'Karir'>('Pribadi');
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().split('T')[0]);
  const [problems, setProblems] = useState('');
  const [solutions, setSolutions] = useState('');
  const [sessionStatus, setSessionStatus] = useState<'Direncana' | 'Sedang Berjalan' | 'Selesai'>('Direncana');

  const [resolveSolutions, setResolveSolutions] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Active students only for logging
  const activeStudents = students.filter(s => s.status === 'Aktif');

  // Filter sessions
  const filteredSessions = sessions.filter(session => {
    const matchesSearch = 
      session.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      session.problems.toLowerCase().includes(searchTerm.toLowerCase()) ||
      session.className.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = typeFilter === 'Semua' || session.type === typeFilter;
    const matchesStatus = statusFilter === 'Semua' || session.status === statusFilter;
    
    return matchesSearch && matchesType && matchesStatus;
  });

  // Open modal handler
  const openAddModal = () => {
    setSelectedStudentId(activeStudents[0]?.id || '');
    setSessionType('Pribadi');
    setSessionDate(new Date().toISOString().split('T')[0]);
    setProblems('');
    setSolutions('');
    setSessionStatus('Direncana');
    setFormError('');
    setIsAddOpen(true);
  };

  // Submit Handler Create
  const handleSubmitAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId || !problems) {
      setFormError('Mohon pilih siswa yang bersangkutan dan jabarkan detail masalah/agenda BK.');
      return;
    }

    const studentRecord = students.find(s => s.id === selectedStudentId);
    if (!studentRecord) {
      setFormError('Siswa tidak ditemukan dalam database.');
      return;
    }

    try {
      setIsSubmitting(true);
      await onAddSession({
        studentId: studentRecord.id,
        studentName: studentRecord.fullName,
        className: studentRecord.className,
        date: sessionDate,
        type: sessionType,
        problems,
        solutions: solutions || 'Sedang dirumuskan konselor',
        status: sessionStatus,
        counselorId: user?.uid || 'bk_admin',
        counselorName: user?.name || 'Konselor Berwenang'
      });
      setIsAddOpen(false);
    } catch (err: any) {
      setFormError(err.message || 'Gagal menambahkan berkas bimbingan BK.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Handler Resolve (Mark as Selesai with solutions entry)
  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSessionForResolve) return;
    if (!resolveSolutions.trim()) {
      setFormError('Sebutkan solusi bimbingan atau anjuran untuk menandakan perkara selesai.');
      return;
    }

    try {
      setIsSubmitting(true);
      await onUpdateSession(selectedSessionForResolve.id, {
        status: 'Selesai',
        solutions: resolveSolutions
      });
      setSelectedSessionForResolve(null);
      setResolveSolutions('');
    } catch (err: any) {
      setFormError(err.message || 'Gagal menetapkan status penyelesaian.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 page-fade-in text-slate-800">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-display tracking-tight text-slate-900 font-display">Log Bimbingan Konseling</h1>
          <p className="text-slate-500 mt-1">Registrasi bimbingan emosional, akademis, pergaulan, dan minat bakat</p>
        </div>
        
        <button 
          id="btn-create-session-main"
          onClick={openAddModal}
          disabled={activeStudents.length === 0}
          className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-lg shadow-indigo-600/10 transition-all font-semibold text-sm cursor-pointer disabled:opacity-50"
        >
          <Plus size={18} />
          Catat Bimbingan Baru
        </button>
      </div>

      {activeStudents.length === 0 && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-700">
          <p className="font-semibold">Perhatian: Database Siswa Kosong</p>
          <p className="mt-0.5">Anda harus mendaftarkan setidaknya satu orang siswa bermartabat di tab <strong>Data Siswa</strong> sebelum memulai pencatatan log konseling BK.</p>
        </div>
      )}

      {/* Grid Filter Options */}
      <div className="bg-white border border-slate-200/50 shadow-sm rounded-3xl p-5 flex flex-col md:flex-row gap-4 items-center justify-between">
        
        {/* Search Input */}
        <div className="relative w-full md:max-w-md">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Cari nama siswa, topik bimbingan..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-250 rounded-2xl text-xs placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition-all text-slate-800 font-medium"
          />
        </div>

        {/* Combination filters */}
        <div className="flex flex-wrap items-center gap-3.5 w-full md:w-auto">
          {/* Selective Category Filter */}
          <div className="space-y-1">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="px-4 py-2 bg-slate-50 border border-slate-250 rounded-xl text-xs focus:outline-none focus:border-indigo-500 w-full sm:w-auto font-semibold text-slate-700"
            >
              <option value="Semua">Semua Topik</option>
              <option value="Pribadi">Topik Pribadi</option>
              <option value="Sosial">Topik Sosial</option>
              <option value="Belajar">Pembelajaran</option>
              <option value="Karir">Karir / Minat</option>
            </select>
          </div>

          {/* Selective Status Filter */}
          <div className="space-y-1">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-4 py-2 bg-slate-50 border border-slate-250 rounded-xl text-xs focus:outline-none focus:border-indigo-500 w-full sm:w-auto font-semibold text-slate-700"
            >
              <option value="Semua">Semua Status</option>
              <option value="Direncana">Direncana</option>
              <option value="Sedang Berjalan">Sedang Berjalan</option>
              <option value="Selesai">Tuntas Selesai</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main logs items mapping inside high fidelity card layouts (Bento Case files) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredSessions.length === 0 ? (
          <div className="col-span-full text-center py-24 bg-white border border-slate-200/50 shadow-sm rounded-3xl">
            <ClipboardList className="mx-auto text-slate-300 mb-3" size={40} />
            <p className="text-sm font-bold text-slate-750">Arsip Bimbingan Tidak Ditemukan</p>
            <p className="text-xs text-slate-400 mt-1">Belum ada agenda log tersimpan yang cocok dengan rentang filter.</p>
          </div>
        ) : (
          filteredSessions.map((session) => (
            <motion.div
              layoutId={session.id}
              key={session.id}
              className="bg-white border border-slate-200/50 rounded-3xl shadow-sm p-6 space-y-4 hover:shadow-md transition-shadow relative overflow-hidden group"
            >
              {/* Type tag line banner */}
              <div className="flex items-center justify-between">
                <span className={`px-2.5 py-1 text-[10px] font-bold rounded-lg font-mono tracking-wider uppercase ${
                  session.type === 'Pribadi' ? 'bg-indigo-50 text-indigo-600' :
                  session.type === 'Belajar' ? 'bg-teal-50 text-teal-600' :
                  session.type === 'Karir' ? 'bg-amber-50 text-amber-600' :
                  'bg-rose-50 text-rose-600'
                }`}>
                  Bimbingan {session.type}
                </span>

                <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md font-mono ${
                  session.status === 'Selesai' ? 'bg-emerald-50 text-emerald-600' :
                  session.status === 'Sedang Berjalan' ? 'bg-rose-50 text-rose-500' :
                  'bg-amber-50 text-amber-500'
                }`}>
                  {session.status}
                </span>
              </div>

              {/* Patient Identity Header */}
              <div>
                <h3 className="font-bold text-slate-900 text-base">{session.studentName}</h3>
                <p className="text-xs text-slate-450 mt-0.5 font-mono">Kelas {session.className} • Tanggal Konseling: {session.date}</p>
              </div>

              {/* Issue details panel */}
              <div className="p-3.5 bg-slate-50 border border-slate-150 rounded-2xl relative text-xs text-slate-700 leading-relaxed">
                <p className="font-bold text-slate-800 text-[11px] font-mono tracking-wide uppercase mb-1 flex items-center gap-1">
                  <AlertCircle size={12} className="text-slate-400" />
                  Masalah / Hambatan Siswa:
                </p>
                <p className="whitespace-pre-line">{session.problems}</p>
              </div>

              {/* Solution details block */}
              <div className="p-3.5 bg-indigo-50/50 border border-indigo-100/50 rounded-2xl text-xs text-slate-700 leading-relaxed">
                <p className="font-bold text-indigo-700 text-[11px] font-mono tracking-wide uppercase mb-1 flex items-center gap-1">
                  <BookOpen size={12} className="text-indigo-400" />
                  Solusi / Tindak Lanjut Konselor:
                </p>
                <p className="whitespace-pre-line italic text-slate-650">{session.solutions}</p>
              </div>

              {/* Footer buttons row */}
              <div className="flex items-center justify-between pt-4.5 border-t border-slate-100 mt-2">
                <span className="text-[10px] text-slate-400 font-mono tracking-tight font-semibold block">
                  KONSELOR: {session.counselorName}
                </span>

                <div className="flex items-center gap-1.5 text-xs">
                  {session.status !== 'Selesai' && (
                    <button
                      id={`btn-complete-${session.id}`}
                      onClick={() => {
                        setSelectedSessionForResolve(session);
                        setResolveSolutions(session.solutions === 'Sedang dirumuskan konselor' ? '' : session.solutions);
                        setFormError('');
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-lg shadow-emerald-600/10 transition-all font-semibold cursor-pointer"
                    >
                      <CheckCircle size={13} />
                      Selesaikan
                    </button>
                  )}
                  {session.status === 'Direncana' && (
                    <button
                      onClick={() => onUpdateSession(session.id, { status: 'Sedang Berjalan' })}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition font-semibold cursor-pointer"
                    >
                      Mulai Sesi
                    </button>
                  )}
                  <button
                    onClick={() => {
                      if (confirm('Apakah Anda yakin ingin menghapus data bimbingan konseling ini?')) {
                        onDeleteSession(session.id);
                      }
                    }}
                    className="p-2 text-slate-400 hover:text-rose-500 rounded-xl hover:bg-rose-50 transition cursor-pointer"
                    title="Hapus Log"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* DIALOG 1: SCHEDULE / CREATE NEW SESSION */}
      <AnimatePresence>
        {isAddOpen && (
          <div className="fixed inset-0 bg-slate-900/65 flex items-center justify-center p-4 z-50 overflow-y-auto w-full backdrop-blur-xs">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl relative border border-slate-100 focus:outline-none"
            >
              {/* Header */}
              <div className="flex justify-between items-center pb-4 border-b border-slate-150 mb-4.5">
                <div className="flex items-center gap-3">
                  <div className="bg-indigo-50 p-2.5 rounded-2xl text-indigo-600">
                    <Calendar size={22} />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-slate-900 font-display">Log Sesi Bimbingan Baru</h3>
                    <p className="text-xs text-slate-450">Jadwalkan atau langsung catat kejadian siswa</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsAddOpen(false)}
                  className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-700 transition"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Form Body */}
              <form onSubmit={handleSubmitAdd} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-750">Pilih Siswa Terkait</label>
                  <select
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800"
                  >
                    <option value="" disabled>-- Pilih Siswa Aktif --</option>
                    {activeStudents.map(student => (
                      <option key={student.id} value={student.id}>
                        {student.fullName} ({student.className})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-750">Topik Bimbingan BK</label>
                    <select
                      value={sessionType}
                      onChange={(e) => setSessionType(e.target.value as any)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800"
                    >
                      <option value="Pribadi">Bimbingan Pribadi</option>
                      <option value="Sosial">Bimbingan Sosial</option>
                      <option value="Belajar">Bimbingan Belajar</option>
                      <option value="Karir">Bimbingan Karir</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-750">Tanggal Sesi</label>
                    <input 
                      type="date"
                      value={sessionDate}
                      onChange={(e) => setSessionDate(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800 font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-750">Status Awal</label>
                  <select
                    value={sessionStatus}
                    onChange={(e) => setSessionStatus(e.target.value as any)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800"
                  >
                    <option value="Direncana">Direncana (Antrean Jadwal)</option>
                    <option value="Sedang Berjalan">Sedang Berjalan (Pertemuan Aktif)</option>
                    <option value="Selesai">Tuntas Selesai (Langsung Selesai)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-750">Sebab Permasalahan / Kronologi Kasus</label>
                  <textarea 
                    rows={4}
                    value={problems}
                    onChange={(e) => setProblems(e.target.value)}
                    placeholder="Contoh: Siswa melapor cemas tidak percaya diri berbicara didepan banyak orang karena takut salah, atau sering membolos mata pelajaran jam terakhir..."
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800 resize-none"
                  />
                </div>

                {sessionStatus === 'Selesai' && (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-750">Solusi / Rekomendasi Terapi</label>
                    <textarea 
                      rows={2}
                      value={solutions}
                      onChange={(e) => setSolutions(e.target.value)}
                      placeholder="Anjuran pemecahan berupa nasehat, pemberian bimbingan relaksasi atau pemanggilan wali murid jika diperlukan..."
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800 resize-none"
                    />
                  </div>
                )}

                {formError && (
                  <p className="text-xs text-rose-500 font-semibold bg-rose-50 p-2.5 rounded-xl border border-rose-100 flex items-center gap-1.5">{formError}</p>
                )}

                <div className="flex gap-2.5 pt-4 border-t border-slate-100 text-xs">
                  <button 
                    type="button"
                    onClick={() => setIsAddOpen(false)}
                    className="flex-1 py-3 border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold rounded-xl text-center cursor-pointer"
                  >
                    Batal
                  </button>
                  <button 
                    id="submit-create-session"
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-center cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? 'Mencatat...' : 'Selesai & Daftarkan'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DIALOG 2: CLOSING / CONCLUDING COUNSELING SESSION */}
      <AnimatePresence>
        {selectedSessionForResolve && (
          <div className="fixed inset-0 bg-slate-900/65 flex items-center justify-center p-4 z-50 overflow-y-auto w-full backdrop-blur-xs">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl relative border border-slate-100"
            >
              {/* Header */}
              <div className="flex justify-between items-center pb-4 border-b border-slate-150 mb-4.5">
                <div className="flex items-center gap-3">
                  <div className="bg-emerald-50 p-2.5 rounded-2xl text-emerald-600">
                    <CheckCircle size={22} />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-slate-900 font-display">Tindak Lanjut & Selesaikan Masalah</h3>
                    <p className="text-xs text-slate-450">Tulis rekomendasi solusi akhir bimbingan BK</p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedSessionForResolve(null)}
                  className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-700 transition"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Form body */}
              <form onSubmit={handleResolveSubmit} className="space-y-4">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-150 text-xs">
                  <p className="font-semibold text-slate-700">Nama Siswa: {selectedSessionForResolve.studentName}</p>
                  <p className="text-slate-500 mt-1"><strong>Masalah:</strong> {selectedSessionForResolve.problems}</p>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-750">Langkah Pemecahan Masalah / Form Terapi (Rekomendasi Akhir)</label>
                  <textarea 
                    rows={4}
                    value={resolveSolutions}
                    onChange={(e) => setResolveSolutions(e.target.value)}
                    placeholder="Jabarkan solusi yang disepakati untuk siswa terkait (Contoh: Menghubungi guru wali kelas untuk memindahkan posisi bangku kedepan, bersepakat untuk menghentikan membolos mata pelajaran dengan sanksi skorsing ringan jika diulangi...)"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-205 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800 resize-none"
                  />
                </div>

                {formError && (
                  <p className="text-xs text-rose-500 font-semibold bg-rose-50 p-2.5 rounded-xl border border-rose-100 flex items-center gap-1.5">{formError}</p>
                )}

                <div className="flex gap-2.5 pt-4 border-t border-slate-100 text-xs text-slate-700">
                  <button 
                    type="button"
                    onClick={() => setSelectedSessionForResolve(null)}
                    className="flex-1 py-3 border border-slate-200 hover:bg-slate-50 font-semibold rounded-xl text-center cursor-pointer"
                  >
                    Batal
                  </button>
                  <button 
                    id="submit-resolve-session"
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-center cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? 'Menyimpan...' : 'Tandai Selesai & Tuntas'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
