import React, { useEffect, useState } from 'react';
import { GradeLevel, User, UserRole } from '../types';
import { GRADE_LEVELS } from '../data/seedData';
import {
  Eye,
  EyeOff,
  GraduationCap,
  HelpCircle,
  Lock,
  LogIn,
  Moon,
  ShieldCheck,
  Sun,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';

interface LoginScreenProps {
  users: User[];
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  onLogin: (user: User, remember: boolean) => void;
  onRegisterUser: (newUser: User) => Promise<void>;
}

const LOGO_URL = "https://i.postimg.cc/Wz1np6Q2/tras-yl-ks'n-Kruding-Social-s-thxngn-ange-n.png";
const PROFILE_URL =
  'https://s.imgz.io/2026/10/17/ChatGPT-Image-11-..-2569-22_09_35ab414d9519775094.png';

export const LoginScreen: React.FC<LoginScreenProps> = ({
  users,
  isDarkMode,
  onToggleDarkMode,
  onLogin,
  onRegisterUser,
}) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>('STUDENT');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotUsername, setForgotUsername] = useState('');
  const [forgotMessage, setForgotMessage] = useState<string | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const [profileFailed, setProfileFailed] = useState(false);

  // Registration fields
  const [regFullName, setRegFullName] = useState('');
  const [regRole, setRegRole] = useState<'STUDENT' | 'TEACHER'>('STUDENT');
  const [regGrade, setRegGrade] = useState<GradeLevel>('ป.4');
  const [regClassroom, setRegClassroom] = useState('ป.4/1');
  const [regStudentCode, setRegStudentCode] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Live Digital Clock
  const [now, setNow] = useState<Date>(new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const timeString = now.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const dateString = now.toLocaleDateString('th-TH', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    const trimmedUser = username.trim();
    const matched = users.find(
      (u) =>
        u.username.toLowerCase() === trimmedUser.toLowerCase() &&
        u.password === password &&
        u.role === selectedRole &&
        u.status === 'active'
    );

    if (!matched) {
      setError('ชื่อผู้ใช้ รหัสผ่าน หรือประเภทผู้ใช้งานไม่ถูกต้อง');
      return;
    }

    onLogin(matched, rememberMe);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!regFullName.trim() || !regUsername.trim() || !regPassword.trim()) {
      setError('กรุณากรอกชื่อ-นามสกุล ชื่อผู้ใช้ และรหัสผ่านให้ครบถ้วน');
      return;
    }
    const duplicate = users.find(
      (u) => u.username.toLowerCase() === regUsername.trim().toLowerCase() && u.role === regRole
    );
    if (duplicate) {
      setError('ชื่อผู้ใช้นี้มีอยู่ในระบบแล้ว กรุณาใช้ชื่อผู้ใช้อื่น');
      return;
    }

    setSubmitting(true);
    try {
      const newUser: User = {
        id: `${regRole.toLowerCase()}_${Date.now()}`,
        username: regUsername.trim(),
        password: regPassword,
        role: regRole,
        fullName: regFullName.trim(),
        studentCode: regRole === 'STUDENT' ? regStudentCode.trim() || `69${Math.floor(1000 + Math.random() * 9000)}` : undefined,
        gradeLevel: regRole === 'STUDENT' ? regGrade : undefined,
        classroom: regRole === 'STUDENT' ? regClassroom.trim() || `${regGrade}/1` : undefined,
        seatNo: regRole === 'STUDENT' ? users.filter((u) => u.role === 'STUDENT').length + 1 : undefined,
        avatarColor: regRole === 'STUDENT' ? '#0284c7' : '#0d9488',
        status: 'active',
        xp: 50,
        badges: ['สมาชิกใหม่'],
        createdAt: new Date().toISOString(),
      };
      await onRegisterUser(newUser);
      setInfo('สมัครสมาชิกสำเร็จแล้ว! กำลังพาคุณเข้าสู่ระบบ...');
      setTimeout(() => onLogin(newUser, true), 500);
    } catch (err: any) {
      setError(err?.message || 'ไม่สามารถสมัครสมาชิกได้');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const found = users.find((u) => u.username.toLowerCase() === forgotUsername.trim().toLowerCase());
    if (!found) {
      setForgotMessage('ไม่พบบัญชีผู้ใช้ดังกล่าว กรุณาติดต่อคุณครูประจำชั้นหรือผู้ดูแลระบบ');
      return;
    }
    setForgotMessage(
      `พบข้อมูลบัญชีของ "${found.fullName}" แล้ว กรุณาติดต่อคุณครูผู้สอนหรือผู้ดูแลระบบเพื่อรีเซ็ตรหัสผ่านใหม่อย่างปลอดภัย`
    );
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-between p-3 sm:p-6">
      <div className="w-full max-w-[1280px] flex-1 flex items-center justify-center">
        {/* 16:9 Framed Liquid Glass Presentation Stage */}
        <div className="w-full lg:aspect-video rounded-[28px] liquid-glass p-5 sm:p-8 lg:p-10 flex flex-col justify-between relative overflow-hidden">
          {/* Subtle decorative ambient blobs */}
          <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-sky-400/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center flex-1">
            {/* Left / Center Hero Identity Column: Logo -> Banner Text -> Large Clock -> 250x250 Borderless Profile */}
            <div className="lg:col-span-7 flex flex-col items-center text-center justify-center space-y-3">
              {/* Large Logo on Top */}
              <div className="flex justify-center">
                {!logoFailed ? (
                  <img
                    src={LOGO_URL}
                    alt="โลโก้ KRUDING SOCIAL LEARNING AI"
                    referrerPolicy="no-referrer"
                    onError={() => setLogoFailed(true)}
                    className="h-24 sm:h-28 lg:h-32 w-auto object-contain drop-shadow-lg"
                  />
                ) : (
                  <div className="h-24 w-24 rounded-3xl bg-gradient-to-br from-sky-500 to-blue-700 text-white flex items-center justify-center shadow-lg">
                    <GraduationCap className="w-12 h-12" />
                  </div>
                )}
              </div>

              {/* Glass-Sheen Title Card directly under Logo */}
              <div className="glass-sheen liquid-glass-subtle rounded-2xl px-5 py-3.5 max-w-xl w-full">
                <p className="text-xs sm:text-sm font-medium text-sky-700 dark:text-sky-300">
                  ระบบจัดการเรียนรู้ดิจิทัลอัจฉริยะ สำหรับระดับประถมศึกษา ป.1–ป.6
                </p>
                <h1 className="font-display text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
                  KRUDING SOCIAL LEARNING AI
                </h1>
                <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 mt-0.5">
                  “เรียนรู้ได้ทุกที่ ทุกเวลา พัฒนาทักษะสู่โลกอนาคต”
                </p>
              </div>

              {/* Large Digital Clock centered above Profile Image */}
              <div className="glass-sheen liquid-glass-subtle rounded-2xl px-6 py-2.5 flex flex-col items-center">
                <div className="font-mono-tabular text-3xl sm:text-4xl lg:text-5xl font-bold tracking-wider text-slate-900 dark:text-white leading-none">
                  {timeString}
                </div>
                <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
                  {dateString}
                </div>
              </div>

              {/* 250x250 Borderless Profile Portrait centered below Clock */}
              <div className="flex justify-center items-center pt-1">
                {!profileFailed ? (
                  <img
                    src={PROFILE_URL}
                    alt="ผู้พัฒนาและครูผู้สอน KRUDING SMART CLASS"
                    referrerPolicy="no-referrer"
                    onError={() => setProfileFailed(true)}
                    style={{ width: '250px', height: '250px' }}
                    className="w-[250px] h-[250px] object-contain border-0 outline-none ring-0 shadow-none bg-transparent select-none"
                  />
                ) : (
                  <div
                    style={{ width: '250px', height: '250px' }}
                    className="flex items-center justify-center text-sky-600 dark:text-sky-300"
                  >
                    <GraduationCap className="w-28 h-28" />
                  </div>
                )}
              </div>
            </div>

            {/* Right Login / Registration Panel */}
            <div className="lg:col-span-5 w-full">
              <div className="glass-sheen liquid-glass rounded-3xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {mode === 'login' ? 'เข้าสู่ระบบ KRUDING SMART CLASS' : 'สมัครสมาชิกใหม่'}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      “เปิดโลกการเรียนรู้ สู่ห้องเรียนดิจิทัลแห่งอนาคต”
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMode(mode === 'login' ? 'register' : 'login');
                      setError(null);
                    }}
                    className="btn-soft px-3 py-1.5 text-xs font-medium bg-white/80 dark:bg-slate-800/80 text-sky-700 dark:text-sky-300 whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1"
                  >
                    {mode === 'login' ? (
                      <>
                        <UserPlus className="w-3.5 h-3.5" /> สมัครสมาชิก
                      </>
                    ) : (
                      <>
                        <LogIn className="w-3.5 h-3.5" /> กลับหน้าเข้าสู่ระบบ
                      </>
                    )}
                  </button>
                </div>

                {mode === 'login' ? (
                  <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                    {/* Role Switcher */}
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        เลือกประเภทผู้ใช้งาน
                      </label>
                      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-800/80">
                        <button
                          type="button"
                          onClick={() => setSelectedRole('STUDENT')}
                          className={`py-2 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                            selectedRole === 'STUDENT'
                              ? 'bg-sky-600 text-white shadow-sm'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700/60'
                          }`}
                        >
                          <GraduationCap className="w-3.5 h-3.5" /> นักเรียน
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedRole('TEACHER')}
                          className={`py-2 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                            selectedRole === 'TEACHER'
                              ? 'bg-teal-600 text-white shadow-sm'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700/60'
                          }`}
                        >
                          <UserCheck className="w-3.5 h-3.5" /> ครูผู้สอน
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedRole('ADMIN')}
                          className={`py-2 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                            selectedRole === 'ADMIN'
                              ? 'bg-slate-900 dark:bg-sky-500 text-white shadow-sm'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700/60'
                          }`}
                        >
                          <ShieldCheck className="w-3.5 h-3.5" /> ผู้ดูแลระบบ
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        ชื่อผู้ใช้ (Username)
                      </label>
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder={selectedRole === 'STUDENT' ? 'เช่น student1' : 'กรอกชื่อผู้ใช้'}
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        รหัสผ่าน (Password)
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••"
                          required
                          className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                          title={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="rounded text-sky-600"
                        />
                        จดจำการเข้าสู่ระบบ
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setForgotMessage(null);
                          setShowForgotModal(true);
                        }}
                        className="text-sky-700 dark:text-sky-300 hover:underline cursor-pointer flex items-center gap-1"
                      >
                        <HelpCircle className="w-3.5 h-3.5" /> ลืมรหัสผ่าน?
                      </button>
                    </div>

                    {error && (
                      <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200">
                        {error}
                      </div>
                    )}
                    {info && (
                      <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-200">
                        {info}
                      </div>
                    )}

                    <button
                      type="submit"
                      className="btn-soft w-full py-2.5 px-4 bg-sky-600 hover:bg-sky-700 text-white font-display font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Lock className="w-4 h-4" /> เข้าสู่ระบบ
                    </button>

                    {/* Quick Demo Helper only for Student sample without exposing admin/teacher passwords */}
                    {selectedRole === 'STUDENT' && (
                      <div className="pt-1 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                        <span>ทดลองเรียน: student1 / student2</span>
                        <button
                          type="button"
                          onClick={() => {
                            setUsername('student1');
                            setPassword('1234');
                          }}
                          className="text-sky-700 dark:text-sky-300 font-medium hover:underline cursor-pointer"
                        >
                          เติมบัญชีนักเรียนตัวอย่าง
                        </button>
                      </div>
                    )}
                  </form>
                ) : (
                  <form onSubmit={handleRegisterSubmit} className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setRegRole('STUDENT')}
                        className={`py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                          regRole === 'STUDENT'
                            ? 'bg-sky-600 text-white'
                            : 'bg-white/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        บัญชีนักเรียน
                      </button>
                      <button
                        type="button"
                        onClick={() => setRegRole('TEACHER')}
                        className={`py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                          regRole === 'TEACHER'
                            ? 'bg-teal-600 text-white'
                            : 'bg-white/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        บัญชีครูผู้สอน
                      </button>
                    </div>

                    <input
                      type="text"
                      value={regFullName}
                      onChange={(e) => setRegFullName(e.target.value)}
                      placeholder="ชื่อ-นามสกุล (เช่น เด็กหญิงฟ้าใส ใจดี)"
                      required
                      className="w-full px-3.5 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                    />

                    {regRole === 'STUDENT' && (
                      <div className="space-y-1.5">
                        <div className="grid grid-cols-3 gap-2">
                          <select
                            value={regGrade}
                            onChange={(e) => {
                              const g = e.target.value as GradeLevel;
                              setRegGrade(g);
                              setRegClassroom(`${g}/1`);
                            }}
                            className="px-2.5 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                          >
                            {GRADE_LEVELS.map((g) => (
                              <option key={g} value={g}>
                                {g}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={regClassroom}
                            onChange={(e) => setRegClassroom(e.target.value)}
                            placeholder="ห้อง เช่น ป.4/1"
                            className="px-2.5 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                          />
                          <input
                            type="text"
                            value={regStudentCode}
                            onChange={(e) => setRegStudentCode(e.target.value)}
                            placeholder="รหัสนักเรียน"
                            className="px-2.5 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                          />
                        </div>
                        <p className="text-[11px] text-sky-700 dark:text-sky-300">
                          ระบบจะแสดงเฉพาะรายวิชา ห้องเรียน และข้อมูลในระดับชั้น {regGrade} เท่านั้น
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={regUsername}
                        onChange={(e) => setRegUsername(e.target.value)}
                        placeholder="ชื่อผู้ใช้ (Username)"
                        required
                        className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                      />
                      <input
                        type="password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="ตั้งรหัสผ่าน"
                        required
                        className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                      />
                    </div>

                    {error && (
                      <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-xs text-rose-700 dark:text-rose-200">
                        {error}
                      </div>
                    )}
                    {info && (
                      <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-xs text-emerald-700 dark:text-emerald-200">
                        {info}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn-soft w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-display font-semibold text-sm cursor-pointer disabled:opacity-60"
                    >
                      {submitting ? 'กำลังบันทึกบัญชี...' : 'ยืนยันสมัครสมาชิก'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer with Rounded Soft-Shadow Buttons & Copyright */}
      <footer className="w-full max-w-[1280px] mt-3 flex flex-col sm:flex-row items-center justify-between gap-2 px-2">
        <p className="text-xs text-slate-700 dark:text-slate-200 font-medium drop-shadow-sm">
          © 2026 สื่อการสอน kruding social | ผู้พัฒนา นายมะรูดิง แปเต๊ะ
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="btn-soft px-3.5 py-1.5 bg-white/80 dark:bg-slate-900/80 text-slate-800 dark:text-slate-100 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            {isDarkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-sky-600" />}
            {isDarkMode ? 'โหมดสว่าง' : 'โหมดมืด'}
          </button>
        </div>
      </footer>

      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="liquid-glass rounded-3xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                กู้คืนรหัสผ่าน
              </h3>
              <button
                onClick={() => setShowForgotModal(false)}
                className="p-1.5 rounded-xl hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleForgotSubmit} className="space-y-3">
              <input
                type="text"
                value={forgotUsername}
                onChange={(e) => setForgotUsername(e.target.value)}
                placeholder="กรอกชื่อผู้ใช้ของคุณ"
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
              />
              {forgotMessage && (
                <p className="text-xs text-slate-700 dark:text-slate-300 bg-sky-50/80 dark:bg-sky-950/50 p-3 rounded-xl">
                  {forgotMessage}
                </p>
              )}
              <button
                type="submit"
                className="btn-soft w-full py-2.5 bg-sky-600 text-white text-sm font-semibold cursor-pointer"
              >
                ตรวจสอบบัญชี
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
