import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { AppDatabaseState, CertificateRecord, GradeLevel, User } from '../../types';
import { GRADE_LEVELS } from '../../data/seedData';
import { fileToBase64, uploadFileAndRecordToSheet } from '../../services/gsService';
import { isCertificateVisibleToUser } from '../../utils/studentScope';
import {
  Award,
  CheckCircle2,
  CloudUpload,
  Download,
  ImagePlus,
  Printer,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';

interface CertificateSystemProps {
  db: AppDatabaseState;
  currentUser: User;
  onUpdateDb: (updater: (prev: AppDatabaseState) => AppDatabaseState, syncMsg?: string) => void;
}

export const CertificateSystem: React.FC<CertificateSystemProps> = ({
  db,
  currentUser,
  onUpdateDb,
}) => {
  const isStaff = currentUser.role === 'ADMIN' || currentUser.role === 'TEACHER';
  const students = db.users.filter((u) => u.role === 'STUDENT');

  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    currentUser.role === 'STUDENT' ? currentUser.id : ''
  );
  const [studentNameInput, setStudentNameInput] = useState<string>(
    currentUser.role === 'STUDENT' ? currentUser.fullName : ''
  );
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>('ป.4');
  const [selectedCourseTitle, setSelectedCourseTitle] = useState<string>(
    'หลักสูตรการเรียนรู้ดิจิทัลอัจฉริยะ'
  );
  const [achievementLevel, setAchievementLevel] = useState<string>('ดีเยี่ยม');
  const [issuedDateThai, setIssuedDateThai] = useState<string>('1 ธันวาคม 2569');
  const [certNo, setCertNo] = useState<string>(
    `KRUDING-2569-${String(db.certificates.length + 1).padStart(4, '0')}`
  );
  const [verifyCode, setVerifyCode] = useState<string>(
    `KR-VER-${new Date().getFullYear()}${String(db.certificates.length + 1).padStart(4, '0')}`
  );
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [textOffsetTopPct, setTextOffsetTopPct] = useState<number>(40);
  const [confirmDeleteCertId, setConfirmDeleteCertId] = useState<string | null>(null);

  const selectedStudent = students.find((s) => s.id === selectedStudentId);
  const studentDisplayName = studentNameInput.trim() || selectedStudent?.fullName || '';
  const persistentBg = db.school.certificateBackgroundUrl || '';

  useEffect(() => {
    const verifyUrl = `${window.location.origin}/?verify=${encodeURIComponent(verifyCode)}&cert=${encodeURIComponent(certNo)}`;
    QRCode.toDataURL(verifyUrl, { width: 220, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [verifyCode, certNo]);

  // Compress large background image cleanly to A4 landscape JPEG so Google Sheet state remains lightweight
  const compressBackgroundImage = async (
    rawDataUrl: string,
    origFileName: string,
    origMimeType: string,
    origBase64: string
  ): Promise<{ base64: string; fileName: string; mimeType: string; dataUrl: string }> => {
    if (origBase64.length < 220000) {
      return { base64: origBase64, fileName: origFileName, mimeType: origMimeType, dataUrl: rawDataUrl };
    }
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1754;
        const maxH = 1240;
        const scale = Math.min(1, maxW / img.width, maxH / img.height);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ base64: origBase64, fileName: origFileName, mimeType: origMimeType, dataUrl: rawDataUrl });
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const compressedUrl = canvas.toDataURL('image/jpeg', 0.85);
        const compressedBase64 = compressedUrl.split(',')[1] || origBase64;
        resolve({
          base64: compressedBase64,
          fileName: origFileName.replace(/\.[^.]+$/, '') + '.jpg',
          mimeType: 'image/jpeg',
          dataUrl: compressedUrl,
        });
      };
      img.onerror = () =>
        resolve({ base64: origBase64, fileName: origFileName, mimeType: origMimeType, dataUrl: rawDataUrl });
      img.src = rawDataUrl;
    });
  };

  // Upload custom certificate background -> show immediately & save permanently to Google Drive + DB
  const handleBackgroundUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setStatusMsg('กำลังอัปโหลดพื้นหลังเกียรติบัตรและบันทึกถาวรลง Google Drive...');
    try {
      const raw = await fileToBase64(file);
      const rawUrl = `data:${raw.mimeType};base64,${raw.base64}`;
      const { base64, fileName, mimeType, dataUrl: localPreview } = await compressBackgroundImage(
        rawUrl,
        raw.fileName,
        raw.mimeType,
        raw.base64
      );
      // Show immediately!
      onUpdateDb(
        (prev) => ({
          ...prev,
          school: {
            ...prev.school,
            certificateBackgroundUrl: localPreview,
          },
        }),
        'แสดงพื้นหลังเกียรติบัตรใหม่ทันที'
      );

      const uploadRes = await uploadFileAndRecordToSheet({
        action: 'uploadCertBackground',
        title: `พื้นหลังเกียรติบัตร_${fileName}`,
        uploadedBy: currentUser.fullName,
        fileBase64: base64,
        fileName,
        mimeType,
      });

      onUpdateDb(
        (prev) => ({
          ...prev,
          school: {
            ...prev.school,
            certificateBackgroundUrl: localPreview,
            ...(uploadRes.driveFileUrl.startsWith('http')
              ? { certificateBackgroundDriveUrl: uploadRes.driveFileUrl }
              : {}),
          },
        }),
        uploadRes.message
      );
      setStatusMsg('แนบพื้นหลังเกียรติบัตรสำเร็จ! พื้นหลังนี้จะแสดงตลอดจนกว่าจะแนบภาพใหม่แทน');
    } catch (err: any) {
      setStatusMsg(err?.message || 'อัปโหลดพื้นหลังไม่สำเร็จ');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  // Render exact A4 Landscape composite canvas (background + 8-line Thai text + QR code)
  const renderCertificateCanvas = async (): Promise<HTMLCanvasElement> => {
    const canvas = document.createElement('canvas');
    canvas.width = 1754; // 297mm @ 150dpi
    canvas.height = 1240; // 210mm @ 150dpi
    const ctx = canvas.getContext('2d')!;

    // 1. Background (attached image or clean ceremonial gradient)
    if (persistentBg) {
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = persistentBg;
      });
    } else {
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, '#fffdf7');
      grad.addColorStop(0.5, '#f0f9ff');
      grad.addColorStop(1, '#fffbeb');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // 2. Clean lowered certificate text directly over background (NO borders, NO text box frames, NO signature block)
    const startY = Math.round((textOffsetTopPct / 100) * canvas.height) + 38;
    ctx.textAlign = 'center';

    ctx.fillStyle = '#0f172a';
    ctx.font = '600 40px "Prompt", "Sarabun", sans-serif';
    ctx.fillText('เกียรติบัตรฉบับนี้ให้ไว้เพื่อแสดงว่า', canvas.width / 2, startY);

    ctx.fillStyle = '#0369a1';
    ctx.font = '700 62px "Prompt", "Sarabun", sans-serif';
    ctx.fillText(studentDisplayName, canvas.width / 2, startY + 100);

    ctx.fillStyle = '#1e293b';
    ctx.font = '500 36px "Prompt", "Sarabun", sans-serif';
    ctx.fillText('ได้ผ่านการเรียนรู้และทดสอบออนไลน์ หลักสูตร / บทเรียน', canvas.width / 2, startY + 190);

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 46px "Prompt", "Sarabun", sans-serif';
    ctx.fillText(`“${selectedCourseTitle}”`, canvas.width / 2, startY + 275);

    ctx.fillStyle = '#047857';
    ctx.font = '600 38px "Prompt", "Sarabun", sans-serif';
    ctx.fillText(`ผ่านเกณฑ์การประเมินระดับ ${achievementLevel}`, canvas.width / 2, startY + 360);

    ctx.fillStyle = '#1e293b';
    ctx.font = '500 34px "Prompt", "Sarabun", sans-serif';
    ctx.fillText(`ให้ไว้ ณ วันที่ ${issuedDateThai}`, canvas.width / 2, startY + 445);

    // Subtle certificate ID at bottom-left without any border box
    ctx.textAlign = 'left';
    ctx.fillStyle = '#475569';
    ctx.font = '500 22px "Sarabun", sans-serif';
    ctx.fillText(`เลขที่เกียรติบัตร ${certNo} · รหัสตรวจสอบ ${verifyCode}`, 85, canvas.height - 85);

    // 3. Real QR Code in bottom-right corner
    if (qrDataUrl) {
      await new Promise<void>((resolve) => {
        const qrImg = new Image();
        qrImg.onload = () => {
          ctx.drawImage(qrImg, canvas.width - 270, canvas.height - 270, 170, 170);
          resolve();
        };
        qrImg.onerror = () => resolve();
        qrImg.src = qrDataUrl;
      });
    }

    return canvas;
  };

  const buildCompositePdf = async (): Promise<{ pdf: jsPDF; base64Pdf: string }> => {
    const canvas = await renderCertificateCanvas();
    const imgData = canvas.toDataURL('image/png', 1.0);
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });
    pdf.addImage(imgData, 'PNG', 0, 0, 297, 210);
    const dataUri = pdf.output('datauristring');
    const base64Pdf = dataUri.includes(',') ? dataUri.split(',')[1] : dataUri;
    return { pdf, base64Pdf };
  };

  const handleDownloadPdf = async () => {
    if (!studentDisplayName) {
      setStatusMsg('กรุณาเลือกนักเรียนหรือพิมพ์ชื่อ-นามสกุลผู้รับเกียรติบัตรก่อน');
      return;
    }
    setBusy(true);
    try {
      const { pdf } = await buildCompositePdf();
      pdf.save(`${certNo}_${studentDisplayName}.pdf`);
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadPng = async () => {
    if (!studentDisplayName) {
      setStatusMsg('กรุณาเลือกนักเรียนหรือพิมพ์ชื่อ-นามสกุลผู้รับเกียรติบัตรก่อน');
      return;
    }
    setBusy(true);
    try {
      const canvas = await renderCertificateCanvas();
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `${certNo}_${studentDisplayName}.png`;
      a.click();
    } finally {
      setBusy(false);
    }
  };

  const handleIssueAndSaveToDrive = async () => {
    if (!studentDisplayName) {
      setStatusMsg('กรุณาเลือกนักเรียนหรือพิมพ์ชื่อ-นามสกุลผู้รับเกียรติบัตรก่อน');
      return;
    }
    setBusy(true);
    setStatusMsg('กำลังรวมพื้นหลัง ข้อความ และ QR Code เป็นไฟล์ PDF เดียวและบันทึกลง Google Drive...');
    try {
      const { base64Pdf } = await buildCompositePdf();
      const fileName = `${certNo}_${studentDisplayName.replace(/\s+/g, '_')}.pdf`;
      const uploadRes = await uploadFileAndRecordToSheet({
        action: 'uploadCertificate',
        title: `เกียรติบัตร_${studentDisplayName}`,
        studentName: studentDisplayName,
        courseName: selectedCourseTitle,
        certNo,
        verifyCode,
        uploadedBy: currentUser.fullName,
        fileBase64: base64Pdf,
        fileName,
        mimeType: 'application/pdf',
      });

      const newCert: CertificateRecord = {
        id: `cert_${Date.now()}`,
        certNo,
        verifyCode,
        studentId: selectedStudent?.id || '',
        studentName: studentDisplayName,
        gradeLevel: selectedGrade,
        courseId: db.courses[0]?.id || '',
        courseName: selectedCourseTitle,
        achievementLevel,
        scoreSummary: 'ผ่านเกณฑ์',
        issuedDateThai,
        backgroundUrl: persistentBg,
        driveFileUrl: uploadRes.driveFileUrl,
        createdAt: new Date().toISOString(),
      };

      onUpdateDb(
        (prev) => ({
          ...prev,
          certificates: [newCert, ...prev.certificates],
        }),
        'ออกเกียรติบัตรและบันทึกไฟล์ PDF ลง Google Drive สำเร็จ'
      );
      setStatusMsg(uploadRes.message);
      const nextNum = db.certificates.length + 2;
      setCertNo(`KRUDING-2569-${String(nextNum).padStart(4, '0')}`);
      setVerifyCode(`KR-VER-2569${String(nextNum).padStart(4, '0')}`);
    } catch (err: any) {
      setStatusMsg(err?.message || 'ไม่สามารถบันทึกเกียรติบัตรลง Drive ได้');
    } finally {
      setBusy(false);
    }
  };

  const myCerts = db.certificates.filter((c) => {
    const roleMatch = isStaff || isCertificateVisibleToUser(c, currentUser);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return roleMatch;
    return (
      roleMatch &&
      (c.studentName.toLowerCase().includes(q) ||
        c.certNo.toLowerCase().includes(q) ||
        c.verifyCode.toLowerCase().includes(q) ||
        c.courseName.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      <div className="liquid-glass glass-sheen rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-500" /> ระบบออกเกียรติบัตรออนไลน์ขนาด A4 แนวนอน (297mm × 210mm)
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            แนบพื้นหลังเกียรติบัตรแสดงผลทันที พร้อม QR Code ตรวจสอบ ดาวน์โหลด PDF/PNG พิมพ์ทันที และบันทึกไฟล์รวมลง Google Drive
          </p>
        </div>
        {isStaff && (
          <label className="btn-soft px-4 py-2 bg-sky-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0">
            <ImagePlus className="w-4 h-4" /> แนบพื้นหลังเกียรติบัตร
            <input
              type="file"
              accept="image/*"
              onChange={handleBackgroundUpload}
              className="hidden"
            />
          </label>
        )}
      </div>

      {isStaff && (
        <div className="liquid-glass rounded-3xl p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">เลือกชื่อนักเรียน / แก้ไขชื่อบนเกียรติบัตร</label>
              <div className="space-y-1.5">
                <select
                  value={selectedStudentId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedStudentId(id);
                    const found = students.find((st) => st.id === id);
                    setStudentNameInput(found ? found.fullName : '');
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option value="">-- เลือกนักเรียน หรือพิมพ์ชื่อด้านล่าง --</option>
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.fullName} ({st.classroom || st.gradeLevel})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={studentNameInput}
                  onChange={(e) => setStudentNameInput(e.target.value)}
                  placeholder="พิมพ์ชื่อ-นามสกุลผู้รับเกียรติบัตร"
                  className="w-full px-3 py-1.5 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">ระดับชั้น ป.1–ป.6</label>
              <select
                value={selectedGrade}
                onChange={(e) => setSelectedGrade(e.target.value as GradeLevel)}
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
              <label className="block text-xs font-medium mb-1">รายวิชา / หลักสูตร</label>
              <input
                type="text"
                value={selectedCourseTitle}
                onChange={(e) => setSelectedCourseTitle(e.target.value)}
                list="course-titles-list"
                className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
              />
              <datalist id="course-titles-list">
                <option value="หลักสูตรการเรียนรู้ดิจิทัลอัจฉริยะ" />
                {db.courses.map((c) => (
                  <option key={c.id} value={c.title} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">ระดับผลสัมฤทธิ์</label>
              <select
                value={achievementLevel}
                onChange={(e) => setAchievementLevel(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
              >
                <option value="ดีเยี่ยม">ดีเยี่ยม</option>
                <option value="ดีมาก">ดีมาก</option>
                <option value="ดี">ดี</option>
                <option value="ผ่านเกณฑ์">ผ่านเกณฑ์</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">วันที่ออกเกียรติบัตร</label>
              <input
                type="text"
                value={issuedDateThai}
                onChange={(e) => setIssuedDateThai(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">เลขที่เกียรติบัตร</label>
              <input
                type="text"
                value={certNo}
                onChange={(e) => setCertNo(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm font-mono-tabular"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <span>ตำแหน่งข้อความลงล่าง:</span>
              <input
                type="range"
                min={20}
                max={55}
                value={textOffsetTopPct}
                onChange={(e) => setTextOffsetTopPct(Number(e.target.value))}
                className="w-32 accent-sky-600"
              />
              <span className="font-mono-tabular">{textOffsetTopPct}%</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              onClick={() => window.print()}
              className="btn-soft px-4 py-2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" /> สั่งพิมพ์ทันที (A4 แนวนอน)
            </button>
            <button
              disabled={busy}
              onClick={handleDownloadPdf}
              className="btn-soft px-4 py-2 bg-sky-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" /> ดาวน์โหลด PDF
            </button>
            <button
              disabled={busy}
              onClick={handleDownloadPng}
              className="btn-soft px-4 py-2 bg-teal-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" /> ดาวน์โหลด PNG
            </button>
            <button
              disabled={busy}
              onClick={handleIssueAndSaveToDrive}
              className="btn-soft px-5 py-2 bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <CloudUpload className="w-4 h-4" /> ออกเกียรติบัตร & บันทึกลง Google Drive (PDF รวม)
            </button>
          </div>

          {statusMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}
        </div>
      )}

      {/* A4 Landscape Certificate Live Preview (297mm x 210mm proportion, NO borders/frames around text, NO signature block) */}
      <div className="liquid-glass rounded-3xl p-4 sm:p-6 overflow-x-auto">
        <div
          id="certificate-print-area"
          className="relative w-full max-w-[1050px] mx-auto aspect-[297/210] overflow-hidden shadow-2xl select-none text-center"
          style={{
            background: persistentBg
              ? `url("${persistentBg}") center / cover no-repeat`
              : 'linear-gradient(135deg, #fffdf7 0%, #f0f9ff 50%, #fffbeb 100%)',
          }}
        >
          {/* Lowered certificate text directly over background (~8 lines down) — NO border frames */}
          <div
            className="absolute inset-x-8 sm:inset-x-16 z-10 space-y-1.5 sm:space-y-2.5 text-slate-900 border-0 outline-none bg-transparent"
            style={{ top: `${textOffsetTopPct}%` }}
          >
            <p className="font-display text-base sm:text-xl font-semibold">
              เกียรติบัตรฉบับนี้ให้ไว้เพื่อแสดงว่า
            </p>
            <p className="font-display text-2xl sm:text-4xl font-bold text-sky-800 min-h-[2rem] sm:min-h-[2.5rem]">
              {studentDisplayName || '\u00A0'}
            </p>
            <p className="font-display text-sm sm:text-lg font-medium text-slate-800">
              ได้ผ่านการเรียนรู้และทดสอบออนไลน์ หลักสูตร / บทเรียน
            </p>
            <p className="font-display text-lg sm:text-2xl font-bold text-slate-900">
              “{selectedCourseTitle}”
            </p>
            <p className="font-display text-base sm:text-xl font-semibold text-emerald-800">
              ผ่านเกณฑ์การประเมินระดับ {achievementLevel}
            </p>
            <p className="font-display text-sm sm:text-lg font-medium text-slate-800">
              ให้ไว้ ณ วันที่ {issuedDateThai}
            </p>
          </div>

          <p className="absolute bottom-6 left-8 sm:bottom-8 sm:left-10 z-10 font-mono-tabular text-[11px] sm:text-xs text-slate-600">
            เลขที่เกียรติบัตร {certNo} · รหัสตรวจสอบ {verifyCode}
          </p>

          {/* Scannable QR Code */}
          {qrDataUrl && (
            <div className="absolute bottom-6 right-8 sm:bottom-8 sm:right-10 z-10 flex flex-col items-center">
              <img
                src={qrDataUrl}
                alt="QR Code ตรวจสอบเกียรติบัตร"
                className="w-16 h-16 sm:w-24 sm:h-24 bg-white p-1 rounded-lg shadow-sm"
              />
            </div>
          )}
        </div>
      </div>

      {/* Certificate Archive & Verification Search */}
      <div className="liquid-glass rounded-3xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" /> คลังเกียรติบัตรและตรวจสอบความถูกต้อง ({myCerts.length})
          </h3>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อนักเรียน / เลขที่เกียรติบัตร..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
            />
          </div>
        </div>

        {myCerts.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white/60 dark:bg-slate-900/60 text-center text-xs text-slate-500 dark:text-slate-400">
            {searchQuery.trim()
              ? `ไม่พบเกียรติบัตรที่ตรงกับ "${searchQuery.trim()}" ในคลังเกียรติบัตร`
              : 'ยังไม่มีรายการเกียรติบัตรในคลัง'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {myCerts.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-2xl bg-white/75 dark:bg-slate-900/75 border border-slate-200/70 dark:border-slate-700/70 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono-tabular text-[11px] text-sky-700 dark:text-sky-300 font-semibold truncate">
                    {c.certNo} · {c.verifyCode}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
                    <CheckCircle2 className="w-3 h-3" /> ถูกต้อง
                  </span>
                </div>
                <h4 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                  {c.studentName}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  “{c.courseName}” · ระดับ {c.achievementLevel}
                </p>
                <p className="text-[11px] text-slate-500">ออกให้ ณ วันที่ {c.issuedDateThai}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setSelectedStudentId(c.studentId);
                        setStudentNameInput(c.studentName);
                        setSelectedCourseTitle(c.courseName);
                        setAchievementLevel(c.achievementLevel);
                        setIssuedDateThai(c.issuedDateThai);
                        setCertNo(c.certNo);
                        setVerifyCode(c.verifyCode);
                      }}
                      className="btn-soft px-3 py-1 bg-sky-600 text-white text-xs font-medium cursor-pointer"
                    >
                      เปิดดู / พิมพ์
                    </button>
                    {c.driveFileUrl && c.driveFileUrl.startsWith('http') && (
                      <a
                        href={c.driveFileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-emerald-700 dark:text-emerald-300 underline"
                      >
                        เปิดไฟล์ PDF บน Drive
                      </a>
                    )}
                  </div>

                  {isStaff && (
                    confirmDeleteCertId === c.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            onUpdateDb(
                              (prev) => ({
                                ...prev,
                                certificates: prev.certificates.filter((item) => item.id !== c.id),
                              }),
                              `ลบเกียรติบัตรของ ${c.studentName} ออกจากคลังแล้ว`
                            );
                            setConfirmDeleteCertId(null);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          ยืนยันลบ
                        </button>
                        <button
                          onClick={() => setConfirmDeleteCertId(null)}
                          className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] cursor-pointer"
                        >
                          ยกเลิก
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmDeleteCertId(c.id)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer flex items-center gap-1 text-xs font-medium"
                        title="ลบเกียรติบัตร"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> ลบ
                      </button>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
