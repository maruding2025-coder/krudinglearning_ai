import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { AppDatabaseState, GradeLevel, User, Worksheet, WorksheetField } from '../../types';
import { GRADE_LEVELS, PRIMARY_SUBJECTS } from '../../data/seedData';
import { getStudentGradeLevel, isWorksheetVisibleToUser } from '../../utils/studentScope';
import { FileText, Plus, Printer, QrCode } from 'lucide-react';

interface WorksheetManagerProps {
  db: AppDatabaseState;
  currentUser: User;
  onUpdateDb: (updater: (prev: AppDatabaseState) => AppDatabaseState, syncMsg?: string) => void;
}

export const WorksheetManager: React.FC<WorksheetManagerProps> = ({
  db,
  currentUser,
  onUpdateDb,
}) => {
  const isStaff = currentUser.role === 'ADMIN' || currentUser.role === 'TEACHER';
  const visibleWorksheets = db.worksheets.filter((w) => isWorksheetVisibleToUser(w, currentUser));
  const [activeWs, setActiveWs] = useState<Worksheet | null>(visibleWorksheets[0] || null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [studentAnswers, setStudentAnswers] = useState<Record<string, string>>({});
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!activeWs || !visibleWorksheets.some((w) => w.id === activeWs.id)) {
      setActiveWs(visibleWorksheets[0] || null);
    }
  }, [currentUser.id, currentUser.gradeLevel, db.worksheets.length]);

  // Teacher builder state
  const [showBuilder, setShowBuilder] = useState(false);
  const [wsTitle, setWsTitle] = useState('');
  const [wsSubject, setWsSubject] = useState(PRIMARY_SUBJECTS[11]);
  const [wsGrade, setWsGrade] = useState<GradeLevel>('ป.4');
  const [wsInstructions, setWsInstructions] = useState('');
  const [fields, setFields] = useState<WorksheetField[]>([
    { id: 'qf1', type: 'fill', prompt: 'ข้อที่ 1 ............................', answerKey: '', points: 5 },
  ]);

  useEffect(() => {
    if (!activeWs) return;
    QRCode.toDataURL(`KRUDING-WORKSHEET:${activeWs.id}:${activeWs.title}`, { width: 120, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [activeWs?.id, activeWs?.title]);

  const handleSaveWorksheet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsTitle.trim()) return;
    const totalPoints = fields.reduce((s, f) => s + f.points, 0);
    const created: Worksheet = {
      id: `ws_${Date.now()}`,
      courseId: db.courses[0]?.id || '',
      title: wsTitle.trim(),
      instructions: wsInstructions.trim() || 'ให้นักเรียนทำใบงานให้ครบทุกข้อ',
      gradeLevel: wsGrade,
      subject: wsSubject,
      totalPoints,
      fields,
      createdBy: currentUser.fullName,
      createdAt: new Date().toISOString(),
    };
    onUpdateDb(
      (prev) => ({ ...prev, worksheets: [created, ...prev.worksheets] }),
      'สร้างใบงานออนไลน์เรียบร้อยแล้ว'
    );
    setActiveWs(created);
    setShowBuilder(false);
    setWsTitle('');
  };

  const handleSubmitWorksheet = () => {
    if (!activeWs) return;
    onUpdateDb(
      (prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id ? { ...u, xp: u.xp + 25 } : u
        ),
      }),
      `ส่งใบงาน "${activeWs.title}" สำเร็จ (+25 XP)`
    );
    setSubmittedNotice('ส่งใบงานออนไลน์เรียบร้อยแล้ว! (+25 XP)');
  };

  return (
    <div className="space-y-6">
      <div className="liquid-glass glass-sheen rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-sky-600" /> ระบบใบงานออนไลน์พร้อม QR Code และพิมพ์ PDF
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            รองรับใบงานเติมคำ เลือกตอบ ถูก/ผิด อธิบาย และวาดภาพสร้างชิ้นงาน
          </p>
        </div>
        {isStaff && (
          <button
            onClick={() => setShowBuilder((v) => !v)}
            className="btn-soft px-4 py-2 bg-sky-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" /> สร้างใบงานใหม่
          </button>
        )}
      </div>

      {showBuilder && isStaff && (
        <form onSubmit={handleSaveWorksheet} className="liquid-glass rounded-3xl p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={wsTitle}
              onChange={(e) => setWsTitle(e.target.value)}
              placeholder="ชื่อใบงาน"
              required
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
            />
            <select
              value={wsSubject}
              onChange={(e) => setWsSubject(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
            >
              {PRIMARY_SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={wsGrade}
              onChange={(e) => setWsGrade(e.target.value as GradeLevel)}
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
            >
              {GRADE_LEVELS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            value={wsInstructions}
            onChange={(e) => setWsInstructions(e.target.value)}
            placeholder="คำชี้แจงใบงาน..."
            className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
          />

          <div className="space-y-2">
            {fields.map((f, idx) => (
              <div key={f.id} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <select
                  value={f.type}
                  onChange={(e) =>
                    setFields((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, type: e.target.value as any } : x))
                    )
                  }
                  className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
                >
                  <option value="fill">เติมคำ</option>
                  <option value="choice">เลือกตอบ</option>
                  <option value="true_false">ถูกหรือผิด</option>
                  <option value="explain">อธิบาย</option>
                  <option value="drawing">สร้างชิ้นงาน/วาดภาพ</option>
                </select>
                <input
                  type="text"
                  value={f.prompt}
                  onChange={(e) =>
                    setFields((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, prompt: e.target.value } : x))
                    )
                  }
                  placeholder="คำถาม"
                  className="sm:col-span-2 px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <input
                  type="number"
                  value={f.points}
                  onChange={(e) =>
                    setFields((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, points: Number(e.target.value) } : x))
                    )
                  }
                  className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setFields((prev) => [
                  ...prev,
                  { id: `qf_${Date.now()}`, type: 'explain', prompt: 'คำถามเพิ่มเติม...', points: 5 },
                ])
              }
              className="text-xs text-sky-700 dark:text-sky-300 font-semibold hover:underline cursor-pointer"
            >
              + เพิ่มข้อคำถามในใบงาน
            </button>
          </div>
          <button type="submit" className="btn-soft px-5 py-2 bg-emerald-600 text-white text-xs font-semibold cursor-pointer">
            บันทึกใบงาน
          </button>
        </form>
      )}

      {visibleWorksheets.length === 0 ? (
        <div className="liquid-glass rounded-3xl p-8 text-center text-sm text-slate-600 dark:text-slate-300">
          ยังไม่มีใบงานออนไลน์สำหรับระดับชั้น {getStudentGradeLevel(currentUser) || '-'} ในขณะนี้
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {visibleWorksheets.map((w) => (
            <button
              key={w.id}
              onClick={() => {
                setActiveWs(w);
                setSubmittedNotice(null);
              }}
              className={`px-3.5 py-2 rounded-2xl text-xs font-semibold cursor-pointer ${
                activeWs?.id === w.id
                  ? 'bg-sky-600 text-white'
                  : 'liquid-glass text-slate-800 dark:text-slate-100'
              }`}
            >
              {w.title} ({w.gradeLevel})
            </button>
          ))}
        </div>
      )}

      {activeWs && (
        <div className="liquid-glass rounded-3xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="space-y-1">
              <p className="text-xs font-medium text-sky-700 dark:text-sky-300">
                รายวิชา{activeWs.subject} · {activeWs.gradeLevel} · คะแนนเต็ม {activeWs.totalPoints} คะแนน
              </p>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {activeWs.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">{activeWs.instructions}</p>
              <p className="text-xs text-slate-500 pt-1">
                ชื่อผู้ทำ: {currentUser.fullName} · ชั้น {currentUser.classroom || activeWs.gradeLevel} · วันที่{' '}
                {new Date().toLocaleDateString('th-TH')}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {qrDataUrl && (
                <div className="text-center">
                  <img src={qrDataUrl} alt="QR ใบงาน" className="w-16 h-16 rounded-lg border border-slate-200" />
                  <span className="text-[10px] text-slate-500 flex items-center justify-center gap-0.5 mt-0.5">
                    <QrCode className="w-3 h-3" /> QR ใบงาน
                  </span>
                </div>
              )}
              <button
                onClick={() => window.print()}
                className="btn-soft px-3.5 py-2 bg-white/85 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" /> พิมพ์ / PDF
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {activeWs.fields.map((f, idx) => (
              <div key={f.id} className="p-4 rounded-2xl bg-white/75 dark:bg-slate-900/75 space-y-2">
                <p className="font-semibold text-sm text-slate-900 dark:text-white">
                  {idx + 1}. {f.prompt}{' '}
                  <span className="text-xs font-normal text-slate-500">({f.points} คะแนน)</span>
                </p>
                {f.type === 'choice' && f.options ? (
                  <div className="grid grid-cols-2 gap-2">
                    {f.options.map((opt) => (
                      <label key={opt} className="flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="radio"
                          name={f.id}
                          checked={studentAnswers[f.id] === opt}
                          onChange={() => setStudentAnswers((p) => ({ ...p, [f.id]: opt }))}
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <textarea
                    rows={2}
                    value={studentAnswers[f.id] || ''}
                    onChange={(e) => setStudentAnswers((p) => ({ ...p, [f.id]: e.target.value }))}
                    placeholder="พิมพ์คำตอบที่นี่..."
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                  />
                )}
              </div>
            ))}
          </div>

          {submittedNotice && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-200 text-xs font-semibold">
              {submittedNotice}
            </div>
          )}

          <button
            onClick={handleSubmitWorksheet}
            className="btn-soft px-5 py-2.5 bg-sky-600 text-white text-sm font-semibold cursor-pointer"
          >
            ส่งใบงานออนไลน์
          </button>
        </div>
      )}
    </div>
  );
};
