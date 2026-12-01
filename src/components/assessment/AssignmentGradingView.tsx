import React, { useEffect, useState } from 'react';
import { AppDatabaseState, Assignment, GradeLevel, Submission, User } from '../../types';
import { GRADE_LEVELS } from '../../data/seedData';
import { fileToBase64, uploadFileAndRecordToSheet } from '../../services/gsService';
import { getStudentGradeLevel, isAssignmentVisibleToUser } from '../../utils/studentScope';
import {
  CheckCircle2,
  ClipboardCheck,
  FileUp,
  Loader2,
  Plus,
  Send,
  Sparkles,
} from 'lucide-react';

interface AssignmentGradingViewProps {
  db: AppDatabaseState;
  currentUser: User;
  onUpdateDb: (updater: (prev: AppDatabaseState) => AppDatabaseState, syncMsg?: string) => void;
}

export const AssignmentGradingView: React.FC<AssignmentGradingViewProps> = ({
  db,
  currentUser,
  onUpdateDb,
}) => {
  const isStaff = currentUser.role === 'ADMIN' || currentUser.role === 'TEACHER';
  const visibleAssignments = db.assignments.filter((a) => isAssignmentVisibleToUser(a, currentUser));
  const visibleAssignmentIds = new Set(visibleAssignments.map((a) => a.id));

  // Teacher Create Assignment
  const [showCreate, setShowCreate] = useState(false);
  const [courseId, setCourseId] = useState(db.courses[0]?.id || '');
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>('ป.4');
  const [classroom, setClassroom] = useState('ป.4/1');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [answerKey, setAnswerKey] = useState('');
  const [rubric, setRubric] = useState('');
  const [maxScore, setMaxScore] = useState(10);
  const [dueDate, setDueDate] = useState('2026-12-20');
  const [aiDesigning, setAiDesigning] = useState(false);

  // Student Submission
  const [selectedAsgId, setSelectedAsgId] = useState(visibleAssignments[0]?.id || '');
  const [answerText, setAnswerText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submittingStatus, setSubmittingStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!visibleAssignments.some((a) => a.id === selectedAsgId)) {
      setSelectedAsgId(visibleAssignments[0]?.id || '');
    }
  }, [currentUser.id, currentUser.gradeLevel, db.assignments.length]);

  // Teacher AI Grading
  const [gradingSubId, setGradingSubId] = useState<string | null>(null);
  const [editScores, setEditScores] = useState<Record<string, number>>({});
  const [editFeedbacks, setEditFeedbacks] = useState<Record<string, string>>({});
  const [aiError, setAiError] = useState<string | null>(null);

  const handleAIDesignAssignment = async () => {
    const course = db.courses.find((c) => c.id === courseId);
    setAiDesigning(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/generate-assignment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: course?.subject || 'คอมพิวเตอร์',
          gradeLevel,
          unitTitle: course?.units[0]?.title || '',
          topic: title || course?.title || 'ทักษะดิจิทัล',
          maxScore,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setAiError(json.error || 'ไม่สามารถใช้ AI ออกแบบงานได้');
        return;
      }
      setTitle(json.data.title || title);
      setDescription(json.data.description || '');
      setAnswerKey(json.data.answerKey || '');
      setRubric(json.data.rubric || '');
    } catch (e: any) {
      setAiError(e?.message || 'เชื่อมต่อ AI ไม่สำเร็จ');
    } finally {
      setAiDesigning(false);
    }
  };

  const handleCreateAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const asg: Assignment = {
      id: `asg_${Date.now()}`,
      courseId,
      unitTitle: db.courses.find((c) => c.id === courseId)?.units[0]?.title || 'หน่วยที่ 1',
      classroom,
      gradeLevel,
      title: title.trim(),
      description: description.trim(),
      answerKey: answerKey.trim(),
      rubric: rubric.trim(),
      maxScore,
      assignedDate: new Date().toISOString().slice(0, 10),
      dueDate,
      createdBy: currentUser.fullName,
    };
    onUpdateDb(
      (prev) => ({
        ...prev,
        assignments: [asg, ...prev.assignments],
        notifications: [
          {
            id: `noti_${Date.now()}`,
            title: `งานใหม่ (${asg.gradeLevel}): ${asg.title}`,
            message: `กำหนดส่ง ${asg.dueDate} (${asg.classroom})`,
            targetRole: 'STUDENT',
            gradeLevel: asg.gradeLevel,
            classroom: asg.classroom,
            read: false,
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      }),
      'มอบหมายงานใหม่และแจ้งเตือนนักเรียนแล้ว'
    );
    setShowCreate(false);
    setTitle('');
    setDescription('');
  };

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsgId || (!answerText.trim() && !selectedFile)) return;

    const asg = db.assignments.find((a) => a.id === selectedAsgId);
    const isLate = asg ? new Date().toISOString().slice(0, 10) > asg.dueDate : false;

    let fileUrl = '';
    let fileName = '';
    let fileMimeType = '';
    let fileBase64Preview = '';

    if (selectedFile) {
      setSubmittingStatus('กำลังแปลงไฟล์เป็น Base64 และอัปโหลดลง Google Drive...');
      const { base64, fileName: fn, mimeType } = await fileToBase64(selectedFile);
      fileName = fn;
      fileMimeType = mimeType;
      if (mimeType.startsWith('image/')) {
        fileBase64Preview = `data:${mimeType};base64,${base64}`;
      }
      const uploadRes = await uploadFileAndRecordToSheet({
        action: 'uploadSubmission',
        title: asg?.title || 'ส่งงานนักเรียน',
        studentName: currentUser.fullName,
        uploadedBy: currentUser.fullName,
        fileBase64: base64,
        fileName: fn,
        mimeType,
      });
      fileUrl = uploadRes.driveFileUrl;
    }

    const existing = db.submissions.find(
      (s) => s.assignmentId === selectedAsgId && s.studentId === currentUser.id
    );

    const sub: Submission = {
      id: existing ? existing.id : `sub_${Date.now()}`,
      assignmentId: selectedAsgId,
      studentId: currentUser.id,
      studentName: currentUser.fullName,
      classroom: currentUser.classroom || 'ป.4/1',
      answerText: answerText.trim(),
      fileName,
      fileMimeType,
      fileUrl,
      fileBase64Preview,
      status: isLate ? 'ส่งล่าช้า' : 'ส่งแล้ว',
      submittedAt: new Date().toISOString(),
    };

    onUpdateDb(
      (prev) => ({
        ...prev,
        submissions: existing
          ? prev.submissions.map((s) => (s.id === existing.id ? sub : s))
          : [sub, ...prev.submissions],
      }),
      'ส่งงานออนไลน์และบันทึกข้อมูลสำเร็จแล้ว'
    );
    setSubmittingStatus('บันทึกการส่งงานสำเร็จ!');
    setAnswerText('');
    setSelectedFile(null);
  };

  const handleAIGrade = async (sub: Submission) => {
    const asg = db.assignments.find((a) => a.id === sub.assignmentId);
    setGradingSubId(sub.id);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/grade-submission', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assignmentTitle: asg?.title,
          assignmentDescription: asg?.description,
          answerKey: asg?.answerKey,
          rubric: asg?.rubric,
          maxScore: asg?.maxScore || 10,
          gradeLevel: asg?.gradeLevel || 'ป.4',
          studentAnswer: sub.answerText,
          imageBase64: sub.fileBase64Preview,
          imageMimeType: sub.fileMimeType,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setAiError(json.error || 'AI ไม่สามารถประเมินงานได้ในขณะนี้');
        return;
      }
      const aiData = json.data;
      setEditScores((p) => ({ ...p, [sub.id]: Number(aiData.suggestedScore ?? 0) }));
      setEditFeedbacks((p) => ({ ...p, [sub.id]: aiData.studentFeedback || '' }));

      onUpdateDb((prev) => ({
        ...prev,
        submissions: prev.submissions.map((item) =>
          item.id === sub.id
            ? {
                ...item,
                aiSuggestedScore: Number(aiData.suggestedScore ?? 0),
                aiAnalysis: {
                  accuracySummary: aiData.accuracySummary || '',
                  errorAnalysis: aiData.errorAnalysis || '',
                  strengths: aiData.strengths || '',
                  improvementTips: aiData.improvementTips || '',
                  studentFeedback: aiData.studentFeedback || '',
                },
              }
            : item
        ),
      }));
    } catch (e: any) {
      setAiError(e?.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อ AI ตรวจงาน');
    } finally {
      setGradingSubId(null);
    }
  };

  const handleTeacherConfirmScore = (sub: Submission) => {
    const finalScore =
      editScores[sub.id] ?? sub.teacherScore ?? sub.aiSuggestedScore ?? 0;
    const finalFeedback =
      editFeedbacks[sub.id] ?? sub.teacherFeedback ?? sub.aiAnalysis?.studentFeedback ?? '';

    onUpdateDb(
      (prev) => ({
        ...prev,
        submissions: prev.submissions.map((item) =>
          item.id === sub.id
            ? {
                ...item,
                status: 'ตรวจแล้ว',
                teacherScore: finalScore,
                teacherFeedback: finalFeedback,
                confirmedByTeacher: currentUser.fullName,
                confirmedAt: new Date().toISOString(),
              }
            : item
        ),
        gradeHistory: [
          {
            id: `gh_${Date.now()}`,
            submissionId: sub.id,
            studentId: sub.studentId,
            studentName: sub.studentName,
            oldScore: sub.teacherScore,
            newScore: finalScore,
            editedBy: currentUser.fullName,
            editedAt: new Date().toISOString(),
            note: 'ครูยืนยันคะแนนประกาศผล',
          },
          ...prev.gradeHistory,
        ],
      }),
      `ยืนยันคะแนน ${finalScore} สำหรับ ${sub.studentName} เรียบร้อยแล้ว`
    );
  };

  return (
    <div className="space-y-6">
      <div className="liquid-glass glass-sheen rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-sky-600" />
            {isStaff ? 'มอบหมายงานและตรวจงานอัจฉริยะด้วย AI' : 'ส่งงานออนไลน์และติดตามผลการตรวจ'}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            {isStaff
              ? 'AI ช่วยวิเคราะห์คำตอบและเสนอคะแนนเบื้องต้น โดยครูเป็นผู้ตรวจสอบและยืนยันคะแนนขั้นสุดท้ายทุกครั้ง'
              : 'แนบรูปภาพ ไฟล์เอกสาร หรือพิมพ์คำตอบเพื่อส่งงานลง Google Drive'}
          </p>
        </div>
        {isStaff && (
          <button
            onClick={() => setShowCreate((v) => !v)}
            className="btn-soft px-4 py-2 bg-sky-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" /> มอบหมายงานใหม่
          </button>
        )}
      </div>

      {aiError && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200">
          {aiError}
        </div>
      )}

      {showCreate && isStaff && (
        <form onSubmit={handleCreateAssignment} className="liquid-glass rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
              สร้างภาระงานใหม่
            </h3>
            <button
              type="button"
              onClick={handleAIDesignAssignment}
              disabled={aiDesigning}
              className="btn-soft px-3.5 py-1.5 bg-indigo-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              {aiDesigning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              ให้ AI ช่วยออกแบบภาระงาน
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
            >
              {db.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <select
              value={gradeLevel}
              onChange={(e) => {
                const g = e.target.value as GradeLevel;
                setGradeLevel(g);
                setClassroom(`${g}/1`);
              }}
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
            >
              {GRADE_LEVELS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={maxScore}
              onChange={(e) => setMaxScore(Number(e.target.value))}
              placeholder="คะแนนเต็ม"
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
            />
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="ชื่องานที่มอบหมาย"
            required
            className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
          />
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="คำชี้แจงและรายละเอียดงาน..."
            className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={answerKey}
              onChange={(e) => setAnswerKey(e.target.value)}
              placeholder="แนวคำตอบสำหรับครูและ AI"
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <input
              type="text"
              value={rubric}
              onChange={(e) => setRubric(e.target.value)}
              placeholder="เกณฑ์การให้คะแนน (Rubric)"
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
            />
          </div>
          <button type="submit" className="btn-soft px-5 py-2 bg-emerald-600 text-white text-xs font-semibold cursor-pointer">
            มอบหมายงานทันที
          </button>
        </form>
      )}

      {/* Student Submission Form */}
      {!isStaff && (
        visibleAssignments.length === 0 ? (
          <div className="liquid-glass rounded-3xl p-6 text-center text-sm text-slate-600 dark:text-slate-300">
            ยังไม่มีงานที่มอบหมายสำหรับระดับชั้น {getStudentGradeLevel(currentUser) || '-'} ในขณะนี้
          </div>
        ) : (
          <form onSubmit={handleStudentSubmit} className="liquid-glass rounded-3xl p-6 space-y-4">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
              ส่งงานออนไลน์ (ระดับชั้น {getStudentGradeLevel(currentUser) || '-'})
            </h3>
            <select
              value={selectedAsgId}
              onChange={(e) => setSelectedAsgId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
            >
              {visibleAssignments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title} ({a.gradeLevel} · กำหนดส่ง {a.dueDate} · เต็ม {a.maxScore} คะแนน)
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-600 dark:text-slate-300 bg-white/60 dark:bg-slate-900/60 p-3 rounded-xl">
              {visibleAssignments.find((a) => a.id === selectedAsgId)?.description}
            </p>
            <textarea
              rows={4}
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              placeholder="พิมพ์คำตอบของนักเรียนที่นี่..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="btn-soft px-4 py-2 bg-white/85 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                <FileUp className="w-4 h-4 text-sky-600" />
                {selectedFile ? selectedFile.name : 'แนบรูปภาพ / PDF / เอกสาร'}
                <input
                  type="file"
                  accept="image/*,.pdf,.doc,.docx"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
              <button
                type="submit"
                className="btn-soft px-5 py-2.5 bg-sky-600 text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-4 h-4" /> ส่งงานทันที
              </button>
            </div>
            {submittingStatus && (
              <p className="text-xs font-semibold text-sky-700 dark:text-sky-300">{submittingStatus}</p>
            )}
          </form>
        )
      )}

      {/* Submissions & Grading List */}
      <div className="space-y-4">
        <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
          {isStaff ? `รายการส่งงานของนักเรียน (${db.submissions.length} รายการ)` : 'ประวัติการส่งงานและคะแนนของฉัน'}
        </h3>

        {db.submissions
          .filter((s) => isStaff || (s.studentId === currentUser.id && visibleAssignmentIds.has(s.assignmentId)))
          .map((sub) => {
            const asg = db.assignments.find((a) => a.id === sub.assignmentId);
            return (
              <div key={sub.id} className="liquid-glass rounded-3xl p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="font-display font-bold text-sm text-slate-900 dark:text-white">
                      {sub.studentName} ({sub.classroom}) — {asg?.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      สถานะ: <span className="font-semibold text-sky-700 dark:text-sky-300">{sub.status}</span> · ส่งเมื่อ{' '}
                      {new Date(sub.submittedAt).toLocaleString('th-TH')}
                    </p>
                  </div>
                  {sub.status === 'ตรวจแล้ว' && (
                    <div className="text-right">
                      <span className="font-display text-lg font-bold text-emerald-600 tabular-nums">
                        {sub.teacherScore}/{asg?.maxScore || 10} คะแนน
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-3.5 rounded-2xl bg-white/75 dark:bg-slate-900/75 text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line">
                  {sub.answerText || '(ส่งเป็นไฟล์แนบ)'}
                  {sub.fileUrl && (
                    <div className="mt-2">
                      <a
                        href={sub.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-sky-600 underline"
                      >
                        เปิดไฟล์ที่แนบ: {sub.fileName || 'ไฟล์งาน'}
                      </a>
                    </div>
                  )}
                </div>

                {sub.aiAnalysis && (
                  <div className="p-3.5 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/40 text-xs space-y-1">
                    <p className="font-semibold text-indigo-800 dark:text-indigo-200">
                      ผลการวิเคราะห์จากผู้ช่วย AI (ข้อเสนอแนะเบื้องต้น: {sub.aiSuggestedScore}/{asg?.maxScore || 10})
                    </p>
                    <p>จุดแข็ง: {sub.aiAnalysis.strengths}</p>
                    <p>ข้อผิดพลาด/จุดพัฒนา: {sub.aiAnalysis.errorAnalysis} · {sub.aiAnalysis.improvementTips}</p>
                  </div>
                )}

                {sub.teacherFeedback && (
                  <div className="p-3 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 text-xs text-emerald-800 dark:text-emerald-200">
                    ข้อเสนอแนะจากครูผู้สอน ({sub.confirmedByTeacher}): {sub.teacherFeedback}
                  </div>
                )}

                {isStaff && (
                  <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center gap-3">
                    <button
                      onClick={() => handleAIGrade(sub)}
                      disabled={gradingSubId === sub.id}
                      className="btn-soft px-3.5 py-2 bg-indigo-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      {gradingSubId === sub.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      ให้ AI ช่วยตรวจเบื้องต้น
                    </button>

                    <input
                      type="number"
                      min={0}
                      max={asg?.maxScore || 10}
                      value={editScores[sub.id] ?? sub.teacherScore ?? sub.aiSuggestedScore ?? ''}
                      onChange={(e) =>
                        setEditScores((p) => ({ ...p, [sub.id]: Number(e.target.value) }))
                      }
                      placeholder="คะแนนที่ครูยืนยัน"
                      className="w-32 px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    />
                    <input
                      type="text"
                      value={editFeedbacks[sub.id] ?? sub.teacherFeedback ?? sub.aiAnalysis?.studentFeedback ?? ''}
                      onChange={(e) =>
                        setEditFeedbacks((p) => ({ ...p, [sub.id]: e.target.value }))
                      }
                      placeholder="ข้อเสนอแนะจากครู..."
                      className="flex-1 px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    />
                    <button
                      onClick={() => handleTeacherConfirmScore(sub)}
                      className="btn-soft px-4 py-2 bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> ยืนยันคะแนน
                    </button>
                  </div>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
};
