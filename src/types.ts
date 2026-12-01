export type UserRole = 'ADMIN' | 'TEACHER' | 'STUDENT';

export type GradeLevel = 'ป.1' | 'ป.2' | 'ป.3' | 'ป.4' | 'ป.5' | 'ป.6';

export type AttendanceStatus = 'มาเรียน' | 'มาสาย' | 'ลา' | 'ขาดเรียน';

export type SubmissionStatus = 'ยังไม่ส่ง' | 'ส่งแล้ว' | 'ส่งล่าช้า' | 'ตรวจแล้ว';

export type LessonFormat =
  | 'ข้อความ'
  | 'รูปภาพ'
  | 'วิดีโอ'
  | 'YouTube'
  | 'PDF'
  | 'PowerPoint'
  | 'เสียง'
  | 'Interactive'
  | 'เกม'
  | 'จับคู่'
  | 'ลากวาง'
  | 'AI';

export interface User {
  id: string;
  username: string;
  password: string;
  role: UserRole;
  fullName: string;
  studentCode?: string;
  gradeLevel?: GradeLevel;
  classroom?: string;
  seatNo?: number;
  avatarColor?: string;
  status: 'active' | 'inactive';
  xp: number;
  badges: string[];
  createdAt: string;
}

export interface Classroom {
  id: string;
  name: string; // e.g., "ป.4/1"
  gradeLevel: GradeLevel;
  homeroomTeacher: string;
  academicYear: string;
  semester: string;
}

export interface QuizQuestion {
  id: string;
  type: 'multiple_choice' | 'true_false' | 'fill_blank' | 'matching' | 'ordering' | 'short_answer';
  question: string;
  options: string[];
  correctIndex: number;
  correctAnswerText?: string;
  explanation: string;
  points: number;
  imageUrl?: string;
}

export interface LessonVocabulary {
  term: string;
  meaning: string;
}

export interface InteractivePair {
  left: string;
  right: string;
}

export interface Lesson {
  id: string;
  unitId: string;
  order: number;
  title: string;
  format: LessonFormat;
  objectives: string;
  content: string;
  example: string;
  summary: string;
  activity: string;
  exercise: string;
  vocabulary: LessonVocabulary[];
  matchingPairs?: InteractivePair[];
  mediaUrl?: string;
  youtubeUrl?: string;
  durationMinutes: number;
  isPublished: boolean;
  questions: QuizQuestion[]; // 10 questions per lesson
}

export interface CourseUnit {
  id: string;
  courseId: string;
  order: number;
  title: string;
  description: string;
  lessons: Lesson[];
}

export interface Course {
  id: string;
  code: string;
  title: string;
  subject: string;
  gradeLevel: GradeLevel;
  academicYear: string;
  semester: string;
  teacherId: string;
  teacherName: string;
  description: string;
  objectives: string;
  indicators: string;
  hours: number;
  coverUrl: string;
  accentColor: string;
  isOpenForStudents: boolean; // นักเรียนเข้าเรียนได้เฉพาะวิชาที่ครูเปิดให้
  scheduleText: string;
  units: CourseUnit[];
}

export interface LearningProgress {
  id: string;
  studentId: string;
  courseId: string;
  unitId: string;
  lessonId: string;
  completed: boolean;
  preTestScore?: number;
  postTestScore?: number;
  quizTotal?: number;
  completedAt: string;
}

export interface QuizAttempt {
  id: string;
  studentId: string;
  studentName: string;
  courseId: string;
  lessonId: string;
  lessonTitle: string;
  score: number;
  total: number;
  passed: boolean;
  answers: number[];
  durationSeconds: number;
  submittedAt: string;
}

export interface WorksheetField {
  id: string;
  type: 'fill' | 'choice' | 'true_false' | 'matching' | 'ordering' | 'explain' | 'drawing';
  prompt: string;
  options?: string[];
  answerKey?: string;
  points: number;
}

export interface Worksheet {
  id: string;
  courseId: string;
  title: string;
  instructions: string;
  gradeLevel: GradeLevel;
  subject: string;
  totalPoints: number;
  fields: WorksheetField[];
  createdBy: string;
  createdAt: string;
}

export interface Assignment {
  id: string;
  courseId: string;
  unitTitle: string;
  classroom: string;
  gradeLevel: GradeLevel;
  title: string;
  description: string;
  answerKey: string;
  rubric: string;
  maxScore: number;
  assignedDate: string;
  dueDate: string;
  attachmentName?: string;
  attachmentUrl?: string;
  createdBy: string;
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  studentName: string;
  classroom: string;
  answerText: string;
  fileName?: string;
  fileMimeType?: string;
  fileUrl?: string;
  fileBase64Preview?: string;
  status: SubmissionStatus;
  submittedAt: string;
  aiSuggestedScore?: number;
  aiAnalysis?: {
    accuracySummary: string;
    errorAnalysis: string;
    strengths: string;
    improvementTips: string;
    studentFeedback: string;
  };
  teacherScore?: number;
  teacherFeedback?: string;
  confirmedByTeacher?: string;
  confirmedAt?: string;
}

export interface GradeHistoryEntry {
  id: string;
  submissionId: string;
  studentId: string;
  studentName: string;
  oldScore?: number;
  newScore: number;
  editedBy: string;
  editedAt: string;
  note: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  studentCode: string;
  classroom: string;
  courseId: string;
  courseTitle: string;
  date: string; // YYYY-MM-DD
  time: string;
  status: AttendanceStatus;
  note?: string;
}

export interface CertificateRecord {
  id: string;
  certNo: string;
  verifyCode: string;
  studentId: string;
  studentName: string;
  gradeLevel: GradeLevel;
  courseId: string;
  courseName: string;
  achievementLevel: string;
  scoreSummary: string;
  issuedDateThai: string;
  backgroundUrl: string;
  driveFileUrl?: string;
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  courseId?: string;
  gradeLevel?: GradeLevel;
  authorName: string;
  targetRole: 'ALL' | 'TEACHER' | 'STUDENT';
  createdAt: string;
}

export interface DiscussionMessage {
  id: string;
  courseId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  message: string;
  createdAt: string;
}

export interface MediaItem {
  id: string;
  title: string;
  category: 'PDF' | 'Video' | 'Image' | 'Audio' | 'PowerPoint' | 'Google Drive' | 'YouTube' | 'URL' | 'Interactive';
  subject: string;
  gradeLevel: GradeLevel;
  url: string;
  description: string;
  uploadedBy: string;
  createdAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string;
  type: 'ตารางเรียน' | 'วันส่งงาน' | 'วันสอบ' | 'กิจกรรม' | 'วันหยุด';
  courseId?: string;
  courseTitle?: string;
  gradeLevel?: GradeLevel;
  description: string;
}

export interface NewsArchiveRecord {
  id: string;
  title: string;
  category: string;
  details: string;
  gradeLevel?: GradeLevel;
  fileName: string;
  mimeType: string;
  driveFileUrl: string;
  uploadedBy: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  targetRole: 'ALL' | UserRole;
  gradeLevel?: GradeLevel;
  classroom?: string;
  read: boolean;
  createdAt: string;
}

export interface SchoolSettings {
  schoolName: string;
  academicYear: string;
  semester: string;
  certificateBackgroundUrl: string;
  certificateBackgroundDriveUrl?: string;
  themeMode: 'light' | 'dark';
}

export interface AppDatabaseState {
  school: SchoolSettings;
  users: User[];
  classrooms: Classroom[];
  courses: Course[];
  progress: LearningProgress[];
  quizAttempts: QuizAttempt[];
  worksheets: Worksheet[];
  assignments: Assignment[];
  submissions: Submission[];
  gradeHistory: GradeHistoryEntry[];
  attendance: AttendanceRecord[];
  certificates: CertificateRecord[];
  announcements: Announcement[];
  discussions: DiscussionMessage[];
  mediaLibrary: MediaItem[];
  calendarEvents: CalendarEvent[];
  newsArchive: NewsArchiveRecord[];
  notifications: NotificationItem[];
}

export type WallpaperCategory =
  | 'Aurora'
  | 'Apple Style'
  | 'macOS Inspired'
  | 'iOS Inspired'
  | 'Space'
  | 'Nature'
  | 'Ocean'
  | 'Mountains'
  | 'Abstract'
  | 'Liquid'
  | 'Neon'
  | 'Cyberpunk'
  | 'AI Generated'
  | 'Minimal'
  | 'Dark Wallpaper'
  | 'Light Wallpaper'
  | 'Uploaded';

export type WallpaperTransitionType =
  | 'crossfade'
  | 'blur'
  | 'zoom-in'
  | 'zoom-out'
  | 'ken-burns'
  | 'liquid'
  | 'soft-fade'
  | 'aurora';

export type AutoChangeInterval =
  | 'off'
  | '5s'
  | '15s'
  | '30s'
  | '1m'
  | '5m'
  | '15m'
  | '30m'
  | '1h'
  | '6h'
  | '12h'
  | 'daily'
  | 'on-startup';

export interface WallpaperItem {
  id: string;
  name: string;
  category: WallpaperCategory;
  url: string;
  accentColor: string;
  tone: 'light' | 'dark' | 'sunset' | 'nature';
  isUploaded?: boolean;
  allowDownload?: boolean;
}

export interface WallpaperConfig {
  currentWallpaperId: string;
  favorites: string[];
  history: string[];
  autoChangeEnabled: boolean;
  autoChangeInterval: AutoChangeInterval;
  timeBasedEnabled: boolean;
  randomMode: boolean;
  transitionType: WallpaperTransitionType;
  blurAmount: number; // 0 - 24
  brightness: number; // 50 - 130
  overlayOpacity: number; // 0 - 65
  dynamicThemeMatching: boolean;
  applyUploadedAutomatically: boolean;
}
