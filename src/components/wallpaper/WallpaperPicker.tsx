import React from 'react';
import { WallpaperConfig, WallpaperItem } from '../../types';
import { ChevronLeft, ChevronRight, Image, Play, Pause, Settings, Shuffle } from 'lucide-react';

interface WallpaperPickerProps {
  currentWallpaper?: WallpaperItem;
  config: WallpaperConfig;
  isAdmin: boolean;
  onPrev: () => void;
  onNext: () => void;
  onRandom: () => void;
  onToggleAuto: () => void;
  onOpenSettings: () => void;
}

export const WallpaperPicker: React.FC<WallpaperPickerProps> = ({
  currentWallpaper,
  config,
  isAdmin,
  onPrev,
  onNext,
  onRandom,
  onToggleAuto,
  onOpenSettings,
}) => {
  if (!isAdmin) return null;

  return (
    <div className="w-72 p-4 rounded-2xl liquid-glass space-y-3">
      <div className="flex items-center justify-between">
        <span className="font-display font-semibold text-xs text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
          <Image className="w-4 h-4 text-sky-600" />
          Wallpaper Control Center
        </span>
        <button
          onClick={onOpenSettings}
          className="text-xs text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
        >
          <Settings className="w-3.5 h-3.5" />
          ตั้งค่าทั้งหมด
        </button>
      </div>

      {currentWallpaper && (
        <div className="relative aspect-video rounded-xl overflow-hidden border border-white/40 dark:border-white/10">
          <img
            src={currentWallpaper.url}
            alt={currentWallpaper.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/75 to-transparent text-white">
            <p className="text-xs font-medium truncate">{currentWallpaper.name}</p>
            <p className="text-[11px] text-slate-200">{currentWallpaper.category}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-4 gap-1.5">
        <button
          onClick={onPrev}
          className="p-2 rounded-xl bg-white/70 dark:bg-slate-800/70 hover:bg-white dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 flex items-center justify-center cursor-pointer"
          title="ภาพก่อนหน้า"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          onClick={onNext}
          className="p-2 rounded-xl bg-white/70 dark:bg-slate-800/70 hover:bg-white dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 flex items-center justify-center cursor-pointer"
          title="ภาพถัดไป"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <button
          onClick={onRandom}
          className="p-2 rounded-xl bg-white/70 dark:bg-slate-800/70 hover:bg-white dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 flex items-center justify-center cursor-pointer"
          title="สุ่มพื้นหลัง"
        >
          <Shuffle className="w-4 h-4" />
        </button>
        <button
          onClick={onToggleAuto}
          className={`p-2 rounded-xl flex items-center justify-center cursor-pointer transition-colors ${
            config.autoChangeEnabled
              ? 'bg-sky-600 text-white'
              : 'bg-white/70 dark:bg-slate-800/70 text-slate-800 dark:text-slate-100 hover:bg-white dark:hover:bg-slate-800'
          }`}
          title={config.autoChangeEnabled ? 'หยุดเปลี่ยนอัตโนมัติ' : 'เปิดเปลี่ยนอัตโนมัติ'}
        >
          {config.autoChangeEnabled ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};
