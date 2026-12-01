import React, { useEffect, useState } from 'react';
import { AppDatabaseState, GradeLevel, Lesson, QuizQuestion } from '../../types';
import { GRADE_LEVELS, PRIMARY_SUBJECTS } from '../../data/seedData';
import { AlertCircle, BookOpen, CheckCircle2, Loader2, Sparkles } from 'lucide-react';

interface AILessonStudioProps {
  db: AppDatabaseState;
  onUpdateDb: (updater: (prev: AppDatabaseState) => AppDatabaseState, syncMsg?: string) => void;
}

export const AILessonStudio: React.FC<AILessonStudioProps> = ({ db, onUpdateDb }) => {
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [subject, setSubject] = useState(PRIMARY_SUBJECTS[11]);
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>('ป.4');
  const [topic, setTopic] = useState('');
  const [objectives, setObjectives] = useState('');
  const [duration, setDuration] = useState('50 นาที');
  const [teachingStyle, setTeachingStyle] = useState('Active Learning แบบมีส่วนร่วม');
  const [studentLevel, setStudentLevel] = useState('คละความสามารถระดับประถม');
  const [activityType, setActivityType] = useState('เกมจับคู่ ใบงาน และอภิปราย');
  const [mediaType, setMediaType] = useState('ใบความรู้ สไลด์ และแบบทดสอบ 10 ข้อ');

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<any | null>(null);
  const [targetCourseId, setTargetCourseId] = useState(db.courses[0]?.id || '');
  const [targetUnitId, setTargetUnitId] = useState(db.courses[0]?.units[0]?.id || '');

  useEffect(() => {
    fetch('/api/ai/status')
      .then((r) => r.json())
      .then((d) => setAiConfigured(Boolean(d.configured)))
      .catch(() => setAiConfigured(false));
  }, []);

  const selectedCourse = db.courses.find((c) => c.id === targetCourseId) || db.courses[0];

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setError(null);
    setGenerating(true);
    try {
      const res = await fetch('/api/ai/generate-lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          gradeLevel,
          topic,
          objectives,
          duration,
          teachingStyle,
          studentLevel,
          activityType,
          mediaType,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || 'ไม่สามารถเรียกใช้งาน Gemini AI ได้');
        return;
      }
      setDraft(json.data);
    } catch (err: any) {
      setError(err?.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์ AI');
    } finally {
      setGenerating(false);
    }
  };

  const handlePublishToCourse = () => {
    if (!draft || !selectedCourse) return;
    const unitId = targetUnitId || selectedCourse.units[0]?.id;
    if (!unitId) {
      setError('กรุณาสร้างหน่วยการเรียนรู้ในรายวิชาเป้าหมายก่อนเผยแพร่');
      return;
    }

    const lessonId = `${unitId}_ai_${Date.now()}`;
    const questions: QuizQuestion[] = (draft.quizQuestions || []).slice(0, 10).map((q: any, i: number) => ({
      id: `${lessonId}_q${i + 1}`,
      type: 'multiple_choice',
      question: q.question || `ข้อที่ ${i + 1}`,
      options: Array.isArray(q.options) && q.options.length >= 4 ? q.options.slice(0, 4) : ['ก', 'ข', 'ค', 'ง'],
      correctIndex: typeof q.correctIndex === 'number' ? q.correctIndex : 0,
      explanation: q.explanation || '',
      points: 1,
    }));

    const newLesson: Lesson = {
      id: lessonId,
      unitId,
      order: 99,
      title: draft.lessonTitle || topic,
      format: 'AI',
      objectives: objectives || `เรียนรู้เรื่อง ${topic}`,
      content: `${draft.knowledgeSheet || ''}\n\nแผนการสอน: ${draft.lessonPlan || ''}`,
      example: draft.infographicOutline || draft.gameIdea || 'ตัวอย่างจาก AI Studio',
      summary: draft.summary || '',
      activity: `${draft.activeLearningActivity || ''}\nกิจกรรมเสริม: ${draft.enrichmentActivity || ''}\nซ่อมเสริม: ${draft.remedialActivity || ''}`,
      exercise: (draft.worksheetTasks || []).join('\n'),
      vocabulary: Array.isArray(draft.vocabulary) ? draft.vocabulary : [],
      durationMinutes: 50,
      isPublished: true,
      questions,
    };

    onUpdateDb(
      (prev) => ({
        ...prev,
        courses: prev.courses.map((c) =>
          c.id === selectedCourse.id
            ? {
                ...c,
                units: c.units.map((u) =>
                  u.id === unitId
                    ? { ...u, lessons: [...u.lessons, { ...newLesson, order: u.lessons.length + 1 }] }
                    : u
                ),
              }
            : c
        ),
      }),
      `เผยแพร่บทเรียน "${newLesson.title}" ลงใน ${selectedCourse.title} สำเร็จ`
    );
    setDraft(null);
    setTopic('');
  };

  return (
    <div className="space-y-6">
      <div className="liquid-glass glass-sheen rounded-3xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-sky-600" /> AI Learning Assistant (เชื่อมต่อ Gemini API ฝั่งเซิร์ฟเวอร์)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              ช่วยครูออกแบบแผนการสอน ใบความรู้ สไลด์ ใบงาน กิจกรรม Active Learning และข้อสอบ 10 ข้อ พร้อมแก้ไขก่อนเผยแพร่
            </p>
          </div>
          {aiConfigured === false && (
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-3 py-1.5 rounded-xl">
              กรุณาตั้งค่า GEMINI_API_KEY ใน Settings &gt; Secrets
            </span>
          )}
        </div>
      </div>

      <form onSubmit={handleGenerate} className="liquid-glass rounded-3xl p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">รายวิชา</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
            >
              {PRIMARY_SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">ระดับชั้น</label>
            <select
              value={gradeLevel}
              onChange={(e) => setGradeLevel(e.target.value as GradeLevel)}
              className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
            >
              {GRADE_LEVELS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">เวลาเรียน</label>
            <input
              type="text"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">รูปแบบการสอน</label>
            <input
              type="text"
              value={teachingStyle}
              onChange={(e) => setTeachingStyle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">หัวข้อบทเรียน *</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="เช่น การเขียนผังงาน (Flowchart) เบื้องต้น สำหรับ ป.4"
              required
              className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">จุดประสงค์การเรียนรู้</label>
            <input
              type="text"
              value={objectives}
              onChange={(e) => setObjectives(e.target.value)}
              placeholder="นักเรียนสามารถเขียนลำดับขั้นตอนแก้ปัญหาได้"
              className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={studentLevel}
            onChange={(e) => setStudentLevel(e.target.value)}
            placeholder="ความสามารถของผู้เรียน"
            className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
          />
          <input
            type="text"
            value={activityType}
            onChange={(e) => setActivityType(e.target.value)}
            placeholder="รูปแบบกิจกรรม"
            className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
          />
          <input
            type="text"
            value={mediaType}
            onChange={(e) => setMediaType(e.target.value)}
            placeholder="รูปแบบสื่อ"
            className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
          />
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={generating}
          className="btn-soft px-6 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {generating ? 'กำลังสร้างบทเรียนด้วย Gemini AI...' : 'สร้างชุดบทเรียนและข้อสอบ 10 ข้อด้วย AI'}
        </button>
      </form>

      {draft && (
        <div className="liquid-glass rounded-3xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              ตรวจสอบและแก้ไขเนื้อหาจาก AI ก่อนเผยแพร่
            </h3>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">ชื่อบทเรียน</label>
            <input
              type="text"
              value={draft.lessonTitle || ''}
              onChange={(e) => setDraft({ ...draft, lessonTitle: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm font-semibold"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">ใบความรู้ / เนื้อหาบทเรียน</label>
              <textarea
                rows={6}
                value={draft.knowledgeSheet || ''}
                onChange={(e) => setDraft({ ...draft, knowledgeSheet: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">แผนการจัดการเรียนรู้ & Rubric</label>
              <textarea
                rows={6}
                value={`${draft.lessonPlan || ''}\n\nRubric: ${draft.rubric || ''}`}
                onChange={(e) => setDraft({ ...draft, lessonPlan: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-sky-50/70 dark:bg-sky-950/30">
            <div>
              <label className="block text-xs font-medium mb-1">เลือกวิชาที่จะเผยแพร่</label>
              <select
                value={targetCourseId}
                onChange={(e) => {
                  const id = e.target.value;
                  setTargetCourseId(id);
                  const found = db.courses.find((c) => c.id === id);
                  setTargetUnitId(found?.units[0]?.id || '');
                }}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              >
                {db.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">เลือกหน่วยการเรียนรู้</label>
              <select
                value={targetUnitId}
                onChange={(e) => setTargetUnitId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              >
                {(selectedCourse?.units || []).map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handlePublishToCourse}
            className="btn-soft px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" /> เผยแพร่บทเรียนนี้เข้าสู่ห้องเรียนทันที
          </button>
        </div>
      )}
    </div>
  );
};
