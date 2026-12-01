import React, { useState } from 'react';
import { NotificationItem, User, WallpaperConfig, WallpaperItem } from '../types';
import { WallpaperPicker } from './wallpaper/WallpaperPicker';
import { SyncStatus } from '../services/gsService';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Gamepad2,
  Home,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

interface AppShellProps {
  currentUser: User;
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  onLogout: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  notifications: NotificationItem[];
  onMarkNotificationsRead: () => void;
  wallpapers: WallpaperItem[];
  wallpaperConfig: WallpaperConfig;
  onWallpaperPrev: () => void;
  onWallpaperNext: () => void;
  onWallpaperRandom: () => void;
  onWallpaperToggleAuto: () => void;
  syncStatus: SyncStatus;
  children: React.ReactNode;
}

export function getNavItemsForRole(role: User['role']): NavItem[] {
  if (role === 'ADMIN') {
    return [
      { id: 'dashboard', label: 'ภาพรวมผู้ดูแลระบบ', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'users', label: 'จัดการครูและนักเรียน', icon: <Users className="w-4 h-4" /> },
      { id: 'classrooms', label: 'ห้องเรียนและรายวิชา', icon: <Layers className="w-4 h-4" /> },
      { id: 'curriculum', label: 'หลักสูตรและบทเรียน', icon: <BookOpen className="w-4 h-4" /> },
      { id: 'ai-studio', label: 'AI ช่วยสร้างบทเรียน', icon: <Sparkles className="w-4 h-4" /> },
      { id: 'worksheets', label: 'ระบบใบงานออนไลน์', icon: <FileText className="w-4 h-4" /> },
      { id: 'assignments', label: 'มอบหมายและตรวจงาน AI', icon: <ClipboardCheck className="w-4 h-4" /> },
      { id: 'attendance', label: 'เช็คชื่อเข้าเรียน', icon: <CheckCircle2 className="w-4 h-4" /> },
      { id: 'certificates', label: 'เกียรติบัตร A4 แนวนอน', icon: <Award className="w-4 h-4" /> },
      { id: 'reports', label: 'รายงานและประเมินผล', icon: <BarChart3 className="w-4 h-4" /> },
      { id: 'calendar', label: 'ปฏิทินการเรียน', icon: <Calendar className="w-4 h-4" /> },
      { id: 'media', label: 'คลังสื่อและบันทึกข่าว Drive', icon: <FolderOpen className="w-4 h-4" /> },
      { id: 'google-sheets', label: 'เชื่อมต่อ Google Sheets', icon: <FileSpreadsheet className="w-4 h-4" /> },
      { id: 'wallpaper', label: 'Wallpaper Engine', icon: <ImageIcon className="w-4 h-4" /> },
    ];
  }

  if (role === 'TEACHER') {
    return [
      { id: 'dashboard', label: 'Dashboard ครูผู้สอน', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'classrooms', label: 'จัดการห้องเรียน', icon: <Users className="w-4 h-4" /> },
      { id: 'curriculum', label: 'จัดการบทเรียนออนไลน์', icon: <BookOpen className="w-4 h-4" /> },
      { id: 'ai-studio', label: 'AI ช่วยสร้างบทเรียน', icon: <Sparkles className="w-4 h-4" /> },
      { id: 'worksheets', label: 'สร้างใบงานออนไลน์', icon: <FileText className="w-4 h-4" /> },
      { id: 'assignments', label: 'มอบหมายและตรวจงาน AI', icon: <ClipboardCheck className="w-4 h-4" /> },
      { id: 'attendance', label: 'ตรวจสอบการเข้าเรียน', icon: <CheckCircle2 className="w-4 h-4" /> },
      { id: 'certificates', label: 'ออกเกียรติบัตรออนไลน์', icon: <Award className="w-4 h-4" /> },
      { id: 'reports', label: 'รายงานและสรุปผล', icon: <BarChart3 className="w-4 h-4" /> },
      { id: 'calendar', label: 'ปฏิทินกิจกรรม', icon: <Calendar className="w-4 h-4" /> },
      { id: 'media', label: 'คลังสื่อและอัปโหลดข่าว', icon: <FolderOpen className="w-4 h-4" /> },
      { id: 'google-sheets', label: 'เชื่อมต่อ Google Sheets', icon: <FileSpreadsheet className="w-4 h-4" /> },
    ];
  }

  // STUDENT strict RBAC portal
  return [
    { id: 'dashboard', label: 'หน้าแรกนักเรียน', icon: <Home className="w-4 h-4" /> },
    { id: 'courses', label: 'ห้องเรียนของฉัน', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'attendance', label: 'เช็คชื่อเข้าเรียน', icon: <CheckCircle2 className="w-4 h-4" /> },
    { id: 'worksheets', label: 'ใบงานออนไลน์', icon: <FileText className="w-4 h-4" /> },
    { id: 'assignments', label: 'ส่งงานและดูคะแนน', icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'gamification', label: 'ภารกิจและรางวัล XP', icon: <Gamepad2 className="w-4 h-4" /> },
    { id: 'certificates', label: 'เกียรติบัตรของฉัน', icon: <Award className="w-4 h-4" /> },
    { id: 'calendar', label: 'ตารางเรียนและปฏิทิน', icon: <Calendar className="w-4 h-4" /> },
    { id: 'media', label: 'ห้องสมุดสื่อดิจิทัล', icon: <FolderOpen className="w-4 h-4" /> },
  ];
}

export const AppShell: React.FC<AppShellProps> = ({
  currentUser,
  activeTab,
  onSelectTab,
  onLogout,
  isDarkMode,
  onToggleDarkMode,
  notifications,
  onMarkNotificationsRead,
  wallpapers,
  wallpaperConfig,
  onWallpaperPrev,
  onWallpaperNext,
  onWallpaperRandom,
  onWallpaperToggleAuto,
  syncStatus,
  children,
}) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNoti, setShowNoti] = useState(false);
  const [showWallpaperPicker, setShowWallpaperPicker] = useState(false);

  const navItems = getNavItemsForRole(currentUser.role);
  const filteredNav = navItems.filter((item) =>
    item.label.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  const unreadCount = notifications.filter(
    (n) => !n.read && (n.targetRole === 'ALL' || n.targetRole === currentUser.role)
  ).length;

  const currentWallpaper = wallpapers.find((w) => w.id === wallpaperConfig.currentWallpaperId);

  const roleThaiLabel =
    currentUser.role === 'ADMIN'
      ? 'ผู้ดูแลระบบ'
      : currentUser.role === 'TEACHER'
      ? 'ครูผู้สอน'
      : `นักเรียน ${currentUser.classroom || ''}`;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 mx-3 mt-3 px-4 py-2.5 rounded-2xl liquid-glass flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 rounded-xl hover:bg-white/60 dark:hover:bg-slate-800/60 cursor-pointer"
            aria-label="เมนู"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            onClick={() => setSidebarCollapsed((v) => !v)}
            className="hidden lg:flex p-2 rounded-xl hover:bg-white/60 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-200 cursor-pointer"
            title={sidebarCollapsed ? 'ขยายเมนู' : 'ย่อเมนู'}
          >
            {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
          <span className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            KRUDING SMART CLASS
          </span>
        </div>

        {/* Menu Search */}
        <div className="hidden md:flex items-center flex-1 max-w-sm relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ค้นหาเมนูทั้งหมด..."
            className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-white/70 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-700/70 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        {/* Right Control Center */}
        <div className="flex items-center gap-2 shrink-0 relative">
          {/* Save Sync Toast Status (shown only during active save/success inside workspace) */}
          {syncStatus.state !== 'idle' && (
            <span
              className={`hidden sm:inline-block text-xs px-2.5 py-1 rounded-lg ${
                syncStatus.state === 'saving' || syncStatus.state === 'loading'
                  ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                  : syncStatus.state === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
              }`}
            >
              {syncStatus.message}
            </span>
          )}

          {currentUser.role === 'ADMIN' && (
            <button
              onClick={() => {
                setShowWallpaperPicker((v) => !v);
                setShowNoti(false);
              }}
              className="p-2 rounded-xl bg-white/65 dark:bg-slate-800/65 hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
              title="Wallpaper Quick Control"
            >
              <ImageIcon className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={onToggleDarkMode}
            className="p-2 rounded-xl bg-white/65 dark:bg-slate-800/65 hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
            title={isDarkMode ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด'}
          >
            {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-sky-600" />}
          </button>

          <button
            onClick={() => {
              setShowNoti((v) => !v);
              setShowWallpaperPicker(false);
              onMarkNotificationsRead();
            }}
            className="relative p-2 rounded-xl bg-white/65 dark:bg-slate-800/65 hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
            title="การแจ้งเตือน"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-700">
            <div
              className="w-8 h-8 rounded-xl text-white font-display font-bold text-xs flex items-center justify-center shrink-0"
              style={{ backgroundColor: currentUser.avatarColor || '#0284c7' }}
            >
              {currentUser.fullName.slice(0, 2)}
            </div>
            <div className="leading-tight max-w-[140px]">
              <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {currentUser.fullName}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{roleThaiLabel}</p>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="btn-soft px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">ออกจากระบบ</span>
          </button>

          {showWallpaperPicker && currentUser.role === 'ADMIN' && (
            <div className="absolute right-0 top-12 z-40">
              <WallpaperPicker
                currentWallpaper={currentWallpaper}
                config={wallpaperConfig}
                isAdmin={currentUser.role === 'ADMIN'}
                onPrev={onWallpaperPrev}
                onNext={onWallpaperNext}
                onRandom={onWallpaperRandom}
                onToggleAuto={onWallpaperToggleAuto}
                onOpenSettings={() => {
                  onSelectTab('wallpaper');
                  setShowWallpaperPicker(false);
                }}
              />
            </div>
          )}

          {showNoti && (
            <div className="absolute right-0 top-12 z-40 w-80 p-4 rounded-2xl liquid-glass space-y-2.5">
              <h4 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                การแจ้งเตือนล่าสุด
              </h4>
              <div className="max-h-64 overflow-y-auto space-y-2">
                {notifications
                  .filter((n) => n.targetRole === 'ALL' || n.targetRole === currentUser.role)
                  .slice(0, 6)
                  .map((n) => (
                    <div
                      key={n.id}
                      className="p-2.5 rounded-xl bg-white/70 dark:bg-slate-800/70 text-xs space-y-0.5"
                    >
                      <p className="font-semibold text-slate-900 dark:text-white">{n.title}</p>
                      <p className="text-slate-600 dark:text-slate-300">{n.message}</p>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Workspace Area */}
      <div className="flex-1 flex gap-4 p-3 pb-24 lg:pb-6 max-w-[1600px] w-full mx-auto">
        {/* Desktop Collapsible Sidebar */}
        <aside
          className={`hidden lg:flex flex-col shrink-0 liquid-glass rounded-3xl p-3 transition-all duration-200 h-fit sticky top-20 ${
            sidebarCollapsed ? 'w-[74px]' : 'w-64'
          }`}
        >
          <nav className="space-y-1">
            {filteredNav.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTab(item.id)}
                  title={item.label}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span className="shrink-0">{item.icon}</span>
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div
              className="w-72 h-full liquid-glass p-4 overflow-y-auto space-y-2"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="font-display font-bold text-base text-slate-900 dark:text-white px-2 pb-2">
                KRUDING SMART CLASS
              </p>
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onSelectTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm font-medium cursor-pointer ${
                      active
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-800 dark:text-slate-100 hover:bg-white/60 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0 space-y-6">{children}</main>
      </div>

      {/* macOS-Style Floating Quick Dock + Clean Copyright Footer */}
      <footer className="px-4 pb-4 pt-1 flex flex-col items-center gap-2">
        <div className="liquid-glass rounded-2xl px-3 py-1.5 hidden sm:flex items-center gap-1.5">
          {navItems.slice(0, 6).map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                title={item.label}
                className={`p-2.5 rounded-xl transition-transform duration-150 hover:-translate-y-1 cursor-pointer ${
                  active
                    ? 'bg-sky-600 text-white shadow-md'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-slate-800/80'
                }`}
              >
                {item.icon}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-slate-700 dark:text-slate-200">
          © 2026 สื่อการสอน kruding social | ผู้พัฒนา นายมะรูดิง แปเต๊ะ
        </p>
      </footer>
    </div>
  );
};
