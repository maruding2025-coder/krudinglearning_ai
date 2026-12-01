import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppDatabaseState,
  Course,
  Lesson,
  User,
  WallpaperConfig,
  WallpaperItem,
} from './types';
import { createInitialSeedState } from './data/seedData';
import {
  fetchDatabaseFromGoogleSheet,
  syncStateToGoogleSheet,
  SyncStatus,
} from './services/gsService';
import {
  BUILTIN_WALLPAPERS,
  deleteUploadedWallpaper,
  loadUploadedWallpapers,
  loadWallpaperConfig,
  saveUploadedWallpaper,
  saveWallpaperConfig,
} from './components/wallpaper/WallpaperStorage';
import { pickNextWallpaper } from './components/wallpaper/WallpaperScheduler';
import { DynamicWallpaperEngine } from './components/wallpaper/DynamicWallpaperEngine';
import { WallpaperSettings } from './components/wallpaper/WallpaperSettings';
import { LoginScreen } from './components/LoginScreen';
import { AppShell } from './components/AppShell';
import { AdminDashboard } from './components/dashboards/AdminDashboard';
import { TeacherDashboard } from './components/dashboards/TeacherDashboard';
import { StudentDashboard } from './components/dashboards/StudentDashboard';
import { CurriculumManager } from './components/learning/CurriculumManager';
import { ClassroomView } from './components/learning/ClassroomView';
import { LessonPlayer } from './components/learning/LessonPlayer';
import { AILessonStudio } from './components/ai/AILessonStudio';
import { WorksheetManager } from './components/assessment/WorksheetManager';
import { AssignmentGradingView } from './components/assessment/AssignmentGradingView';
import { AttendanceView } from './components/assessment/AttendanceView';
import { CertificateSystem } from './components/certificate/CertificateSystem';
import { CalendarView } from './components/extras/CalendarView';
import { MediaLibraryView } from './components/extras/MediaLibraryView';
import { GamificationView } from './components/extras/GamificationView';
import { ReportsView } from './components/extras/ReportsView';
import { GoogleSheetsWorkspacePanel } from './components/integrations/GoogleSheetsWorkspacePanel';
import { isCourseVisibleToUser, isNotificationVisibleToUser } from './utils/studentScope';
import { AlertTriangle, Database, Loader2, RefreshCw } from 'lucide-react';

const SESSION_USER_KEY = 'kruding_session_user_id_v1';
const DARK_MODE_KEY = 'kruding_dark_mode_v1';

export default function App() {
  // Always load strictly from Google Sheet — NEVER reset to default seed on reload
  const [db, setDb] = useState<AppDatabaseState | null>(null);
  const dbRef = useRef<AppDatabaseState | null>(null);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());

  const [dbLoadState, setDbLoadState] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading');
  const [dbError, setDbError] = useState<string>('');
  const [showDirectGoogleAuth, setShowDirectGoogleAuth] = useState<boolean>(false);

  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    state: 'idle',
    message: '',
  });

  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    return localStorage.getItem(SESSION_USER_KEY) || sessionStorage.getItem(SESSION_USER_KEY);
  });

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [activeCourseId, setActiveCourseId] = useState<string | null>(null);
  const [activeLessonRef, setActiveLessonRef] = useState<{ unitId: string; lessonId: string } | null>(
    null
  );

  // Dark / Light mode
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    return localStorage.getItem(DARK_MODE_KEY) === 'true';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    localStorage.setItem(DARK_MODE_KEY, String(isDarkMode));
  }, [isDarkMode]);

  // Dynamic Wallpaper Engine State
  const [wallpaperConfig, setWallpaperConfig] = useState<WallpaperConfig>(() =>
    loadWallpaperConfig()
  );
  const [uploadedWallpapers, setUploadedWallpapers] = useState<WallpaperItem[]>([]);

  useEffect(() => {
    loadUploadedWallpapers().then(setUploadedWallpapers);
  }, []);

  const allWallpapers = useMemo(
    () => [...uploadedWallpapers, ...BUILTIN_WALLPAPERS],
    [uploadedWallpapers]
  );

  const updateWallpaperConfig = useCallback((next: Partial<WallpaperConfig>) => {
    setWallpaperConfig((prev) => {
      const updated = { ...prev, ...next };
      saveWallpaperConfig(updated);
      return updated;
    });
  }, []);

  // Load persisted Google Sheet state strictly (never overwriting Google Sheet with seed defaults)
  const syncFromSheet = useCallback(async () => {
    if (!dbRef.current) {
      setDbLoadState('loading');
    }
    setDbError('');
    setSyncStatus({ state: 'loading', message: 'กำลังโหลดข้อมูลจาก Google Sheet...' });
    const res = await fetchDatabaseFromGoogleSheet();

    if (res.source === 'google_sheet' && res.data) {
      dbRef.current = res.data;
      setDb(res.data);
      setDbLoadState('ready');
      setSyncStatus({ state: 'success', message: res.message });
    } else if (res.source === 'empty') {
      if (!dbRef.current) {
        setDbLoadState('empty');
      }
      setSyncStatus({ state: 'idle', message: '' });
    } else {
      if (!dbRef.current) {
        setDbLoadState('error');
        setDbError(res.message);
      }
      setSyncStatus({ state: 'error', message: res.message });
    }

    window.setTimeout(() => {
      setSyncStatus((s) => (s.state === 'success' ? { state: 'idle', message: '' } : s));
    }, 3000);
  }, []);

  useEffect(() => {
    syncFromSheet();
  }, [syncFromSheet]);

  // Explicit first-time bootstrap ONLY if user clicks when Google Sheet is genuinely empty
  const handleInitializeEmptySheet = async () => {
    setDbLoadState('loading');
    const initial = createInitialSeedState();
    const res = await syncStateToGoogleSheet(initial);
    if (res.ok) {
      dbRef.current = initial;
      setDb(initial);
      setDbLoadState('ready');
      setSyncStatus({ state: 'success', message: 'สร้างข้อมูลเริ่มต้นบน Google Sheet เรียบร้อยแล้ว' });
    } else {
      setDbLoadState('error');
      setDbError(res.message);
    }
  };

  const handleApplyLoadedState = useCallback(
    (nextState: AppDatabaseState, sourceLabel: string) => {
      dbRef.current = nextState;
      setDb(nextState);
      setDbLoadState('ready');
      setShowDirectGoogleAuth(false);
      setSyncStatus({
        state: 'success',
        message: `โหลดข้อมูลจาก ${sourceLabel} เรียบร้อยแล้ว`,
      });
      window.setTimeout(() => {
        setSyncStatus((s) => (s.state === 'success' ? { state: 'idle', message: '' } : s));
      }, 3000);
    },
    []
  );

  // Sequential Google Sheet updater: guarantees ordered saves & zero race conditions
  const updateDb = useCallback(
    (updater: (prev: AppDatabaseState) => AppDatabaseState, syncMsg?: string): Promise<void> => {
      const prev = dbRef.current;
      if (!prev) return Promise.resolve();
      const next = updater(prev);
      dbRef.current = next;
      setDb(next);

      setSyncStatus({
        state: 'saving',
        message: 'กำลังบันทึกข้อมูลลง Google Sheet...',
      });

      const task = saveQueueRef.current
        .catch(() => {})
        .then(async () => {
          const r = await syncStateToGoogleSheet(next);
          setSyncStatus({
            state: r.ok ? 'success' : 'error',
            message: r.ok ? syncMsg || r.message : r.message,
          });
          window.setTimeout(() => {
            setSyncStatus((s) => (s.state === 'success' ? { state: 'idle', message: '' } : s));
          }, 3000);
        });

      saveQueueRef.current = task;
      return task;
    },
    []
  );

  const currentUser: User | null = useMemo(() => {
    if (!currentUserId || !db) return null;
    return db.users.find((u) => u.id === currentUserId) || null;
  }, [currentUserId, db]);

  const handleLogin = (user: User, remember: boolean) => {
    setCurrentUserId(user.id);
    if (remember) {
      localStorage.setItem(SESSION_USER_KEY, user.id);
      sessionStorage.removeItem(SESSION_USER_KEY);
    } else {
      sessionStorage.setItem(SESSION_USER_KEY, user.id);
      localStorage.removeItem(SESSION_USER_KEY);
    }
    setActiveTab('dashboard');
    setActiveCourseId(null);
    setActiveLessonRef(null);
  };

  const handleLogout = () => {
    setCurrentUserId(null);
    localStorage.removeItem(SESSION_USER_KEY);
    sessionStorage.removeItem(SESSION_USER_KEY);
    setActiveCourseId(null);
    setActiveLessonRef(null);
  };

  const handleRegisterUser = async (newUser: User) => {
    await updateDb(
      (prev) => ({ ...prev, users: [...prev.users, newUser] }),
      'สมัครสมาชิกและบันทึก Google Sheet สำเร็จ'
    );
  };

  // Wallpaper handlers (Admin-only)
  const handleSelectWallpaper = (wp: WallpaperItem) => {
    if (currentUser?.role !== 'ADMIN') return;
    updateWallpaperConfig({
      currentWallpaperId: wp.id,
      history: [wp.id, ...wallpaperConfig.history.filter((id) => id !== wp.id)].slice(0, 15),
    });
  };

  const handleWallpaperNav = (dir: 'prev' | 'next' | 'random') => {
    if (currentUser?.role !== 'ADMIN') return;
    const picked = pickNextWallpaper(allWallpapers, wallpaperConfig, dir);
    if (picked) handleSelectWallpaper(picked);
  };

  const handleToggleFavoriteWallpaper = (id: string) => {
    if (currentUser?.role !== 'ADMIN') return;
    const exists = wallpaperConfig.favorites.includes(id);
    updateWallpaperConfig({
      favorites: exists
        ? wallpaperConfig.favorites.filter((x) => x !== id)
        : [...wallpaperConfig.favorites, id],
    });
  };

  const handleUploadWallpaper = async (item: WallpaperItem) => {
    if (currentUser?.role !== 'ADMIN') return;
    await saveUploadedWallpaper(item);
    setUploadedWallpapers((prev) => [item, ...prev]);
    if (wallpaperConfig.applyUploadedAutomatically) {
      handleSelectWallpaper(item);
    }
  };

  const handleDeleteUploadedWallpaper = async (id: string) => {
    if (currentUser?.role !== 'ADMIN') return;
    await deleteUploadedWallpaper(id);
    setUploadedWallpapers((prev) => prev.filter((x) => x.id !== id));
    if (wallpaperConfig.currentWallpaperId === id) {
      updateWallpaperConfig({ currentWallpaperId: BUILTIN_WALLPAPERS[0].id });
    }
  };

  const activeCourse: Course | null = useMemo(() => {
    if (!activeCourseId || !db) return null;
    const found = db.courses.find((c) => c.id === activeCourseId) || null;
    if (!found) return null;
    if (currentUser && !isCourseVisibleToUser(found, currentUser)) return null;
    return found;
  }, [activeCourseId, db, currentUser]);

  const activeLesson: Lesson | null = useMemo(() => {
    if (!activeCourse || !activeLessonRef) return null;
    const unit = activeCourse.units.find((u) => u.id === activeLessonRef.unitId);
    return unit?.lessons.find((l) => l.id === activeLessonRef.lessonId) || null;
  }, [activeCourse, activeLessonRef]);

  const handleSelectTab = (tabId: string) => {
    setActiveTab(tabId);
    setActiveCourseId(null);
    setActiveLessonRef(null);
  };

  const renderWorkspaceContent = () => {
    if (!currentUser || !db) return null;

    // Active Lesson Player
    if (activeCourse && activeLessonRef && activeLesson) {
      return (
        <LessonPlayer
          db={db}
          course={activeCourse}
          unitId={activeLessonRef.unitId}
          lesson={activeLesson}
          currentUser={currentUser}
          onBackToClassroom={() => setActiveLessonRef(null)}
          onNavigateLesson={(unitId, lesson) =>
            setActiveLessonRef({ unitId, lessonId: lesson.id })
          }
          onUpdateDb={updateDb}
        />
      );
    }

    // Active Classroom View
    if (activeCourse) {
      return (
        <ClassroomView
          db={db}
          course={activeCourse}
          currentUser={currentUser}
          onBack={() => setActiveCourseId(null)}
          onSelectLesson={(unitId, lesson) =>
            setActiveLessonRef({ unitId, lessonId: lesson.id })
          }
          onUpdateDb={updateDb}
        />
      );
    }

    // Strict RBAC routing
    if (currentUser.role === 'STUDENT') {
      switch (activeTab) {
        case 'courses':
        case 'dashboard':
          return (
            <StudentDashboard
              db={db}
              currentUser={currentUser}
              onOpenCourse={(course) => setActiveCourseId(course.id)}
              onNavigate={handleSelectTab}
            />
          );
        case 'attendance':
          return <AttendanceView db={db} currentUser={currentUser} onUpdateDb={updateDb} />;
        case 'worksheets':
          return <WorksheetManager db={db} currentUser={currentUser} onUpdateDb={updateDb} />;
        case 'assignments':
          return <AssignmentGradingView db={db} currentUser={currentUser} onUpdateDb={updateDb} />;
        case 'gamification':
          return <GamificationView db={db} currentUser={currentUser} onUpdateDb={updateDb} />;
        case 'certificates':
          return <CertificateSystem db={db} currentUser={currentUser} onUpdateDb={updateDb} />;
        case 'calendar':
          return <CalendarView db={db} currentUser={currentUser} onUpdateDb={updateDb} />;
        case 'media':
          return <MediaLibraryView db={db} currentUser={currentUser} onUpdateDb={updateDb} />;
        default:
          return (
            <StudentDashboard
              db={db}
              currentUser={currentUser}
              onOpenCourse={(course) => setActiveCourseId(course.id)}
              onNavigate={handleSelectTab}
            />
          );
      }
    }

    // ADMIN & TEACHER views
    switch (activeTab) {
      case 'dashboard':
        return currentUser.role === 'ADMIN' ? (
          <AdminDashboard
            db={db}
            mode="dashboard"
            onUpdateDb={updateDb}
            onSyncFromSheet={syncFromSheet}
            onApplyLoadedState={handleApplyLoadedState}
            onNavigate={handleSelectTab}
          />
        ) : (
          <TeacherDashboard
            db={db}
            currentUser={currentUser}
            mode="dashboard"
            onUpdateDb={updateDb}
            onNavigate={handleSelectTab}
          />
        );
      case 'users':
        return currentUser.role === 'ADMIN' ? (
          <AdminDashboard
            db={db}
            mode="users"
            onUpdateDb={updateDb}
            onSyncFromSheet={syncFromSheet}
            onApplyLoadedState={handleApplyLoadedState}
            onNavigate={handleSelectTab}
          />
        ) : null;
      case 'classrooms':
        return currentUser.role === 'ADMIN' ? (
          <AdminDashboard
            db={db}
            mode="classrooms"
            onUpdateDb={updateDb}
            onSyncFromSheet={syncFromSheet}
            onApplyLoadedState={handleApplyLoadedState}
            onNavigate={handleSelectTab}
          />
        ) : (
          <TeacherDashboard
            db={db}
            currentUser={currentUser}
            mode="classrooms"
            onUpdateDb={updateDb}
            onNavigate={handleSelectTab}
          />
        );
      case 'curriculum':
        return (
          <CurriculumManager
            db={db}
            onUpdateDb={updateDb}
            onPreviewCourse={(c) => setActiveCourseId(c.id)}
          />
        );
      case 'ai-studio':
        return <AILessonStudio db={db} onUpdateDb={updateDb} />;
      case 'worksheets':
        return <WorksheetManager db={db} currentUser={currentUser} onUpdateDb={updateDb} />;
      case 'assignments':
        return <AssignmentGradingView db={db} currentUser={currentUser} onUpdateDb={updateDb} />;
      case 'attendance':
        return <AttendanceView db={db} currentUser={currentUser} onUpdateDb={updateDb} />;
      case 'certificates':
        return <CertificateSystem db={db} currentUser={currentUser} onUpdateDb={updateDb} />;
      case 'reports':
        return <ReportsView db={db} onOpenGoogleSheets={() => handleSelectTab('google-sheets')} />;
      case 'calendar':
        return <CalendarView db={db} currentUser={currentUser} onUpdateDb={updateDb} />;
      case 'media':
        return <MediaLibraryView db={db} currentUser={currentUser} onUpdateDb={updateDb} />;
      case 'google-sheets':
        return (
          <GoogleSheetsWorkspacePanel
            db={db}
            onApplyLoadedState={handleApplyLoadedState}
          />
        );
      case 'wallpaper':
        return (
          <WallpaperSettings
            role={currentUser.role}
            wallpapers={allWallpapers}
            config={wallpaperConfig}
            onUpdateConfig={updateWallpaperConfig}
            onSelectWallpaper={handleSelectWallpaper}
            onToggleFavorite={handleToggleFavoriteWallpaper}
            onUploadWallpaper={handleUploadWallpaper}
            onDeleteUploaded={handleDeleteUploadedWallpaper}
            onPrev={() => handleWallpaperNav('prev')}
            onNext={() => handleWallpaperNav('next')}
            onRandom={() => handleWallpaperNav('random')}
          />
        );
      default:
        return null;
    }
  };

  return (
    <>
      {/* Global Real-Time Dynamic Wallpaper Engine */}
      <DynamicWallpaperEngine
        wallpapers={allWallpapers}
        config={wallpaperConfig}
        onUpdateConfig={updateWallpaperConfig}
        isDarkMode={isDarkMode}
      />

      {!db ? (
        <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 gap-4">
          <div className="liquid-glass glass-sheen rounded-3xl p-8 max-w-md w-full text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-sky-600 text-white flex items-center justify-center shadow-lg">
              {dbLoadState === 'loading' ? (
                <Loader2 className="w-7 h-7 animate-spin" />
              ) : (
                <Database className="w-7 h-7" />
              )}
            </div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {dbLoadState === 'loading'
                ? 'กำลังโหลดฐานข้อมูลจาก Google Sheet'
                : dbLoadState === 'empty'
                ? 'ยังไม่พบข้อมูลใน Google Sheet'
                : 'ไม่สามารถเชื่อมต่อ Google Sheet ได้'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {dbLoadState === 'loading'
                ? 'ระบบกำลังดึงข้อมูลล่าสุดจาก Google Sheet โดยตรง กรุณารอสักครู่...'
                : dbLoadState === 'empty'
                ? 'ระบบจะแสดงข้อมูลจาก Google Sheet เท่านั้น ไม่รีเซ็ตเป็นค่าเริ่มต้นอัตโนมัติ'
                : dbError || 'กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตหรือ Google Apps Script แล้วลองใหม่อีกครั้ง'}
            </p>
            {dbLoadState !== 'loading' && (
              <div className="flex flex-col gap-2 pt-2">
                <button
                  onClick={syncFromSheet}
                  className="btn-soft w-full py-2.5 px-4 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" /> โหลดข้อมูลจาก Google Sheet ใหม่
                </button>
                <button
                  type="button"
                  onClick={() => setShowDirectGoogleAuth((v) => !v)}
                  className="btn-soft w-full py-2 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  {showDirectGoogleAuth ? 'ซ่อนการเชื่อมต่อด้วยบัญชี Google' : 'เข้าสู่ระบบด้วย Google เพื่อเชื่อมต่อ Google Sheets โดยตรง'}
                </button>
                {dbLoadState === 'empty' && (
                  <button
                    onClick={handleInitializeEmptySheet}
                    className="btn-soft w-full py-2 px-4 bg-white/80 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold cursor-pointer"
                  >
                    สร้างข้อมูลเริ่มต้นลง Google Sheet (เฉพาะครั้งแรก)
                  </button>
                )}
              </div>
            )}
          </div>
          {showDirectGoogleAuth && (
            <div className="max-w-4xl w-full">
              <GoogleSheetsWorkspacePanel
                db={null}
                onApplyLoadedState={handleApplyLoadedState}
              />
            </div>
          )}
        </div>
      ) : !currentUser ? (
        <LoginScreen
          users={db.users}
          isDarkMode={isDarkMode}
          onToggleDarkMode={() => setIsDarkMode((v) => !v)}
          onLogin={handleLogin}
          onRegisterUser={handleRegisterUser}
        />
      ) : (
        <AppShell
          currentUser={currentUser}
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          onLogout={handleLogout}
          isDarkMode={isDarkMode}
          onToggleDarkMode={() => setIsDarkMode((v) => !v)}
          notifications={db.notifications.filter((n) => isNotificationVisibleToUser(n, currentUser))}
          onMarkNotificationsRead={() =>
            updateDb((prev) => ({
              ...prev,
              notifications: prev.notifications.map((n) =>
                isNotificationVisibleToUser(n, currentUser) ? { ...n, read: true } : n
              ),
            }))
          }
          wallpapers={allWallpapers}
          wallpaperConfig={wallpaperConfig}
          onWallpaperPrev={() => handleWallpaperNav('prev')}
          onWallpaperNext={() => handleWallpaperNav('next')}
          onWallpaperRandom={() => handleWallpaperNav('random')}
          onWallpaperToggleAuto={() =>
            updateWallpaperConfig({ autoChangeEnabled: !wallpaperConfig.autoChangeEnabled })
          }
          syncStatus={syncStatus}
        >
          {syncStatus.state === 'error' && (
            <div className="mb-4 p-4 rounded-2xl bg-rose-50/95 dark:bg-rose-950/90 border border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
              <div className="flex items-start gap-2.5 text-xs">
                <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">แจ้งเตือนการซิงค์ Google Sheet</p>
                  <p className="mt-0.5 text-rose-700 dark:text-rose-200">{syncStatus.message}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={syncFromSheet}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                >
                  ซิงค์จากชีตอีกครั้ง
                </button>
                <button
                  onClick={() => setSyncStatus({ state: 'idle', message: '' })}
                  className="px-2.5 py-1.5 rounded-xl bg-white/80 dark:bg-slate-800 text-xs font-medium cursor-pointer"
                >
                  ปิด
                </button>
              </div>
            </div>
          )}
          {renderWorkspaceContent()}
        </AppShell>
      )}
    </>
  );
}
