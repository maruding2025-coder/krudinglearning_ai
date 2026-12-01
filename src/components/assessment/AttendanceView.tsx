import React, { useEffect, useState } from 'react';
import { AppDatabaseState, AttendanceRecord, AttendanceStatus, User } from '../../types';
import { isCourseVisibleToUser } from '../../utils/studentScope';
import { CheckCircle2, Clock, Trash2 } from 'lucide-react';

interface AttendanceViewProps {
  db: AppDatabaseState;
  currentUser: User;
  onUpdateDb: (updater: (prev: AppDatabaseState) => AppDatabaseState, syncMsg?: string) => void;
}

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  db,
  currentUser,
  onUpdateDb,
}) => {
  const isStaff = currentUser.role === 'ADMIN' || currentUser.role === 'TEACHER';
  const today = new Date().toISOString().slice(0, 10);
  const openCourses = db.courses.filter((c) =>
    isStaff ? c.isOpenForStudents : isCourseVisibleToUser(c, currentUser)
  );
  const [selectedCourseId, setSelectedCourseId] = useState(
    openCourses[0]?.id || (isStaff ? db.courses[0]?.id || '' : '')
  );
  const [status, setStatus] = useState<AttendanceStatus>('มาเรียน');
  const [message, setMessage] = useState<string | null>(null);
  const [filterDate, setFilterDate] = useState(today);
  const [confirmDeleteAttId, setConfirmDeleteAttId] = useState<string | null>(null);

  useEffect(() => {
    if (!openCourses.some((c) => c.id === selectedCourseId)) {
      setSelectedCourseId(openCourses[0]?.id || '');
    }
  }, [currentUser.id, currentUser.gradeLevel, openCourses.length]);

  const handleStudentCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const duplicate = db.attendance.find(
      (a) =>
        a.studentId === currentUser.id &&
        a.courseId === selectedCourseId &&
        a.date === today
    );
    if (duplicate) {
      setMessage('คุณได้ลงชื่อเข้าเรียนในรายวิชาและวันนี้เรียบร้อยแล้ว (ระบบป้องกันการเช็คชื่อซ้ำ)');
      return;
    }

    const course = db.courses.find((c) => c.id === selectedCourseId);
    const rec: AttendanceRecord = {
      id: `att_${Date.now()}`,
      studentId: currentUser.id,
      studentName: currentUser.fullName,
      studentCode: currentUser.studentCode || '-',
      classroom: currentUser.classroom || '-',
      courseId: selectedCourseId,
      courseTitle: course?.title || '',
      date: today,
      time: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
      status,
    };

    onUpdateDb(
      (prev) => ({
        ...prev,
        attendance: [rec, ...prev.attendance],
        users: prev.users.map((u) => (u.id === currentUser.id ? { ...u, xp: u.xp + 15 } : u)),
      }),
      'เช็คชื่อเข้าเรียนสำเร็จ (+15 XP)'
    );
    setMessage(`เช็คชื่อเข้าเรียนวิชา "${course?.title}" เวลา ${rec.time} น. เรียบร้อยแล้ว!`);
  };

  const handleTeacherEditStatus = (attId: string, nextStatus: AttendanceStatus) => {
    onUpdateDb(
      (prev) => ({
        ...prev,
        attendance: prev.attendance.map((a) => (a.id === attId ? { ...a, status: nextStatus } : a)),
      }),
      'อัปเดตสถานะการเข้าเรียนแล้ว'
    );
  };

  const handleDeleteAttendance = (record: AttendanceRecord) => {
    onUpdateDb(
      (prev) => ({
        ...prev,
        attendance: prev.attendance.filter((a) => a.id !== record.id),
      }),
      `ลบประวัติการเข้าเรียนของ ${record.studentName} เรียบร้อยแล้ว`
    );
    setConfirmDeleteAttId(null);
  };

  const visibleRecords = db.attendance.filter((a) =>
    isStaff ? !filterDate || a.date === filterDate : a.studentId === currentUser.id
  );

  return (
    <div className="space-y-6">
      <div className="liquid-glass glass-sheen rounded-3xl p-6">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" /> ระบบเช็คชื่อเข้าเรียนออนไลน์
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
          บันทึกเวลาเข้าเรียนรายวิชา ป้องกันการเช็คชื่อซ้ำในวันเดียวกัน พร้อมรายงานสำหรับครู
        </p>
      </div>

      {!isStaff && (
        <form onSubmit={handleStudentCheckIn} className="liquid-glass rounded-3xl p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">เลือกรายวิชาที่เข้าเรียน</label>
              <select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
              >
                {openCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">สถานะการเข้าเรียน</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AttendanceStatus)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
              >
                <option value="มาเรียน">มาเรียน</option>
                <option value="มาสาย">มาสาย</option>
                <option value="ลา">ลา</option>
              </select>
            </div>
          </div>

          {message && (
            <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-xs font-semibold text-sky-800 dark:text-sky-200">
              {message}
            </div>
          )}

          <button
            type="submit"
            className="btn-soft px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Clock className="w-4 h-4" /> ลงชื่อเข้าเรียนวันนี้ ({today})
          </button>
        </form>
      )}

      <div className="liquid-glass rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            ประวัติการเข้าเรียน ({visibleRecords.length} รายการ)
          </h3>
          {isStaff && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-white/85 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <button
                onClick={() => setFilterDate('')}
                className="text-xs text-sky-600 hover:underline cursor-pointer"
              >
                แสดงทุกวัน
              </button>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500">
                <th className="py-2.5 px-3">วันที่</th>
                <th className="py-2.5 px-3">เวลา</th>
                <th className="py-2.5 px-3">นักเรียน</th>
                <th className="py-2.5 px-3">ห้อง</th>
                <th className="py-2.5 px-3">รายวิชา</th>
                <th className="py-2.5 px-3">สถานะ</th>
                {isStaff && <th className="py-2.5 px-3 text-right">จัดการ</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
              {visibleRecords.length === 0 ? (
                <tr>
                  <td
                    colSpan={isStaff ? 7 : 6}
                    className="py-6 text-center text-slate-500 dark:text-slate-400"
                  >
                    ยังไม่มีประวัติการเข้าเรียนในรายการนี้
                  </td>
                </tr>
              ) : (
                visibleRecords.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 px-3 font-mono-tabular">{a.date}</td>
                    <td className="py-2.5 px-3 font-mono-tabular">{a.time}</td>
                    <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white">{a.studentName}</td>
                    <td className="py-2.5 px-3">{a.classroom}</td>
                    <td className="py-2.5 px-3">{a.courseTitle}</td>
                    <td className="py-2.5 px-3">
                      {isStaff ? (
                        <select
                          value={a.status}
                          onChange={(e) => handleTeacherEditStatus(a.id, e.target.value as AttendanceStatus)}
                          className="px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                        >
                          <option value="มาเรียน">มาเรียน</option>
                          <option value="มาสาย">มาสาย</option>
                          <option value="ลา">ลา</option>
                          <option value="ขาดเรียน">ขาดเรียน</option>
                        </select>
                      ) : (
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">{a.status}</span>
                      )}
                    </td>
                    {isStaff && (
                      <td className="py-2.5 px-3 text-right">
                        {confirmDeleteAttId === a.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteAttendance(a)}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              ยืนยันลบ
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAttId(null)}
                              className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] cursor-pointer"
                            >
                              ยกเลิก
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteAttId(a.id)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 inline-flex items-center gap-1 text-xs font-medium cursor-pointer"
                            title="ลบประวัติการเข้าเรียน"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>ลบ</span>
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
