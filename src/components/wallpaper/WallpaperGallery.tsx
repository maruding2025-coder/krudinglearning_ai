import React, { useState } from 'react';
import { WallpaperCategory, WallpaperItem } from '../../types';
import { Check, Download, Heart, Maximize2, Trash2, X } from 'lucide-react';

interface WallpaperGalleryProps {
  wallpapers: WallpaperItem[];
  currentId: string;
  favorites: string[];
  canEdit: boolean;
  onSelect: (wp: WallpaperItem) => void;
  onToggleFavorite: (id: string) => void;
  onDeleteUploaded?: (id: string) => void;
}

const CATEGORIES: Array<'ทั้งหมด' | 'รายการโปรด' | WallpaperCategory> = [
  'ทั้งหมด',
  'รายการโปรด',
  'Uploaded',
  'Aurora',
  'Apple Style',
  'macOS Inspired',
  'iOS Inspired',
  'Space',
  'Nature',
  'Ocean',
  'Mountains',
  'Abstract',
  'Liquid',
  'Neon',
  'Cyberpunk',
  'AI Generated',
  'Minimal',
  'Dark Wallpaper',
  'Light Wallpaper',
];

export const WallpaperGallery: React.FC<WallpaperGalleryProps> = ({
  wallpapers,
  currentId,
  favorites,
  canEdit,
  onSelect,
  onToggleFavorite,
  onDeleteUploaded,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ทั้งหมด');
  const [previewItem, setPreviewItem] = useState<WallpaperItem | null>(null);

  const filtered = wallpapers.filter((w) => {
    if (selectedCategory === 'ทั้งหมด') return true;
    if (selectedCategory === 'รายการโปรด') return favorites.includes(w.id);
    return w.category === selectedCategory;
  });

  const handleDownload = (wp: WallpaperItem) => {
    const a = document.createElement('a');
    a.href = wp.url;
    a.download = `${wp.name.replace(/\s+/g, '_')}.jpg`;
    a.click();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === cat
                ? 'bg-sky-600 text-white shadow-sm'
                : 'bg-white/60 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="p-8 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400">
          ยังไม่มีภาพพื้นหลังในหมวดหมู่ "{selectedCategory}"
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((wp) => {
            const isActive = wp.id === currentId;
            const isFav = favorites.includes(wp.id);
            return (
              <div
                key={wp.id}
                className={`group rounded-2xl overflow-hidden border transition-all duration-200 ${
                  isActive
                    ? 'border-sky-500 ring-2 ring-sky-500/30 bg-white/85 dark:bg-slate-900/85'
                    : 'border-slate-200/80 dark:border-slate-700/80 bg-white/65 dark:bg-slate-900/65 hover:bg-white/90 dark:hover:bg-slate-900/90'
                }`}
              >
                <div className="relative aspect-video overflow-hidden bg-slate-200 dark:bg-slate-800">
                  <img
                    src={wp.url}
                    alt={wp.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-3">
                    <button
                      onClick={() => setPreviewItem(wp)}
                      className="p-1.5 rounded-lg bg-white/20 backdrop-blur-md text-white hover:bg-white/35 cursor-pointer"
                      title="ดูตัวอย่างเต็มจอ"
                    >
                      <Maximize2 className="w-4 h-4" />
                    </button>
                    <div className="flex items-center gap-1.5">
                      {wp.allowDownload !== false && (
                        <button
                          onClick={() => handleDownload(wp)}
                          className="p-1.5 rounded-lg bg-white/20 backdrop-blur-md text-white hover:bg-white/35 cursor-pointer"
                          title="ดาวน์โหลด"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      )}
                      {canEdit && wp.isUploaded && onDeleteUploaded && (
                        <button
                          onClick={() => onDeleteUploaded(wp.id)}
                          className="p-1.5 rounded-lg bg-rose-500/80 text-white hover:bg-rose-600 cursor-pointer"
                          title="ลบภาพที่อัปโหลด"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display font-medium text-sm text-slate-900 dark:text-slate-100 truncate">
                      {wp.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {wp.category}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {canEdit && (
                      <button
                        onClick={() => onToggleFavorite(wp.id)}
                        className={`p-2 rounded-xl transition-colors cursor-pointer ${
                          isFav
                            ? 'text-rose-500 bg-rose-50 dark:bg-rose-950/50'
                            : 'text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                        title="รายการโปรด"
                      >
                        <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                      </button>
                    )}
                    {canEdit && (
                      <button
                        onClick={() => onSelect(wp)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1 ${
                          isActive
                            ? 'bg-sky-600 text-white'
                            : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90'
                        }`}
                      >
                        {isActive && <Check className="w-3.5 h-3.5" />}
                        {isActive ? 'ใช้งานอยู่' : 'ใช้งาน'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {previewItem && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="relative max-w-5xl w-full rounded-2xl overflow-hidden shadow-2xl border border-white/20"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={previewItem.url}
              alt={previewItem.name}
              referrerPolicy="no-referrer"
              className="w-full max-h-[80vh] object-contain bg-black"
            />
            <div className="p-4 bg-slate-900/90 text-white flex items-center justify-between gap-4">
              <div>
                <h4 className="font-display font-semibold">{previewItem.name}</h4>
                <p className="text-xs text-slate-300">{previewItem.category}</p>
              </div>
              <div className="flex items-center gap-2">
                {canEdit && (
                  <button
                    onClick={() => {
                      onSelect(previewItem);
                      setPreviewItem(null);
                    }}
                    className="btn-soft px-4 py-2 bg-sky-600 text-white text-sm font-medium cursor-pointer"
                  >
                    ตั้งเป็นพื้นหลังทันที
                  </button>
                )}
                <button
                  onClick={() => setPreviewItem(null)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
