import React, { useState } from 'react';
import { AppDatabaseState, Course, CourseUnit, GradeLevel, Lesson, LessonFormat, QuizQuestion } from '../../types';
import { GRADE_LEVELS, PRIMARY_SUBJECTS } from '../../data/seedData';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';

interface CurriculumManagerProps {
  db: AppDatabaseState;
  onUpdateDb: (updater: (prev: AppDatabaseState) => AppDatabaseState, syncMsg?: string) => void;
  onPreviewCourse: (course: Course) => void;
}

const FORMATS: LessonFormat[] = [
  'ข้อความ',
  'รูปภาพ',
  'วิดีโอ',
  'YouTube',
  'PDF',
  'PowerPoint',
  'เสียง',
  'Interactive',
  'เกม',
  'จับคู่',
  'ลากวาง',
  'AI',
];

export const CurriculumManager: React.FC<CurriculumManagerProps> = ({
  db,
  onUpdateDb,
  onPreviewCourse,
}) => {
  const [selectedCourseId, setSelectedCourseId] = useState<string>(db.courses[0]?.id || '');
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [editingLesson, setEditingLesson] = useState<{ unitId: string; lesson: Lesson } | null>(null);
  const [newUnitTitle, setNewUnitTitle] = useState('');
  const [newUnitDesc, setNewUnitDesc] = useState('');

  // Quick Create Course
  const [showNewCourse, setShowNewCourse] = useState(false);
  const [ncTitle, setNcTitle] = useState('');
  const [ncSubject, setNcSubject] = useState(PRIMARY_SUBJECTS[11]);
  const [ncGrade, setNcGrade] = useState<GradeLevel>('ป.4');
  const [ncCode, setNcCode] = useState('ว14202');
  const [ncDesc, setNcDesc] = useState('');

  const selectedCourse = db.courses.find((c) => c.id === selectedCourseId) || db.courses[0];

  const handleCreateCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ncTitle.trim()) return;
    const created: Course = {
      id: `course_${Date.now()}`,
      code: ncCode.trim() || 'ว10001',
      title: ncTitle.trim(),
      subject: ncSubject,
      gradeLevel: ncGrade,
      academicYear: db.school.academicYear,
      semester: db.school.semester,
      teacherId: 'teacher_admin',
      teacherName: 'คุณครูมะรูดิง แปเต๊ะ',
      description: ncDesc.trim() || `หลักสูตรรายวิชา${ncSubject} ระดับ ${ncGrade}`,
      objectives: 'พัฒนาความรู้และทักษะตามตัวชี้วัด',
      indicators: 'ตามหลักสูตรสถานศึกษา',
      hours: 40,
      coverUrl: '/src/assets/images/course_computer_cover_1796093392334.jpg',
      accentColor: '#0284c7',
      isOpenForStudents: true,
      scheduleText: 'วันจันทร์ 09:00–10:00 น.',
      units: [],
    };
    onUpdateDb((prev) => ({ ...prev, courses: [...prev.courses, created] }), 'สร้างหลักสูตรใหม่สำเร็จ');
    setSelectedCourseId(created.id);
    setShowNewCourse(false);
    setNcTitle('');
    setNcDesc('');
  };

  const handleAddUnit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse || !newUnitTitle.trim()) return;
    const unit: CourseUnit = {
      id: `${selectedCourse.id}_u_${Date.now()}`,
      courseId: selectedCourse.id,
      order: selectedCourse.units.length + 1,
      title: newUnitTitle.trim(),
      description: newUnitDesc.trim() || 'หน่วยการเรียนรู้ใหม่',
      lessons: [],
    };
    onUpdateDb(
      (prev) => ({
        ...prev,
        courses: prev.courses.map((c) =>
          c.id === selectedCourse.id ? { ...c, units: [...c.units, unit] } : c
        ),
      }),
      'เพิ่มหน่วยการเรียนรู้สำเร็จ'
    );
    setNewUnitTitle('');
    setNewUnitDesc('');
  };

  const handleAddBlankLesson = (unitId: string) => {
    if (!selectedCourse) return;
    const unit = selectedCourse.units.find((u) => u.id === unitId);
    if (!unit) return;
    const lessonId = `${unitId}_l_${Date.now()}`;
    const defaultQuestions: QuizQuestion[] = Array.from({ length: 10 }, (_, i) => ({
      id: `${lessonId}_q${i + 1}`,
      type: 'multiple_choice',
      question: `คำถามทบทวนข้อที่ ${i + 1}`,
      options: ['ตัวเลือก ก (คำตอบที่ถูกต้อง)', 'ตัวเลือก ข', 'ตัวเลือก ค', 'ตัวเลือก ง'],
      correctIndex: 0,
      explanation: 'อธิบายเหตุผลของคำตอบที่ถูกต้อง',
      points: 1,
    }));

    const newLesson: Lesson = {
      id: lessonId,
      unitId,
      order: unit.lessons.length + 1,
      title: `บทที่ ${unit.lessons.length + 1} บทเรียนใหม่`,
      format: 'ข้อความ',
      objectives: 'นักเรียนเข้าใจสาระสำคัญของบทเรียนนี้',
      content: 'กรุณาแก้ไขเนื้อหาบทเรียนที่นี่...',
      example: 'ตัวอย่างประกอบบทเรียน...',
      summary: 'สรุปใจความสำคัญของบทเรียน...',
      activity: 'กิจกรรมฝึกทักษะสำหรับนักเรียน...',
      exercise: 'แบบฝึกหัดท้ายบท...',
      vocabulary: [{ term: 'คำศัพท์สำคัญ', meaning: 'ความหมายของคำศัพท์' }],
      matchingPairs: [
        { left: 'หัวข้อที่ 1', right: 'คำอธิบายที่ 1' },
        { left: 'หัวข้อที่ 2', right: 'คำอธิบายที่ 2' },
      ],
      durationMinutes: 45,
      isPublished: true,
      questions: defaultQuestions,
    };

    onUpdateDb(
      (prev) => ({
        ...prev,
        courses: prev.courses.map((c) =>
          c.id === selectedCourse.id
            ? {
                ...c,
                units: c.units.map((u) =>
                  u.id === unitId ? { ...u, lessons: [...u.lessons, newLesson] } : u
                ),
              }
            : c
        ),
      }),
      'เพิ่มบทเรียนใหม่แล้ว'
    );
    setEditingLesson({ unitId, lesson: newLesson });
  };

  const handleDuplicateLesson = (unitId: string, lesson: Lesson) => {
    if (!selectedCourse) return;
    const copy: Lesson = {
      ...lesson,
      id: `${unitId}_copy_${Date.now()}`,
      title: `${lesson.title} (สำเนา)`,
    };
    onUpdateDb(
      (prev) => ({
        ...prev,
        courses: prev.courses.map((c) =>
          c.id === selectedCourse.id
            ? {
                ...c,
                units: c.units.map((u) =>
                  u.id === unitId ? { ...u, lessons: [...u.lessons, copy] } : u
                ),
              }
            : c
        ),
      }),
      'คัดลอกบทเรียนสำเร็จ'
    );
  };

  const handleMoveLesson = (unitId: string, idx: number, dir: -1 | 1) => {
    if (!selectedCourse) return;
    onUpdateDb(
      (prev) => ({
        ...prev,
        courses: prev.courses.map((c) => {
          if (c.id !== selectedCourse.id) return c;
          return {
            ...c,
            units: c.units.map((u) => {
              if (u.id !== unitId) return u;
              const arr = [...u.lessons];
              const target = idx + dir;
              if (target < 0 || target >= arr.length) return u;
              [arr[idx], arr[target]] = [arr[target], arr[idx]];
              return { ...u, lessons: arr.map((l, i) => ({ ...l, order: i + 1 })) };
            }),
          };
        }),
      }),
      'จัดเรียงลำดับบทเรียนแล้ว'
    );
  };

  const handleSaveEditedLesson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse || !editingLesson) return;
    onUpdateDb(
      (prev) => ({
        ...prev,
        courses: prev.courses.map((c) =>
          c.id === selectedCourse.id
            ? {
                ...c,
                units: c.units.map((u) =>
                  u.id === editingLesson.unitId
                    ? {
                        ...u,
                        lessons: u.lessons.map((l) =>
                          l.id === editingLesson.lesson.id ? editingLesson.lesson : l
                        ),
                      }
                    : u
                ),
              }
            : c
        ),
      }),
      'บันทึกการแก้ไขบทเรียนย้อนหลังเรียบร้อยแล้ว'
    );
    setEditingLesson(null);
  };

  const handleSaveCourseEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse) return;
    onUpdateDb(
      (prev) => ({
        ...prev,
        courses: prev.courses.map((c) => (c.id === editingCourse.id ? editingCourse : c)),
      }),
      'บันทึกข้อมูลหลักสูตรเรียบร้อยแล้ว'
    );
    setEditingCourse(null);
  };

  return (
    <div className="space-y-6">
      <div className="liquid-glass glass-sheen rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            จัดการหลักสูตรและบทเรียนออนไลน์ครบวงจร
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            เพิ่ม ลบ คัดลอก จัดลำดับ และแก้ไขบทเรียนย้อนหลัง พร้อมเปิด/ปิดสิทธิ์การเข้าเรียนของนักเรียน
          </p>
        </div>
        <button
          onClick={() => setShowNewCourse((v) => !v)}
          className="btn-soft px-4 py-2 bg-sky-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" /> สร้างหลักสูตรใหม่
        </button>
      </div>

      {showNewCourse && (
        <form onSubmit={handleCreateCourse} className="liquid-glass rounded-3xl p-5 space-y-3">
          <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
            สร้างหลักสูตรรายวิชาใหม่
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              value={ncTitle}
              onChange={(e) => setNcTitle(e.target.value)}
              placeholder="ชื่อห้องเรียน/หลักสูตร"
              required
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
            />
            <select
              value={ncSubject}
              onChange={(e) => setNcSubject(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
            >
              {PRIMARY_SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={ncGrade}
              onChange={(e) => setNcGrade(e.target.value as GradeLevel)}
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
            >
              {GRADE_LEVELS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={ncCode}
              onChange={(e) => setNcCode(e.target.value)}
              placeholder="รหัสวิชา"
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <input
            type="text"
            value={ncDesc}
            onChange={(e) => setNcDesc(e.target.value)}
            placeholder="คำอธิบายหลักสูตร..."
            className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
          />
          <button type="submit" className="btn-soft px-4 py-2 bg-emerald-600 text-white text-xs font-semibold cursor-pointer">
            บันทึกหลักสูตร
          </button>
        </form>
      )}

      {/* Course Selector Pills */}
      <div className="flex flex-wrap gap-2">
        {db.courses.map((c) => {
          const active = selectedCourse?.id === c.id;
          return (
            <button
              key={c.id}
              onClick={() => setSelectedCourseId(c.id)}
              className={`px-3.5 py-2 rounded-2xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 ${
                active
                  ? 'bg-sky-600 text-white shadow-md'
                  : 'liquid-glass text-slate-800 dark:text-slate-100 hover:bg-white/90 dark:hover:bg-slate-800'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{c.title}</span>
              <span className={`text-[11px] ${active ? 'text-sky-100' : 'text-slate-500'}`}>
                ({c.isOpenForStudents ? 'เปิด' : 'ปิด'})
              </span>
            </button>
          );
        })}
      </div>

      {selectedCourse && (
        <div className="space-y-5">
          {/* Course Header Card */}
          <div className="liquid-glass rounded-3xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs text-sky-700 dark:text-sky-300 font-medium">
                {selectedCourse.code} · {selectedCourse.subject} · {selectedCourse.gradeLevel} · {selectedCourse.hours} ชม.
              </p>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {selectedCourse.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">{selectedCourse.description}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={() =>
                  onUpdateDb(
                    (prev) => ({
                      ...prev,
                      courses: prev.courses.map((c) =>
                        c.id === selectedCourse.id
                          ? { ...c, isOpenForStudents: !c.isOpenForStudents }
                          : c
                      ),
                    }),
                    'อัปเดตสถานะการเปิดวิชาให้นักเรียนแล้ว'
                  )
                }
                className={`btn-soft px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                  selectedCourse.isOpenForStudents
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100'
                }`}
              >
                {selectedCourse.isOpenForStudents ? (
                  <>
                    <Eye className="w-4 h-4" /> เปิดให้นักเรียนเรียนอยู่
                  </>
                ) : (
                  <>
                    <EyeOff className="w-4 h-4" /> ปิดการมองเห็นนักเรียน
                  </>
                )}
              </button>
              <button
                onClick={() => setEditingCourse(selectedCourse)}
                className="btn-soft px-3.5 py-2 bg-white/80 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" /> แก้ไขรายวิชา
              </button>
              <button
                onClick={() => onPreviewCourse(selectedCourse)}
                className="btn-soft px-3.5 py-2 bg-sky-600 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" /> เปิดดูห้องเรียน
              </button>
            </div>
          </div>

          {/* Add New Unit */}
          <form onSubmit={handleAddUnit} className="liquid-glass rounded-2xl p-4 flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={newUnitTitle}
              onChange={(e) => setNewUnitTitle(e.target.value)}
              placeholder="ชื่อหน่วยการเรียนรู้ใหม่ (เช่น หน่วยที่ 4 การเขียนโปรแกรมเบื้องต้น)"
              required
              className="flex-1 px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <input
              type="text"
              value={newUnitDesc}
              onChange={(e) => setNewUnitDesc(e.target.value)}
              placeholder="คำอธิบายหน่วย..."
              className="flex-1 px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <button type="submit" className="btn-soft px-4 py-2 bg-teal-600 text-white text-xs font-semibold cursor-pointer shrink-0">
              + เพิ่มหน่วยการเรียนรู้
            </button>
          </form>

          {/* Units & Lessons Accordion */}
          <div className="space-y-4">
            {selectedCourse.units.map((unit) => (
              <div key={unit.id} className="liquid-glass rounded-3xl p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-800">
                  <div>
                    <h4 className="font-display font-bold text-base text-slate-900 dark:text-white">
                      {unit.title}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{unit.description}</p>
                  </div>
                  <button
                    onClick={() => handleAddBlankLesson(unit.id)}
                    className="btn-soft px-3 py-1.5 bg-sky-600 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer self-start"
                  >
                    <Plus className="w-3.5 h-3.5" /> เพิ่มบทเรียน
                  </button>
                </div>

                {unit.lessons.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3">ยังไม่มีบทเรียนในหน่วยนี้</p>
                ) : (
                  <div className="space-y-2">
                    {unit.lessons.map((lesson, idx) => (
                      <div
                        key={lesson.id}
                        className="p-3 rounded-2xl bg-white/75 dark:bg-slate-900/75 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                            {lesson.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            รูปแบบ: {lesson.format} · {lesson.durationMinutes} นาที · ข้อสอบ {lesson.questions.length} ข้อ ·{' '}
                            {lesson.isPublished ? 'เผยแพร่แล้ว' : 'ฉบับร่าง'}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => handleMoveLesson(unit.id, idx, -1)}
                            className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                            title="เลื่อนขึ้น"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleMoveLesson(unit.id, idx, 1)}
                            className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                            title="เลื่อนลง"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDuplicateLesson(unit.id, lesson)}
                            className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                            title="คัดลอกบทเรียน"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setEditingLesson({ unitId: unit.id, lesson: { ...lesson } })}
                            className="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> แก้ไข
                          </button>
                          <button
                            onClick={() =>
                              onUpdateDb(
                                (prev) => ({
                                  ...prev,
                                  courses: prev.courses.map((c) =>
                                    c.id === selectedCourse.id
                                      ? {
                                          ...c,
                                          units: c.units.map((u) =>
                                            u.id === unit.id
                                              ? { ...u, lessons: u.lessons.filter((x) => x.id !== lesson.id) }
                                              : u
                                          ),
                                        }
                                      : c
                                  ),
                                }),
                                'ลบบทเรียนแล้ว'
                              )
                            }
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                            title="ลบบทเรียน"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Retroactive Course Editor Modal */}
      {editingCourse && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCourseEdit}
            className="liquid-glass rounded-3xl p-6 max-w-xl w-full space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                แก้ไขข้อมูลรายวิชา
              </h3>
              <button type="button" onClick={() => setEditingCourse(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={editingCourse.title}
              onChange={(e) => setEditingCourse({ ...editingCourse, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
            />
            <textarea
              rows={3}
              value={editingCourse.description}
              onChange={(e) => setEditingCourse({ ...editingCourse, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={editingCourse.teacherName}
                onChange={(e) => setEditingCourse({ ...editingCourse, teacherName: e.target.value })}
                placeholder="ชื่อครูผู้สอน"
                className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
              />
              <input
                type="text"
                value={editingCourse.scheduleText}
                onChange={(e) => setEditingCourse({ ...editingCourse, scheduleText: e.target.value })}
                placeholder="ตารางเรียน"
                className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <button type="submit" className="btn-soft px-4 py-2 bg-sky-600 text-white text-xs font-semibold cursor-pointer">
              บันทึกการแก้ไขรายวิชา
            </button>
          </form>
        </div>
      )}

      {/* Retroactive Lesson Editor Modal */}
      {editingLesson && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditedLesson}
            className="liquid-glass rounded-3xl p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                แก้ไขบทเรียน (รองรับการแก้ไขย้อนหลัง)
              </h3>
              <button type="button" onClick={() => setEditingLesson(null)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">ชื่อบทเรียน</label>
                <input
                  type="text"
                  value={editingLesson.lesson.title}
                  onChange={(e) =>
                    setEditingLesson({
                      ...editingLesson,
                      lesson: { ...editingLesson.lesson, title: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">รูปแบบสื่อบทเรียน</label>
                <select
                  value={editingLesson.lesson.format}
                  onChange={(e) =>
                    setEditingLesson({
                      ...editingLesson,
                      lesson: { ...editingLesson.lesson, format: e.target.value as LessonFormat },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
                >
                  {FORMATS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">จุดประสงค์การเรียนรู้</label>
              <input
                type="text"
                value={editingLesson.lesson.objectives}
                onChange={(e) =>
                  setEditingLesson({
                    ...editingLesson,
                    lesson: { ...editingLesson.lesson, objectives: e.target.value },
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">เนื้อหาบทเรียน</label>
              <textarea
                rows={4}
                value={editingLesson.lesson.content}
                onChange={(e) =>
                  setEditingLesson({
                    ...editingLesson,
                    lesson: { ...editingLesson.lesson, content: e.target.value },
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">ตัวอย่างประกอบ</label>
                <textarea
                  rows={2}
                  value={editingLesson.lesson.example}
                  onChange={(e) =>
                    setEditingLesson({
                      ...editingLesson,
                      lesson: { ...editingLesson.lesson, example: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">สรุปเนื้อหา</label>
                <textarea
                  rows={2}
                  value={editingLesson.lesson.summary}
                  onChange={(e) =>
                    setEditingLesson({
                      ...editingLesson,
                      lesson: { ...editingLesson.lesson, summary: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">ลิงก์ YouTube / วิดีโอ (ถ้ามี)</label>
                <input
                  type="url"
                  value={editingLesson.lesson.youtubeUrl || ''}
                  onChange={(e) =>
                    setEditingLesson({
                      ...editingLesson,
                      lesson: { ...editingLesson.lesson, youtubeUrl: e.target.value },
                    })
                  }
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingLesson.lesson.isPublished}
                    onChange={(e) =>
                      setEditingLesson({
                        ...editingLesson,
                        lesson: { ...editingLesson.lesson, isPublished: e.target.checked },
                      })
                    }
                    className="rounded text-sky-600"
                  />
                  เผยแพร่บทเรียนนี้ให้นักเรียนเข้าเรียน
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingLesson(null)}
                className="btn-soft px-4 py-2 bg-slate-200 dark:bg-slate-700 text-xs font-semibold cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="btn-soft px-5 py-2 bg-sky-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" /> บันทึกบทเรียน
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
