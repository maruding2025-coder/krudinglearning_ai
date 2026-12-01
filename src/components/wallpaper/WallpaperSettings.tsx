import React, { useState } from 'react';
import {
  AutoChangeInterval,
  UserRole,
  WallpaperConfig,
  WallpaperItem,
  WallpaperTransitionType,
} from '../../types';
import { WallpaperGallery } from './WallpaperGallery';
import { WallpaperUpload } from './WallpaperUpload';
import { getTimePeriodTone } from './WallpaperScheduler';
import { DEFAULT_WALLPAPER_CONFIG } from './WallpaperStorage';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  Palette,
  RotateCcw,
  Shuffle,
  Sliders,
  Sparkles,
} from 'lucide-react';

interface WallpaperSettingsProps {
  role: UserRole;
  wallpapers: WallpaperItem[];
  config: WallpaperConfig;
  onUpdateConfig: (next: Partial<WallpaperConfig>) => void;
  onSelectWallpaper: (wp: WallpaperItem) => void;
  onToggleFavorite: (id: string) => void;
  onUploadWallpaper: (item: WallpaperItem) => Promise<void>;
  onDeleteUploaded: (id: string) => void;
  onPrev: () => void;
  onNext: () => void;
  onRandom: () => void;
}

const INTERVAL_OPTIONS: Array<{ value: AutoChangeInterval; label: string }> = [
  { value: 'off', label: 'ปิด' },
  { value: '5s', label: 'ทุก 5 วินาที' },
  { value: '15s', label: 'ทุก 15 วินาที' },
  { value: '30s', label: 'ทุก 30 วินาที' },
  { value: '1m', label: 'ทุก 1 นาที' },
  { value: '5m', label: 'ทุก 5 นาที' },
  { value: '15m', label: 'ทุก 15 นาที' },
  { value: '30m', label: 'ทุก 30 นาที' },
  { value: '1h', label: 'ทุก 1 ชั่วโมง' },
  { value: '6h', label: 'ทุก 6 ชั่วโมง' },
  { value: '12h', label: 'ทุก 12 ชั่วโมง' },
  { value: 'daily', label: 'ทุกวัน' },
  { value: 'on-startup', label: 'เปลี่ยนเมื่อเปิดระบบ' },
];

const TRANSITION_OPTIONS: Array<{ value: WallpaperTransitionType; label: string }> = [
  { value: 'crossfade', label: 'Crossfade (ค่าเริ่มต้น)' },
  { value: 'blur', label: 'Blur Transition' },
  { value: 'zoom-in', label: 'Zoom In' },
  { value: 'zoom-out', label: 'Zoom Out' },
  { value: 'ken-burns', label: 'Ken Burns Effect' },
  { value: 'liquid', label: 'Liquid Transition' },
  { value: 'soft-fade', label: 'Soft Fade' },
  { value: 'aurora', label: 'Aurora Transition' },
];

export const WallpaperSettings: React.FC<WallpaperSettingsProps> = ({
  role,
  wallpapers,
  config,
  onUpdateConfig,
  onSelectWallpaper,
  onToggleFavorite,
  onUploadWallpaper,
  onDeleteUploaded,
  onPrev,
  onNext,
  onRandom,
}) => {
  const [tab, setTab] = useState<'gallery' | 'upload' | 'settings'>('gallery');
  const isAdmin = role === 'ADMIN';
  const current = wallpapers.find((w) => w.id === config.currentWallpaperId) || wallpapers[0];
  const timePeriod = getTimePeriodTone(new Date().getHours());

  if (!isAdmin) {
    return (
      <div className="liquid-glass rounded-3xl p-8 text-center space-y-3">
        <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-900/40 text-amber-600 mx-auto flex items-center justify-center">
          <Lock className="w-7 h-7" />
        </div>
        <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
          จำกัดสิทธิ์เฉพาะผู้ดูแลระบบ (Admin)
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
          การตั้งค่า Dynamic Wallpaper Engine ของระบบสงวนสิทธิ์ให้ผู้ดูแลระบบ (Admin) เป็นผู้กำหนดค่าหลักสำหรับทุกหน้าจอ
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="liquid-glass rounded-3xl p-6 glass-sheen">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            {current && (
              <img
                src={current.url}
                alt={current.name}
                referrerPolicy="no-referrer"
                className="w-36 aspect-video rounded-2xl object-cover border border-white/50 shadow-md shrink-0"
              />
            )}
            <div>
              <p className="text-xs font-medium text-sky-700 dark:text-sky-300">
                Dynamic Wallpaper Engine (macOS / visionOS Style)
              </p>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                {current?.name || 'Wallpaper ปัจจุบัน'}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                หมวดหมู่: {current?.category} · ช่วงเวลา: {timePeriod.labelTh}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onPrev}
              className="btn-soft px-3 py-2 bg-white/80 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 text-xs font-medium flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> ก่อนหน้า
            </button>
            <button
              onClick={onNext}
              className="btn-soft px-3 py-2 bg-white/80 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 text-xs font-medium flex items-center gap-1 cursor-pointer"
            >
              ถัดไป <ChevronRight className="w-4 h-4" />
            </button>
            <button
              onClick={onRandom}
              className="btn-soft px-3 py-2 bg-sky-600 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
            >
              <Shuffle className="w-4 h-4" /> สุ่มภาพทันที
            </button>
            <button
              onClick={() => onUpdateConfig(DEFAULT_WALLPAPER_CONFIG)}
              className="btn-soft px-3 py-2 bg-white/70 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 text-xs font-medium flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> รีเซ็ตค่าเริ่มต้น
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 p-1.5 rounded-2xl liquid-glass-subtle w-fit">
        <button
          onClick={() => setTab('gallery')}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
            tab === 'gallery'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800/60'
          }`}
        >
          คลัง Wallpaper ({wallpapers.length})
        </button>
        <button
          onClick={() => setTab('upload')}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
            tab === 'upload'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800/60'
          }`}
        >
          อัปโหลดภาพพื้นหลัง
        </button>
        <button
          onClick={() => setTab('settings')}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
            tab === 'settings'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800/60'
          }`}
        >
          ตั้งค่าอัตโนมัติ & เอฟเฟกต์
        </button>
      </div>

      {tab === 'gallery' && (
        <div className="liquid-glass rounded-3xl p-6">
          <WallpaperGallery
            wallpapers={wallpapers}
            currentId={config.currentWallpaperId}
            favorites={config.favorites}
            canEdit={isAdmin}
            onSelect={onSelectWallpaper}
            onToggleFavorite={onToggleFavorite}
            onDeleteUploaded={onDeleteUploaded}
          />
        </div>
      )}

      {tab === 'upload' && (
        <div className="liquid-glass rounded-3xl p-6">
          <WallpaperUpload
            applyAutomatically={config.applyUploadedAutomatically}
            onToggleApplyAuto={(val) => onUpdateConfig({ applyUploadedAutomatically: val })}
            onUpload={onUploadWallpaper}
          />
        </div>
      )}

      {tab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="liquid-glass rounded-3xl p-6 space-y-5">
            <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-sky-600" />
              ระบบเปลี่ยน Wallpaper อัตโนมัติ & ตามเวลา
            </h3>

            <label className="flex items-center justify-between p-3.5 rounded-2xl bg-white/60 dark:bg-slate-800/60 cursor-pointer">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">เปิดเปลี่ยนพื้นหลังอัตโนมัติ</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">สลับภาพต่อเนื่องโดยไม่รีเฟรชหน้าเว็บ</p>
              </div>
              <input
                type="checkbox"
                checked={config.autoChangeEnabled}
                onChange={(e) => onUpdateConfig({ autoChangeEnabled: e.target.checked })}
                className="w-5 h-5 rounded text-sky-600"
              />
            </label>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                ความถี่การเปลี่ยนอัตโนมัติ
              </label>
              <select
                value={config.autoChangeInterval}
                onChange={(e) =>
                  onUpdateConfig({ autoChangeInterval: e.target.value as AutoChangeInterval })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              >
                {INTERVAL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center justify-between p-3.5 rounded-2xl bg-white/60 dark:bg-slate-800/60 cursor-pointer">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">โหมดสุ่มไม่ซ้ำภาพเดิม (Random)</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">ปิดไว้เพื่อสลับแบบเรียงตามลำดับ (Sequential)</p>
              </div>
              <input
                type="checkbox"
                checked={config.randomMode}
                onChange={(e) => onUpdateConfig({ randomMode: e.target.checked })}
                className="w-5 h-5 rounded text-sky-600"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-2xl bg-white/60 dark:bg-slate-800/60 cursor-pointer">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">เปลี่ยนภาพตามเวลาของวัน (Time-Based)</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  เช้า 06-11 · บ่าย 12-16 · เย็น 17-18 · กลางคืน 19-05
                </p>
              </div>
              <input
                type="checkbox"
                checked={config.timeBasedEnabled}
                onChange={(e) => onUpdateConfig({ timeBasedEnabled: e.target.checked })}
                className="w-5 h-5 rounded text-sky-600"
              />
            </label>
          </div>

          <div className="liquid-glass rounded-3xl p-6 space-y-5">
            <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Sliders className="w-5 h-5 text-sky-600" />
              Animation & การปรับแต่งภาพพื้นหลัง
            </h3>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                รูปแบบ Transition
              </label>
              <select
                value={config.transitionType}
                onChange={(e) =>
                  onUpdateConfig({ transitionType: e.target.value as WallpaperTransitionType })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              >
                {TRANSITION_OPTIONS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                <span>ความเบลอ (Blur Control)</span>
                <span className="font-mono-tabular">{config.blurAmount}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={24}
                value={config.blurAmount}
                onChange={(e) => onUpdateConfig({ blurAmount: Number(e.target.value) })}
                className="w-full accent-sky-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                <span>ความสว่าง (Brightness)</span>
                <span className="font-mono-tabular">{config.brightness}%</span>
              </div>
              <input
                type="range"
                min={50}
                max={130}
                value={config.brightness}
                onChange={(e) => onUpdateConfig({ brightness: Number(e.target.value) })}
                className="w-full accent-sky-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                <span>ความเข้มฉากคลุมอ่านง่าย (Overlay)</span>
                <span className="font-mono-tabular">{config.overlayOpacity}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={65}
                value={config.overlayOpacity}
                onChange={(e) => onUpdateConfig({ overlayOpacity: Number(e.target.value) })}
                className="w-full accent-sky-600"
              />
            </div>

            <label className="flex items-center justify-between p-3.5 rounded-2xl bg-white/60 dark:bg-slate-800/60 cursor-pointer">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-sky-600" />
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Dynamic Theme Matching</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">ปรับสี Accent ให้กลมกลืนกับพื้นหลัง</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={config.dynamicThemeMatching}
                onChange={(e) => onUpdateConfig({ dynamicThemeMatching: e.target.checked })}
                className="w-5 h-5 rounded text-sky-600"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
};
