import React, { useState } from 'react';
import { AppDatabaseState, CalendarEvent, GradeLevel, User } from '../../types';
import { GRADE_LEVELS } from '../../data/seedData';
import { getStudentGradeLevel, isCalendarEventVisibleToUser } from '../../utils/studentScope';
import { Calendar as CalendarIcon, Plus } from 'lucide-react';

interface CalendarViewProps {
  db: AppDatabaseState;
  currentUser: User;
  onUpdateDb: (updater: (prev: AppDatabaseState) => AppDatabaseState, syncMsg?: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  db,
  currentUser,
  onUpdateDb,
}) => {
  const isStaff = currentUser.role === 'ADMIN' || currentUser.role === 'TEACHER';
  const studentGrade = getStudentGradeLevel(currentUser);
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('month');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2026-12-05');
  const [time, setTime] = useState('09:00');
  const [type, setType] = useState<CalendarEvent['type']>('ตารางเรียน');
  const [targetGrade, setTargetGrade] = useState<'' | GradeLevel>('');
  const [description, setDescription] = useState('');

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const ev: CalendarEvent = {
      id: `cal_${Date.now()}`,
      title: title.trim(),
      date,
      time,
      type,
      gradeLevel: targetGrade || undefined,
      description: description.trim(),
    };
    onUpdateDb(
      (prev) => ({ ...prev, calendarEvents: [ev, ...prev.calendarEvents] }),
      'เพิ่มกิจกรรมลงในปฏิทินแล้ว'
    );
    setTitle('');
    setDescription('');
  };

  const visibleEvents = db.calendarEvents.filter((ev) =>
    isCalendarEventVisibleToUser(ev, currentUser, db.courses)
  );

  return (
    <div className="space-y-6">
      <div className="liquid-glass glass-sheen rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-sky-600" /> ปฏิทินการเรียน ตารางเรียน และกำหนดการสอบ
            {studentGrade ? ` (${studentGrade})` : ''}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            {studentGrade
              ? `แสดงเฉพาะตารางเรียนและกำหนดการของระดับชั้น ${studentGrade}`
              : 'รองรับมุมมองรายวัน รายสัปดาห์ และรายเดือน'}
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/70">
          {(['day', 'week', 'month'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setViewMode(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === m ? 'bg-sky-600 text-white' : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              {m === 'day' ? 'รายวัน' : m === 'week' ? 'รายสัปดาห์' : 'รายเดือน'}
            </button>
          ))}
        </div>
      </div>

      {isStaff && (
        <form onSubmit={handleAddEvent} className="liquid-glass rounded-3xl p-5 space-y-3">
          <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-sky-600" /> เพิ่มกำหนดการใหม่
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="ชื่อกิจกรรม / ตารางเรียน"
              required
              className="sm:col-span-2 px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <select
              value={type}
              onChange={(e) => setType(e.target.value as CalendarEvent['type'])}
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
            >
              <option value="ตารางเรียน">ตารางเรียน</option>
              <option value="วันส่งงาน">วันส่งงาน</option>
              <option value="วันสอบ">วันสอบ</option>
              <option value="กิจกรรม">กิจกรรม</option>
              <option value="วันหยุด">วันหยุด</option>
            </select>
            <select
              value={targetGrade}
              onChange={(e) => setTargetGrade(e.target.value as '' | GradeLevel)}
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
            >
              <option value="">ทุกชั้นเรียน</option>
              {GRADE_LEVELS.map((g) => (
                <option key={g} value={g}>
                  เฉพาะชั้น {g}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="รายละเอียดเพิ่มเติม..."
              className="flex-1 px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <button type="submit" className="btn-soft px-4 py-2 bg-sky-600 text-white text-xs font-semibold cursor-pointer">
              บันทึก
            </button>
          </div>
        </form>
      )}

      {visibleEvents.length === 0 ? (
        <div className="liquid-glass rounded-3xl p-8 text-center text-sm text-slate-600 dark:text-slate-300">
          ยังไม่มีกำหนดการสำหรับระดับชั้น {studentGrade || '-'} ในขณะนี้
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleEvents.map((ev) => (
            <div key={ev.id} className="liquid-glass rounded-2xl p-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-sky-700 dark:text-sky-300">
                  {ev.type}
                  {ev.gradeLevel ? ` · ${ev.gradeLevel}` : ''}
                </span>
                <span className="font-mono-tabular text-slate-500">
                  {ev.date} · {ev.time} น.
                </span>
              </div>
              <h4 className="font-display font-bold text-sm text-slate-900 dark:text-white">{ev.title}</h4>
              <p className="text-xs text-slate-600 dark:text-slate-300">{ev.description || ev.courseTitle}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
