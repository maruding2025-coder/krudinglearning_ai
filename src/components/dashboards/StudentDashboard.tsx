import React from 'react';
import { AppDatabaseState, Course, User } from '../../types';
import {
  getStudentGradeLevel,
  isAnnouncementVisibleToUser,
  isAssignmentVisibleToUser,
  isCalendarEventVisibleToUser,
  isCertificateVisibleToUser,
  isCourseVisibleToUser,
} from '../../utils/studentScope';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  GraduationCap,
  Megaphone,
  Play,
  Trophy,
} from 'lucide-react';

interface StudentDashboardProps {
  db: AppDatabaseState;
  currentUser: User;
  onOpenCourse: (course: Course) => void;
  onNavigate: (tabId: string) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  db,
  currentUser,
  onOpenCourse,
  onNavigate,
}) => {
  const studentGrade = getStudentGradeLevel(currentUser);

  // Student ONLY sees courses opened by the teacher AND belonging strictly to their own grade level
  const visibleCourses = db.courses.filter((c) => isCourseVisibleToUser(c, currentUser));
  const visibleCourseIds = new Set(visibleCourses.map((c) => c.id));

  const myAssignments = db.assignments.filter((a) => isAssignmentVisibleToUser(a, currentUser));
  const visibleAssignmentIds = new Set(myAssignments.map((a) => a.id));

  const myProgress = db.progress.filter(
    (p) => p.studentId === currentUser.id && visibleCourseIds.has(p.courseId) && p.completed
  );
  const myAttempts = db.quizAttempts.filter(
    (a) => a.studentId === currentUser.id && visibleCourseIds.has(a.courseId)
  );
  const mySubmissions = db.submissions.filter(
    (s) => s.studentId === currentUser.id && visibleAssignmentIds.has(s.assignmentId)
  );
  const myCertificates = db.certificates.filter((c) => isCertificateVisibleToUser(c, currentUser));

  const visibleAnnouncements = db.announcements.filter((a) =>
    isAnnouncementVisibleToUser(a, currentUser, db.courses)
  );
  const visibleCalendarEvents = db.calendarEvents.filter((ev) =>
    isCalendarEventVisibleToUser(ev, currentUser, db.courses)
  );

  const totalOpenLessons = visibleCourses.reduce(
    (sum, c) => sum + c.units.reduce((us, u) => us + u.lessons.length, 0),
    0
  );
  const overallProgress =
    totalOpenLessons > 0 ? Math.min(100, Math.round((myProgress.length / totalOpenLessons) * 100)) : 0;

  const totalScoreEarned = myAttempts.reduce((s, a) => s + a.score, 0) + currentUser.xp;
  const level = Math.max(1, Math.floor(currentUser.xp / 200) + 1);

  return (
    <div className="space-y-6">
      {/* Friendly Student Welcome Banner */}
      <div className="liquid-glass glass-sheen rounded-3xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-2xl text-white flex items-center justify-center shadow-lg shrink-0"
            style={{ backgroundColor: currentUser.avatarColor || '#0284c7' }}
          >
            <GraduationCap className="w-9 h-9" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
              {db.school.schoolName} · ปีการศึกษา {db.school.academicYear} ภาคเรียนที่ {db.school.semester}
            </p>
            <p className="text-xs font-medium text-sky-700 dark:text-sky-300 mt-0.5">
              รหัส {currentUser.studentCode || '-'} · ชั้น {studentGrade || '-'} · ห้อง {currentUser.classroom || '-'}
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
              สวัสดี {currentUser.fullName}
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              Level {level} · คะแนนสะสม {totalScoreEarned.toLocaleString()} แต้ม · เหรียญรางวัล {currentUser.badges.length} เหรียญ
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onNavigate('attendance')}
            className="btn-soft px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" /> เช็คชื่อเข้าเรียนวันนี้
          </button>
          <button
            onClick={() => onNavigate('certificates')}
            className="btn-soft px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Award className="w-4 h-4" /> เกียรติบัตรของฉัน ({myCertificates.length})
          </button>
        </div>
      </div>

      {/* Big Student Metric Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="liquid-glass glass-sheen rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
            <span>รายวิชาชั้น {studentGrade || '-'} ที่เปิดสอน</span>
            <BookOpen className="w-4 h-4 text-sky-600" />
          </div>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {visibleCourses.length} <span className="text-xs font-normal">วิชา</span>
          </p>
        </div>
        <div className="liquid-glass glass-sheen rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
            <span>ความก้าวหน้าการเรียน</span>
            <Trophy className="w-4 h-4 text-amber-500" />
          </div>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {overallProgress}%
          </p>
        </div>
        <div className="liquid-glass glass-sheen rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
            <span>งานชั้น {studentGrade || '-'}</span>
            <ClipboardCheck className="w-4 h-4 text-teal-600" />
          </div>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {mySubmissions.length}/{myAssignments.length} <span className="text-xs font-normal">ส่งแล้ว</span>
          </p>
        </div>
        <div className="liquid-glass glass-sheen rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
            <span>เกียรติบัตรที่ได้รับ</span>
            <Award className="w-4 h-4 text-rose-500" />
          </div>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {myCertificates.length} <span className="text-xs font-normal">ใบ</span>
          </p>
        </div>
      </div>

      {/* Courses Opened by Teacher for Student's Own Grade Level Only */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              รายวิชาและห้องเรียนออนไลน์ที่เปิดสอน ({studentGrade || '-'})
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              แสดงเฉพาะรายวิชาที่เปิดสอนในระดับชั้น {studentGrade || '-'} ของคุณเท่านั้น ต้องเรียนจบทีละหน่วยเพื่อปลดล็อกหน่วยถัดไป
            </p>
          </div>
          <div className="px-3.5 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-semibold shrink-0 self-start sm:self-auto">
            ระดับชั้นของฉัน: {studentGrade || '-'} ({currentUser.classroom || '-'})
          </div>
        </div>

        {visibleCourses.length === 0 ? (
          <div className="liquid-glass rounded-3xl p-8 text-center text-sm text-slate-600 dark:text-slate-300">
            ยังไม่มีรายวิชาที่เปิดสอนในระดับชั้น {studentGrade || '-'} กรุณารอคุณครูเปิดห้องเรียนของระดับชั้นนี้
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleCourses.map((course) => {
              const totalLessons = course.units.reduce((s, u) => s + u.lessons.length, 0);
              const doneCount = myProgress.filter((p) => p.courseId === course.id).length;
              const pct = totalLessons > 0 ? Math.round((doneCount / totalLessons) * 100) : 0;

              return (
                <div
                  key={course.id}
                  className="liquid-glass rounded-3xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1"
                >
                  <div>
                    <div className="relative h-40 overflow-hidden bg-slate-200 dark:bg-slate-800">
                      <img
                        src={course.coverUrl}
                        alt={course.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-end p-4">
                        <div className="text-white">
                          <p className="text-xs text-sky-200 font-medium">
                            {course.code} · {course.gradeLevel} · {course.hours} ชั่วโมง
                          </p>
                          <h3 className="font-display font-bold text-lg leading-snug">{course.title}</h3>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 space-y-2.5">
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                        {course.description}
                      </p>
                      <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                        <p>ครูผู้สอน: {course.teacherName}</p>
                        <p className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> {course.scheduleText}
                        </p>
                      </div>
                      <div className="space-y-1 pt-1">
                        <div className="flex justify-between text-xs font-medium">
                          <span className="text-slate-600 dark:text-slate-300">ความก้าวหน้า</span>
                          <span className="text-sky-700 dark:text-sky-300 tabular-nums">
                            {doneCount}/{totalLessons} บท ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-sky-600 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 pt-0">
                    <button
                      onClick={() => onOpenCourse(course)}
                      className="btn-soft w-full py-2.5 px-4 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" /> เข้าสู่ห้องเรียนทันที
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Announcements & Upcoming Scoped to Student's Grade Level */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="liquid-glass rounded-3xl p-5 space-y-3">
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-sky-600" /> ประกาศสำหรับชั้น {studentGrade || '-'}
          </h3>
          {visibleAnnouncements.length === 0 ? (
            <p className="text-xs text-slate-500 py-2">ยังไม่มีประกาศสำหรับระดับชั้น {studentGrade || '-'}</p>
          ) : (
            <div className="space-y-2.5">
              {visibleAnnouncements.slice(0, 4).map((a) => (
                <div key={a.id} className="p-3 rounded-2xl bg-white/70 dark:bg-slate-800/70 space-y-1">
                  <p className="font-semibold text-sm text-slate-900 dark:text-white">{a.title}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{a.message}</p>
                  <p className="text-[11px] text-slate-500">โดย {a.authorName}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="liquid-glass rounded-3xl p-5 space-y-3">
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-4 h-4 text-amber-600" /> กำหนดส่งงานและกิจกรรมชั้น {studentGrade || '-'}
          </h3>
          {visibleCalendarEvents.length === 0 ? (
            <p className="text-xs text-slate-500 py-2">ยังไม่มีกำหนดการสำหรับระดับชั้น {studentGrade || '-'}</p>
          ) : (
            <div className="space-y-2.5">
              {visibleCalendarEvents.slice(0, 4).map((ev) => (
                <div key={ev.id} className="p-3 rounded-2xl bg-white/70 dark:bg-slate-800/70 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-sm text-slate-900 dark:text-white">{ev.title}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{ev.type} · {ev.courseTitle || ev.description}</p>
                  </div>
                  <span className="font-mono-tabular text-xs font-semibold text-sky-700 dark:text-sky-300 shrink-0">
                    {ev.date}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
