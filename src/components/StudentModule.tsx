import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';
import { 
  Users, 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  FileText, 
  Eye, 
  X, 
  UserPlus, 
  UserCheck, 
  GraduationCap, 
  Phone,
  Bookmark,
  MapPin,
  ClipboardList,
  Download,
  Upload,
  FileSpreadsheet,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';
import { Student, CounselingSession } from '../types';

const headerMap: { [key: string]: string } = {
  nisn: 'nisn',
  'nama lengkap': 'fullName',
  fullname: 'fullName',
  nmlengkap: 'fullName',
  'nama': 'fullName',
  'jenis kelamin': 'gender',
  gender: 'gender',
  jk: 'gender',
  kelas: 'className',
  classname: 'className',
  kls: 'className',
  alamat: 'address',
  address: 'address',
  'nomor hp': 'phone',
  'no hp': 'phone',
  phone: 'phone',
  telepon: 'phone',
  telp: 'phone',
  'nama orang tua': 'parentName',
  parentname: 'parentName',
  wali: 'parentName',
  'nama wali': 'parentName',
  status: 'status'
};

function parseCSV(text: string): string[][] {
  const lines: string[][] = [];
  let row: string[] = [""];
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];
    
    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        row[row.length - 1] += '"';
        i++; // skip next quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((char === ',' || char === ';') && !inQuotes) {
      row.push("");
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++;
      }
      lines.push(row);
      row = [""];
    } else {
      row[row.length - 1] += char;
    }
  }
  if (row.length > 1 || row[0] !== "") {
    lines.push(row);
  }
  return lines;
}

interface StudentModuleProps {
  students: Student[];
  sessions: CounselingSession[];
  onAddStudent: (student: Omit<Student, 'id' | 'createdAt'>) => Promise<any>;
  onUpdateStudent: (id: string, student: Partial<Omit<Student, 'id' | 'createdAt'>>) => Promise<any>;
  onSoftDeleteStudent: (id: string) => Promise<any>;
  triggerAddFormOnLoad?: boolean;
}

export function StudentModule({ 
  students, 
  sessions, 
  onAddStudent, 
  onUpdateStudent, 
  onSoftDeleteStudent,
  triggerAddFormOnLoad = false
}: StudentModuleProps) {

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | 'Aktif' | 'Alumni' | 'Keluar'>('Semua');
  
  // Modals state
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(triggerAddFormOnLoad);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  // Form Fields State
  const [nisn, setNisn] = useState('');
  const [fullName, setFullName] = useState('');
  const [gender, setGender] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
  const [className, setClassName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [parentName, setParentName] = useState('');
  const [status, setStatus] = useState<'Aktif' | 'Alumni' | 'Keluar'>('Aktif');

  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Bulk import state hooks
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [parsedStudents, setParsedStudents] = useState<any[]>([]);
  const [bulkImportError, setBulkImportError] = useState('');
  const [bulkImportSuccess, setBulkImportSuccess] = useState('');
  const [isBulkSubmitting, setIsBulkSubmitting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [overwriteDuplicates, setOverwriteDuplicates] = useState(false);

  const processCSVFile = (file: File) => {
    setBulkImportError('');
    setBulkImportSuccess('');
    
    const isCsv = file.name.endsWith('.csv');
    const isXlsx = file.name.endsWith('.xlsx');
    const isXls = file.name.endsWith('.xls');

    if (!isCsv && !isXlsx && !isXls) {
      setBulkImportError('Berkas harus berupa file spreadsheet Excel (.xlsx, .xls) atau CSV (.csv).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        let rawRows: any[][] = [];

        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        rawRows = XLSX.utils.sheet_to_json<any[]>(worksheet, { header: 1 });

        if (rawRows.length < 2) {
          setBulkImportError('Berkas kosong atau tidak memiliki baris data siswa yang dapat diproses.');
          return;
        }

        const firstRow = rawRows[0] as string[];
        const columnIndices: { [key: string]: number } = {};
        
        firstRow.forEach((col, idx) => {
          if (col === undefined || col === null) return;
          const cleanCol = col.toString().trim().toLowerCase();
          if (headerMap[cleanCol]) {
            columnIndices[headerMap[cleanCol]] = idx;
          } else {
            // Check substrings
            for (const mapKey of Object.keys(headerMap)) {
              if (cleanCol.includes(mapKey) || mapKey.includes(cleanCol)) {
                columnIndices[headerMap[mapKey]] = idx;
                break;
              }
            }
          }
        });

        if (
          columnIndices['nisn'] === undefined || 
          columnIndices['fullName'] === undefined || 
          columnIndices['className'] === undefined
        ) {
          setBulkImportError('Berkas Excel/CSV harus menyertakan minimal kolom header: "NISN", "Nama Lengkap" (atau Nama), dan "Kelas".');
          return;
        }

        const results: any[] = [];
        
        for (let i = 1; i < rawRows.length; i++) {
          const r = rawRows[i];
          if (!r || r.length === 0 || r.every(v => v === undefined || v === null || !v.toString().trim())) continue;

          const getVal = (key: string, defaultVal = '') => {
            const idx = columnIndices[key];
            if (idx === undefined || r[idx] === undefined || r[idx] === null) return defaultVal;
            return r[idx].toString().trim();
          };

          const rawNisn = getVal('nisn').replace(/\D/g, '');
          const rawName = getVal('fullName');
          const rawClass = getVal('className');
          const rawGender = getVal('gender');
          const rawAddress = getVal('address', 'Alamat belum diisi');
          const rawPhone = getVal('phone', '081234567890');
          const rawParent = getVal('parentName', 'Orang tua siswa');
          const rawStatus = getVal('status', 'Aktif');

          let finalGender: 'Laki-laki' | 'Perempuan' = 'Laki-laki';
          const cleanGender = rawGender.toLowerCase();
          if (cleanGender.startsWith('p') || cleanGender.includes('wanita') || cleanGender.includes('peremp')) {
            finalGender = 'Perempuan';
          }

          let finalStatus: 'Aktif' | 'Alumni' | 'Keluar' = 'Aktif';
          const cleanStatus = rawStatus.toLowerCase();
          if (cleanStatus.includes('alumni')) {
            finalStatus = 'Alumni';
          } else if (cleanStatus.includes('keluar')) {
            finalStatus = 'Keluar';
          }

          const errors: string[] = [];
          if (rawNisn.length !== 10) {
            errors.push('NISN harus pas 10 digit angka');
          }
          if (!rawName) {
            errors.push('Nama Lengkap kosong');
          }
          if (!rawClass) {
            errors.push('Kelas kosong');
          }

          const isDuplicate = students.some(s => s.nisn === rawNisn);

          results.push({
            id: `temp_${Date.now()}_${i}`,
            nisn: rawNisn,
            fullName: rawName,
            className: rawClass,
            gender: finalGender,
            address: rawAddress,
            phone: rawPhone,
            parentName: rawParent,
            status: finalStatus,
            errors,
            isDuplicate
          });
        }

        if (results.length === 0) {
          setBulkImportError('Tidak ada baris data siswa valid yang ditemukan.');
          return;
        }

        setParsedStudents(results);
      } catch (err: any) {
        setBulkImportError('Gagal memproses file spreadsheet: ' + err.message);
      }
    };
    reader.onerror = () => {
      setBulkImportError('Gagal membaca file dari peranti.');
    };
    reader.readAsArrayBuffer(file);
  };

  const handleCSVFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processCSVFile(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processCSVFile(e.dataTransfer.files[0]);
    }
  };

  const downloadCSVTemplate = () => {
    const headers = [
      'NISN',
      'Nama Lengkap',
      'Jenis Kelamin (Laki-laki / Perempuan)',
      'Kelas',
      'Alamat',
      'Nomor HP',
      'Nama Orang Tua / Wali',
      'Status (Aktif / Alumni / Keluar)'
    ];
    
    const rows = [
      ['0087123451', 'Budi Setyawan', 'Laki-laki', 'IX-A', 'Jl. Pemuda No. 10, Surabaya', '081234567890', 'Heri Santoso', 'Aktif'],
      ['0087123452', 'Ani Rahayu', 'Perempuan', 'VIII-C', 'Jl. Sudirman No. 5, Jakarta', '085712345678', 'Siti Aminah', 'Aktif'],
      ['0087123453', 'Diki Chandra', 'Laki-laki', 'VII-B', 'Jl. Gajah Mada No. 42, Bandung', '089987654321', 'Ahmad Chandra', 'Aktif']
    ];
    
    try {
      const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      
      // Auto-fit column widths professionally to avoid overlaps
      worksheet['!cols'] = [
        { wch: 15 }, // NISN
        { wch: 25 }, // Nama Lengkap
        { wch: 38 }, // Jenis Kelamin
        { wch: 12 }, // Kelas
        { wch: 42 }, // Alamat
        { wch: 18 }, // Nomor HP
        { wch: 25 }, // Nama Orang Tua / Wali
        { wch: 30 }  // Status
      ];

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Siswa BK');
      XLSX.writeFile(workbook, 'template_daftar_siswa_massal.xlsx');
    } catch (e: any) {
      console.error('Failed to generate excel file, fallback to text format', e);
      // Fallback CSV structure if xlsx script is interrupted
      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(v => `"${v.replace(/"/g, '""')}"`).join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'template_daftar_siswa_massal.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedStudents.length === 0) return;

    const invalidCount = parsedStudents.filter(s => s.errors.length > 0).length;
    if (invalidCount > 0) {
      if (!confirm(`Terdapat ${invalidCount} baris siswa yang kurang lengkap (memiliki pesan galat). Sesi registrasi massal hanya akan memproses baris yang lengkap. Lanjutkan?`)) {
        return;
      }
    }

    const validStudents = parsedStudents.filter(s => s.errors.length === 0);
    if (validStudents.length === 0) {
      setBulkImportError('Tidak ada data siswa berstatus valid yang dapat didaftarkan.');
      return;
    }

    try {
      setIsBulkSubmitting(true);
      setBulkImportError('');
      
      let successCount = 0;
      let failureCount = 0;
      let skippedCount = 0;
      let updatedCount = 0;

      for (const item of validStudents) {
        const existingStudent = students.find(s => s.nisn === item.nisn);
        
        if (existingStudent) {
          if (overwriteDuplicates) {
            try {
              await onUpdateStudent(existingStudent.id, {
                fullName: item.fullName,
                gender: item.gender,
                className: item.className,
                address: item.address,
                phone: item.phone,
                parentName: item.parentName,
                status: item.status
              });
              updatedCount++;
            } catch (err) {
              failureCount++;
            }
          } else {
            skippedCount++;
          }
        } else {
          try {
            await onAddStudent({
              nisn: item.nisn,
              fullName: item.fullName,
              gender: item.gender,
              className: item.className,
              address: item.address,
              phone: item.phone,
              parentName: item.parentName,
              status: item.status
            });
            successCount++;
          } catch (err) {
            failureCount++;
          }
        }
      }

      let completionMessage = `Unggah massal berhasil! Berhasil: ${successCount}`;
      if (updatedCount > 0) completionMessage += `, diperbarui: ${updatedCount}`;
      if (skippedCount > 0) completionMessage += `, dilewati: ${skippedCount}`;
      if (failureCount > 0) completionMessage += `, gagal: ${failureCount}`;

      setBulkImportSuccess(completionMessage);
      setParsedStudents([]);
      
      setTimeout(() => {
        setIsBulkOpen(false);
        setBulkImportSuccess('');
      }, 3500);

    } catch (err: any) {
      setBulkImportError(err.message || 'Gagal mengeksekusi pendaftaran massal.');
    } finally {
      setIsBulkSubmitting(false);
    }
  };

  // Filter students based on search term and status selector
  const filteredStudents = students.filter(student => {
    const matchesSearch = 
      student.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.nisn.includes(searchTerm) ||
      student.className.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'Semua' || student.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Handle open Add Modal
  const openAddModal = () => {
    setNisn('');
    setFullName('');
    setGender('Laki-laki');
    setClassName('');
    setAddress('');
    setPhone('');
    setParentName('');
    setStatus('Aktif');
    setFormError('');
    setIsAddOpen(true);
  };

  // Handle open Edit Modal
  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setNisn(student.nisn);
    setFullName(student.fullName);
    setGender(student.gender);
    setClassName(student.className);
    setAddress(student.address);
    setPhone(student.phone);
    setParentName(student.parentName);
    setStatus(student.status);
    setFormError('');
  };

  // Submit Handler Add
  const handleSubmitAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nisn || !fullName || !className || !address || !phone || !parentName) {
      setFormError('Mohon isi semua field formulir dengan lengkap.');
      return;
    }
    if (nisn.length !== 10 || isNaN(Number(nisn))) {
      setFormError('NISN harus pas 10 digit angka nasional.');
      return;
    }

    try {
      setIsSubmitting(true);
      await onAddStudent({
        nisn,
        fullName,
        gender,
        className,
        address,
        phone,
        parentName,
        status
      });
      setIsAddOpen(false);
    } catch (err: any) {
      setFormError(err.message || 'Gagal mendaftarkan siswa baru.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Handler Edit
  const handleSubmitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    if (!nisn || !fullName || !className || !address || !phone || !parentName) {
      setFormError('Mohon isi seluruh field formulir.');
      return;
    }
    if (nisn.length !== 10 || isNaN(Number(nisn))) {
      setFormError('NISN harus pas 10 digit angka nasional.');
      return;
    }

    try {
      setIsSubmitting(true);
      await onUpdateStudent(editingStudent.id, {
        nisn,
        fullName,
        gender,
        className,
        address,
        phone,
        parentName,
        status
      });
      setEditingStudent(null);
    } catch (err: any) {
      setFormError(err.message || 'Gagal menyimpan perubahan data siswa.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 page-fade-in text-slate-800">
      {/* Page Title & Stats info */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-display tracking-tight text-slate-900">Data & Registrasi Siswa</h1>
          <p className="text-slate-500 mt-1">Registrasi lengkap dan biodata administrasi bimbingan siswa</p>
        </div>
        
        <div className="flex flex-wrap gap-2.5">
          <button 
            id="btn-import-student-csv"
            onClick={() => {
              setParsedStudents([]);
              setBulkImportError('');
              setBulkImportSuccess('');
              setIsBulkOpen(true);
            }}
            className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl transition-all font-semibold text-sm cursor-pointer shadow-sm animate-fade-in"
          >
            <Download size={18} className="text-slate-500" />
            Daftar Massal (Excel / CSV)
          </button>
          
          <button 
            id="btn-register-student-main"
            onClick={openAddModal}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-lg shadow-indigo-600/10 transition-all font-semibold text-sm cursor-pointer"
          >
            <Plus size={18} />
            Daftarkan Siswa Baru
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200/50 shadow-sm rounded-3xl p-5 flex flex-col md:flex-row gap-4 items-center justify-between">
        
        {/* Search Input wrapper */}
        <div className="relative w-full md:max-w-md">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Cari nama siswa, NISN, atau kelas..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-250 rounded-2xl text-xs placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition-all text-slate-800 font-medium"
          />
        </div>

        {/* Status filters */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-2xl w-full md:w-auto shrink-0 overflow-x-auto">
          {(['Semua', 'Aktif', 'Alumni', 'Keluar'] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => setStatusFilter(filter)}
              className={`flex-1 md:flex-initial px-4 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                statusFilter === filter 
                  ? 'bg-white text-slate-900 shadow-sm' 
                  : 'text-slate-550 hover:text-slate-900'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* Main Student list card Table */}
      <div className="bg-white border border-slate-200/50 shadow-sm rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table id="students-data-table" className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-450 text-[11px] font-bold tracking-wider font-mono">
                <th className="py-4 px-6">SISWA / NISN</th>
                <th className="py-4 px-4">JENIS KELAMIN</th>
                <th className="py-4 px-4">KELAS</th>
                <th className="py-4 px-4">WALI / KONTAK</th>
                <th className="py-4 px-4">STATUS</th>
                <th className="py-4 px-6 text-right">AKSI ADMINISTRASI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-500">
                    <Users className="mx-auto text-slate-300 mb-3" size={32} />
                    <p className="text-sm font-semibold text-slate-700">Siswa Tidak Ditemukan</p>
                    <p className="text-xs text-slate-400 mt-1">Gunakan kata kunci pencarian atau penampisan filter lainnya.</p>
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => {
                  return (
                    <motion.tr 
                      key={student.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-slate-50/50 transition-colors group"
                    >
                      {/* Name Card and NISN */}
                      <td className="py-4.5 px-6">
                        <div className="flex items-center gap-3">
                          <div className={`h-10 w-10 rounded-xl flex items-center justify-center font-bold text-sm ${
                            student.gender === 'Laki-laki' 
                              ? 'bg-blue-50 text-blue-600' 
                              : 'bg-rose-50 text-rose-500'
                          }`}>
                            {student.fullName.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <span 
                              onClick={() => setSelectedStudent(student)}
                              className="font-bold text-slate-800 text-sm hover:text-indigo-600 cursor-pointer block truncate"
                            >
                              {student.fullName}
                            </span>
                            <span className="text-xs text-slate-400 font-mono tracking-wide">{student.nisn}</span>
                          </div>
                        </div>
                      </td>

                      {/* Gender view */}
                      <td className="py-4.5 px-4">
                        <span className="text-xs font-semibold text-slate-700">{student.gender}</span>
                      </td>

                      {/* Class name */}
                      <td className="py-4.5 px-4">
                        <span className="px-2 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold font-mono">
                          {student.className}
                        </span>
                      </td>

                      {/* Phone and Parent name */}
                      <td className="py-4.5 px-4">
                        <div className="text-xs">
                          <p className="font-semibold text-slate-700">{student.parentName}</p>
                          <p className="text-slate-400 font-mono flex items-center gap-1 mt-0.5">
                            <Phone size={11} /> {student.phone}
                          </p>
                        </div>
                      </td>

                      {/* Status indicator style */}
                      <td className="py-4.5 px-4">
                        <span className={`px-2.5 py-1 text-[10px] font-bold rounded-lg font-mono uppercase ${
                          student.status === 'Aktif' 
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' 
                            : student.status === 'Alumni'
                            ? 'bg-blue-50 text-blue-600 border border-blue-100'
                            : 'bg-rose-50 text-rose-500 border border-rose-100'
                        }`}>
                          {student.status}
                        </span>
                      </td>

                      {/* Action buttons */}
                      <td className="py-4.5 px-6 text-right">
                        <div className="flex items-center justify-end gap-1 px-1">
                          <button 
                            title="Tampilkan Detail"
                            onClick={() => setSelectedStudent(student)}
                            className="p-2 text-slate-450 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Eye size={16} />
                          </button>
                          <button 
                            title="Edit Data"
                            onClick={() => openEditModal(student)}
                            className="p-2 text-slate-450 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Edit2 size={15} />
                          </button>
                          <button 
                            title="Tandai Siswa Keluar"
                            onClick={() => {
                              if (confirm(`Yakin ingin merubah status ${student.fullName} menjadi 'Keluar'?`)) {
                                onSoftDeleteStudent(student.id);
                              }
                            }}
                            className="p-2 text-slate-450 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: ADD NEW STUDENT */}
      <AnimatePresence>
        {isAddOpen && (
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
                  <div className="bg-indigo-50 p-2.5 rounded-2xl text-indigo-600">
                    <UserPlus size={22} />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-slate-950 font-display">Daftarkan Siswa Baru</h3>
                    <p className="text-xs text-slate-450">Tambahkan identitas records BK siswa baru</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsAddOpen(false)}
                  className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-700 transition"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Form body */}
              <form onSubmit={handleSubmitAdd} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-750">NISN (10 Digit Angka)</label>
                    <input 
                      type="text" 
                      placeholder="Contoh: 0087123451"
                      maxLength={10}
                      value={nisn}
                      onChange={(e) => setNisn(e.target.value.replace(/\D/g,''))}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-750">Kelas</label>
                    <input 
                      type="text" 
                      placeholder="Contoh: IX-A, VIII-C"
                      value={className}
                      onChange={(e) => setClassName(e.target.value.toUpperCase())}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-750">Nama Lengkap Siswa</label>
                  <input 
                    type="text" 
                    placeholder="Contoh: Ahmad Dhani"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-750">Jenis Kelamin</label>
                    <select 
                      value={gender}
                      onChange={(e) => setGender(e.target.value as any)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800"
                    >
                      <option value="Laki-laki">Laki-laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-750">Status Siswa</label>
                    <select 
                      value={status}
                      onChange={(e) => setStatus(e.target.value as any)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800"
                    >
                      <option value="Aktif">Aktif</option>
                      <option value="Alumni">Alumni</option>
                      <option value="Keluar">Keluar</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-750">Nama Orang Tua / Wali</label>
                    <input 
                      type="text" 
                      placeholder="Contoh: Heri Santoso"
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-750">Nomor HP Aktif Orang Tua</label>
                    <input 
                      type="tel" 
                      placeholder="Contoh: 0812XXXXXXXX"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g,''))}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-750">Alamat Tempat Tinggal Lengkap</label>
                  <textarea 
                    rows={2}
                    placeholder="Contoh: Jl. Pemuda Raya No. 10B, Surabaya"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800 resize-none"
                  />
                </div>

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
                    id="submit-register-student"
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-center cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? 'Mendaftarkan...' : 'Daftarkan Siswa'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 2: EDIT STUDENT */}
      <AnimatePresence>
        {editingStudent && (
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
                  <div className="bg-amber-50 p-2.5 rounded-2xl text-amber-650">
                    <Edit2 size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-slate-950 font-display">Ubah Data Siswa</h3>
                    <p className="text-xs text-slate-450">Sesuaikan profil data sekolah BK siswa</p>
                  </div>
                </div>
                <button 
                  onClick={() => setEditingStudent(null)}
                  className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-700 transition"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Form body */}
              <form onSubmit={handleSubmitEdit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-750">NISN (10 Digit)</label>
                    <input 
                      type="text" 
                      maxLength={10}
                      value={nisn}
                      onChange={(e) => setNisn(e.target.value.replace(/\D/g,''))}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-750">Kelas</label>
                    <input 
                      type="text" 
                      value={className}
                      onChange={(e) => setClassName(e.target.value.toUpperCase())}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-750">Nama Lengkap Siswa</label>
                  <input 
                    type="text" 
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-750">Jenis Kelamin</label>
                    <select 
                      value={gender}
                      onChange={(e) => setGender(e.target.value as any)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800"
                    >
                      <option value="Laki-laki">Laki-laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-750">Status</label>
                    <select 
                      value={status}
                      onChange={(e) => setStatus(e.target.value as any)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800"
                    >
                      <option value="Aktif">Aktif</option>
                      <option value="Alumni">Alumni</option>
                      <option value="Keluar">Keluar</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-750">Nama Wali</label>
                    <input 
                      type="text" 
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-750">Nomor HP Wali</label>
                    <input 
                      type="tel" 
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g,''))}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-750">Alamat Lengkap</label>
                  <textarea 
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800 resize-none"
                  />
                </div>

                {formError && (
                  <p className="text-xs text-rose-500 font-semibold bg-rose-50 p-2.5 rounded-xl border border-rose-100 flex items-center gap-1.5">{formError}</p>
                )}

                <div className="flex gap-2.5 pt-4 border-t border-slate-100 text-xs">
                  <button 
                    type="button"
                    onClick={() => setEditingStudent(null)}
                    className="flex-1 py-3 border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold rounded-xl text-center cursor-pointer"
                  >
                    Batal
                  </button>
                  <button 
                    id="submit-edit-student"
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-center cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 3: IN-DEPTH DETAIL WITH COGNATE COUNSELING LOGS */}
      <AnimatePresence>
        {selectedStudent && (
          <div className="fixed inset-0 bg-slate-900/65 flex items-center justify-center p-4 z-50 overflow-y-auto w-full backdrop-blur-xs">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 w-full max-w-2xl shadow-2xl relative border border-slate-100 max-h-[90vh] overflow-y-auto"
            >
              {/* Top Banner and Header */}
              <div className="flex justify-between items-start pb-4 border-b border-slate-150 mb-5">
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 rounded-2xl bg-indigo-55 bg-indigo-50 flex items-center justify-center font-bold text-2xl text-indigo-600 border border-indigo-100 shrink-0">
                    {selectedStudent.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-bold text-xl text-slate-900 font-display leading-tight">{selectedStudent.fullName}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="px-2 py-0.5 bg-slate-100 rounded text-[11px] font-semibold text-slate-600 font-mono">NISN {selectedStudent.nisn}</span>
                      <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded text-[11px] font-semibold text-indigo-700 font-mono">Kelas {selectedStudent.className}</span>
                    </div>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedStudent(null)}
                  className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-700 transition"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                {/* Visual student file metadata parameters */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 font-mono tracking-wider uppercase flex items-center gap-1.5">
                    <Bookmark size={13} />
                    Administrasi & Wali
                  </h4>
                  <div className="space-y-2.5 text-xs text-slate-750">
                    <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-150/60">
                      <p className="text-slate-400 text-[10px] uppercase font-mono tracking-wide font-bold">Wali Siswa</p>
                      <p className="font-bold text-slate-800 text-sm mt-0.5">{selectedStudent.parentName}</p>
                    </div>
                    <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-150/60">
                      <p className="text-slate-400 text-[10px] uppercase font-mono tracking-wide font-bold">Sinyal Kontak (HP)</p>
                      <p className="font-bold text-slate-800 text-sm mt-0.5 font-mono">{selectedStudent.phone}</p>
                    </div>
                    <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-150/60">
                      <p className="text-slate-400 text-[10px] uppercase font-mono tracking-wide font-bold">Alamat Rumah</p>
                      <p className="font-bold text-slate-800 text-sm mt-1 leading-snug flex items-start gap-1.5">
                        <MapPin size={14} className="text-slate-400 shrink-0 mt-0.5" />
                        {selectedStudent.address}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Cognitive reports or historical bimbingan list */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 font-mono tracking-wider uppercase flex items-center gap-1.5">
                    <ClipboardList size={13} />
                    Antrean Masalah Dan Sesi BK
                  </h4>
                  
                  <div className="space-y-2.5 max-h-[290px] overflow-y-auto pr-1">
                    {sessions.filter(sess => sess.studentId === selectedStudent.id).length === 0 ? (
                      <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                        <FileText className="mx-auto text-slate-350 mb-2" size={24} />
                        <p className="text-xs font-bold text-slate-700">Tidak ada agenda BK</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">Siswa bersih dari poin catatan / bimbingan klinis terpadu.</p>
                      </div>
                    ) : (
                      sessions.filter(sess => sess.studentId === selectedStudent.id).map(sess => (
                        <div key={sess.id} className="p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs space-y-1.5">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-slate-850 font-sans">Bimbingan {sess.type}</span>
                            <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded font-mono uppercase ${
                              sess.status === 'Selesai' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-500'
                            }`}>{sess.status}</span>
                          </div>
                          <p className="text-slate-600 text-[11px] line-clamp-2 leading-relaxed"><strong>Masalah:</strong> {sess.problems}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{sess.date} • {sess.counselorName}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Close controls */}
              <div className="flex gap-2.5 border-t border-slate-100 pt-4.5 text-xs">
                <button 
                  onClick={() => setSelectedStudent(null)}
                  className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-755 text-slate-700 font-bold rounded-2xl text-center cursor-pointer transition-all"
                >
                  Selesai Membaca & Tutup File
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 4: BULK REGISTER STUDENTS */}
      <AnimatePresence>
        {isBulkOpen && (
          <div className="fixed inset-0 bg-slate-900/65 flex items-center justify-center p-4 z-50 overflow-y-auto w-full backdrop-blur-xs">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 w-full max-w-xl shadow-2xl relative border border-slate-100 max-h-[90vh] flex flex-col"
            >
              {/* Header */}
              <div className="flex justify-between items-center pb-4 border-b border-slate-150 mb-4 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="bg-indigo-50 p-2.5 rounded-2xl text-indigo-600">
                    <FileSpreadsheet size={22} />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-slate-950 font-display">Registrasi Siswa Massal (Excel / CSV)</h3>
                    <p className="text-xs text-slate-450">Unduh template spreadsheet, isi data, dan unggah kembali secara instan</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsBulkOpen(false)}
                  className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-700 transition"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Scrollable Container */}
              <div className="overflow-y-auto pr-1 flex-1 space-y-5 py-1">
                {/* Step 1: Download info banner */}
                <div className="bg-slate-50 border border-slate-150 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-slate-800">1. Unduh Template Excel Resmi (.xlsx)</p>
                    <p className="text-[11px] text-slate-500 max-w-sm">Siapkan data siswa Anda dengan menyalin format kolom yang sesuai standar lebar kolom sistem bimbingan BK profesional.</p>
                  </div>
                  <button
                    type="button"
                    onClick={downloadCSVTemplate}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl transition text-xs font-bold shrink-0 shadow-sm shadow-indigo-100"
                  >
                    <Download size={14} />
                    Unduh Template Excel
                  </button>
                </div>

                {/* Step 2: Upload section */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-800">2. Unggah Template Terisi</p>
                  
                  <div 
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                    onClick={() => document.getElementById('csv-file-input-id')?.click()}
                    className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                      dragActive 
                        ? 'border-indigo-500 bg-indigo-50/40' 
                        : 'border-slate-200 hover:border-indigo-400 bg-slate-50'
                    }`}
                  >
                    <input 
                      type="file" 
                      id="csv-file-input-id" 
                      accept=".xlsx, .xls, .csv" 
                      onChange={handleCSVFileChange}
                      className="hidden" 
                    />
                    <Upload size={32} className="mx-auto text-slate-450 mb-2 group-hover:scale-110 transition-transform" />
                    <p className="text-xs font-bold text-indigo-600">Tekan untuk memilih berkas Excel / CSV dari peranti</p>
                    <p className="text-[10px] text-slate-400 mt-1">Mendukung format file berekstensi .xlsx, .xls, atau .csv</p>
                  </div>
                </div>

                {/* Error/Success display feedback */}
                {bulkImportError && (
                  <p className="text-xs text-rose-500 bg-rose-50 p-3 rounded-xl border border-rose-100 flex items-center gap-2 font-medium">
                    <AlertTriangle size={15} />
                    {bulkImportError}
                  </p>
                )}

                {bulkImportSuccess && (
                  <p className="text-xs text-emerald-600 bg-emerald-50 p-3 rounded-xl border border-emerald-100 flex items-center gap-2 font-medium">
                    <CheckCircle2 size={15} />
                    {bulkImportSuccess}
                  </p>
                )}

                {/* Duplicate overwrite settings */}
                {parsedStudents.length > 0 && (
                  <div className="bg-slate-50 border border-slate-150 rounded-2xl p-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800">Perbarui Jika Siswa Sudah Terdaftar?</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Aktifkan untuk menimpa data siswa dengan NISN sama di database.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={overwriteDuplicates}
                        onChange={(e) => setOverwriteDuplicates(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                    </label>
                  </div>
                )}

                {/* Parsed Students Records Preview list */}
                {parsedStudents.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <p className="text-xs font-bold text-slate-800">Pratinjau Data Temuan ({parsedStudents.length} baris):</p>
                      <button 
                        onClick={() => setParsedStudents([])}
                        className="text-[10px] text-rose-500 hover:text-rose-600 hover:underline uppercase font-bold"
                      >
                        Bersihkan Berkas
                      </button>
                    </div>
                    
                    <div className="border border-slate-150 rounded-2xl divide-y divide-slate-100 max-h-48 overflow-y-auto bg-slate-50">
                      {parsedStudents.map((item, idx) => (
                        <div key={item.id} className="p-3 text-xs flex justify-between items-center gap-4">
                          <div className="min-w-0">
                            <p className="font-bold text-slate-800 truncate">{idx + 1}. {item.fullName || 'Nama Kosong'}</p>
                            <p className="text-[10px] text-slate-400 font-mono">NISN: {item.nisn || '-'} • Kelas: {item.className || '-'}</p>
                            {item.errors.length > 0 && (
                              <p className="text-[9px] text-rose-500 font-semibold mt-0.5">⚠️ Galat: {item.errors.join(', ')}</p>
                            )}
                            {item.isDuplicate && item.errors.length === 0 && (
                              <p className="text-[9px] text-amber-600 font-semibold mt-0.5">
                                🔹 {overwriteDuplicates ? 'Akan ditimpa/diperbarui' : 'Sudah terdaftar (akan dilewati)'}
                              </p>
                            )}
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold font-mono uppercase shrink-0 ${
                            item.errors.length > 0 
                              ? 'bg-rose-50 text-rose-500 border border-rose-100' 
                              : item.isDuplicate 
                              ? 'bg-amber-50 text-amber-600 border border-amber-100' 
                              : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                          }`}>
                            {item.errors.length > 0 ? 'gagal' : item.isDuplicate ? (overwriteDuplicates ? 'overwrite' : 'skip') : 'baru'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Form Controls */}
              <div className="flex gap-2.5 pt-4 border-t border-slate-100 text-xs shrink-0 mt-4">
                <button 
                  type="button"
                  onClick={() => setIsBulkOpen(false)}
                  className="flex-1 py-3 border border-slate-250 hover:bg-slate-50 text-slate-700 font-semibold rounded-xl text-center cursor-pointer"
                >
                  Batal
                </button>
                <button 
                  id="submit-bulk-students"
                  type="button"
                  onClick={handleBulkSubmit}
                  disabled={isBulkSubmitting || parsedStudents.length === 0}
                  className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-center cursor-pointer disabled:opacity-50"
                >
                  {isBulkSubmitting ? 'Mendaftarkan Massal...' : `Unggah & Registrasi (${parsedStudents.filter(s => s.errors.length === 0).length} valid)`}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
