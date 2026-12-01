import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { AppDatabaseState, GradeLevel } from '../../types';
import { GRADE_LEVELS } from '../../data/seedData';
import { BarChart3, Download, FileSpreadsheet, Printer } from 'lucide-react';

interface ReportsViewProps {
  db: AppDatabaseState;
  onOpenGoogleSheets?: () => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ db, onOpenGoogleSheets }) => {
  const [gradeFilter, setGradeFilter] = useState<'ALL' | GradeLevel>('ALL');
  const [reportType, setReportType] = useState<'scores' | 'attendance' | 'atrisk'>('scores');

  const students = db.users.filter(
    (u) => u.role === 'STUDENT' && (gradeFilter === 'ALL' || u.gradeLevel === gradeFilter)
  );

  const studentRows = students.map((st) => {
    const attempts = db.quizAttempts.filter((a) => a.studentId === st.id);
    const subs = db.submissions.filter((s) => s.studentId === st.id);
    const att = db.attendance.filter((a) => a.studentId === st.id);
    const completedLessons = db.progress.filter((p) => p.studentId === st.id && p.completed).length;

    const avgQuiz =
      attempts.length > 0
        ? Math.round(
            (attempts.reduce((s, a) => s + a.score / Math.max(1, a.total), 0) / attempts.length) *
              100
          )
        : 0;
    const totalSubScore = subs.reduce((s, x) => s + (x.teacherScore ?? 0), 0);

    return {
      รหัสนักเรียน: st.studentCode || '-',
      ชื่อนามสกุล: st.fullName,
      ชั้นเรียน: st.classroom || st.gradeLevel || '-',
      บทเรียนที่จบ: completedLessons,
      ค่าเฉลี่ยแบบทดสอบ: `${avgQuiz}%`,
      คะแนนใบงานรวม: totalSubScore,
      จำนวนเช็คชื่อ: att.length,
      XP: st.xp,
      สถานะ: avgQuiz < 60 && attempts.length > 0 ? 'ควรเสริมทักษะ' : 'พัฒนาการดี',
    };
  });

  const displayedRows =
    reportType === 'atrisk'
      ? studentRows.filter((r) => r.สถานะ === 'ควรเสริมทักษะ' || r.บทเรียนที่จบ === 0)
      : studentRows;

  const handleExportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(displayedRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Kruding_Report');
    XLSX.writeFile(wb, `รายงานผลการเรียน_KRUDING_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const handleExportCsv = () => {
    const ws = XLSX.utils.json_to_sheet(displayedRows);
    const csv = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `รายงานผลการเรียน_KRUDING_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="liquid-glass glass-sheen rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-sky-600" /> รายงานและประเมินผลการเรียนรู้
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            กรองข้อมูลตามระดับชั้น ป.1–ป.6 และส่งออกเป็น Excel, CSV หรือพิมพ์รายงาน PDF
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleExportExcel}
            className="btn-soft px-3.5 py-2 bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" /> ส่งออก Excel
          </button>
          <button
            onClick={handleExportCsv}
            className="btn-soft px-3.5 py-2 bg-sky-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" /> ส่งออก CSV
          </button>
          <button
            onClick={() => window.print()}
            className="btn-soft px-3.5 py-2 bg-white/85 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> พิมพ์ / PDF
          </button>
          {onOpenGoogleSheets && (
            <button
              onClick={onOpenGoogleSheets}
              className="btn-soft px-3.5 py-2 bg-teal-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" /> ส่งออกเข้า Google Sheets
            </button>
          )}
        </div>
      </div>

      <div className="liquid-glass rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/70">
            <button
              onClick={() => setReportType('scores')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                reportType === 'scores' ? 'bg-sky-600 text-white' : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              ผลการเรียนและคะแนน
            </button>
            <button
              onClick={() => setReportType('attendance')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                reportType === 'attendance' ? 'bg-sky-600 text-white' : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              สถิติการเข้าเรียน
            </button>
            <button
              onClick={() => setReportType('atrisk')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                reportType === 'atrisk' ? 'bg-sky-600 text-white' : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              นักเรียนที่ต้องได้รับการช่วยเหลือ
            </button>
          </div>

          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value as any)}
            className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
          >
            <option value="ALL">ทุกระดับชั้น (ป.1–ป.6)</option>
            {GRADE_LEVELS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500">
                <th className="py-2.5 px-3">รหัส</th>
                <th className="py-2.5 px-3">ชื่อ-นามสกุล</th>
                <th className="py-2.5 px-3">ห้อง</th>
                <th className="py-2.5 px-3">บทเรียนที่จบ</th>
                <th className="py-2.5 px-3">คะแนนทดสอบเฉลี่ย</th>
                <th className="py-2.5 px-3">คะแนนงาน</th>
                <th className="py-2.5 px-3">เข้าเรียน</th>
                <th className="py-2.5 px-3">ผลการประเมิน</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
              {displayedRows.map((r, i) => (
                <tr key={i}>
                  <td className="py-2.5 px-3 font-mono-tabular">{r.รหัสนักเรียน}</td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">{r.ชื่อนามสกุล}</td>
                  <td className="py-2.5 px-3">{r.ชั้นเรียน}</td>
                  <td className="py-2.5 px-3 tabular-nums">{r.บทเรียนที่จบ}</td>
                  <td className="py-2.5 px-3 tabular-nums">{r.ค่าเฉลี่ยแบบทดสอบ}</td>
                  <td className="py-2.5 px-3 tabular-nums">{r.คะแนนใบงานรวม}</td>
                  <td className="py-2.5 px-3 tabular-nums">{r.จำนวนเช็คชื่อ}</td>
                  <td className="py-2.5 px-3">{r.สถานะ}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
