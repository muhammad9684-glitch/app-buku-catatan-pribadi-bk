import { create } from 'zustand';
import { UserProfile } from '../types';

interface AuthState {
  user: UserProfile | null;
  loading: boolean;
  setUser: (user: UserProfile | null) => void;
  setLoading: (loading: boolean) => void;
  logout: () => void;
}

// Prefill default counselor details to bypass Auth roadblocks in demo state context
const DEFAULT_COUNSELOR: UserProfile = {
  uid: 'bk_1',
  email: 'muhammad9684@guru.smp.belajar.id', // Matching User Email in system metadata metadata
  name: 'Ibu Listyawati, S.Pd',
  role: 'GURU_BK',
  photoURL: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200'
};

export const useAuthStore = create<AuthState>((set) => {
  // Try to load persisted counselor session from localstorage
  let savedUser: UserProfile | null = null;
  try {
    const data = localStorage.getItem('ebk_counselor');
    if (data) {
      savedUser = JSON.parse(data);
    } else {
      // Default auto-login with metadata info to keep UX simple and functional
      savedUser = DEFAULT_COUNSELOR;
      localStorage.setItem('ebk_counselor', JSON.stringify(DEFAULT_COUNSELOR));
    }
  } catch {
    savedUser = DEFAULT_COUNSELOR;
  }

  return {
    user: savedUser,
    loading: false,
    setUser: (user) => {
      if (user) {
        localStorage.setItem('ebk_counselor', JSON.stringify(user));
      } else {
        localStorage.removeItem('ebk_counselor');
      }
      set({ user, loading: false });
    },
    setLoading: (loading) => set({ loading }),
    logout: () => {
      localStorage.removeItem('ebk_counselor');
      set({ user: null, loading: false });
    }
  };
});
