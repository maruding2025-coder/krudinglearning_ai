import React, { useState } from 'react';
import { AppDatabaseState, User } from '../../types';
import { getStudentGradeLevel } from '../../utils/studentScope';
import { Award, CheckCircle2, Flame, Gamepad2, Sparkles, Trophy } from 'lucide-react';

interface GamificationViewProps {
  db: AppDatabaseState;
  currentUser: User;
  onUpdateDb: (updater: (prev: AppDatabaseState) => AppDatabaseState, syncMsg?: string) => void;
}

export const GamificationView: React.FC<GamificationViewProps> = ({
  db,
  currentUser,
  onUpdateDb,
}) => {
  const [claimedToast, setClaimedToast] = useState<string | null>(null);
  const myGrade = getStudentGradeLevel(currentUser);
  const students = [
    ...db.users.filter((u) => {
      if (u.role !== 'STUDENT') return false;
      if (currentUser.role === 'STUDENT' && myGrade) {
        return getStudentGradeLevel(u) === myGrade;
      }
      return true;
    }),
  ].sort((a, b) => b.xp - a.xp);
  const level = Math.max(1, Math.floor(currentUser.xp / 200) + 1);
  const nextLevelXp = level * 200;
  const pct = Math.min(100, Math.round(((currentUser.xp % 200) / 200) * 100));

  const quests = [
    { id: 'q_daily', title: 'ภารกิจรายวัน: เช็คชื่อเข้าเรียนออนไลน์', rewardXp: 30, badge: 'นักเรียนดีเด่นประจำวัน' },
    { id: 'q_weekly', title: 'ภารกิจรายสัปดาห์: ทำแบบทดสอบท้ายบทเรียนให้ผ่าน', rewardXp: 80, badge: 'พิชิตแบบทดสอบ' },
    { id: 'q_lesson', title: 'ภารกิจประจำบทเรียน: เรียนจบ 1 บทเรียนครบถ้วน', rewardXp: 50, badge: 'นักสำรวจความรู้' },
  ];

  const handleClaimQuest = (title: string, xp: number, badge: string) => {
    onUpdateDb(
      (prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                xp: u.xp + xp,
                badges: u.badges.includes(badge) ? u.badges : [...u.badges, badge],
              }
            : u
        ),
      }),
      `รับรางวัลภารกิจ +${xp} XP`
    );
    setClaimedToast(`ยินดีด้วย! คุณได้รับ +${xp} XP และเหรียญ "${badge}" จาก ${title}`);
  };

  return (
    <div className="space-y-6">
      <div className="liquid-glass glass-sheen rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-amber-500" /> ระบบ Gamification · คะแนน XP และอันดับห้องเรียน
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            สะสมคะแนน XP ปลดล็อกเหรียญรางวัล Level และทำภารกิจประจำวัน
          </p>
        </div>
        <div className="px-4 py-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-display font-bold text-sm tabular-nums">
          Level {level} · {currentUser.xp} XP
        </div>
      </div>

      {claimedToast && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold text-sm flex items-center gap-2 shadow-lg animate-bounce">
          <Sparkles className="w-5 h-5" />
          <span>{claimedToast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="liquid-glass rounded-3xl p-6 space-y-4">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-500" /> ภารกิจสะสมแต้ม
          </h3>
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span>ความก้าวหน้าสู่ Level {level + 1}</span>
              <span className="font-mono-tabular">
                {currentUser.xp} / {nextLevelXp} XP
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-amber-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            {quests.map((q) => (
              <div key={q.id} className="p-3.5 rounded-2xl bg-white/75 dark:bg-slate-900/75 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm text-slate-900 dark:text-white">{q.title}</p>
                  <p className="text-xs text-amber-600 dark:text-amber-400">
                    รางวัล +{q.rewardXp} XP · เหรียญ {q.badge}
                  </p>
                </div>
                <button
                  onClick={() => handleClaimQuest(q.title, q.rewardXp, q.badge)}
                  className="btn-soft px-3 py-1.5 bg-sky-600 text-white text-xs font-semibold shrink-0 cursor-pointer"
                >
                  รับรางวัล
                </button>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <h4 className="font-display font-semibold text-xs text-slate-600 dark:text-slate-300 mb-2">
              เหรียญรางวัลของฉัน ({currentUser.badges.length})
            </h4>
            <div className="flex flex-wrap gap-2">
              {currentUser.badges.map((b) => (
                <span
                  key={b}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 px-3 py-1 rounded-xl"
                >
                  <Award className="w-3.5 h-3.5" /> {b}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="liquid-glass rounded-3xl p-6 space-y-4">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" /> กระดานผู้นำ{myGrade ? ` (ระดับชั้น ${myGrade})` : ' (Leaderboard)'}
          </h3>
          <div className="space-y-2.5">
            {students.map((st, idx) => (
              <div
                key={st.id}
                className={`p-3.5 rounded-2xl flex items-center justify-between ${
                  st.id === currentUser.id
                    ? 'bg-sky-600 text-white'
                    : 'bg-white/75 dark:bg-slate-900/75 text-slate-900 dark:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="font-display font-bold text-base w-6 text-center tabular-nums">
                    {idx + 1}
                  </span>
                  <div>
                    <p className="font-semibold text-sm">{st.fullName}</p>
                    <p className={`text-xs ${st.id === currentUser.id ? 'text-sky-100' : 'text-slate-500'}`}>
                      {st.classroom} · {st.badges.length} เหรียญ
                    </p>
                  </div>
                </div>
                <span className="font-mono-tabular font-bold text-sm flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> {st.xp} XP
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
