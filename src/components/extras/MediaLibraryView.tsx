import React, { useState } from 'react';
import { AppDatabaseState, GradeLevel, MediaItem, NewsArchiveRecord, User } from '../../types';
import { GRADE_LEVELS, PRIMARY_SUBJECTS } from '../../data/seedData';
import { fileToBase64, uploadFileAndRecordToSheet } from '../../services/gsService';
import { getStudentGradeLevel, isMediaVisibleToUser, isNewsVisibleToUser } from '../../utils/studentScope';
import { CheckCircle2, CloudUpload, ExternalLink, FolderOpen, Loader2, Search } from 'lucide-react';

interface MediaLibraryViewProps {
  db: AppDatabaseState;
  currentUser: User;
  onUpdateDb: (updater: (prev: AppDatabaseState) => AppDatabaseState, syncMsg?: string) => void;
}

export const MediaLibraryView: React.FC<MediaLibraryViewProps> = ({
  db,
  currentUser,
  onUpdateDb,
}) => {
  const isStaff = currentUser.role === 'ADMIN' || currentUser.role === 'TEACHER';
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('ทั้งหมด');

  // News / File Permanent Upload to Google Drive & Sheet
  const [newsTitle, setNewsTitle] = useState('');
  const [newsCategory, setNewsCategory] = useState('ข่าวสาร / ประชาสัมพันธ์');
  const [newsDetails, setNewsDetails] = useState('');
  const [newsFile, setNewsFile] = useState<File | null>(null);
  const [uploadState, setUploadState] = useState<'idle' | 'uploading' | 'done' | 'error'>('idle');
  const [uploadMsg, setUploadMsg] = useState('');

  // Media Link Adder
  const [mediaTitle, setMediaTitle] = useState('');
  const [mediaCat, setMediaCat] = useState<MediaItem['category']>('YouTube');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaSubj, setMediaSubj] = useState(PRIMARY_SUBJECTS[11]);
  const [mediaGrade, setMediaGrade] = useState<GradeLevel>('ป.4');

  const handleNewsDriveUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsTitle.trim() || !newsFile) return;

    setUploadState('uploading');
    setUploadMsg('กำลังแปลงไฟล์เป็น Base64 และบันทึกลง Google Drive + Google Sheet...');
    try {
      const { base64, fileName, mimeType } = await fileToBase64(newsFile);
      const res = await uploadFileAndRecordToSheet({
        action: 'uploadNews',
        title: newsTitle.trim(),
        category: newsCategory,
        details: newsDetails.trim(),
        uploadedBy: currentUser.fullName,
        fileBase64: base64,
        fileName,
        mimeType,
      });

      const rec: NewsArchiveRecord = {
        id: `news_${Date.now()}`,
        title: newsTitle.trim(),
        category: newsCategory,
        details: newsDetails.trim(),
        fileName,
        mimeType,
        driveFileUrl: res.driveFileUrl,
        uploadedBy: currentUser.fullName,
        createdAt: new Date().toISOString(),
      };

      onUpdateDb(
        (prev) => ({
          ...prev,
          newsArchive: [rec, ...prev.newsArchive],
        }),
        'บันทึกข่าวและไฟล์ลง Google Drive + Sheet สำเร็จ'
      );
      setUploadState('done');
      setUploadMsg(res.message);
      setNewsTitle('');
      setNewsDetails('');
      setNewsFile(null);
    } catch (err: any) {
      setUploadState('error');
      setUploadMsg(err?.message || 'เกิดข้อผิดพลาดระหว่างอัปโหลด');
    }
  };

  const handleAddMediaLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mediaTitle.trim() || !mediaUrl.trim()) return;
    const item: MediaItem = {
      id: `med_${Date.now()}`,
      title: mediaTitle.trim(),
      category: mediaCat,
      subject: mediaSubj,
      gradeLevel: mediaGrade,
      url: mediaUrl.trim(),
      description: `สื่อการเรียนรู้วิชา${mediaSubj} (${mediaGrade})`,
      uploadedBy: currentUser.fullName,
      createdAt: new Date().toISOString(),
    };
    onUpdateDb((prev) => ({ ...prev, mediaLibrary: [item, ...prev.mediaLibrary] }), 'เพิ่มสื่อเข้าห้องสมุดแล้ว');
    setMediaTitle('');
    setMediaUrl('');
  };

  const studentGrade = getStudentGradeLevel(currentUser);
  const filteredMedia = db.mediaLibrary.filter((m) => {
    if (!isMediaVisibleToUser(m, currentUser)) return false;
    const matchCat = catFilter === 'ทั้งหมด' || m.category === catFilter;
    const matchText = !search.trim() || m.title.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchText;
  });
  const visibleNews = db.newsArchive.filter((n) => isNewsVisibleToUser(n, currentUser));

  return (
    <div className="space-y-6">
      <div className="liquid-glass glass-sheen rounded-3xl p-6">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <FolderOpen className="w-5 h-5 text-sky-600" /> ห้องสมุดสื่อดิจิทัล & ระบบอัปโหลดบันทึกข่าวลง Google Drive
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
          รวมสื่อ PDF, Video, Image, Audio, PowerPoint, Google Drive, YouTube และบันทึกข่าว/เอกสารลง Drive อัตโนมัติ
        </p>
      </div>

      {/* News & File Permanent Upload to Google Drive */}
      {isStaff && (
        <form onSubmit={handleNewsDriveUpload} className="liquid-glass rounded-3xl p-6 space-y-4">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <CloudUpload className="w-5 h-5 text-emerald-600" />
            บันทึกตัวอย่างข่าว / เอกสารลง Google Drive (แปลงไฟล์ Base64 + URLSearchParams)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={newsTitle}
              onChange={(e) => setNewsTitle(e.target.value)}
              placeholder="หัวข้อข่าว / ชื่อเอกสาร *"
              required
              className="px-3.5 py-2.5 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
            />
            <input
              type="text"
              value={newsCategory}
              onChange={(e) => setNewsCategory(e.target.value)}
              placeholder="หมวดหมู่"
              className="px-3.5 py-2.5 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <textarea
            rows={2}
            value={newsDetails}
            onChange={(e) => setNewsDetails(e.target.value)}
            placeholder="รายละเอียดข่าวหรือคำอธิบายเอกสาร..."
            className="w-full px-3.5 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="file"
              required
              onChange={(e) => setNewsFile(e.target.files?.[0] || null)}
              className="text-xs text-slate-700 dark:text-slate-300"
            />
            <button
              type="submit"
              disabled={uploadState === 'uploading'}
              className="btn-soft px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              {uploadState === 'uploading' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CloudUpload className="w-4 h-4" />}
              {uploadState === 'uploading' ? 'กำลังบันทึก...' : 'อัปโหลดลง Google Drive และบันทึกชีต'}
            </button>
          </div>
          {uploadMsg && (
            <div
              className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
                uploadState === 'done'
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-200'
                  : uploadState === 'uploading'
                  ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-200'
                  : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-200'
              }`}
            >
              {uploadState === 'done' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
              <span>{uploadMsg}</span>
            </div>
          )}
        </form>
      )}

      {/* Recorded News / Drive Files from Sheet */}
      {visibleNews.length > 0 && (
        <div className="liquid-glass rounded-3xl p-6 space-y-3">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
            คลังข่าวและไฟล์ที่บันทึกลง Google Drive ({visibleNews.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {visibleNews.map((n) => (
              <div key={n.id} className="p-4 rounded-2xl bg-white/75 dark:bg-slate-900/75 space-y-1">
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">{n.category}</p>
                <h4 className="font-display font-bold text-sm text-slate-900 dark:text-white">{n.title}</h4>
                <p className="text-xs text-slate-600 dark:text-slate-300">{n.details}</p>
                <div className="pt-1 flex items-center justify-between text-xs">
                  <span className="text-slate-500 truncate max-w-[180px]">{n.fileName}</span>
                  <a
                    href={n.driveFileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sky-600 font-semibold flex items-center gap-1 hover:underline"
                  >
                    เปิดไฟล์ <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Digital Library Search & Add */}
      <div className="liquid-glass rounded-3xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาสื่อการเรียนรู้..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs"
          >
            <option value="ทั้งหมด">ทุกประเภทสื่อ</option>
            {['PDF', 'Video', 'Image', 'Audio', 'PowerPoint', 'Google Drive', 'YouTube', 'URL', 'Interactive'].map(
              (c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              )
            )}
          </select>
        </div>

        {isStaff && (
          <form onSubmit={handleAddMediaLink} className="grid grid-cols-1 sm:grid-cols-6 gap-2 pt-2">
            <input
              type="text"
              value={mediaTitle}
              onChange={(e) => setMediaTitle(e.target.value)}
              placeholder="ชื่อสื่อ..."
              required
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <select
              value={mediaCat}
              onChange={(e) => setMediaCat(e.target.value as MediaItem['category'])}
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            >
              {['YouTube', 'Google Drive', 'PDF', 'Video', 'Image', 'Audio', 'PowerPoint', 'URL', 'Interactive'].map(
                (c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                )
              )}
            </select>
            <select
              value={mediaSubj}
              onChange={(e) => setMediaSubj(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            >
              {PRIMARY_SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={mediaGrade}
              onChange={(e) => setMediaGrade(e.target.value as GradeLevel)}
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            >
              {GRADE_LEVELS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              placeholder="URL สื่อ / ลิงก์ YouTube"
              required
              className="px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <button type="submit" className="btn-soft px-3 py-2 bg-sky-600 text-white text-xs font-semibold cursor-pointer">
              + เพิ่มสื่อ
            </button>
          </form>
        )}

        {filteredMedia.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            ยังไม่มีสื่อดิจิทัลสำหรับระดับชั้น {studentGrade || '-'} ในหมวดหมู่นี้
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredMedia.map((m) => (
              <div key={m.id} className="p-4 rounded-2xl bg-white/75 dark:bg-slate-900/75 space-y-1.5">
                <p className="text-xs font-semibold text-sky-700 dark:text-sky-300">
                  {m.category} · {m.subject} · {m.gradeLevel}
                </p>
                <h4 className="font-display font-bold text-sm text-slate-900 dark:text-white">{m.title}</h4>
                <p className="text-xs text-slate-600 dark:text-slate-300">{m.description}</p>
                <a
                  href={m.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline pt-1"
                >
                  เปิดใช้งานสื่อ <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
