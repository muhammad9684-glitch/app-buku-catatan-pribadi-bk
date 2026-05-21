export type Role = 'ADMIN' | 'GURU_BK';

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  role: Role;
  photoURL?: string;
}

export interface Student {
  id: string;
  nisn: string;
  fullName: string;
  gender: 'Laki-laki' | 'Perempuan';
  className: string;
  address: string;
  phone: string;
  parentName: string;
  status: 'Aktif' | 'Alumni' | 'Keluar';
  createdAt: string; // ISO string or Firestore timestamp representation
}

export interface CounselingSession {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  date: string; // YYYY-MM-DD
  type: 'Pribadi' | 'Sosial' | 'Belajar' | 'Karir';
  problems: string;
  solutions: string;
  status: 'Direncana' | 'Sedang Berjalan' | 'Selesai';
  counselorId: string;
  counselorName: string;
  createdAt: string;
}

export interface CaseStat {
  id: string;
  month: string;
  prestasi: number;
  pelanggaran: number;
}
