import { AppDatabaseState } from '../types';

export const APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbwdUDqaev1bHxpfl6QjPZ4jkA1K6_vq2JtF5XI-HyDmCSYSJauvlvoY638ADYS7FZCUjg/exec';
export const SHEET_ID = '1s35hbYboujz34hGbB4TqRfHtWARGqTXGb77idiErZ-4';
export const FOLDER_ID = '1Y8gQn0Fpd_fVOm9Knsy_mwNK6wmU4ejQ';

export interface SyncStatus {
  state: 'idle' | 'saving' | 'loading' | 'success' | 'error';
  message: string;
  lastSyncedAt?: string;
}

export async function fileToBase64(file: File): Promise<{ base64: string; fileName: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve({
        base64,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
      });
    };
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์ได้'));
    reader.readAsDataURL(file);
  });
}

/**
 * Fetch state ONLY from Google Sheet via Apps Script (?action=getAll).
 * Never returns seed defaults or stale localStorage snapshots.
 */
export async function fetchDatabaseFromGoogleSheet(): Promise<{
  source: 'google_sheet' | 'empty' | 'error';
  data: AppDatabaseState | null;
  message: string;
}> {
  try {
    const res = await fetch(
      `/api/gs?action=getAll&sheetId=${encodeURIComponent(SHEET_ID)}&_t=${Date.now()}`,
      {
        method: 'GET',
        cache: 'no-store',
      }
    );
    const json = await res.json();
    if (res.ok && json && json.status === 'success' && json.data) {
      return {
        source: 'google_sheet',
        data: json.data as AppDatabaseState,
        message: 'โหลดข้อมูลจากฐานข้อมูล Google Sheet เรียบร้อยแล้ว',
      };
    }
    if (json && json.status === 'empty') {
      return {
        source: 'empty',
        data: null,
        message: 'ยังไม่มีข้อมูลใน Google Sheet',
      };
    }
    return {
      source: 'error',
      data: null,
      message: json?.message || 'ไม่สามารถดึงข้อมูลจาก Google Sheet ได้',
    };
  } catch (err: any) {
    return {
      source: 'error',
      data: null,
      message: err?.message || 'ไม่สามารถเชื่อมต่อฐานข้อมูล Google Sheet ได้',
    };
  }
}

/**
 * Send structured payload + optional base64 file to Apps Script via backend URLSearchParams proxy.
 */
export async function postToAppsScript(payload: Record<string, string>): Promise<{
  ok: boolean;
  fileUrl?: string;
  data?: any;
  message: string;
}> {
  const response = await fetch('/api/gs', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    cache: 'no-store',
    body: JSON.stringify({
      sheetId: SHEET_ID,
      folderId: FOLDER_ID,
      ...payload,
    }),
  });

  const json = await response.json();
  if (!response.ok || json.status !== 'success') {
    return {
      ok: false,
      message: json?.message || 'ไม่สามารถบันทึกข้อมูลลง Google Sheet ได้',
    };
  }
  return {
    ok: true,
    fileUrl: json.fileUrl || json.url || json.driveUrl || undefined,
    data: json,
    message: json.message || 'บันทึกข้อมูลลง Google Sheet สำเร็จ',
  };
}

export async function syncStateToGoogleSheet(state: AppDatabaseState): Promise<{
  ok: boolean;
  message: string;
}> {
  try {
    const result = await postToAppsScript({
      action: 'saveState',
      stateJson: JSON.stringify(state),
      updatedAt: new Date().toISOString(),
    });
    return {
      ok: result.ok,
      message: result.ok ? 'บันทึกข้อมูลลง Google Sheet สำเร็จ' : result.message,
    };
  } catch (err: any) {
    return {
      ok: false,
      message: err?.message || 'ไม่สามารถบันทึกข้อมูลลง Google Sheet ได้',
    };
  }
}

export async function uploadFileAndRecordToSheet(options: {
  action: 'uploadNews' | 'uploadSubmission' | 'uploadCertificate' | 'uploadCertBackground' | 'uploadMedia';
  title: string;
  category?: string;
  details?: string;
  studentName?: string;
  courseName?: string;
  certNo?: string;
  verifyCode?: string;
  uploadedBy?: string;
  fileBase64: string;
  fileName: string;
  mimeType: string;
}): Promise<{
  ok: boolean;
  driveFileUrl: string;
  message: string;
}> {
  const cleanBase64 = options.fileBase64.includes(',')
    ? options.fileBase64.split(',')[1]
    : options.fileBase64;

  const result = await postToAppsScript({
    action: options.action,
    title: options.title,
    category: options.category || '',
    details: options.details || '',
    studentName: options.studentName || '',
    courseName: options.courseName || '',
    certNo: options.certNo || '',
    verifyCode: options.verifyCode || '',
    uploadedBy: options.uploadedBy || '',
    fileBase64: cleanBase64,
    fileName: options.fileName,
    mimeType: options.mimeType,
    timestamp: new Date().toISOString(),
  });

  const fallbackDataUrl = `data:${options.mimeType};base64,${cleanBase64}`;
  return {
    ok: result.ok,
    driveFileUrl: result.fileUrl || fallbackDataUrl,
    message: result.fileUrl
      ? 'บันทึกไฟล์ลง Google Drive และบันทึกลิงก์ลง Google Sheet สำเร็จ'
      : result.ok
      ? 'บันทึกข้อมูลลง Google Sheet เรียบร้อยแล้ว'
      : result.message,
  };
}
