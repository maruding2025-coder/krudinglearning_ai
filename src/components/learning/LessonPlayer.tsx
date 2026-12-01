import React, { useEffect, useState } from 'react';
import { AppDatabaseState, Course, Lesson, QuizAttempt, User } from '../../types';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Gamepad2,
  HelpCircle,
  Lightbulb,
  Sparkles,
} from 'lucide-react';

interface LessonPlayerProps {
  db: AppDatabaseState;
  course: Course;
  unitId: string;
  lesson: Lesson;
  currentUser: User;
  onBackToClassroom: () => void;
  onNavigateLesson: (unitId: string, lesson: Lesson) => void;
  onUpdateDb: (updater: (prev: AppDatabaseState) => AppDatabaseState, syncMsg?: string) => void;
}

export const LessonPlayer: React.FC<LessonPlayerProps> = ({
  db,
  course,
  unitId,
  lesson,
  currentUser,
  onBackToClassroom,
  onNavigateLesson,
  onUpdateDb,
}) => {
  const [section, setSection] = useState<'content' | 'activity' | 'quiz'>('content');
  const [answers, setAnswers] = useState<number[]>(Array(lesson.questions.length).fill(-1));
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [secondsElapsed, setSecondsElapsed] = useState(0);

  // Interactive matching game state
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedLefts, setMatchedLefts] = useState<string[]>([]);
  const [matchFeedback, setMatchFeedback] = useState<string | null>(null);

  useEffect(() => {
    setSection('content');
    setAnswers(Array(lesson.questions.length).fill(-1));
    setQuizSubmitted(false);
    setQuizScore(0);
    setSecondsElapsed(0);
    setSelectedLeft(null);
    setMatchedLefts([]);
    setMatchFeedback(null);
  }, [lesson.id, lesson.questions.length]);

  useEffect(() => {
    if (section !== 'quiz' || quizSubmitted) return;
    const t = window.setInterval(() => setSecondsElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [section, quizSubmitted]);

  // Flat list of lessons in course for Prev/Next navigation
  const flatLessons: Array<{ unitId: string; lesson: Lesson }> = [];
  course.units.forEach((u) => {
    u.lessons.forEach((l) => {
      if (currentUser.role !== 'STUDENT' || l.isPublished) {
        flatLessons.push({ unitId: u.id, lesson: l });
      }
    });
  });
  const currentIdx = flatLessons.findIndex((x) => x.lesson.id === lesson.id);
  const prevItem = currentIdx > 0 ? flatLessons[currentIdx - 1] : null;
  const nextItem = currentIdx >= 0 && currentIdx < flatLessons.length - 1 ? flatLessons[currentIdx + 1] : null;

  const isCompleted = db.progress.some(
    (p) => p.studentId === currentUser.id && p.lessonId === lesson.id && p.completed
  );

  const markLessonComplete = (score?: number) => {
    onUpdateDb((prev) => {
      const exists = prev.progress.some(
        (p) => p.studentId === currentUser.id && p.lessonId === lesson.id
      );
      const nextProgress = exists
        ? prev.progress.map((p) =>
            p.studentId === currentUser.id && p.lessonId === lesson.id
              ? {
                  ...p,
                  completed: true,
                  postTestScore: score ?? p.postTestScore,
                  completedAt: new Date().toISOString(),
                }
              : p
          )
        : [
            ...prev.progress,
            {
              id: `prog_${Date.now()}`,
              studentId: currentUser.id,
              courseId: course.id,
              unitId,
              lessonId: lesson.id,
              completed: true,
              postTestScore: score,
              quizTotal: lesson.questions.length,
              completedAt: new Date().toISOString(),
            },
          ];

      const nextUsers = prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, xp: u.xp + (exists ? 10 : 50) } : u
      );

      return { ...prev, progress: nextProgress, users: nextUsers };
    }, 'บันทึกความก้าวหน้าการเรียนเรียบร้อย (+XP)');
  };

  const handleSubmitQuiz = () => {
    let score = 0;
    lesson.questions.forEach((q, idx) => {
      if (answers[idx] === q.correctIndex) score += 1;
    });
    setQuizScore(score);
    setQuizSubmitted(true);

    const attempt: QuizAttempt = {
      id: `qa_${Date.now()}`,
      studentId: currentUser.id,
      studentName: currentUser.fullName,
      courseId: course.id,
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      score,
      total: lesson.questions.length,
      passed: score >= Math.ceil(lesson.questions.length * 0.6),
      answers,
      durationSeconds: secondsElapsed,
      submittedAt: new Date().toISOString(),
    };

    onUpdateDb((prev) => {
      const exists = prev.progress.some(
        (p) => p.studentId === currentUser.id && p.lessonId === lesson.id
      );
      const nextProgress = exists
        ? prev.progress.map((p) =>
            p.studentId === currentUser.id && p.lessonId === lesson.id
              ? {
                  ...p,
                  completed: true,
                  postTestScore: score,
                  quizTotal: lesson.questions.length,
                  completedAt: new Date().toISOString(),
                }
              : p
          )
        : [
            ...prev.progress,
            {
              id: `prog_${Date.now()}`,
              studentId: currentUser.id,
              courseId: course.id,
              unitId,
              lessonId: lesson.id,
              completed: true,
              postTestScore: score,
              quizTotal: lesson.questions.length,
              completedAt: new Date().toISOString(),
            },
          ];

      return {
        ...prev,
        quizAttempts: [attempt, ...prev.quizAttempts],
        progress: nextProgress,
        users: prev.users.map((u) =>
          u.id === currentUser.id ? { ...u, xp: u.xp + score * 10 } : u
        ),
      };
    }, `บันทึกคะแนนแบบทดสอบ ${score}/${lesson.questions.length} แล้ว`);
  };

  const pairs = lesson.matchingPairs || [];
  const shuffledRights = [...pairs].reverse();

  const handlePairRightClick = (rightVal: string) => {
    if (!selectedLeft) return;
    const match = pairs.find((p) => p.left === selectedLeft && p.right === rightVal);
    if (match) {
      setMatchedLefts((prev) => [...prev, selectedLeft]);
      setMatchFeedback('จับคู่ถูกต้อง! เยี่ยมมาก');
      setSelectedLeft(null);
    } else {
      setMatchFeedback('ยังไม่ตรงคู่ ลองใหม่อีกครั้งนะ');
    }
  };

  return (
    <div className="space-y-5">
      {/* Lesson Top Nav */}
      <div className="liquid-glass glass-sheen rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <button
            onClick={onBackToClassroom}
            className="text-xs font-semibold text-sky-700 dark:text-sky-300 flex items-center gap-1 hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> กลับสู่ {course.title}
          </button>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            {lesson.title}
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            รูปแบบ: {lesson.format} · {lesson.durationMinutes} นาที ·{' '}
            {isCompleted ? 'เรียนจบบทนี้แล้ว' : 'กำลังศึกษา'}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 shrink-0">
          <button
            onClick={() => setSection('content')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              section === 'content' ? 'bg-sky-600 text-white' : 'text-slate-700 dark:text-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" /> เนื้อหาบทเรียน
          </button>
          <button
            onClick={() => setSection('activity')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              section === 'activity' ? 'bg-sky-600 text-white' : 'text-slate-700 dark:text-slate-200'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5" /> กิจกรรม & แบบฝึกหัด
          </button>
          <button
            onClick={() => setSection('quiz')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              section === 'quiz' ? 'bg-sky-600 text-white' : 'text-slate-700 dark:text-slate-200'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" /> แบบทดสอบ ({lesson.questions.length} ข้อ)
          </button>
        </div>
      </div>

      {section === 'content' && (
        <div className="space-y-5">
          <div className="liquid-glass rounded-3xl p-6 space-y-5">
            <div className="p-4 rounded-2xl bg-sky-50/80 dark:bg-sky-950/40 space-y-1">
              <p className="text-xs font-semibold text-sky-700 dark:text-sky-300">จุดประสงค์การเรียนรู้</p>
              <p className="text-sm text-slate-900 dark:text-slate-100">{lesson.objectives}</p>
            </div>

            <div className="space-y-2">
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                สาระความรู้ประจำบทเรียน
              </h3>
              <p className="text-base leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-line">
                {lesson.content}
              </p>
            </div>

            {lesson.youtubeUrl && (
              <div className="p-4 rounded-2xl bg-white/70 dark:bg-slate-900/70 space-y-2">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">วิดีโอประกอบบทเรียน</p>
                <a
                  href={lesson.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-sky-600 underline"
                >
                  เปิดดูวิดีโอการสอน: {lesson.youtubeUrl}
                </a>
              </div>
            )}

            <div className="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 space-y-1">
              <p className="text-xs font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1">
                <Lightbulb className="w-4 h-4" /> ตัวอย่างประกอบความเข้าใจ
              </p>
              <p className="text-sm text-slate-800 dark:text-slate-200">{lesson.example}</p>
            </div>

            {/* Vocabulary */}
            {lesson.vocabulary.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                  คำศัพท์น่ารู้
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {lesson.vocabulary.map((v, i) => (
                    <div key={i} className="p-3 rounded-2xl bg-white/75 dark:bg-slate-900/75 space-y-0.5">
                      <p className="font-display font-semibold text-sm text-sky-700 dark:text-sky-300">
                        {v.term}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{v.meaning}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 space-y-1">
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">สรุปบทเรียน</p>
              <p className="text-sm text-slate-800 dark:text-slate-200">{lesson.summary}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={() => markLessonComplete()}
              className="btn-soft px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isCompleted ? 'บันทึกการเรียนจบแล้ว' : 'บันทึกว่าเรียนจบบทนี้ (+50 XP)'}
            </button>

            <button
              onClick={() => setSection('quiz')}
              className="btn-soft px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" /> ทำแบบทดสอบท้ายบท ({lesson.questions.length} ข้อ)
            </button>
          </div>
        </div>
      )}

      {section === 'activity' && (
        <div className="liquid-glass rounded-3xl p-6 space-y-6">
          <div className="space-y-2">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
              กิจกรรม Active Learning และแบบฝึกหัด
            </h3>
            <div className="p-4 rounded-2xl bg-white/75 dark:bg-slate-900/75 text-sm text-slate-800 dark:text-slate-200">
              <p className="font-semibold text-sky-700 dark:text-sky-300 text-xs mb-1">กิจกรรม</p>
              <p>{lesson.activity}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/75 dark:bg-slate-900/75 text-sm text-slate-800 dark:text-slate-200">
              <p className="font-semibold text-teal-700 dark:text-teal-300 text-xs mb-1">แบบฝึกหัดฝึกคิด</p>
              <p>{lesson.exercise}</p>
            </div>
          </div>

          {pairs.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                เกมจับคู่ความรู้ Interactive (คลิกคำด้านซ้าย แล้วคลิกความหมายด้านขวา)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  {pairs.map((p) => {
                    const done = matchedLefts.includes(p.left);
                    const active = selectedLeft === p.left;
                    return (
                      <button
                        key={p.left}
                        disabled={done}
                        onClick={() => setSelectedLeft(p.left)}
                        className={`w-full p-3 rounded-2xl text-left text-xs font-semibold transition-all cursor-pointer ${
                          done
                            ? 'bg-emerald-600 text-white'
                            : active
                            ? 'bg-sky-600 text-white ring-2 ring-sky-300'
                            : 'bg-white/80 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {p.left}
                      </button>
                    );
                  })}
                </div>
                <div className="space-y-2">
                  {shuffledRights.map((p) => {
                    const done = matchedLefts.includes(p.left);
                    return (
                      <button
                        key={p.right}
                        disabled={done}
                        onClick={() => handlePairRightClick(p.right)}
                        className={`w-full p-3 rounded-2xl text-left text-xs transition-all cursor-pointer ${
                          done
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                            : 'bg-white/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-slate-700'
                        }`}
                      >
                        {p.right}
                      </button>
                    );
                  })}
                </div>
              </div>
              {matchFeedback && (
                <p className="text-xs font-semibold text-sky-700 dark:text-sky-300">{matchFeedback}</p>
              )}
            </div>
          )}
        </div>
      )}

      {section === 'quiz' && (
        <div className="liquid-glass rounded-3xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200/70 dark:border-slate-800">
            <div>
              <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                แบบทดสอบประจำบทเรียน ({lesson.questions.length} ข้อ)
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                เกณฑ์ผ่าน 60% · ตรวจคำตอบอัตโนมัติพร้อมเฉลยและคำอธิบายทันที
              </p>
            </div>
            <div className="flex items-center gap-2 font-mono-tabular text-sm font-semibold text-sky-700 dark:text-sky-300">
              <Clock className="w-4 h-4" />
              {Math.floor(secondsElapsed / 60)}:{String(secondsElapsed % 60).padStart(2, '0')} นาที
            </div>
          </div>

          {quizSubmitted && (
            <div className="p-5 rounded-2xl bg-gradient-to-r from-sky-600 to-teal-600 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-sky-100">ผลการทดสอบของคุณ</p>
                <p className="font-display text-2xl font-bold tabular-nums">
                  ได้คะแนน {quizScore} / {lesson.questions.length} คะแนน (
                  {Math.round((quizScore / lesson.questions.length) * 100)}%)
                </p>
                <p className="text-xs mt-1">
                  {quizScore >= Math.ceil(lesson.questions.length * 0.6)
                    ? 'ผ่านเกณฑ์การประเมินแล้ว! ระบบบันทึกความก้าวหน้าและมอบ XP ให้เรียบร้อย'
                    : 'ยังไม่ผ่านเกณฑ์ 60% ลองทบทวนเฉลยด้านล่างแล้วทำใหม่อีกครั้งนะ'}
                </p>
              </div>
              <Award className="w-12 h-12 text-amber-300 shrink-0" />
            </div>
          )}

          <div className="space-y-4">
            {lesson.questions.map((q, qIdx) => (
              <div
                key={q.id}
                className="p-4 rounded-2xl bg-white/80 dark:bg-slate-900/80 space-y-3"
              >
                <p className="font-semibold text-sm text-slate-900 dark:text-white">
                  ข้อที่ {qIdx + 1}. {q.question}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oIdx) => {
                    const chosen = answers[qIdx] === oIdx;
                    const isCorrect = oIdx === q.correctIndex;
                    let cls =
                      'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100';
                    if (quizSubmitted) {
                      if (isCorrect) {
                        cls = 'bg-emerald-600 text-white border-emerald-600';
                      } else if (chosen && !isCorrect) {
                        cls = 'bg-rose-600 text-white border-rose-600';
                      }
                    } else if (chosen) {
                      cls = 'bg-sky-600 text-white border-sky-600';
                    }

                    return (
                      <button
                        key={oIdx}
                        disabled={quizSubmitted}
                        onClick={() =>
                          setAnswers((prev) => prev.map((a, idx) => (idx === qIdx ? oIdx : a)))
                        }
                        className={`p-3 rounded-xl text-left text-xs font-medium transition-colors cursor-pointer ${cls}`}
                      >
                        {['ก.', 'ข.', 'ค.', 'ง.'][oIdx]} {opt}
                      </button>
                    );
                  })}
                </div>
                {quizSubmitted && (
                  <p className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/40 p-2.5 rounded-xl">
                    เฉลยและคำอธิบาย: {q.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {!quizSubmitted ? (
              <button
                onClick={handleSubmitQuiz}
                className="btn-soft px-6 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold cursor-pointer"
              >
                ส่งคำตอบและตรวจคะแนนทันที
              </button>
            ) : (
              <button
                onClick={() => {
                  setAnswers(Array(lesson.questions.length).fill(-1));
                  setQuizSubmitted(false);
                  setSecondsElapsed(0);
                }}
                className="btn-soft px-5 py-2.5 bg-amber-500 text-white text-sm font-semibold cursor-pointer"
              >
                ทำแบบทดสอบใหม่อีกครั้ง
              </button>
            )}
          </div>
        </div>
      )}

      {/* Prev / Next Lesson Footer */}
      <div className="flex items-center justify-between gap-3">
        {prevItem ? (
          <button
            onClick={() => onNavigateLesson(prevItem.unitId, prevItem.lesson)}
            className="btn-soft px-4 py-2.5 bg-white/85 dark:bg-slate-800/85 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> บทเรียนก่อนหน้า
          </button>
        ) : (
          <div />
        )}

        {nextItem && (
          <button
            onClick={() => onNavigateLesson(nextItem.unitId, nextItem.lesson)}
            className="btn-soft px-4 py-2.5 bg-sky-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            เรียนบทถัดไป <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
