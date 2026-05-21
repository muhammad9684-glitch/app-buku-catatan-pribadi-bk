import { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Users, 
  AlertCircle, 
  CalendarCheck, 
  CheckCircle, 
  Plus, 
  Sparkles,
  ArrowRight,
  TrendingUp,
  Brain,
  GraduationCap,
  Calendar,
  Clock
} from 'lucide-react';
import { Student, CounselingSession } from '../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine } from 'recharts';

interface DashboardProps {
  students: Student[];
  sessions: CounselingSession[];
  onNavigateToTab: (tab: string) => void;
  onQuickActionAddStudent: () => void;
  onQuickActionAddSession: () => void;
}

export function Dashboard({ 
  students, 
  sessions, 
  onNavigateToTab, 
  onQuickActionAddStudent, 
  onQuickActionAddSession 
}: DashboardProps) {
  
  // 1. Calculate dynamic statistics
  const totalStudentsCount = students.length;
  const activeStudentsCount = students.filter(s => s.status === 'Aktif').length;
  
  const pendingSessions = sessions.filter(s => s.status === 'Direncana');
  const runningSessions = sessions.filter(s => s.status === 'Sedang Berjalan');
  const finishedSessionsCount = sessions.filter(s => s.status === 'Selesai').length;
  
  // Today's schedule date format matching 'YYYY-MM-DD'
  const todayStr = new Date().toISOString().split('T')[0];
  const todaysSessions = sessions.filter(s => s.date === todayStr || s.status !== 'Selesai');

  // Calculate stats by Month for Recharts
  // Let's gather the timeline of cases
  const caseTrends = [
    { name: 'Jan', 'Bimbingan Belajar': 4, 'Bimbingan Pribadi': 5, 'Masalah Perilaku': 1 },
    { name: 'Feb', 'Bimbingan Belajar': 7, 'Bimbingan Pribadi': 6, 'Masalah Perilaku': 3 },
    { name: 'Mar', 'Bimbingan Belajar': 6, 'Bimbingan Pribadi': 8, 'Masalah Perilaku': 4 },
    { name: 'Apr', 'Bimbingan Belajar': 9, 'Bimbingan Pribadi': 10, 'Masalah Perilaku': 5 },
    { name: 'Mei', 'Bimbingan Belajar': 12, 'Bimbingan Pribadi': 14, 'Masalah Perilaku': 6 }
  ];

  // Distribution of session types for visual balance
  const typeCounts = sessions.reduce((acc, curr) => {
    acc[curr.type] = (acc[curr.type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-8 page-fade-in text-slate-800">
      {/* Header section with profile & greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-display tracking-tight text-slate-900">Dashboard Utama</h1>
          <p className="text-slate-500 mt-1">Sistem Elektronik Bimbingan & Konseling Sekolah • Guru BK 👋</p>
        </div>
        
        {/* Quick action buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button 
            id="dash-add-student-btn"
            onClick={onQuickActionAddStudent}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-lg shadow-indigo-600/10 transition-all font-medium text-sm text-[13px] inline-flex items-center cursor-pointer"
          >
            <Plus size={16} />
            Daftarkan Siswa
          </button>
          <button 
            id="dash-add-session-btn"
            onClick={onQuickActionAddSession}
            className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 text-slate-750 border border-slate-250 rounded-xl shadow-sm transition-all font-medium text-sm text-[13px] inline-flex items-center cursor-pointer"
          >
            <Plus size={16} />
            Jadwalkan Konseling
          </button>
        </div>
      </div>

      {/* Summary grid stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { 
            label: 'Total Siswa Aktif', 
            val: activeStudentsCount, 
            subtitle: `${totalStudentsCount} terdaftar`,
            icon: Users, 
            color: 'text-indigo-600 bg-indigo-50 border-indigo-100',
            bg: 'bg-white'
          },
          { 
            label: 'Kasus Berjalan', 
            val: runningSessions.length, 
            subtitle: 'Sesi sedang berlangsung',
            icon: AlertCircle, 
            color: 'text-rose-500 bg-rose-50 border-rose-100',
            bg: 'bg-white'
          },
          { 
            label: 'Antrean Jadwal', 
            val: pendingSessions.length, 
            subtitle: 'Sesi perlu ditangani',
            icon: CalendarCheck, 
            color: 'text-amber-500 bg-amber-50 border-amber-100',
            bg: 'bg-white'
          },
          { 
            label: 'Sesi BK Selesai', 
            val: finishedSessionsCount, 
            subtitle: 'Telah teratasi',
            icon: CheckCircle, 
            color: 'text-emerald-500 bg-emerald-50 border-emerald-100',
            bg: 'bg-white'
          },
        ].map((s, i) => (
          <motion.div 
            key={i} 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className={`${s.bg} p-6 rounded-[2rem] border-none shadow-sm flex flex-col gap-2 hover:shadow-md transition-all duration-300 relative overflow-hidden group`}
          >
            <div className="flex justify-between items-center">
              <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider">{s.label}</span>
              <div className={`p-2 rounded-xl ${s.color.split(' border-')[0]}`}>
                <s.icon size={20} />
              </div>
            </div>
            <div className="text-3xl font-bold text-slate-900 leading-none mt-1">{s.val}</div>
            <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
              <span className="inline-block w-1 h-3 rounded-full bg-slate-300"></span>
              {s.subtitle}
            </p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Case Trends (Recharts) */}
        <div className="lg:col-span-2 bg-white rounded-[2.5rem] p-8 shadow-sm flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900 tracking-tight">Tren Topik Bimbingan BK</h3>
              <p className="text-xs text-slate-500">Statistik perkembangan jenis konsultasi per bulan</p>
            </div>
            
            {/* Legend Indicators */}
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5 font-medium text-slate-650">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                <span>Belajar</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium text-slate-650">
                <span className="w-2.5 h-2.5 rounded-full bg-teal-500"></span>
                <span>Pribadi</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium text-slate-650">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                <span>Hambatan</span>
              </div>
            </div>
          </div>

          <div className="h-[280px] w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={caseTrends} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 11, fontWeight: 500}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 11}} />
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: '16px', 
                    border: '1px solid #f1f5f9', 
                    boxShadow: '0 8px 30px rgba(0,0,0,0.06)',
                    background: '#ffffff',
                    fontSize: '12px'
                  }} 
                />
                <Line type="monotone" name="Bimbingan Belajar" dataKey="Bimbingan Belajar" stroke="#6366f1" strokeWidth={3} dot={{r: 4}} activeDot={{ r: 6 }} />
                <Line type="monotone" name="Bimbingan Pribadi" dataKey="Bimbingan Pribadi" stroke="#14b8a6" strokeWidth={3} dot={{r: 4}} activeDot={{ r: 6 }} />
                <Line type="monotone" name="Masalah Perilaku" dataKey="Masalah Perilaku" stroke="#f43f5e" strokeWidth={3} dot={{r: 4}} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Dynamic Category Profile */}
        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm flex flex-col">
          <h3 className="text-lg font-bold text-slate-900 tracking-tight mb-4">Statistik Bimbingan</h3>
          
          <div className="space-y-4 flex-1 flex flex-col justify-center">
            {[
              { label: 'Pribadi (Karakter & Emosi)', count: typeCounts['Pribadi'] || 0, percent: 45, color: 'bg-indigo-500 text-indigo-500' },
              { label: 'Belajar (Kesulitan Akademis)', count: typeCounts['Belajar'] || 0, percent: 30, color: 'bg-teal-500 text-teal-500' },
              { label: 'Karir (Penentuan Minat)', count: typeCounts['Karir'] || 0, percent: 15, color: 'bg-amber-500 text-amber-500' },
              { label: 'Sosial (Relasi Pertemanan)', count: typeCounts['Sosial'] || 0, percent: 10, color: 'bg-rose-500 text-rose-500' },
            ].map((item, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-slate-700">{item.label}</span>
                  <span className="font-mono text-slate-500">{item.count} Kasus</span>
                </div>
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${item.color.split(' ')[0]}`} style={{ width: `${Math.max(12, Math.min(100, (item.count / (sessions.length || 1)) * 100))}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Two core dynamic lists */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Next Schedule Appointments Grid */}
        <div className="lg:col-span-2 bg-white rounded-[2.5rem] p-8 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900 tracking-tight">Antrean Jadwal Konseling</h3>
              <p className="text-xs text-slate-500">Kasus aktif yang membutuhkan penanganan bimbingan</p>
            </div>
            <button 
              onClick={() => onNavigateToTab('counseling')} 
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 group cursor-pointer"
            >
              Semua Jadwal
              <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

          <div className="space-y-3.5 max-h-[380px] overflow-y-auto pr-1">
            {todaysSessions.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-slate-200 rounded-3xl bg-slate-50/50">
                <CalendarCheck className="mx-auto text-slate-350 mb-3" size={32} />
                <p className="text-sm font-semibold text-slate-700">Tidak Ada Kasus Tertunda</p>
                <p className="text-xs text-slate-450 mt-1">Semua agenda bimbingan konseling telah terselesaikan hari ini.</p>
              </div>
            ) : (
              todaysSessions.map((session, index) => (
                <div 
                  key={session.id} 
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl hover:bg-slate-50 border border-slate-150 transition-all duration-200"
                >
                  <div className="flex gap-3.5">
                    {/* Visual date block */}
                    <div className="h-12 w-12 rounded-xl bg-indigo-50 border border-indigo-100 flex flex-col items-center justify-center text-center shrink-0">
                      <span className="text-[9px] font-bold text-indigo-500 uppercase font-mono">BK</span>
                      <span className="text-base font-bold text-slate-750 block leading-tight">{session.date.split('-')[2]}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-800 text-sm truncate">{session.studentName}</h4>
                        <span className="text-xs text-slate-400 font-mono">({session.className})</span>
                      </div>
                      <p className="text-[11px] text-slate-500 font-mono mt-0.5 font-semibold uppercase tracking-wider flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-teal-400"></span>
                        Bimbingan {session.type}
                      </p>
                      <p className="text-xs text-slate-600 truncate max-w-md mt-1 leading-snug">
                        {session.problems}
                      </p>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-end gap-2 shrink-0">
                    <span className={`px-2.5 py-1 text-[10px] font-bold rounded-lg font-mono uppercase ${
                      session.status === 'Selesai' 
                        ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                        : session.status === 'Sedang Berjalan'
                        ? 'bg-rose-50 text-rose-500 border border-rose-100'
                        : 'bg-amber-50 text-amber-500 border border-amber-100'
                    }`}>
                      {session.status}
                    </span>
                    <span className="text-[11px] text-slate-400 flex items-center gap-1 font-mono">
                      <Clock size={11} /> 
                      {session.date}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Guidance Tips (BK Quick Info Card) */}
        <div className="bg-gradient-to-br from-indigo-950 to-slate-900 shadow-xl rounded-[2.5rem] p-8 text-white flex flex-col justify-between">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-800/65 rounded-full border border-indigo-700/50">
              <Brain size={13} className="text-indigo-300" />
              <span className="text-[10px] font-bold font-mono tracking-wider text-indigo-200">KOTAK TIP CONSELOR</span>
            </div>
            
            <h3 className="text-xl font-bold font-display tracking-tight leading-snug">
              Prinsip Kerahasiaan BK Sekolah
            </h3>
            
            <p className="text-xs text-indigo-100/80 leading-relaxed">
              Utamakan kepercayaan konseli dalam memberikan laporan. Data konsultasi siswa dilindungi, tidak boleh dipublikasikan atau diunggah sembarangan di luar sistem elektronik E-BK ini. 
            </p>

            <div className="space-y-2.5 pt-2">
              <div className="flex gap-2 text-xs">
                <span className="text-indigo-400 font-mono">A.</span>
                <span>Asas kerahasiaan & keterbukaan siswa.</span>
              </div>
              <div className="flex gap-2 text-xs">
                <span className="text-indigo-400 font-mono">B.</span>
                <span>Berfokus pada pemecahan masalah emosional remaja.</span>
              </div>
              <div className="flex gap-2 text-xs">
                <span className="text-indigo-400 font-mono">C.</span>
                <span>Kolaborasi positif dengan wali kelas & wali murid.</span>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-indigo-800/50 mt-6 flex items-center justify-between text-xs text-indigo-200">
            <span className="font-mono">Tahun Ajaran 2026/2027</span>
            <span className="font-bold flex items-center gap-1 text-white">
              Smp Merdeka <GraduationCap size={14} />
            </span>
          </div>
        </div>

      </div>
    </div>
  );
}
