import { db, isFirebaseMock, handleFirestoreError, OperationType } from '../lib/firebase';
import { Student, CounselingSession, UserProfile } from '../types';

// Let's seed initial realistic data for outstanding mock performance in demo state
const INITIAL_STUDENTS: Student[] = [
  {
    id: 'st_1',
    nisn: '0087123451',
    fullName: 'Budi Santoso',
    gender: 'Laki-laki',
    className: 'IX-A',
    address: 'Jl. Pemuda No. 12, Surabaya',
    phone: '081234567890',
    parentName: 'Heri Santoso',
    status: 'Aktif',
    createdAt: new Date('2026-01-10T08:00:00.000Z').toISOString()
  },
  {
    id: 'st_2',
    nisn: '0098234562',
    fullName: 'Laras Ati',
    gender: 'Perempuan',
    className: 'VIII-C',
    address: 'Sukun Asri Blok H-9, Malang',
    phone: '085723456789',
    parentName: 'Setyadi',
    status: 'Aktif',
    createdAt: new Date('2026-01-15T09:30:00.000Z').toISOString()
  },
  {
    id: 'st_3',
    nisn: '0076345673',
    fullName: 'Rian Hidayat',
    gender: 'Laki-laki',
    className: 'IX-B',
    address: 'Gg. Mangga No. 4, Sidoarjo',
    phone: '089834561234',
    parentName: 'Supriadi',
    status: 'Aktif',
    createdAt: new Date('2026-02-02T10:15:00.000Z').toISOString()
  },
  {
    id: 'st_4',
    nisn: '0089456784',
    fullName: 'Siti Aminah',
    gender: 'Perempuan',
    className: 'VII-A',
    address: 'Pondok Indah Regency C-4, Surabaya',
    phone: '081398765432',
    parentName: 'Rahmat',
    status: 'Aktif',
    createdAt: new Date('2026-02-20T11:00:00.000Z').toISOString()
  },
  {
    id: 'st_5',
    nisn: '0091567895',
    fullName: 'Aditya Pratama',
    gender: 'Laki-laki',
    className: 'IX-A',
    address: 'Jl. Mawar No. 45, Gresik',
    phone: '087755443322',
    parentName: 'Wibowo',
    status: 'Alumni',
    createdAt: new Date('2025-06-15T08:00:00.000Z').toISOString()
  }
];

const INITIAL_SESSIONS: CounselingSession[] = [
  {
    id: 'sess_1',
    studentId: 'st_1',
    studentName: 'Budi Santoso',
    className: 'IX-A',
    date: '2026-05-21',
    type: 'Pribadi',
    problems: 'Siswa sering terlihat merenung dan murung di kelas. Mengaku memiliki masalah adaptasi setelah orang tuanya bercerai.',
    solutions: 'Guru BK memberikan motivasi emosional, memberikan sesi konseling lanjutan berkelanjutan setiap minggu, dan menyarankan siswa untuk bergabung dengan klub olahraga sekolah untuk menyalurkan emosi positif.',
    status: 'Sedang Berjalan',
    counselorId: 'bk_1',
    counselorName: 'Ibu Listyawati, S.Pd',
    createdAt: new Date('2026-05-21T01:10:00.000Z').toISOString()
  },
  {
    id: 'sess_2',
    studentId: 'st_2',
    studentName: 'Laras Ati',
    className: 'VIII-C',
    date: '2026-05-22',
    type: 'Belajar',
    problems: 'Kesulitan fokus saat pembelajaran matematika dan nilai ulangan tengah semester cenderung menurun drastis.',
    solutions: 'Mengatur jadwal belajar mandiri, merekomendasikan mentoring teman sebaya dengan siswa berprestasi di kelas yang sama, serta berdiskusi dengan guru pengajar matematika untuk bimbingan tambahan.',
    status: 'Direncana',
    counselorId: 'bk_1',
    counselorName: 'Ibu Listyawati, S.Pd',
    createdAt: new Date('2026-05-20T14:40:00.000Z').toISOString()
  },
  {
    id: 'sess_3',
    studentId: 'st_3',
    studentName: 'Rian Hidayat',
    className: 'IX-B',
    date: '2026-05-18',
    type: 'Karir',
    problems: 'Bingung memilih sekolah lanjutan antara SMA (Akademik umum) atau SMK (Kejuruan teknik mesin) setelah lulus kelas IX.',
    solutions: 'Melakukan analisis bakat minat sederhana. Rian memiliki minat kuat di bidang mekanik praktek langsung. Disarankan untuk memilih SMK jurusan Teknik Kendaraan Ringan terakreditasi.',
    status: 'Selesai',
    counselorId: 'bk_1',
    counselorName: 'Ibu Listyawati, S.Pd',
    createdAt: new Date('2026-05-18T03:00:00.000Z').toISOString()
  }
];

// Helper to load/save in mock state
function getStorageItem<T>(key: string, initial: T): T {
  try {
    const data = localStorage.getItem(key);
    if (!data) {
      localStorage.setItem(key, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(data);
  } catch {
    return initial;
  }
}

function setStorageItem<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error('LocalStorage write error:', e);
  }
}

// Client service interface
export const studentService = {
  async getAll(): Promise<Student[]> {
    if (isFirebaseMock) {
      return getStorageItem<Student[]>('ebk_students', INITIAL_STUDENTS);
    }

    const { collection, getDocs, query } = await import('firebase/firestore');
    try {
      const colRef = collection(db, 'students');
      const snap = await getDocs(colRef);
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Student[];
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, 'students');
    }
  },

  async create(data: Omit<Student, 'id' | 'createdAt'>): Promise<Student> {
    const newStudent: Student = {
      ...data,
      id: 'st_' + Date.now().toString(36),
      createdAt: new Date().toISOString()
    };

    if (isFirebaseMock) {
      const students = getStorageItem<Student[]>('ebk_students', INITIAL_STUDENTS);
      students.push(newStudent);
      setStorageItem('ebk_students', students);
      return newStudent;
    }

    const { collection, addDoc } = await import('firebase/firestore');
    try {
      const colRef = collection(db, 'students');
      const docRef = await addDoc(colRef, {
        nisn: data.nisn,
        fullName: data.fullName,
        gender: data.gender,
        className: data.className,
        address: data.address,
        phone: data.phone,
        parentName: data.parentName,
        status: data.status,
        createdAt: new Date().toISOString()
      });
      return { ...data, id: docRef.id, createdAt: newStudent.createdAt };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'students');
    }
  },

  async update(id: string, data: Partial<Omit<Student, 'id' | 'createdAt'>>): Promise<void> {
    if (isFirebaseMock) {
      const students = getStorageItem<Student[]>('ebk_students', INITIAL_STUDENTS);
      const updated = students.map(s => s.id === id ? { ...s, ...data } : s);
      setStorageItem('ebk_students', updated);
      return;
    }

    const { doc, updateDoc } = await import('firebase/firestore');
    try {
      const docRef = doc(db, 'students', id);
      await updateDoc(docRef, data as any);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `students/${id}`);
    }
  },

  async softDelete(id: string): Promise<void> {
    return this.update(id, { status: 'Keluar' });
  }
};

export const counselingService = {
  async getAll(): Promise<CounselingSession[]> {
    if (isFirebaseMock) {
      return getStorageItem<CounselingSession[]>('ebk_sessions', INITIAL_SESSIONS);
    }

    const { collection, getDocs } = await import('firebase/firestore');
    try {
      const colRef = collection(db, 'counseling_sessions');
      const snap = await getDocs(colRef);
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as CounselingSession[];
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, 'counseling_sessions');
    }
  },

  async create(data: Omit<CounselingSession, 'id' | 'createdAt'>): Promise<CounselingSession> {
    const newSession: CounselingSession = {
      ...data,
      id: 'sess_' + Date.now().toString(36),
      createdAt: new Date().toISOString()
    };

    if (isFirebaseMock) {
      const sessions = getStorageItem<CounselingSession[]>('ebk_sessions', INITIAL_SESSIONS);
      sessions.push(newSession);
      setStorageItem('ebk_sessions', sessions);
      return newSession;
    }

    const { collection, addDoc } = await import('firebase/firestore');
    try {
      const colRef = collection(db, 'counseling_sessions');
      const docRef = await addDoc(colRef, {
        studentId: data.studentId,
        studentName: data.studentName,
        className: data.className,
        date: data.date,
        type: data.type,
        problems: data.problems,
        solutions: data.solutions,
        status: data.status,
        counselorId: data.counselorId,
        counselorName: data.counselorName,
        createdAt: new Date().toISOString()
      });
      return { ...data, id: docRef.id, createdAt: newSession.createdAt };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'counseling_sessions');
    }
  },

  async update(id: string, data: Partial<Omit<CounselingSession, 'id' | 'createdAt'>>): Promise<void> {
    if (isFirebaseMock) {
      const sessions = getStorageItem<CounselingSession[]>('ebk_sessions', INITIAL_SESSIONS);
      const updated = sessions.map(s => s.id === id ? { ...s, ...data } : s);
      setStorageItem('ebk_sessions', updated);
      return;
    }

    const { doc, updateDoc } = await import('firebase/firestore');
    try {
      const docRef = doc(db, 'counseling_sessions', id);
      await updateDoc(docRef, data as any);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `counseling_sessions/${id}`);
    }
  },

  async delete(id: string): Promise<void> {
    if (isFirebaseMock) {
      const sessions = getStorageItem<CounselingSession[]>('ebk_sessions', INITIAL_SESSIONS);
      const filtered = sessions.filter(s => s.id !== id);
      setStorageItem('ebk_sessions', filtered);
      return;
    }

    const { doc, deleteDoc } = await import('firebase/firestore');
    try {
      const docRef = doc(db, 'counseling_sessions', id);
      await deleteDoc(docRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `counseling_sessions/${id}`);
    }
  }
};

// Reset action helper for admin bailing
export function resetSystemDataToOriginal() {
  localStorage.removeItem('ebk_students');
  localStorage.removeItem('ebk_sessions');
  window.location.reload();
}
