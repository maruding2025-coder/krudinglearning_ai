import React, { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { AppDatabaseState, Classroom, Course, GradeLevel, User, UserRole } from '../../types';
import { GRADE_LEVELS, PRIMARY_SUBJECTS } from '../../data/seedData';
import { GoogleSheetsWorkspacePanel } from '../integrations/GoogleSheetsWorkspacePanel';
import {
  Award,
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardList,
  Copy,
  Database,
  Download,
  FileSpreadsheet,
  GraduationCap,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';

const APPS_SCRIPT_CODE_TEMPLATE = `const DEFAULT_SHEET_ID = '1s35hbYboujz34hGbB4TqRfHtWARGqTXGb77idiErZ-4';
const DEFAULT_FOLDER_ID = '1Y8gQn0Fpd_fVOm9Knsy_mwNK6wmU4ejQ';
const STATE_FILE_NAME = 'kruding_app_state.json';

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getLatestStateFromDrive(folder) {
  const files = folder.getFilesByName(STATE_FILE_NAME);
  let latest = null;
  while (files.hasNext()) {
    const f = files.next();
    if (!latest || f.getLastUpdated().getTime() > latest.getLastUpdated().getTime()) {
      latest = f;
    }
  }
  return latest;
}

function setSafeSharing(file) {
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e1) {
    try {
      file.setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (e2) {}
  }
}

function syncSummaryTabs(ss, parsed) {
  if (!parsed) return;
  if (Array.isArray(parsed.users)) {
    const uSheet = ss.getSheetByName('Users') || ss.insertSheet('Users');
    uSheet.clearContents();
    const uRows = [['ID', 'Username', 'Role', 'FullName', 'StudentCode', 'GradeLevel', 'Classroom', 'XP', 'Status']];
    parsed.users.forEach(function (u) {
      uRows.push([u.id || '', u.username || '', u.role || '', u.fullName || '', u.studentCode || '', u.gradeLevel || '', u.classroom || '', u.xp || 0, u.status || 'active']);
    });
    uSheet.getRange(1, 1, uRows.length, uRows[0].length).setValues(uRows);
  }
  if (Array.isArray(parsed.certificates)) {
    const cSheet = ss.getSheetByName('Certificates') || ss.insertSheet('Certificates');
    cSheet.clearContents();
    const cRows = [['CertNo', 'VerifyCode', 'StudentName', 'GradeLevel', 'CourseName', 'Achievement', 'IssuedDate', 'DriveUrl']];
    parsed.certificates.forEach(function (c) {
      cRows.push([c.certNo || '', c.verifyCode || '', c.studentName || '', c.gradeLevel || '', c.courseName || '', c.achievementLevel || '', c.issuedDateThai || '', c.driveFileUrl || '']);
    });
    cSheet.getRange(1, 1, cRows.length, cRows[0].length).setValues(cRows);
  }
}

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    const action = p.action || 'getAll';
    const sheetId = p.sheetId || DEFAULT_SHEET_ID;
    const folderId = p.folderId || DEFAULT_FOLDER_ID;

    if (action === 'getAll') {
      const ss = SpreadsheetApp.openById(sheetId);
      const sheet = ss.getSheetByName('App_State');
      let updatedAt = '';
      let parsedData = null;

      // 1) Read chunked JSON from App_State sheet
      if (sheet && sheet.getLastRow() >= 2) {
        try {
          updatedAt = String(sheet.getRange(2, 2).getValue() || '');
          const rows = sheet.getRange(2, 3, sheet.getLastRow() - 1, 1).getValues();
          const stateStr = rows.map(function (r) { return String(r[0] || ''); }).join('');
          if (stateStr && stateStr.charAt(0) === '{') {
            parsedData = JSON.parse(stateStr);
          }
        } catch (parseErr) {
          parsedData = null;
        }
      }

      // 2) Fallback to latest Drive JSON file if App_State isn't migrated yet
      if (!parsedData) {
        const folder = DriveApp.getFolderById(folderId);
        const file = getLatestStateFromDrive(folder);
        if (file) {
          const fileStr = file.getBlob().getDataAsString('UTF-8');
          if (fileStr) {
            parsedData = JSON.parse(fileStr);
            if (!updatedAt) updatedAt = file.getLastUpdated().toISOString();
          }
        }
      }

      if (!parsedData) {
        return jsonOut({ status: 'empty', message: 'ยังไม่มีข้อมูลใน Google Sheet', data: null });
      }
      return jsonOut({ status: 'success', data: parsedData, updatedAt: updatedAt });
    }

    return jsonOut({ status: 'error', message: 'Unknown action' });
  } catch (err) {
    return jsonOut({ status: 'error', message: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    let p = (e && e.parameter) ? Object.assign({}, e.parameter) : {};
    if (!p.action && e && e.postData && e.postData.contents) {
      try {
        const bodyJson = JSON.parse(e.postData.contents);
        p = Object.assign(p, bodyJson);
      } catch (ignore) {}
    }

    const action = p.action || '';
    const sheetId = p.sheetId || DEFAULT_SHEET_ID;
    const folderId = p.folderId || DEFAULT_FOLDER_ID;
    const ss = SpreadsheetApp.openById(sheetId);
    const folder = DriveApp.getFolderById(folderId);

    if (action === 'saveState') {
      const stateJson = String(p.stateJson || '');
      if (!stateJson) return jsonOut({ status: 'error', message: 'ไม่มีข้อมูล stateJson' });
      const parsed = JSON.parse(stateJson);

      const nowIso = new Date().toISOString();
      // 1) Update single clean state file in Drive (trash duplicates)
      const oldFiles = folder.getFilesByName(STATE_FILE_NAME);
      let kept = null;
      while (oldFiles.hasNext()) {
        const f = oldFiles.next();
        if (!kept) { kept = f; } else { f.setTrashed(true); }
      }
      if (kept) {
        kept.setContent(stateJson);
      } else {
        folder.createFile(STATE_FILE_NAME, stateJson, MimeType.PLAIN_TEXT);
      }

      // 2) Clear App_State completely and write fresh 45,000-char chunks
      let sheet = ss.getSheetByName('App_State') || ss.insertSheet('App_State');
      sheet.clearContents();
      sheet.getRange(1, 1, 1, 3).setValues([['Key', 'UpdatedAt', 'ChunkData']]);
      const chunkSize = 45000;
      const rows = [];
      for (let i = 0; i < stateJson.length; i += chunkSize) {
        rows.push(['STATE_' + rows.length, rows.length === 0 ? nowIso : '', stateJson.slice(i, i + chunkSize)]);
      }
      if (rows.length > 0) {
        sheet.getRange(2, 1, rows.length, 3).setValues(rows);
      }

      // 3) Keep summary tabs in sync
      try { syncSummaryTabs(ss, parsed); } catch (syncErr) {}

      SpreadsheetApp.flush();
      return jsonOut({ status: 'success', message: 'บันทึกข้อมูลลง Google Sheet สำเร็จ', updatedAt: nowIso });
    }

    if (p.fileBase64 && p.fileName) {
      const cleanB64 = String(p.fileBase64).replace(/^data:[^;]+;base64,/, '');
      const bytes = Utilities.base64Decode(cleanB64);
      const blob = Utilities.newBlob(bytes, p.mimeType || 'application/octet-stream', p.fileName);
      const file = folder.createFile(blob);
      setSafeSharing(file);
      const fileUrl = file.getUrl();

      const logTabName = action === 'uploadNews' ? 'News_Logs'
        : action === 'uploadCertificate' ? 'Certificate_Logs'
        : action === 'uploadSubmission' ? 'Submission_Logs'
        : action === 'uploadCertBackground' ? 'CertBackground_Logs'
        : 'Media_Logs';
      const logSheet = ss.getSheetByName(logTabName) || ss.insertSheet(logTabName);
      if (logSheet.getLastRow() === 0) {
        logSheet.appendRow(['Timestamp', 'Title', 'Category', 'User', 'CourseName', 'CertNo', 'VerifyCode', 'FileName', 'DriveUrl', 'Details']);
      }
      logSheet.appendRow([
        p.timestamp || new Date().toISOString(),
        p.title || '',
        p.category || '',
        p.studentName || p.uploadedBy || '',
        p.courseName || '',
        p.certNo || '',
        p.verifyCode || '',
        p.fileName,
        fileUrl,
        p.details || '',
      ]);
      SpreadsheetApp.flush();
      return jsonOut({
        status: 'success',
        fileUrl: fileUrl,
        message: 'บันทึกไฟล์ลง Google Drive และบันทึกลิงก์ลง Google Sheet สำเร็จ',
      });
    }

    return jsonOut({ status: 'success', fileUrl: '', message: 'ดำเนินการบันทึกข้อมูลสำเร็จ' });
  } catch (err) {
    return jsonOut({ status: 'error', message: String(err) });
  } finally {
    lock.releaseLock();
  }
}`;

interface AdminDashboardProps {
  db: AppDatabaseState;
  mode: 'dashboard' | 'users' | 'classrooms';
  onUpdateDb: (updater: (prev: AppDatabaseState) => AppDatabaseState, syncMsg?: string) => void;
  onSyncFromSheet: () => Promise<void>;
  onApplyLoadedState?: (nextState: AppDatabaseState, sourceLabel: string) => void;
  onNavigate: (tabId: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  db,
  mode,
  onUpdateDb,
  onSyncFromSheet,
  onApplyLoadedState,
  onNavigate,
}) => {
  const [subTab, setSubTab] = useState<'overview' | 'school' | 'sync'>('overview');
  const [userFilter, setUserFilter] = useState<'ALL' | UserRole>('ALL');
  const [newUserName, setNewUserName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('1234');
  const [newUserRole, setNewUserRole] = useState<UserRole>('STUDENT');
  const [newUserGrade, setNewUserGrade] = useState<GradeLevel>('ป.4');
  const [newUserClassroom, setNewUserClassroom] = useState('ป.4/1');
  const [bulkText, setBulkText] = useState('');
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);

  // Classroom & Subject creation
  const [clsName, setClsName] = useState('');
  const [clsGrade, setClsGrade] = useState<GradeLevel>('ป.4');
  const [clsTeacher, setClsTeacher] = useState('คุณครูมะรูดิง แปเต๊ะ');

  const [subjName, setSubjName] = useState(PRIMARY_SUBJECTS[0]);
  const [subjGrade, setSubjGrade] = useState<GradeLevel>('ป.4');
  const [subjCode, setSubjCode] = useState('');

  // School settings
  const [schoolName, setSchoolName] = useState(db.school.schoolName);
  const [academicYear, setAcademicYear] = useState(db.school.academicYear);
  const [semester, setSemester] = useState(db.school.semester);
  const [editingHeaderSchool, setEditingHeaderSchool] = useState(false);
  const [schoolSavedMsg, setSchoolSavedMsg] = useState<string | null>(null);
  const [showAppsScriptCode, setShowAppsScriptCode] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  useEffect(() => {
    setSchoolName(db.school.schoolName);
    setAcademicYear(db.school.academicYear);
    setSemester(db.school.semester);
  }, [db.school.schoolName, db.school.academicYear, db.school.semester]);

  const handleSaveSchoolSettings = (e?: React.FormEvent) => {
    e?.preventDefault();
    const nextName = schoolName.trim() || db.school.schoolName;
    const nextYear = academicYear.trim() || db.school.academicYear;
    const nextSemester = semester.trim() || db.school.semester;
    onUpdateDb(
      (prev) => ({
        ...prev,
        school: {
          ...prev.school,
          schoolName: nextName,
          academicYear: nextYear,
          semester: nextSemester,
        },
      }),
      'บันทึกข้อมูลโรงเรียนและภาคเรียนเรียบร้อย'
    );
    setEditingHeaderSchool(false);
    setSchoolSavedMsg('บันทึกชื่อโรงเรียน ปีการศึกษา และภาคเรียนเรียบร้อยแล้ว');
    window.setTimeout(() => setSchoolSavedMsg(null), 3500);
  };

  const students = db.users.filter((u) => u.role === 'STUDENT');
  const teachers = db.users.filter((u) => u.role === 'TEACHER');
  const totalLessons = db.courses.reduce(
    (sum, c) => sum + c.units.reduce((uSum, u) => uSum + u.lessons.length, 0),
    0
  );
  const totalQuizzes = totalLessons;
  const presentCount = db.attendance.filter((a) => a.status === 'มาเรียน' || a.status === 'มาสาย').length;
  const attendancePct =
    db.attendance.length > 0 ? Math.round((presentCount / db.attendance.length) * 100) : 100;

  const avgQuizPct =
    db.quizAttempts.length > 0
      ? Math.round(
          (db.quizAttempts.reduce((s, a) => s + a.score / Math.max(1, a.total), 0) /
            db.quizAttempts.length) *
            100
        )
      : 0;

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUsername.trim()) return;
    const u: User = {
      id: `${newUserRole.toLowerCase()}_${Date.now()}`,
      username: newUsername.trim(),
      password: newPassword || '1234',
      role: newUserRole,
      fullName: newUserName.trim(),
      studentCode:
        newUserRole === 'STUDENT' ? `69${Math.floor(1000 + Math.random() * 8999)}` : undefined,
      gradeLevel: newUserRole === 'STUDENT' ? newUserGrade : undefined,
      classroom: newUserRole === 'STUDENT' ? newUserClassroom : undefined,
      seatNo: newUserRole === 'STUDENT' ? students.length + 1 : undefined,
      avatarColor: newUserRole === 'TEACHER' ? '#0d9488' : '#0284c7',
      status: 'active',
      xp: 0,
      badges: [],
      createdAt: new Date().toISOString(),
    };
    onUpdateDb((prev) => ({ ...prev, users: [...prev.users, u] }), 'เพิ่มบัญชีผู้ใช้ใหม่แล้ว');
    setNewUserName('');
    setNewUsername('');
  };

  const handleBulkAddStudents = () => {
    const lines = bulkText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const created: User[] = lines.map((line, i) => {
      const parts = line.split(',').map((p) => p.trim());
      const fullName = parts[0];
      const code = parts[1] || `69${Math.floor(1000 + Math.random() * 8999)}`;
      const uname = parts[2] || `stu_${Date.now().toString().slice(-4)}_${i + 1}`;
      return {
        id: `student_${Date.now()}_${i}`,
        username: uname,
        password: parts[3] || '1234',
        role: 'STUDENT',
        fullName,
        studentCode: code,
        gradeLevel: newUserGrade,
        classroom: newUserClassroom,
        seatNo: students.length + i + 1,
        avatarColor: '#0284c7',
        status: 'active',
        xp: 0,
        badges: ['สมาชิกใหม่'],
        createdAt: new Date().toISOString(),
      };
    });

    onUpdateDb(
      (prev) => ({ ...prev, users: [...prev.users, ...created] }),
      `เพิ่มนักเรียน ${created.length} คนเรียบร้อยแล้ว`
    );
    setBulkText('');
  };

  const handleExcelImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const data = await file.arrayBuffer();
    const workbook = XLSX.read(data);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet);
    const imported: User[] = rows
      .filter((r) => r['ชื่อ'] || r['fullName'] || r['name'])
      .map((r, i) => ({
        id: `student_imp_${Date.now()}_${i}`,
        username: String(r['username'] || r['รหัสนักเรียน'] || `stu${Date.now().toString().slice(-3)}${i}`),
        password: String(r['password'] || '1234'),
        role: 'STUDENT',
        fullName: String(r['ชื่อ'] || r['fullName'] || r['name']),
        studentCode: String(r['รหัสนักเรียน'] || r['studentCode'] || `69${100 + i}`),
        gradeLevel: (r['ชั้น'] || newUserGrade) as GradeLevel,
        classroom: String(r['ห้อง'] || newUserClassroom),
        seatNo: Number(r['เลขที่'] || students.length + i + 1),
        avatarColor: '#0284c7',
        status: 'active',
        xp: 0,
        badges: ['นำเข้าจาก Excel'],
        createdAt: new Date().toISOString(),
      }));

    if (imported.length > 0) {
      onUpdateDb(
        (prev) => ({ ...prev, users: [...prev.users, ...imported] }),
        `นำเข้าข้อมูลนักเรียน ${imported.length} คนสำเร็จ`
      );
    }
    e.target.value = '';
  };

  const handleAddClassroom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clsName.trim()) return;
    const c: Classroom = {
      id: `cls_${Date.now()}`,
      name: clsName.trim(),
      gradeLevel: clsGrade,
      homeroomTeacher: clsTeacher,
      academicYear: db.school.academicYear,
      semester: db.school.semester,
    };
    onUpdateDb((prev) => ({ ...prev, classrooms: [...prev.classrooms, c] }), 'เพิ่มห้องเรียนแล้ว');
    setClsName('');
  };

  const handleAddCourse = (e: React.FormEvent) => {
    e.preventDefault();
    const course: Course = {
      id: `course_${Date.now()}`,
      code: subjCode.trim() || `ว1${subjGrade.replace('ป.', '')}201`,
      title: `ห้องเรียน${subjName} ${subjGrade}`,
      subject: subjName,
      gradeLevel: subjGrade,
      academicYear: db.school.academicYear,
      semester: db.school.semester,
      teacherId: 'teacher_admin',
      teacherName: clsTeacher,
      description: `รายวิชา${subjName} ระดับชั้นประถมศึกษา ${subjGrade} จัดการเรียนการสอนออนไลน์ครบวงจร`,
      objectives: `ผู้เรียนมีความรู้และทักษะตามตัวชี้วัดรายวิชา${subjName} ${subjGrade}`,
      indicators: 'ตามหลักสูตรสถานศึกษา',
      hours: 40,
      coverUrl: '/src/assets/images/course_computer_cover_1796093392334.jpg',
      accentColor: '#0284c7',
      isOpenForStudents: true,
      scheduleText: 'วันจันทร์–ศุกร์ ตามตารางเรียน',
      units: [],
    };
    onUpdateDb((prev) => ({ ...prev, courses: [...prev.courses, course] }), 'เพิ่มรายวิชาใหม่แล้ว');
    setSubjCode('');
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kruding_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as AppDatabaseState;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.courses)) {
        onUpdateDb(() => parsed, 'กู้คืนข้อมูลสำรองสำเร็จแล้ว');
      }
    } catch {
      alert('ไฟล์สำรองไม่ถูกต้อง');
    }
    e.target.value = '';
  };

  if (mode === 'users') {
    const visibleUsers = db.users.filter((u) => userFilter === 'ALL' || u.role === userFilter);
    return (
      <div className="space-y-6">
        <div className="liquid-glass rounded-3xl p-6 glass-sheen flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              จัดการบัญชีครูและนักเรียน
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              เพิ่ม แก้ไข ลบ และนำเข้าข้อมูลนักเรียนเป็นกลุ่มด้วย Excel / CSV
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="btn-soft px-3.5 py-2 bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
              <FileSpreadsheet className="w-4 h-4" /> นำเข้า Excel / CSV
              <input type="file" accept=".xlsx,.xls,.csv" onChange={handleExcelImport} className="hidden" />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleAddUser} className="liquid-glass rounded-3xl p-5 space-y-3">
            <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-sky-600" /> เพิ่มบัญชีผู้ใช้รายบุคคล
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select
                value={newUserRole}
                onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
              >
                <option value="STUDENT">นักเรียน (STUDENT)</option>
                <option value="TEACHER">ครูผู้สอน (TEACHER)</option>
                <option value="ADMIN">ผู้ดูแลระบบ (ADMIN)</option>
              </select>
              <input
                type="text"
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                placeholder="ชื่อ-นามสกุล"
                required
                className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
              />
              <input
                type="text"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="Username"
                required
                className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Password"
                required
                className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
              />
              {newUserRole === 'STUDENT' && (
                <>
                  <select
                    value={newUserGrade}
                    onChange={(e) => {
                      const g = e.target.value as GradeLevel;
                      setNewUserGrade(g);
                      setNewUserClassroom(`${g}/1`);
                    }}
                    className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    {GRADE_LEVELS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newUserClassroom}
                    onChange={(e) => setNewUserClassroom(e.target.value)}
                    placeholder="ห้องเรียน เช่น ป.4/1"
                    className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </>
              )}
            </div>
            <button type="submit" className="btn-soft px-4 py-2 bg-sky-600 text-white text-xs font-semibold cursor-pointer">
              บันทึกบัญชีผู้ใช้
            </button>
          </form>

          <div className="liquid-glass rounded-3xl p-5 space-y-3">
            <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
              เพิ่มรายชื่อนักเรียนหลายคนพร้อมกัน
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              พิมพ์ 1 คนต่อ 1 บรรทัด (รูปแบบ: ชื่อ-นามสกุล หรือ ชื่อ,รหัส,username) สำหรับชั้น {newUserClassroom}
            </p>
            <textarea
              rows={3}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={'เด็กชายมานะ ขยันเรียน\nเด็กหญิงชูใจ ใจดี,690405,chujai'}
              className="w-full px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <button
              type="button"
              onClick={handleBulkAddStudents}
              className="btn-soft px-4 py-2 bg-teal-600 text-white text-xs font-semibold cursor-pointer"
            >
              เพิ่มนักเรียนทั้งหมดทันที
            </button>
          </div>
        </div>

        <div className="liquid-glass rounded-3xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/70">
              {(['ALL', 'STUDENT', 'TEACHER', 'ADMIN'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setUserFilter(r)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                    userFilter === r
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {r === 'ALL' ? 'ทั้งหมด' : r === 'STUDENT' ? 'นักเรียน' : r === 'TEACHER' ? 'ครู' : 'ผู้ดูแลระบบ'}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              ทั้งหมด {visibleUsers.length} บัญชี
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-3">ชื่อ-นามสกุล</th>
                  <th className="py-2.5 px-3">Username</th>
                  <th className="py-2.5 px-3">บทบาท</th>
                  <th className="py-2.5 px-3">ชั้น / ห้อง</th>
                  <th className="py-2.5 px-3">สถานะ</th>
                  <th className="py-2.5 px-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
                {visibleUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-white/40 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white">{u.fullName}</td>
                    <td className="py-2.5 px-3 font-mono-tabular text-slate-600 dark:text-slate-300">{u.username}</td>
                    <td className="py-2.5 px-3">{u.role}</td>
                    <td className="py-2.5 px-3">{u.classroom || '-'}</td>
                    <td className="py-2.5 px-3">{u.status === 'active' ? 'ใช้งานปกติ' : 'ระงับ'}</td>
                    <td className="py-2.5 px-3 text-right">
                      {u.id !== 'admin_main' && (
                        confirmDeleteUserId === u.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => {
                                onUpdateDb(
                                  (prev) => ({
                                    ...prev,
                                    users: prev.users.filter((x) => x.id !== u.id),
                                    progress: prev.progress.filter((p) => p.studentId !== u.id),
                                    quizAttempts: prev.quizAttempts.filter((q) => q.studentId !== u.id),
                                    submissions: prev.submissions.filter((s) => s.studentId !== u.id),
                                    attendance: prev.attendance.filter((a) => a.studentId !== u.id),
                                  }),
                                  `ลบบัญชี "${u.fullName}" ออกจากระบบแล้ว`
                                );
                                setConfirmDeleteUserId(null);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              ยืนยันลบ
                            </button>
                            <button
                              onClick={() => setConfirmDeleteUserId(null)}
                              className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] cursor-pointer"
                            >
                              ยกเลิก
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirmDeleteUserId(u.id)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer inline-flex items-center gap-1"
                            title="ลบผู้ใช้"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>ลบ</span>
                          </button>
                        )
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'classrooms') {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleAddClassroom} className="liquid-glass rounded-3xl p-5 space-y-3">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
              จัดการระดับชั้น ป.1–ป.6 และห้องเรียน
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={clsGrade}
                onChange={(e) => setClsGrade(e.target.value as GradeLevel)}
                className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
              >
                {GRADE_LEVELS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={clsName}
                onChange={(e) => setClsName(e.target.value)}
                placeholder="ชื่อห้อง เช่น ป.4/2"
                required
                className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
              />
              <input
                type="text"
                value={clsTeacher}
                onChange={(e) => setClsTeacher(e.target.value)}
                placeholder="ครูประจำชั้น"
                className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <button type="submit" className="btn-soft px-4 py-2 bg-sky-600 text-white text-xs font-semibold cursor-pointer">
              เพิ่มห้องเรียน
            </button>
          </form>

          <form onSubmit={handleAddCourse} className="liquid-glass rounded-3xl p-5 space-y-3">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
              เพิ่มรายวิชาใหม่ (ป.1–ป.6)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={subjName}
                onChange={(e) => setSubjName(e.target.value)}
                className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
              >
                {PRIMARY_SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={subjGrade}
                onChange={(e) => setSubjGrade(e.target.value as GradeLevel)}
                className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
              >
                {GRADE_LEVELS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={subjCode}
                onChange={(e) => setSubjCode(e.target.value)}
                placeholder="รหัสวิชา (เช่น ว14101)"
                className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <button type="submit" className="btn-soft px-4 py-2 bg-teal-600 text-white text-xs font-semibold cursor-pointer">
              สร้างห้องเรียนรายวิชา
            </button>
          </form>
        </div>

        <div className="liquid-glass rounded-3xl p-5 space-y-3">
          <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
            รายวิชาทั้งหมด ({db.courses.length} วิชา) — เปิด/ปิดสิทธิ์การเข้าเรียนของนักเรียน
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {db.courses.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-2xl bg-white/75 dark:bg-slate-900/75 border border-slate-200/80 dark:border-slate-700/80 flex flex-col justify-between gap-3"
              >
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {c.code} · {c.gradeLevel} · {c.units.length} หน่วย
                  </p>
                  <h4 className="font-display font-semibold text-sm text-slate-900 dark:text-white mt-0.5">
                    {c.title}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">{c.description}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-800">
                  <span
                    className={`text-xs font-semibold ${
                      c.isOpenForStudents ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'
                    }`}
                  >
                    {c.isOpenForStudents ? 'เปิดให้นักเรียนเข้าเรียนแล้ว' : 'ปิดไว้ชั่วคราว'}
                  </span>
                  <button
                    onClick={() =>
                      onUpdateDb(
                        (prev) => ({
                          ...prev,
                          courses: prev.courses.map((item) =>
                            item.id === c.id
                              ? { ...item, isOpenForStudents: !item.isOpenForStudents }
                              : item
                          ),
                        }),
                        'อัปเดตสถานะการเปิดรายวิชาแล้ว'
                      )
                    }
                    className={`px-3 py-1 rounded-xl text-xs font-medium cursor-pointer ${
                      c.isOpenForStudents
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {c.isOpenForStudents ? 'ปิดบทเรียน' : 'เปิดบทเรียน'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Main Admin Overview Dashboard
  const kpis = [
    { label: 'นักเรียนทั้งหมด', value: students.length, unit: 'คน', icon: <GraduationCap className="w-5 h-5 text-sky-600" /> },
    { label: 'ครูผู้สอน', value: teachers.length, unit: 'คน', icon: <Users className="w-5 h-5 text-teal-600" /> },
    { label: 'ชั้นเรียน', value: db.classrooms.length, unit: 'ห้อง', icon: <Layers className="w-5 h-5 text-indigo-600" /> },
    { label: 'รายวิชา', value: db.courses.length, unit: 'วิชา', icon: <BookOpen className="w-5 h-5 text-blue-600" /> },
    { label: 'บทเรียนทั้งหมด', value: totalLessons, unit: 'บท', icon: <ClipboardList className="w-5 h-5 text-cyan-600" /> },
    { label: 'งานที่มอบหมาย', value: db.assignments.length, unit: 'งาน', icon: <FileSpreadsheet className="w-5 h-5 text-amber-600" /> },
    { label: 'แบบทดสอบ', value: totalQuizzes, unit: 'ชุด', icon: <CheckCircle2 className="w-5 h-5 text-emerald-600" /> },
    { label: 'อัตราเข้าเรียน', value: `${attendancePct}%`, unit: '', icon: <BarChart3 className="w-5 h-5 text-sky-600" /> },
    { label: 'ผลสัมฤทธิ์เฉลี่ย', value: `${avgQuizPct}%`, unit: '', icon: <Award className="w-5 h-5 text-violet-600" /> },
    { label: 'เกียรติบัตรที่ออกแล้ว', value: db.certificates.length, unit: 'ใบ', icon: <Award className="w-5 h-5 text-rose-600" /> },
  ];

  const gradeCounts = GRADE_LEVELS.map((g) => ({
    grade: g,
    count: students.filter((s) => s.gradeLevel === g).length,
    courses: db.courses.filter((c) => c.gradeLevel === g).length,
  }));

  return (
    <div className="space-y-6">
      {/* Header + Sub-Navigation */}
      <div className="liquid-glass rounded-3xl p-6 glass-sheen flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          {editingHeaderSchool ? (
            <form onSubmit={handleSaveSchoolSettings} className="flex flex-wrap items-center gap-2 mb-2">
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="ชื่อโรงเรียน"
                required
                className="px-3 py-1.5 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-sky-300 dark:border-sky-700 text-xs font-medium text-slate-900 dark:text-white min-w-[220px] flex-1 max-w-sm"
              />
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-600 dark:text-slate-300">ปีการศึกษา</span>
                <input
                  type="text"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  placeholder="2569"
                  required
                  className="w-20 px-2.5 py-1.5 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-sky-300 dark:border-sky-700 text-xs font-medium text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-600 dark:text-slate-300">ภาคเรียนที่</span>
                <input
                  type="text"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  list="semester-options-list"
                  placeholder="1"
                  required
                  className="w-16 px-2.5 py-1.5 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-sky-300 dark:border-sky-700 text-xs font-medium text-slate-900 dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
              >
                บันทึก
              </button>
              <button
                type="button"
                onClick={() => {
                  setSchoolName(db.school.schoolName);
                  setAcademicYear(db.school.academicYear);
                  setSemester(db.school.semester);
                  setEditingHeaderSchool(false);
                }}
                className="p-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                title="ยกเลิก"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </form>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-medium text-sky-700 dark:text-sky-300">
                {db.school.schoolName} · ปีการศึกษา {db.school.academicYear} ภาคเรียนที่ {db.school.semester}
              </p>
              <button
                type="button"
                onClick={() => setEditingHeaderSchool(true)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/70 text-sky-700 dark:text-sky-300 text-[11px] font-semibold cursor-pointer"
                title="แก้ไขชื่อโรงเรียน ปีการศึกษา และภาคเรียน"
              >
                <Pencil className="w-3 h-3" /> แก้ไข
              </button>
            </div>
          )}
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            ศูนย์ควบคุมผู้ดูแลระบบ KRUDING SMART CLASS
          </h1>
          <datalist id="semester-options-list">
            <option value="1" />
            <option value="2" />
            <option value="ฤดูร้อน" />
          </datalist>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-white/60 dark:bg-slate-800/60">
          <button
            onClick={() => setSubTab('overview')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
              subTab === 'overview' ? 'bg-sky-600 text-white' : 'text-slate-700 dark:text-slate-200'
            }`}
          >
            ภาพรวมและสถิติ
          </button>
          <button
            onClick={() => setSubTab('school')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
              subTab === 'school' ? 'bg-sky-600 text-white' : 'text-slate-700 dark:text-slate-200'
            }`}
          >
            ข้อมูลโรงเรียน / ปีการศึกษา
          </button>
          <button
            onClick={() => setSubTab('sync')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
              subTab === 'sync' ? 'bg-sky-600 text-white' : 'text-slate-700 dark:text-slate-200'
            }`}
          >
            ซิงค์ Google Sheet & สำรองข้อมูล
          </button>
        </div>
      </div>

      {subTab === 'overview' && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {kpis.map((k) => (
              <div key={k.label} className="liquid-glass glass-sheen rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-600 dark:text-slate-300">{k.label}</span>
                  {k.icon}
                </div>
                <div className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {k.value} <span className="text-xs font-normal text-slate-500">{k.unit}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Bar Chart by Grade Level */}
            <div className="liquid-glass rounded-3xl p-6 space-y-4">
              <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                สถิติผู้เรียนและรายวิชาตามระดับชั้น ป.1–ป.6
              </h3>
              <div className="space-y-3">
                {gradeCounts.map((g) => {
                  const pct = Math.min(100, Math.max(8, g.courses * 18));
                  return (
                    <div key={g.grade} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-800 dark:text-slate-100">{g.grade}</span>
                        <span className="text-slate-600 dark:text-slate-300 tabular-nums">
                          นักเรียน {g.count} คน · {g.courses} รายวิชา
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-sky-500 to-teal-500 transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Admin Actions */}
            <div className="liquid-glass rounded-3xl p-6 space-y-4">
              <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                ทางลัดจัดการระบบโรงเรียน
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => onNavigate('users')}
                  className="btn-soft p-4 bg-white/75 dark:bg-slate-800/75 text-left space-y-1 cursor-pointer"
                >
                  <Users className="w-5 h-5 text-sky-600" />
                  <p className="font-display font-semibold text-sm text-slate-900 dark:text-white">จัดการครูและนักเรียน</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">เพิ่ม/นำเข้าบัญชีผู้ใช้</p>
                </button>
                <button
                  onClick={() => onNavigate('curriculum')}
                  className="btn-soft p-4 bg-white/75 dark:bg-slate-800/75 text-left space-y-1 cursor-pointer"
                >
                  <BookOpen className="w-5 h-5 text-teal-600" />
                  <p className="font-display font-semibold text-sm text-slate-900 dark:text-white">จัดการบทเรียน</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">แก้ไขหลักสูตร ป.1–ป.6</p>
                </button>
                <button
                  onClick={() => onNavigate('certificates')}
                  className="btn-soft p-4 bg-white/75 dark:bg-slate-800/75 text-left space-y-1 cursor-pointer"
                >
                  <Award className="w-5 h-5 text-amber-600" />
                  <p className="font-display font-semibold text-sm text-slate-900 dark:text-white">ออกเกียรติบัตร A4</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">แนบพื้นหลังและพิมพ์ทันที</p>
                </button>
                <button
                  onClick={() => onNavigate('wallpaper')}
                  className="btn-soft p-4 bg-white/75 dark:bg-slate-800/75 text-left space-y-1 cursor-pointer"
                >
                  <Layers className="w-5 h-5 text-indigo-600" />
                  <p className="font-display font-semibold text-sm text-slate-900 dark:text-white">ตั้งค่า Wallpaper</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">กำหนดพื้นหลังระบบ (Admin)</p>
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {subTab === 'school' && (
        <form onSubmit={handleSaveSchoolSettings} className="liquid-glass rounded-3xl p-6 max-w-2xl space-y-4">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-sky-600" /> ตั้งค่าข้อมูลโรงเรียน ภาคเรียน และปีการศึกษา
          </h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">ชื่อโรงเรียน</label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">ปีการศึกษา</label>
                <input
                  type="text"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">ภาคเรียนที่</label>
                <input
                  type="text"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  list="semester-options-list"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              className="btn-soft px-5 py-2.5 bg-sky-600 text-white text-sm font-semibold cursor-pointer"
            >
              บันทึกการตั้งค่าโรงเรียน
            </button>
            {schoolSavedMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{schoolSavedMsg}</span>
              </div>
            )}
          </div>
        </form>
      )}

      {subTab === 'sync' && (
        <div className="space-y-4">
          <GoogleSheetsWorkspacePanel
            db={db}
            onApplyLoadedState={onApplyLoadedState}
          />
          <div className="liquid-glass rounded-3xl p-6 space-y-4">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Database className="w-5 h-5 text-sky-600" /> การเชื่อมต่อฐานข้อมูล Google Sheet และสำรองข้อมูล (Apps Script)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              ข้อมูลทั้งหมดจะบันทึกถาวรลง Google Sheet (SHEET_ID: 1s35hbYboujz34hGbB4TqRfHtWARGqTXGb77idiErZ-4) และไฟล์แนบลง Google Drive (FOLDER_ID: 1Y8gQn0Fpd_fVOm9Knsy_mwNK6wmU4ejQ) โดยไม่รีเซ็ตเมื่อโหลดหน้าใหม่
            </p>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={onSyncFromSheet}
              className="btn-soft px-4 py-2.5 bg-sky-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" /> ดึงข้อมูลล่าสุดจาก Google Sheet
            </button>
            <button
              onClick={() => onUpdateDb((prev) => ({ ...prev }), 'อัปโหลดข้อมูลทั้งหมดขึ้น Google Sheet สำเร็จ')}
              className="btn-soft px-4 py-2.5 bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-4 h-4" /> บันทึกข้อมูลทั้งหมดลง Google Sheet
            </button>
            <button
              onClick={handleExportBackup}
              className="btn-soft px-4 py-2.5 bg-white/85 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" /> สำรองข้อมูล (JSON Backup)
            </button>
            <label className="btn-soft px-4 py-2.5 bg-white/85 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-4 h-4" /> กู้คืนข้อมูลสำรอง
              <input type="file" accept=".json" onChange={handleRestoreBackup} className="hidden" />
            </label>
          </div>

          <div className="pt-3 border-t border-slate-200/70 dark:border-slate-700/70 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-display font-semibold text-xs text-slate-900 dark:text-white">
                  โค้ด Google Apps Script (Code.gs) สำหรับแก้ไขกรณีบันทึกแล้วไม่ค้างหลังรีเฟรช
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  หากแก้ไขหรือลบข้อมูลแล้วโหลดหน้าใหม่กลับมาเป็นค่าเดิม ให้คัดลอกโค้ดนี้ไปวางแทนใน Google Apps Script แล้วกด Deploy &gt; Manage deployments &gt; เวอร์ชันใหม่
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAppsScriptCode((v) => !v)}
                  className="px-3 py-1.5 rounded-xl bg-white/85 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
                >
                  {showAppsScriptCode ? 'ซ่อนโค้ด Code.gs' : 'แสดงโค้ด Code.gs'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(APPS_SCRIPT_CODE_TEMPLATE);
                    setCopiedScript(true);
                    window.setTimeout(() => setCopiedScript(false), 2500);
                  }}
                  className="btn-soft px-3.5 py-1.5 bg-sky-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> {copiedScript ? 'คัดลอกแล้ว!' : 'คัดลอกโค้ด Code.gs'}
                </button>
              </div>
            </div>

            {showAppsScriptCode && (
              <pre className="p-4 rounded-2xl bg-slate-900 text-slate-100 text-[11px] overflow-x-auto max-h-80 leading-relaxed">
                <code>{APPS_SCRIPT_CODE_TEMPLATE}</code>
              </pre>
            )}
          </div>
          </div>
        </div>
      )}
    </div>
  );
};
