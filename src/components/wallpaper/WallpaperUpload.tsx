import React, { useRef, useState } from 'react';
import { WallpaperItem } from '../../types';
import { UploadCloud, Image as ImageIcon, AlertCircle } from 'lucide-react';

interface WallpaperUploadProps {
  applyAutomatically: boolean;
  onToggleApplyAuto: (val: boolean) => void;
  onUpload: (item: WallpaperItem) => Promise<void>;
}

export const WallpaperUpload: React.FC<WallpaperUploadProps> = ({
  applyAutomatically,
  onToggleApplyAuto,
  onUpload,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const processFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    const file = files[0];
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setError('รองรับเฉพาะไฟล์ JPG, JPEG, PNG หรือ WEBP เท่านั้น');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('ขนาดไฟล์ใหญ่เกิน 15MB กรุณาเลือกไฟล์ขนาดเหมาะสมเพื่อประหยัดพื้นที่จัดเก็บ');
      return;
    }

    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์ภาพได้'));
        reader.readAsDataURL(file);
      });

      const item: WallpaperItem = {
        id: `wp_custom_${Date.now()}`,
        name: file.name.replace(/\.[^.]+$/, ''),
        category: 'Uploaded',
        url: dataUrl,
        accentColor: '#0284c7',
        tone: 'light',
        isUploaded: true,
        allowDownload: true,
      };
      await onUpload(item);
    } catch (e: any) {
      setError(e?.message || 'เกิดข้อผิดพลาดในการบันทึกภาพพื้นหลัง');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          processFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`p-8 rounded-2xl border-2 border-dashed text-center cursor-pointer transition-colors ${
          dragging
            ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/30'
            : 'border-slate-300 dark:border-slate-700 bg-white/50 dark:bg-slate-900/50 hover:border-sky-400'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => processFiles(e.target.files)}
        />
        <div className="w-12 h-12 rounded-2xl bg-sky-100 dark:bg-sky-900/50 text-sky-600 dark:text-sky-300 mx-auto flex items-center justify-center mb-3">
          {uploading ? <ImageIcon className="w-6 h-6 animate-pulse" /> : <UploadCloud className="w-6 h-6" />}
        </div>
        <p className="font-display font-semibold text-slate-900 dark:text-slate-100">
          {uploading ? 'กำลังบันทึกภาพพื้นหลัง...' : 'ลากไฟล์ภาพมาวาง หรือคลิกเพื่ออัปโหลด Wallpaper'}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          รองรับ JPG, JPEG, PNG, WEBP ความละเอียดสูง (เก็บถาวรในเบราว์เซอร์)
        </p>
      </div>

      <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
        <input
          type="checkbox"
          checked={applyAutomatically}
          onChange={(e) => onToggleApplyAuto(e.target.checked)}
          className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
        />
        <span>เปลี่ยนเป็นพื้นหลังทันทีหลังจากอัปโหลดสำเร็จ</span>
      </label>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};
