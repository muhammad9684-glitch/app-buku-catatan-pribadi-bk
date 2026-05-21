import { motion } from 'motion/react';
import { LayoutDashboard, Users, Calendar, Settings, LogOut, GraduationCap, RefreshCw } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  isFirebaseConnected: boolean;
}

const menus = [
  { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
  { id: 'students', name: 'Data Siswa', icon: Users },
  { id: 'counseling', name: 'Konseling BK', icon: Calendar },
  { id: 'settings', name: 'Pengaturan', icon: Settings },
];

export function Sidebar({ currentTab, setCurrentTab, isFirebaseConnected }: SidebarProps) {
  const { user, logout } = useAuthStore();

  return (
    <aside className="w-64 bg-slate-900 flex flex-col text-slate-300 p-6 fixed left-0 top-0 h-screen z-20">
      {/* Brand header */}
      <div className="flex items-center gap-3 mb-12 select-none">
        <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-xl shadow-indigo-600/10 shrink-0">
          <GraduationCap size={24} />
        </div>
        <div>
          <span className="text-xl font-bold font-display text-white tracking-tight block leading-tight">E-BK Sekolah</span>
        </div>
      </div>

      {/* Nav Menu Lists */}
      <nav className="flex-1 space-y-1.5">
        {menus.map((item) => {
          const isActive = currentTab === item.id;
          return (
            <button
              id={`nav-tab-${item.id}`}
              key={item.id}
              onClick={() => setCurrentTab(item.id)}
              className="w-full text-left focus:outline-none"
            >
              <motion.div
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.98 }}
                className={`flex items-center gap-4 p-3 rounded-2xl cursor-pointer transition-colors duration-200 ${
                  isActive 
                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/20 font-medium" 
                    : "hover:bg-slate-800 text-slate-400 hover:text-slate-200"
                }`}
              >
                <item.icon size={20} className={isActive ? "text-white" : "text-slate-400"} />
                <span className="font-medium text-sm">{item.name}</span>
                {isActive && (
                  <motion.div 
                    layoutId="activeIndicator"
                    className="ml-auto w-1.5 h-6 bg-white rounded-full"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
              </motion.div>
            </button>
          );
        })}
      </nav>

      {/* Connection Indicator & Counselor Quick Profile */}
      <div className="mt-auto space-y-4 pt-6 border-t border-slate-800">
        {/* Connection health check line */}
        <div className="flex items-center gap-2.5 px-3 py-2 bg-slate-800/40 rounded-xl">
          <span className={`relative flex h-2 w-2`}>
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isFirebaseConnected ? 'bg-emerald-400' : 'bg-indigo-400'}`}></span>
            <span className={`relative inline-flex rounded-full h-2 w-2 ${isFirebaseConnected ? 'bg-emerald-500' : 'bg-indigo-500'}`}></span>
          </span>
          <span className="text-[11px] font-mono tracking-wide text-slate-400 uppercase">
            {isFirebaseConnected ? 'Firestore synced' : 'Local Storage mode'}
          </span>
        </div>

        {user && (
          <div className="flex items-center gap-3 px-2">
            <img 
              src={user.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=100'} 
              alt={user.name} 
              className="w-10 h-10 rounded-xl object-cover ring-2 ring-slate-800"
              referrerPolicy="no-referrer"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-white truncate">{user.name}</p>
              <p className="text-[10px] text-slate-500 font-mono tracking-tight capitalize truncate">
                {user.role === 'ADMIN' ? 'Administrator' : 'Guru BK'}
              </p>
            </div>
          </div>
        )}

        <button 
          id="btn-logout-sidebar"
          onClick={logout}
          className="flex items-center gap-4 py-2.5 px-4 w-full text-slate-400 hover:text-rose-400 hover:bg-rose-500/5 rounded-xl transition-all duration-200 text-left focus:outline-none text-sm group"
        >
          <LogOut size={18} className="group-hover:translate-x-0.5 transition-transform" />
          <span className="font-medium">Keluar Aplikasi</span>
        </button>
      </div>
    </aside>
  );
}
