import React, { useState } from 'react';
import { AppDatabaseState, GradeLevel, User } from '../../types';
import { GRADE_LEVELS } from '../../data/seedData';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Megaphone,
  Plus,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';

interface TeacherDashboardProps {
  db: AppDatabaseState;
  currentUser: User;
  mode: 'dashboard' | 'classrooms';
  onUpdateDb: (updater: (prev: AppDatabaseState) => AppDatabaseState, syncMsg?: string) => void;
  onNavigate: (tabId: string) => void;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  db,
  currentUser,
  mode,
  onUpdateDb,
  onNavigate,
}) => {
  const [selectedClassroom, setSelectedClassroom] = useState(db.classrooms[3]?.name || 'ป.4/1');
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>('ป.4');
  const [bulkStudents, setBulkStudents] = useState('');
  const [annTitle, setAnnTitle] = useState('');
  const [annMsg, setAnnMsg] = useState('');
  const [confirmDeleteStudentId, setConfirmDeleteStudentId] = useState<string | null>(null);

  const students = db.users.filter((u) => u.role === 'STUDENT');
  const pendingSubs = db.submissions.filter((s) => s.status === 'ส่งแล้ว' || s.status === 'ส่งล่าช้า');
  const totalLessons = db.courses.reduce(
    (sum, c) => sum + c.units.reduce((us, u) => us + u.lessons.length, 0),
    0
  );

  const handleBulkAddToClassroom = () => {
    const names = bulkStudents
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    if (names.length === 0) return;

    const newStudents: User[] = names.map((line, i) => {
      const [fullName, code] = line.split(',').map((p) => p.trim());
      return {
        id: `student_${Date.now()}_${i}`,
        username: `stu_${Date.now().toString().slice(-4)}_${i + 1}`,
        password: '1234',
        role: 'STUDENT',
        fullName,
        studentCode: code || `69${Math.floor(1000 + Math.random() * 8999)}`,
        gradeLevel: selectedGrade,
        classroom: selectedClassroom,
        seatNo: students.filter((s) => s.classroom === selectedClassroom).length + i + 1,
        avatarColor: '#0284c7',
        status: 'active',
        xp: 0,
        badges: ['สมาชิกห้องเรียน'],
        createdAt: new Date().toISOString(),
      };
    });

    onUpdateDb(
      (prev) => ({ ...prev, users: [...prev.users, ...newStudents] }),
      `เพิ่มนักเรียน ${newStudents.length} คนเข้าห้อง ${selectedClassroom} แล้ว`
    );
    setBulkStudents('');
  };

  const handleAddAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMsg.trim()) return;
    onUpdateDb(
      (prev) => ({
        ...prev,
        announcements: [
          {
            id: `ann_${Date.now()}`,
            title: annTitle.trim(),
            message: annMsg.trim(),
            authorName: currentUser.fullName,
            targetRole: 'ALL',
            createdAt: new Date().toISOString(),
          },
          ...prev.announcements,
        ],
      }),
      'เผยแพร่ประกาศเรียบร้อยแล้ว'
    );
    setAnnTitle('');
    setAnnMsg('');
  };

  if (mode === 'classrooms') {
    const roomStudents = students.filter((s) => s.classroom === selectedClassroom);
    return (
      <div className="space-y-6">
        <div className="liquid-glass rounded-3xl p-6 glass-sheen">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            จัดการห้องเรียนออนไลน์ (ป.1–ป.6)
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            เลือกห้องเรียน เพิ่มนักเรียนหลายคนพร้อมกัน และเปิด/ปิดรายวิชาสำหรับนักเรียน
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {db.classrooms.map((cls) => {
            const count = students.filter((s) => s.classroom === cls.name).length;
            const active = selectedClassroom === cls.name;
            return (
              <button
                key={cls.id}
                onClick={() => {
                  setSelectedClassroom(cls.name);
                  setSelectedGrade(cls.gradeLevel);
                }}
                className={`p-4 rounded-2xl text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-sky-600 text-white shadow-md'
                    : 'liquid-glass hover:bg-white/90 dark:hover:bg-slate-800/90'
                }`}
              >
                <p className="font-display font-bold text-base">{cls.name}</p>
                <p className={`text-xs mt-1 tabular-nums ${active ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'}`}>
                  นักเรียน {count} คน
                </p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="liquid-glass rounded-3xl p-5 space-y-3">
            <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-sky-600" /> เพิ่มรายชื่อนักเรียนเข้าห้อง {selectedClassroom} (เพิ่มได้หลายคนพร้อมกัน)
            </h3>
            <textarea
              rows={4}
              value={bulkStudents}
              onChange={(e) => setBulkStudents(e.target.value)}
              placeholder={'พิมพ์รายชื่อ 1 คนต่อบรรทัด เช่น:\nเด็กชายสมชาย ใจดี\nเด็กหญิงสมหญิง รักเรียน,690412'}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <button
              onClick={handleBulkAddToClassroom}
              className="btn-soft px-4 py-2 bg-sky-600 text-white text-xs font-semibold cursor-pointer"
            >
              เพิ่มนักเรียนเข้าห้อง {selectedClassroom}
            </button>
          </div>

          <div className="liquid-glass rounded-3xl p-5 space-y-3">
            <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
              รายชื่อนักเรียนในห้อง {selectedClassroom} ({roomStudents.length} คน)
            </h3>
            {roomStudents.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4">ยังไม่มีนักเรียนในห้องนี้</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {roomStudents.map((st, idx) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/70 dark:bg-slate-800/70 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {idx + 1}. {st.fullName}
                      </span>
                      <span className="text-slate-500 ml-2 font-mono-tabular">
                        ({st.studentCode} · {st.username})
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sky-700 dark:text-sky-300 font-mono-tabular font-semibold">
                        {st.xp} XP
                      </span>
                      {confirmDeleteStudentId === st.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              onUpdateDb(
                                (prev) => ({
                                  ...prev,
                                  users: prev.users.filter((u) => u.id !== st.id),
                                  progress: prev.progress.filter((p) => p.studentId !== st.id),
                                  quizAttempts: prev.quizAttempts.filter((q) => q.studentId !== st.id),
                                  submissions: prev.submissions.filter((s) => s.studentId !== st.id),
                                  attendance: prev.attendance.filter((a) => a.studentId !== st.id),
                                }),
                                `ลบนักเรียน "${st.fullName}" ออกจากระบบแล้ว`
                              );
                              setConfirmDeleteStudentId(null);
                            }}
                            className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            ยืนยันลบ
                          </button>
                          <button
                            onClick={() => setConfirmDeleteStudentId(null)}
                            className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] cursor-pointer"
                          >
                            ยกเลิก
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteStudentId(st.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer"
                          title="ลบนักเรียนออกจากห้องเรียน"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="liquid-glass rounded-3xl p-6 glass-sheen flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
            {db.school.schoolName} · ปีการศึกษา {db.school.academicYear} ภาคเรียนที่ {db.school.semester} · {currentUser.fullName}
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            ภาพรวมการจัดการเรียนการสอนของคุณครู
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onNavigate('ai-studio')}
            className="btn-soft px-4 py-2 bg-sky-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" /> AI ช่วยสร้างบทเรียน
          </button>
          <button
            onClick={() => onNavigate('assignments')}
            className="btn-soft px-4 py-2 bg-teal-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <ClipboardCheck className="w-4 h-4" /> ตรวจงาน ({pendingSubs.length})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="liquid-glass glass-sheen rounded-2xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">ห้องเรียนที่ดูแล</p>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {db.classrooms.length} <span className="text-xs font-normal">ห้อง</span>
          </p>
        </div>
        <div className="liquid-glass glass-sheen rounded-2xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">นักเรียนในระบบ</p>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {students.length} <span className="text-xs font-normal">คน</span>
          </p>
        </div>
        <div className="liquid-glass glass-sheen rounded-2xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">บทเรียนออนไลน์</p>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {totalLessons} <span className="text-xs font-normal">บทเรียน</span>
          </p>
        </div>
        <div className="liquid-glass glass-sheen rounded-2xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">งานรอตรวจ</p>
          <p className="font-display text-2xl font-bold text-amber-600 tabular-nums mt-1">
            {pendingSubs.length} <span className="text-xs font-normal text-slate-500">ชิ้น</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Announcement Composer */}
        <form onSubmit={handleAddAnnouncement} className="liquid-glass rounded-3xl p-6 space-y-3">
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-sky-600" /> ประกาศแจ้งข่าวสารถึงนักเรียน
          </h3>
          <input
            type="text"
            value={annTitle}
            onChange={(e) => setAnnTitle(e.target.value)}
            placeholder="หัวข้อประกาศ"
            required
            className="w-full px-3.5 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
          />
          <textarea
            rows={3}
            value={annMsg}
            onChange={(e) => setAnnMsg(e.target.value)}
            placeholder="รายละเอียดประกาศ..."
            required
            className="w-full px-3.5 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
          />
          <button type="submit" className="btn-soft px-4 py-2 bg-sky-600 text-white text-xs font-semibold cursor-pointer">
            ส่งประกาศทันที
          </button>
        </form>

        {/* Quick Tools */}
        <div className="liquid-glass rounded-3xl p-6 space-y-3">
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            เครื่องมือครูผู้สอน
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => onNavigate('curriculum')}
              className="btn-soft p-4 bg-white/75 dark:bg-slate-800/75 text-left space-y-1 cursor-pointer"
            >
              <BookOpen className="w-5 h-5 text-sky-600" />
              <p className="font-display font-semibold text-sm text-slate-900 dark:text-white">แก้ไข/เพิ่มบทเรียน</p>
              <p className="text-xs text-slate-500">เปิด-ปิดวิชาให้นักเรียน</p>
            </button>
            <button
              onClick={() => onNavigate('attendance')}
              className="btn-soft p-4 bg-white/75 dark:bg-slate-800/75 text-left space-y-1 cursor-pointer"
            >
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <p className="font-display font-semibold text-sm text-slate-900 dark:text-white">เช็คชื่อเข้าเรียน</p>
              <p className="text-xs text-slate-500">ดูและแก้ไขสถานะรายวัน</p>
            </button>
            <button
              onClick={() => onNavigate('certificates')}
              className="btn-soft p-4 bg-white/75 dark:bg-slate-800/75 text-left space-y-1 cursor-pointer"
            >
              <Award className="w-5 h-5 text-amber-600" />
              <p className="font-display font-semibold text-sm text-slate-900 dark:text-white">ออกเกียรติบัตร A4</p>
              <p className="text-xs text-slate-500">แนบพื้นหลังและบันทึก Drive</p>
            </button>
            <button
              onClick={() => onNavigate('classrooms')}
              className="btn-soft p-4 bg-white/75 dark:bg-slate-800/75 text-left space-y-1 cursor-pointer"
            >
              <Users className="w-5 h-5 text-indigo-600" />
              <p className="font-display font-semibold text-sm text-slate-900 dark:text-white">จัดการห้องเรียน</p>
              <p className="text-xs text-slate-500">ป.1–ป.6 ({GRADE_LEVELS.length} ชั้น)</p>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
