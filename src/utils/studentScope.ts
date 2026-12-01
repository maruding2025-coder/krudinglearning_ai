import {
  Announcement,
  Assignment,
  CalendarEvent,
  CertificateRecord,
  Course,
  GradeLevel,
  MediaItem,
  NewsArchiveRecord,
  NotificationItem,
  User,
  Worksheet,
} from '../types';

/**
 * Resolve a student's grade level strictly from their profile (`gradeLevel` or `classroom`).
 */
export function getStudentGradeLevel(user: User | null | undefined): GradeLevel | undefined {
  if (!user || user.role !== 'STUDENT') return undefined;
  if (user.gradeLevel) return user.gradeLevel;
  const match = user.classroom?.match(/ป\.[1-6]/);
  return match ? (match[0] as GradeLevel) : undefined;
}

/**
 * Checks whether text mentions explicit grade levels (e.g., "ป.4" or "ป.4–ป.6").
 * If explicit grade levels are mentioned and NONE of them include `studentGrade`, returns true.
 */
export function textTargetsOnlyOtherGrades(
  text: string | undefined,
  studentGrade: GradeLevel
): boolean {
  if (!text) return false;
  const studentNum = Number(studentGrade.replace('ป.', ''));

  // Handle grade ranges like "ป.4–ป.6" or "ป.1-ป.3"
  const rangeRegex = /ป\.([1-6])\s*[–\-~]\s*ป\.([1-6])/g;
  const coveredGrades = new Set<number>();
  let rangeMatch: RegExpExecArray | null;
  while ((rangeMatch = rangeRegex.exec(text)) !== null) {
    const start = Number(rangeMatch[1]);
    const end = Number(rangeMatch[2]);
    const lo = Math.min(start, end);
    const hi = Math.max(start, end);
    for (let g = lo; g <= hi; g++) {
      coveredGrades.add(g);
    }
  }

  // Handle individual mentions like "ป.4", "ป.5"
  const singleRegex = /ป\.([1-6])/g;
  let singleMatch: RegExpExecArray | null;
  while ((singleMatch = singleRegex.exec(text)) !== null) {
    coveredGrades.add(Number(singleMatch[1]));
  }

  if (coveredGrades.size === 0) return false;
  return !coveredGrades.has(studentNum);
}

export function isCourseVisibleToUser(course: Course, user: User): boolean {
  if (user.role !== 'STUDENT') return true;
  const studentGrade = getStudentGradeLevel(user);
  if (!studentGrade) return false;
  return course.isOpenForStudents && course.gradeLevel === studentGrade;
}

export function isAssignmentVisibleToUser(asg: Assignment, user: User): boolean {
  if (user.role !== 'STUDENT') return true;
  const studentGrade = getStudentGradeLevel(user);
  if (!studentGrade) return false;
  return asg.gradeLevel === studentGrade;
}

export function isWorksheetVisibleToUser(ws: Worksheet, user: User): boolean {
  if (user.role !== 'STUDENT') return true;
  const studentGrade = getStudentGradeLevel(user);
  if (!studentGrade) return false;
  return ws.gradeLevel === studentGrade;
}

export function isMediaVisibleToUser(item: MediaItem, user: User): boolean {
  if (user.role !== 'STUDENT') return true;
  const studentGrade = getStudentGradeLevel(user);
  if (!studentGrade) return false;
  return item.gradeLevel === studentGrade;
}

export function isCalendarEventVisibleToUser(
  ev: CalendarEvent,
  user: User,
  courses: Course[]
): boolean {
  if (user.role !== 'STUDENT') return true;
  const studentGrade = getStudentGradeLevel(user);
  if (!studentGrade) return false;

  if (ev.gradeLevel) return ev.gradeLevel === studentGrade;
  if (ev.courseId) {
    const course = courses.find((c) => c.id === ev.courseId);
    if (course) return course.isOpenForStudents && course.gradeLevel === studentGrade;
  }
  const combined = [ev.title, ev.courseTitle, ev.description].filter(Boolean).join(' ');
  return !textTargetsOnlyOtherGrades(combined, studentGrade);
}

export function isAnnouncementVisibleToUser(
  ann: Announcement,
  user: User,
  courses: Course[]
): boolean {
  if (user.role !== 'STUDENT') return true;
  if (ann.targetRole === 'TEACHER') return false;
  const studentGrade = getStudentGradeLevel(user);
  if (!studentGrade) return false;

  if (ann.gradeLevel) return ann.gradeLevel === studentGrade;
  if (ann.courseId) {
    const course = courses.find((c) => c.id === ann.courseId);
    if (course) return course.gradeLevel === studentGrade;
  }
  const combined = `${ann.title} ${ann.message}`;
  return !textTargetsOnlyOtherGrades(combined, studentGrade);
}

export function isNotificationVisibleToUser(n: NotificationItem, user: User): boolean {
  if (n.targetRole !== 'ALL' && n.targetRole !== user.role) return false;
  if (user.role !== 'STUDENT') return true;
  const studentGrade = getStudentGradeLevel(user);
  if (!studentGrade) return false;

  if (n.gradeLevel && n.gradeLevel !== studentGrade) return false;
  if (n.classroom && !n.classroom.startsWith(studentGrade)) return false;
  return !textTargetsOnlyOtherGrades(`${n.title} ${n.message}`, studentGrade);
}

export function isNewsVisibleToUser(news: NewsArchiveRecord, user: User): boolean {
  if (user.role !== 'STUDENT') return true;
  const studentGrade = getStudentGradeLevel(user);
  if (!studentGrade) return false;
  if (news.gradeLevel) return news.gradeLevel === studentGrade;
  return !textTargetsOnlyOtherGrades(`${news.title} ${news.category} ${news.details}`, studentGrade);
}

export function isCertificateVisibleToUser(cert: CertificateRecord, user: User): boolean {
  if (user.role !== 'STUDENT') return true;
  const studentGrade = getStudentGradeLevel(user);
  if (cert.studentId !== user.id) return false;
  return !studentGrade || cert.gradeLevel === studentGrade;
}
