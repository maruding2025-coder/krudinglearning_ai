import React, { useCallback, useEffect, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { AppDatabaseState } from '../../types';
import { FOLDER_ID, SHEET_ID } from '../../services/gsService';
import {
  getGoogleAccessToken,
  googleLogout,
  googleSignIn,
  initGoogleAuth,
} from '../../services/googleAuth';
import {
  DriveSpreadsheetItem,
  SpreadsheetMetadata,
  getSpreadsheetMetadata,
  listDriveSpreadsheets,
  readAppStateViaSheetsApi,
  readSheetValues,
  syncFullStateViaSheetsApi,
  writeValuesToSheetTab,
} from '../../services/googleSheetsWorkspace';
import { GoogleSignInButton } from './GoogleSignInButton';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FolderSearch,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Table2,
  Upload,
  X,
} from 'lucide-react';

interface PendingMutationAction {
  kind: 'syncFull' | 'exportTable' | 'applyLoaded';
  title: string;
  description: string;
  details: string[];
  confirmLabel: string;
  tabName?: string;
  rows?: (string | number | boolean)[][];
  loadedState?: AppDatabaseState;
}

interface GoogleSheetsWorkspacePanelProps {
  db: AppDatabaseState | null;
  onApplyLoadedState?: (nextState: AppDatabaseState, sourceLabel: string) => void;
  title?: string;
  subtitle?: string;
}

function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : trimmed;
}

export const GoogleSheetsWorkspacePanel: React.FC<GoogleSheetsWorkspacePanelProps> = ({
  db,
  onApplyLoadedState,
  title = 'เชื่อมต่อ Google Sheets โดยตรง (Google Workspace API)',
  subtitle = 'เข้าสู่ระบบด้วยบัญชี Google เพื่ออ่าน ตรวจสอบแท็บข้อมูล และบันทึกหรือส่งออกข้อมูลลง Google Sheet ได้โดยตรง',
}) => {
  const [needsAuth, setNeedsAuth] = useState(true);
  const [googleUser, setGoogleUser] = useState<FirebaseUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [spreadsheets, setSpreadsheets] = useState<DriveSpreadsheetItem[]>([]);
  const [selectedSheetId, setSelectedSheetId] = useState<string>(SHEET_ID);
  const [customSheetInput, setCustomSheetInput] = useState<string>(SHEET_ID);

  const [metadata, setMetadata] = useState<SpreadsheetMetadata | null>(null);
  const [activeTabTitle, setActiveTabTitle] = useState<string>('');
  const [tabRows, setTabRows] = useState<string[][]>([]);

  const [loadingList, setLoadingList] = useState(false);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [mutating, setMutating] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [pendingAction, setPendingAction] = useState<PendingMutationAction | null>(null);

  const loadSheetTabRows = useCallback(
    async (token: string, spreadsheetId: string, tabTitle: string) => {
      if (!tabTitle) return;
      setLoadingSheet(true);
      setStatusMsg(null);
      try {
        const rows = await readSheetValues(token, spreadsheetId, tabTitle, 'A1:Z100');
        setActiveTabTitle(tabTitle);
        setTabRows(rows);
      } catch (err: any) {
        setStatusMsg({ type: 'error', text: err?.message || 'ไม่สามารถอ่านข้อมูลในแท็บนี้ได้' });
      } finally {
        setLoadingSheet(false);
      }
    },
    []
  );

  const loadSpreadsheetInfo = useCallback(
    async (token: string, spreadsheetId: string, preferredTab?: string) => {
      if (!spreadsheetId) return;
      setLoadingSheet(true);
      setStatusMsg(null);
      try {
        const meta = await getSpreadsheetMetadata(token, spreadsheetId);
        setMetadata(meta);
        const firstTab =
          (preferredTab && meta.sheets.find((s) => s.title === preferredTab)?.title) ||
          meta.sheets[0]?.title ||
          '';
        if (firstTab) {
          const rows = await readSheetValues(token, spreadsheetId, firstTab, 'A1:Z100');
          setActiveTabTitle(firstTab);
          setTabRows(rows);
        } else {
          setActiveTabTitle('');
          setTabRows([]);
        }
      } catch (err: any) {
        setMetadata(null);
        setTabRows([]);
        setStatusMsg({ type: 'error', text: err?.message || 'ไม่สามารถโหลดข้อมูล Google Sheet ได้' });
      } finally {
        setLoadingSheet(false);
      }
    },
    []
  );

  const loadWorkspaceDriveAndSheet = useCallback(
    async (token: string, sheetIdToOpen: string) => {
      setLoadingList(true);
      try {
        const files = await listDriveSpreadsheets(token);
        setSpreadsheets(files);
      } catch (err: any) {
        console.warn('List spreadsheets warning:', err);
      } finally {
        setLoadingList(false);
      }
      await loadSpreadsheetInfo(token, sheetIdToOpen);
    },
    [loadSpreadsheetInfo]
  );

  useEffect(() => {
    const unsub = initGoogleAuth(
      (user, token) => {
        setGoogleUser(user);
        setAccessToken(token);
        setNeedsAuth(false);
        loadWorkspaceDriveAndSheet(token, selectedSheetId);
      },
      () => {
        setGoogleUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsub();
  }, [loadWorkspaceDriveAndSheet, selectedSheetId]);

  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    setStatusMsg(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setGoogleUser(res.user);
        setAccessToken(res.accessToken);
        setNeedsAuth(false);
        await loadWorkspaceDriveAndSheet(res.accessToken, selectedSheetId);
      }
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: err?.message || 'การเข้าสู่ระบบ Google ไม่สำเร็จ กรุณาอนุญาตป๊อปอัปแล้วลองอีกครั้ง',
      });
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await googleLogout();
    setGoogleUser(null);
    setAccessToken(null);
    setNeedsAuth(true);
    setMetadata(null);
    setTabRows([]);
    setStatusMsg(null);
  };

  const ensureToken = async (): Promise<string | null> => {
    const t = accessToken || (await getGoogleAccessToken());
    if (!t) {
      setNeedsAuth(true);
      setStatusMsg({
        type: 'error',
        text: 'กรุณาคลิก Sign in with Google เพื่อเชื่อมต่อสิทธิ์ Google Sheets ก่อนดำเนินการ',
      });
      return null;
    }
    return t;
  };

  const handleSelectSheetId = async (nextId: string) => {
    const cleaned = extractSpreadsheetId(nextId);
    if (!cleaned) return;
    setSelectedSheetId(cleaned);
    setCustomSheetInput(cleaned);
    const t = await ensureToken();
    if (t) {
      await loadSpreadsheetInfo(t, cleaned);
    }
  };

  const handleReadAppStateFromSheet = async () => {
    const t = await ensureToken();
    if (!t) return;
    setLoadingSheet(true);
    setStatusMsg(null);
    try {
      const result = await readAppStateViaSheetsApi(t, selectedSheetId, FOLDER_ID);
      if (!result.data) {
        setStatusMsg({
          type: 'error',
          text: 'ไม่พบข้อมูลฐานข้อมูลของระบบ (แท็บ App_State) ใน Google Sheet นี้',
        });
        return;
      }
      if (!onApplyLoadedState) {
        setStatusMsg({
          type: 'success',
          text: `อ่านข้อมูลจาก ${result.sourceTab} สำเร็จ (นักเรียน/ผู้ใช้ ${result.data.users.length} คน, วิชา ${result.data.courses.length} รายวิชา)`,
        });
        return;
      }

      setPendingAction({
        kind: 'applyLoaded',
        title: 'ยืนยันการโหลดข้อมูลจาก Google Sheet เข้าสู่แอปพลิเคชัน',
        description: `ระบบอ่านข้อมูลล่าสุดจาก "${metadata?.title || selectedSheetId}" (${result.sourceTab}) เรียบร้อยแล้ว ต้องการนำข้อมูลนี้มาแสดงผลแทนข้อมูลในหน้าจอปัจจุบันหรือไม่?`,
        details: [
          `ไฟล์: ${metadata?.title || selectedSheetId}`,
          `โรงเรียน: ${result.data.school?.schoolName || '-'}`,
          `ผู้ใช้งาน: ${result.data.users?.length ?? 0} คน · รายวิชา: ${result.data.courses?.length ?? 0} วิชา`,
          `เกียรติบัตร: ${result.data.certificates?.length ?? 0} ใบ · เช็คชื่อ: ${result.data.attendance?.length ?? 0} รายการ`,
        ],
        confirmLabel: 'ยืนยันนำเข้าข้อมูลมาแสดงผล',
        loadedState: result.data,
      });
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: err?.message || 'เกิดข้อผิดพลาดในการอ่านข้อมูลจาก Google Sheet',
      });
    } finally {
      setLoadingSheet(false);
    }
  };

  const requestSyncFullState = () => {
    if (!db) return;
    setPendingAction({
      kind: 'syncFull',
      title: 'ยืนยันการบันทึกข้อมูลทั้งหมดลง Google Sheet',
      description:
        'การดำเนินการนี้จะเขียนทับข้อมูลในแท็บ App_State, Users และ Certificates ของ Google Sheet เป้าหมายด้วยข้อมูลล่าสุดจากแอปพลิเคชัน',
      details: [
        `ไฟล์เป้าหมาย: ${metadata?.title || 'Google Sheet'} (${selectedSheetId})`,
        `แท็บที่จะอัปเดต: App_State, Users, Certificates`,
        `จำนวนข้อมูล: ผู้ใช้ ${db.users.length} คน · รายวิชา ${db.courses.length} วิชา · เกียรติบัตร ${db.certificates.length} ใบ · เช็คชื่อ ${db.attendance.length} รายการ`,
      ],
      confirmLabel: 'ยืนยันบันทึกข้อมูลลง Google Sheet',
    });
  };

  const requestExportReportTab = (reportKind: 'users' | 'certificates' | 'attendance' | 'scores') => {
    if (!db) return;
    let tabName = 'Users_Export';
    let rows: (string | number | boolean)[][] = [];
    let label = '';

    if (reportKind === 'users') {
      tabName = 'Users_Export';
      label = 'รายชื่อครูและนักเรียนทั้งหมด';
      rows = [
        ['รหัส', 'ชื่อผู้ใช้', 'บทบาท', 'ชื่อ-นามสกุล', 'ระดับชั้น', 'ห้องเรียน', 'XP', 'สถานะ'],
        ...db.users.map((u) => [
          u.studentCode || u.id,
          u.username,
          u.role,
          u.fullName,
          u.gradeLevel || '-',
          u.classroom || '-',
          u.xp,
          u.status,
        ]),
      ];
    } else if (reportKind === 'certificates') {
      tabName = 'Certificates_Export';
      label = 'ทะเบียนเกียรติบัตรทั้งหมด';
      rows = [
        ['เลขที่เกียรติบัตร', 'รหัสตรวจสอบ', 'ชื่อผู้รับ', 'ชั้นเรียน', 'หลักสูตร/บทเรียน', 'ระดับผลประเมิน', 'วันที่ออก'],
        ...db.certificates.map((c) => [
          c.certNo,
          c.verifyCode,
          c.studentName,
          c.gradeLevel,
          c.courseName,
          c.achievementLevel,
          c.issuedDateThai,
        ]),
      ];
    } else if (reportKind === 'attendance') {
      tabName = 'Attendance_Export';
      label = 'ประวัติการเช็คชื่อเข้าเรียน';
      rows = [
        ['วันที่', 'เวลา', 'รหัสนักเรียน/ID', 'ชื่อ-นามสกุล', 'ห้องเรียน', 'รายวิชา', 'สถานะ'],
        ...db.attendance.map((a) => {
          const course = db.courses.find((c) => c.id === a.courseId);
          return [
            a.date,
            a.time,
            a.studentId,
            a.studentName,
            a.classroom,
            course?.title || a.courseId,
            a.status,
          ];
        }),
      ];
    } else {
      tabName = 'Learning_Report';
      label = 'สรุปผลการเรียนนักเรียน';
      const students = db.users.filter((u) => u.role === 'STUDENT');
      rows = [
        ['รหัสนักเรียน', 'ชื่อ-นามสกุล', 'ห้องเรียน', 'บทเรียนที่จบ', 'คะแนนทดสอบเฉลี่ย', 'คะแนนใบงานรวม', 'จำนวนเช็คชื่อ', 'XP'],
        ...students.map((st) => {
          const attempts = db.quizAttempts.filter((a) => a.studentId === st.id);
          const subs = db.submissions.filter((s) => s.studentId === st.id);
          const att = db.attendance.filter((a) => a.studentId === st.id);
          const completed = db.progress.filter((p) => p.studentId === st.id && p.completed).length;
          const avgQuiz =
            attempts.length > 0
              ? Math.round(
                  (attempts.reduce((s, a) => s + a.score / Math.max(1, a.total), 0) /
                    attempts.length) *
                    100
                )
              : 0;
          const subScore = subs.reduce((s, x) => s + (x.teacherScore ?? 0), 0);
          return [
            st.studentCode || '-',
            st.fullName,
            st.classroom || st.gradeLevel || '-',
            completed,
            `${avgQuiz}%`,
            subScore,
            att.length,
            st.xp,
          ];
        }),
      ];
    }

    setPendingAction({
      kind: 'exportTable',
      title: `ยืนยันการส่งออกข้อมูล "${label}" ลง Google Sheet`,
      description: `ระบบจะสร้างหรือเขียนทับแท็บ "${tabName}" ใน Google Sheet ที่เลือกด้วยข้อมูลล่าสุด`,
      details: [
        `ไฟล์เป้าหมาย: ${metadata?.title || 'Google Sheet'} (${selectedSheetId})`,
        `ชื่อแท็บที่จะสร้าง/เขียนทับ: ${tabName}`,
        `จำนวนแถวข้อมูล: ${Math.max(0, rows.length - 1)} รายการ (รวมหัวตาราง)`,
      ],
      confirmLabel: `ยืนยันส่งออกลงแท็บ ${tabName}`,
      tabName,
      rows,
    });
  };

  const handleConfirmPendingAction = async () => {
    if (!pendingAction) return;
    const action = pendingAction;

    if (action.kind === 'applyLoaded' && action.loadedState && onApplyLoadedState) {
      setPendingAction(null);
      onApplyLoadedState(action.loadedState, metadata?.title || selectedSheetId);
      setStatusMsg({
        type: 'success',
        text: `นำเข้าข้อมูลจาก "${metadata?.title || selectedSheetId}" สำเร็จแล้ว`,
      });
      return;
    }

    const t = await ensureToken();
    if (!t) {
      setPendingAction(null);
      return;
    }

    setMutating(true);
    setStatusMsg(null);
    try {
      if (action.kind === 'syncFull' && db) {
        const res = await syncFullStateViaSheetsApi(t, selectedSheetId, FOLDER_ID, db);
        setStatusMsg({
          type: 'success',
          text: `บันทึกข้อมูลทั้งหมดลง Google Sheet สำเร็จ (${new Date(res.updatedAt).toLocaleTimeString('th-TH')})`,
        });
        await loadSpreadsheetInfo(t, selectedSheetId, activeTabTitle || 'App_State');
      } else if (action.kind === 'exportTable' && action.tabName && action.rows) {
        await writeValuesToSheetTab(t, selectedSheetId, action.tabName, action.rows);
        setStatusMsg({
          type: 'success',
          text: `ส่งออกข้อมูลลงแท็บ "${action.tabName}" ใน Google Sheet สำเร็จ`,
        });
        await loadSpreadsheetInfo(t, selectedSheetId, action.tabName);
      }
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: err?.message || 'เกิดข้อผิดพลาดระหว่างอัปเดตข้อมูล Google Sheet',
      });
    } finally {
      setMutating(false);
      setPendingAction(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="liquid-glass rounded-3xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
              {title}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{subtitle}</p>
          </div>

          {needsAuth || !accessToken ? (
            <div className="shrink-0">
              <GoogleSignInButton
                onClick={handleGoogleLogin}
                disabled={isLoggingIn}
                label={isLoggingIn ? 'กำลังเชื่อมต่อ Google...' : 'Sign in with Google'}
              />
            </div>
          ) : (
            <div className="flex items-center gap-3 bg-emerald-50/90 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2 rounded-2xl">
              {googleUser?.photoURL ? (
                <img
                  src={googleUser.photoURL}
                  alt={googleUser.displayName || 'Google User'}
                  className="w-8 h-8 rounded-full object-cover"
                />
              ) : (
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
              )}
              <div className="text-xs leading-tight">
                <p className="font-semibold text-emerald-900 dark:text-emerald-100">
                  {googleUser?.displayName || 'เชื่อมต่อ Google แล้ว'}
                </p>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                  {googleUser?.email || ''}
                </p>
              </div>
              <button
                type="button"
                onClick={handleGoogleSignOut}
                className="ml-1 px-2.5 py-1 rounded-xl bg-white/85 dark:bg-slate-800 text-rose-600 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3 h-3" /> ออกจากบัญชี
              </button>
            </div>
          )}
        </div>

        {statusMsg && (
          <div
            className={`p-3 rounded-2xl text-xs font-medium flex items-center gap-2 ${
              statusMsg.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                : 'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800'
            }`}
          >
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        {!needsAuth && accessToken && (
          <div className="space-y-4 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
            {/* Spreadsheet Selector */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  เลือกไฟล์ Google Sheet จาก Google Drive
                </label>
                <div className="flex gap-2">
                  <select
                    value={selectedSheetId}
                    onChange={(e) => handleSelectSheetId(e.target.value)}
                    disabled={loadingList}
                    className="flex-1 px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                  >
                    <option value={SHEET_ID}>
                      ชีตหลักของโรงเรียน ({SHEET_ID.slice(0, 12)}...)
                    </option>
                    {spreadsheets
                      .filter((f) => f.id !== SHEET_ID)
                      .map((file) => (
                        <option key={file.id} value={file.id}>
                          {file.name}
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => loadWorkspaceDriveAndSheet(accessToken, selectedSheetId)}
                    className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    title="รีเฟรชรายการไฟล์"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingList || loadingSheet ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  หรือระบุ Spreadsheet ID / ลิงก์ Google Sheets
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customSheetInput}
                    onChange={(e) => setCustomSheetInput(e.target.value)}
                    placeholder="วาง Spreadsheet ID หรือ URL"
                    className="flex-1 px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => handleSelectSheetId(customSheetInput)}
                    className="btn-soft px-3.5 py-2 bg-sky-600 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <FolderSearch className="w-3.5 h-3.5" /> เปิดชีต
                  </button>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleReadAppStateFromSheet}
                disabled={loadingSheet || mutating}
                className="btn-soft px-3.5 py-2 bg-sky-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" /> โหลดข้อมูลระบบจาก Google Sheet นี้
              </button>

              {db && (
                <>
                  <button
                    type="button"
                    onClick={requestSyncFullState}
                    disabled={loadingSheet || mutating}
                    className="btn-soft px-3.5 py-2 bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Upload className="w-3.5 h-3.5" /> บันทึกฐานข้อมูลทั้งหมดลงชีต (Sheets API)
                  </button>
                  <button
                    type="button"
                    onClick={() => requestExportReportTab('users')}
                    disabled={loadingSheet || mutating}
                    className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    ส่งออกรายชื่อผู้ใช้
                  </button>
                  <button
                    type="button"
                    onClick={() => requestExportReportTab('certificates')}
                    disabled={loadingSheet || mutating}
                    className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    ส่งออกเกียรติบัตร
                  </button>
                  <button
                    type="button"
                    onClick={() => requestExportReportTab('attendance')}
                    disabled={loadingSheet || mutating}
                    className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    ส่งออกการเช็คชื่อ
                  </button>
                  <button
                    type="button"
                    onClick={() => requestExportReportTab('scores')}
                    disabled={loadingSheet || mutating}
                    className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    ส่งออกสรุปผลการเรียน
                  </button>
                </>
              )}
            </div>

            {/* Sheet Tabs & Live Table Preview */}
            {metadata && (
              <div className="rounded-2xl bg-white/75 dark:bg-slate-900/75 border border-slate-200/80 dark:border-slate-700/80 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Table2 className="w-4 h-4 text-emerald-600" />
                    <span className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                      {metadata.title}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      ({metadata.sheets.length} แท็บ)
                    </span>
                  </div>
                  {metadata.spreadsheetUrl && (
                    <a
                      href={metadata.spreadsheetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-sky-600 hover:underline flex items-center gap-1"
                    >
                      เปิดใน Google Sheets <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                {/* Dynamic Sheet Tab List */}
                <div className="flex flex-wrap gap-1.5">
                  {metadata.sheets.map((tab) => {
                    const isActive = tab.title === activeTabTitle;
                    return (
                      <button
                        key={tab.sheetId}
                        type="button"
                        onClick={() => loadSheetTabRows(accessToken, selectedSheetId, tab.title)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                          isActive
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {tab.title}
                      </button>
                    );
                  })}
                </div>

                {/* Rows Table */}
                {loadingSheet ? (
                  <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
                    <Loader2 className="w-4 h-4 animate-spin" /> กำลังโหลดข้อมูลจาก Google Sheet...
                  </div>
                ) : tabRows.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">
                    แท็บ "{activeTabTitle}" ยังไม่มีข้อมูลในตาราง
                  </p>
                ) : (
                  <div className="overflow-x-auto max-h-80 border border-slate-200/70 dark:border-slate-700/70 rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100/90 dark:bg-slate-800/90 sticky top-0">
                        <tr>
                          {(tabRows[0] || []).map((cell, ci) => (
                            <th
                              key={ci}
                              className="py-2 px-3 font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap"
                            >
                              {cell || `Col ${ci + 1}`}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
                        {tabRows.slice(1, 51).map((row, ri) => (
                          <tr key={ri} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                            {(tabRows[0] || []).map((_, ci) => {
                              const rawVal = row[ci] ?? '';
                              const displayVal =
                                rawVal.length > 90 ? `${rawVal.slice(0, 90)}...` : rawVal;
                              return (
                                <td
                                  key={ci}
                                  className="py-2 px-3 text-slate-700 dark:text-slate-300 max-w-[260px] truncate"
                                  title={rawVal}
                                >
                                  {displayVal}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {tabRows.length > 51 && (
                      <p className="p-2 text-[11px] text-center text-slate-500 bg-slate-50 dark:bg-slate-900">
                        แสดงตัวอย่าง 50 แถวแรกจากทั้งหมด {tabRows.length - 1} แถว
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Explicit Confirmation Modal for Workspace Mutations */}
      {pendingAction && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="liquid-glass rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950/70 text-amber-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h4 className="font-display font-bold text-base text-slate-900 dark:text-white">
                  {pendingAction.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                disabled={mutating}
                className="p-1.5 rounded-xl hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {pendingAction.description}
            </p>

            <div className="rounded-2xl bg-slate-100/80 dark:bg-slate-900/80 p-3.5 space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
              {pendingAction.details.map((line, idx) => (
                <p key={idx}>• {line}</p>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                disabled={mutating}
                className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleConfirmPendingAction}
                disabled={mutating}
                className="btn-soft px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {mutating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {pendingAction.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
