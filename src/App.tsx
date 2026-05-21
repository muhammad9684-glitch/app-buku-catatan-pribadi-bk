import { useState, useEffect } from 'react';
import { useAuthStore } from './store/useAuthStore';
import { isFirebaseMock } from './lib/firebase';
import { studentService, counselingService } from './services/data.service';
import { Student, CounselingSession } from './types';

// Importing Views & Panels
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { StudentModule } from './components/StudentModule';
import { CounselingModule } from './components/CounselingModule';
import { SettingsModule } from './components/SettingsModule';
import { Login } from './components/Login';

// Importing indicators
import { Calendar, Users, LayoutDashboard, Settings as SettingsIcon, GraduationCap, ArrowRight, UserCheck } from 'lucide-react';

export default function App() {
  const { user, loading } = useAuthStore();
  const [currentTab, setCurrentTab] = useState('dashboard');
  
  // Roster variables
  const [students, setStudents] = useState<Student[]>([]);
  const [sessions, setSessions] = useState<CounselingSession[]>([]);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Quick Action modal bypass triggers
  const [autoOpenStudentAdd, setAutoOpenStudentAdd] = useState(false);
  const [autoOpenSessionAdd, setAutoOpenSessionAdd] = useState(false);

  // Safe subscription log fetcher
  useEffect(() => {
    let active = true;

    async function loadAcademicRoster() {
      try {
        const studentList = await studentService.getAll();
        const sessionList = await counselingService.getAll();
        
        if (active) {
          // Sort by date/createdAt desc for better chronological bento lists
          setStudents(studentList.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
          setSessions(sessionList.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        }
      } catch (err) {
        console.error("Gagal memuat data E-BK ke state utama:", err);
      }
    }

    loadAcademicRoster();

    return () => {
      active = false;
    };
  }, [user, refreshTrigger]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white space-y-4">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-indigo-500"></div>
        <p className="text-xs font-mono text-slate-400">Menyiapkan E-BK Sekolah Enterprise...</p>
      </div>
    );
  }

  // Not logged in -> Render magnificent Login card
  if (!user) {
    return <Login />;
  }

  // Data change and reload triggers
  const handleAddStudent = async (data: Omit<Student, 'id' | 'createdAt'>) => {
    const freshObj = await studentService.create(data);
    setRefreshTrigger(p => p + 1);
    return freshObj;
  };

  const handleUpdateStudent = async (id: string, data: Partial<Omit<Student, 'id' | 'createdAt'>>) => {
    await studentService.update(id, data);
    setRefreshTrigger(p => p + 1);
  };

  const handleSoftDeleteStudent = async (id: string) => {
    await studentService.softDelete(id);
    setRefreshTrigger(p => p + 1);
  };

  const handleAddSession = async (data: Omit<CounselingSession, 'id' | 'createdAt'>) => {
    const freshSess = await counselingService.create(data);
    setRefreshTrigger(p => p + 1);
    return freshSess;
  };

  const handleUpdateSession = async (id: string, data: Partial<Omit<CounselingSession, 'id' | 'createdAt'>>) => {
    await counselingService.update(id, data);
    setRefreshTrigger(p => p + 1);
  };

  const handleDeleteSession = async (id: string) => {
    await counselingService.delete(id);
    setRefreshTrigger(p => p + 1);
  };

  // Quick jump modifiers from dashboard
  const handleQuickAddStudent = () => {
    setAutoOpenStudentAdd(true);
    setCurrentTab('students');
  };

  const handleQuickAddSession = () => {
    setAutoOpenSessionAdd(true);
    setCurrentTab('counseling');
  };

  const handleNavigateNormal = (tabId: string) => {
    setCurrentTab(tabId);
  };

  // Render correct active panel with props mapping
  const renderCurrentPanel = () => {
    switch (currentTab) {
      case 'dashboard':
        return (
          <Dashboard 
            students={students}
            sessions={sessions}
            onNavigateToTab={handleNavigateNormal}
            onQuickActionAddStudent={handleQuickAddStudent}
            onQuickActionAddSession={handleQuickAddSession}
          />
        );
      case 'students':
        return (
          <StudentModule 
            students={students}
            sessions={sessions}
            onAddStudent={handleAddStudent}
            onUpdateStudent={handleUpdateStudent}
            onSoftDeleteStudent={handleSoftDeleteStudent}
            triggerAddFormOnLoad={autoOpenStudentAdd}
          />
        );
      case 'counseling':
        return (
          <CounselingModule 
            students={students}
            sessions={sessions}
            onAddSession={handleAddSession}
            onUpdateSession={handleUpdateSession}
            onDeleteSession={handleDeleteSession}
            triggerAddFormOnLoad={autoOpenSessionAdd}
          />
        );
      case 'settings':
        return (
          <SettingsModule 
            students={students}
            sessions={sessions}
          />
        );
      default:
        return <div>Sub-modul tidak ditemukan.</div>;
    }
  };

  // Reset modifiers when tabs are explicitly changed
  const handleTabChangeWithReset = (tabId: string) => {
    setAutoOpenStudentAdd(false);
    setAutoOpenSessionAdd(false);
    setCurrentTab(tabId);
  };

  // Human friendly tab descriptor translations
  const getTabTitle = () => {
    switch (currentTab) {
      case 'dashboard': return 'Dashboard Analitik';
      case 'students': return 'Manajemen Roster Siswa';
      case 'counseling': return 'Agenda Bimbingan BK';
      case 'settings': return 'Konfigurasi Sistem';
      default: return 'Sistem Terpadu';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex text-slate-900">
      {/* 1. Left side persistent Nav Rail */}
      <Sidebar 
        currentTab={currentTab} 
        setCurrentTab={handleTabChangeWithReset} 
        isFirebaseConnected={!isFirebaseMock}
      />

      {/* 2. Main content container view with customized responsive padding */}
      <div className="flex-1 ml-64 min-h-screen flex flex-col">
        {/* Top Sticky Navbar glass style */}
        <header className="sticky top-0 z-10 bg-white/75 backdrop-blur-md border-b border-slate-200/60 px-8 py-4.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-semibold text-slate-400 font-mono">ROOT /</span>
            <h2 className="text-sm font-bold font-display tracking-tight text-slate-800 uppercase font-mono">{getTabTitle()}</h2>
          </div>

          <div className="flex items-center gap-4 text-xs font-medium">
            <span className="text-slate-500 hidden sm:inline-block">Tahun Ajaran: <strong className="text-slate-800">2026/2027</strong></span>
            <div className="h-4 w-[1px] bg-slate-200 hidden sm:inline-block"></div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-[10px] font-bold font-mono uppercase">
                {user.role === 'ADMIN' ? 'Admin BK' : 'Guru Konselor'}
              </span>
              <span className="text-slate-800 font-bold">{user.name}</span>
            </div>
          </div>
        </header>

        {/* Dynamic page context */}
        <main className="flex-1 px-8 py-8 max-w-7xl w-full mx-auto pb-16">
          {renderCurrentPanel()}
        </main>
      </div>
    </div>
  );
}
