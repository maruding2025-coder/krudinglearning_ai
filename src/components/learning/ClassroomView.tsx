import React, { useState } from 'react';
import { AppDatabaseState, Course, Lesson, User } from '../../types';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Lock,
  MessageSquare,
  Play,
  Send,
  User as UserIcon,
} from 'lucide-react';

interface ClassroomViewProps {
  db: AppDatabaseState;
  course: Course;
  currentUser: User;
  onBack: () => void;
  onSelectLesson: (unitId: string, lesson: Lesson) => void;
  onUpdateDb: (updater: (prev: AppDatabaseState) => AppDatabaseState, syncMsg?: string) => void;
}

export const ClassroomView: React.FC<ClassroomViewProps> = ({
  db,
  course,
  currentUser,
  onBack,
  onSelectLesson,
  onUpdateDb,
}) => {
  const [tab, setTab] = useState<'lessons' | 'info' | 'discussion'>('lessons');
  const [messageText, setMessageText] = useState('');

  const isStudent = currentUser.role === 'STUDENT';
  const myCompletedLessons = new Set(
    db.progress
      .filter((p) => p.studentId === currentUser.id && p.courseId === course.id && p.completed)
      .map((p) => p.lessonId)
  );

  // Sequential unit locking: Unit i+1 unlocks only if ALL lessons in Unit i are completed!
  const isUnitUnlocked = (unitIndex: number): boolean => {
    if (!isStudent || unitIndex === 0) return true;
    const prevUnit = course.units[unitIndex - 1];
    if (!prevUnit || prevUnit.lessons.length === 0) return true;
    return prevUnit.lessons.every((l) => myCompletedLessons.has(l.id));
  };

  const courseDiscussions = db.discussions.filter((d) => d.courseId === course.id);

  const handleSendDiscussion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim()) return;
    onUpdateDb(
      (prev) => ({
        ...prev,
        discussions: [
          ...prev.discussions,
          {
            id: `disc_${Date.now()}`,
            courseId: course.id,
            authorId: currentUser.id,
            authorName: currentUser.fullName,
            authorRole: currentUser.role,
            message: messageText.trim(),
            createdAt: new Date().toISOString(),
          },
        ],
      }),
      'ส่งข้อความถาม-ตอบในห้องเรียนแล้ว'
    );
    setMessageText('');
  };

  const totalLessons = course.units.reduce((s, u) => s + u.lessons.length, 0);
  const completedCount = course.units.reduce(
    (s, u) => s + u.lessons.filter((l) => myCompletedLessons.has(l.id)).length,
    0
  );
  const progressPct = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  return (
    <div className="space-y-6">
      <button
        onClick={onBack}
        className="btn-soft px-3.5 py-2 bg-white/80 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> กลับหน้ารายวิชา
      </button>

      {/* Course Hero */}
      <div className="liquid-glass rounded-3xl overflow-hidden">
        <div className="relative h-52 sm:h-60 bg-slate-900">
          <img
            src={course.coverUrl}
            alt={course.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent flex flex-col justify-end p-6 text-white">
            <p className="text-xs text-sky-300 font-medium">
              {course.code} · รายวิชา{course.subject} · {course.gradeLevel} · {course.hours} ชั่วโมง
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">{course.title}</h1>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-200 mt-2">
              <span className="flex items-center gap-1">
                <UserIcon className="w-3.5 h-3.5" /> {course.teacherName}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> {course.scheduleText}
              </span>
              <span className="flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5" /> {course.units.length} หน่วย · {totalLessons} บทเรียน
              </span>
            </div>
          </div>
        </div>

        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1 space-y-1.5">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-slate-600 dark:text-slate-300">ความก้าวหน้าการเรียนในรายวิชานี้</span>
              <span className="text-sky-700 dark:text-sky-300 tabular-nums font-semibold">
                {completedCount}/{totalLessons} บทเรียน ({progressPct}%)
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-sky-600 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 shrink-0">
            <button
              onClick={() => setTab('lessons')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                tab === 'lessons' ? 'bg-sky-600 text-white' : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              หน่วยการเรียนรู้และบทเรียน
            </button>
            <button
              onClick={() => setTab('info')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                tab === 'info' ? 'bg-sky-600 text-white' : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              ข้อมูลรายวิชา & ตัวชี้วัด
            </button>
            <button
              onClick={() => setTab('discussion')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                tab === 'discussion' ? 'bg-sky-600 text-white' : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              ถาม-ตอบ ({courseDiscussions.length})
            </button>
          </div>
        </div>
      </div>

      {tab === 'lessons' && (
        <div className="space-y-5">
          {course.units.map((unit, uIdx) => {
            const unlocked = isUnitUnlocked(uIdx);
            const unitDoneCount = unit.lessons.filter((l) => myCompletedLessons.has(l.id)).length;
            return (
              <div
                key={unit.id}
                className={`liquid-glass rounded-3xl p-5 space-y-3 ${
                  !unlocked ? 'opacity-80' : ''
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      {!unlocked && <Lock className="w-4 h-4 text-amber-600" />}
                      <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                        {unit.title}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{unit.description}</p>
                  </div>
                  <span className="text-xs font-semibold text-sky-700 dark:text-sky-300 tabular-nums shrink-0">
                    {unlocked
                      ? `เรียนแล้ว ${unitDoneCount}/${unit.lessons.length} บท`
                      : `ต้องเรียนจบหน่วยที่ ${uIdx} ก่อนเพื่อปลดล็อก`}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {unit.lessons
                    .filter((l) => !isStudent || l.isPublished)
                    .map((lesson) => {
                      const done = myCompletedLessons.has(lesson.id);
                      return (
                        <div
                          key={lesson.id}
                          className="p-4 rounded-2xl bg-white/75 dark:bg-slate-900/75 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-1.5">
                              {done ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              ) : !unlocked ? (
                                <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                              ) : (
                                <BookOpen className="w-4 h-4 text-sky-600 shrink-0" />
                              )}
                              <h4 className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                                {lesson.title}
                              </h4>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {lesson.format} · {lesson.durationMinutes} นาที · แบบทดสอบ {lesson.questions.length} ข้อ
                            </p>
                          </div>

                          <button
                            disabled={!unlocked}
                            onClick={() => onSelectLesson(unit.id, lesson)}
                            className={`btn-soft px-3.5 py-2 text-xs font-semibold flex items-center gap-1 shrink-0 ${
                              unlocked
                                ? 'bg-sky-600 hover:bg-sky-700 text-white cursor-pointer'
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            {done ? 'ทบทวน' : 'เข้าเรียน'}
                          </button>
                        </div>
                      );
                    })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'info' && (
        <div className="liquid-glass glass-sheen rounded-3xl p-6 space-y-4">
          <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
            รายละเอียดรายวิชา {course.title}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="p-4 rounded-2xl bg-white/70 dark:bg-slate-900/70 space-y-1">
              <p className="text-xs font-semibold text-sky-700 dark:text-sky-300">คำอธิบายรายวิชา</p>
              <p className="text-slate-800 dark:text-slate-200">{course.description}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/70 dark:bg-slate-900/70 space-y-1">
              <p className="text-xs font-semibold text-sky-700 dark:text-sky-300">วัตถุประสงค์การเรียนรู้</p>
              <p className="text-slate-800 dark:text-slate-200">{course.objectives}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/70 dark:bg-slate-900/70 space-y-1">
              <p className="text-xs font-semibold text-sky-700 dark:text-sky-300">มาตรฐาน / ตัวชี้วัด</p>
              <p className="text-slate-800 dark:text-slate-200">{course.indicators}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/70 dark:bg-slate-900/70 space-y-1">
              <p className="text-xs font-semibold text-sky-700 dark:text-sky-300">ตารางเรียนและเวลาเรียน</p>
              <p className="text-slate-800 dark:text-slate-200">
                {course.scheduleText} (รวม {course.hours} ชั่วโมง · ปีการศึกษา {course.academicYear} ภาคเรียนที่ {course.semester})
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'discussion' && (
        <div className="liquid-glass rounded-3xl p-6 space-y-4">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-sky-600" /> กระดานสนทนาถาม-ตอบในห้องเรียน
          </h3>
          <div className="space-y-2.5 max-h-72 overflow-y-auto">
            {courseDiscussions.map((d) => (
              <div key={d.id} className="p-3.5 rounded-2xl bg-white/75 dark:bg-slate-900/75 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white">{d.authorName}</span>
                  <span className="text-slate-500">{d.authorRole === 'STUDENT' ? 'นักเรียน' : 'ครูผู้สอน'}</span>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-200">{d.message}</p>
              </div>
            ))}
          </div>
          <form onSubmit={handleSendDiscussion} className="flex gap-2">
            <input
              type="text"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="พิมพ์คำถามหรือแลกเปลี่ยนความคิดเห็นกับครูและเพื่อน..."
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
            />
            <button type="submit" className="btn-soft px-4 py-2 bg-sky-600 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer">
              <Send className="w-4 h-4" /> ส่ง
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
