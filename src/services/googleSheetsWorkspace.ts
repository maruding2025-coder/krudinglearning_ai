import { AppDatabaseState } from '../types';

export interface DriveSpreadsheetItem {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface SheetTabMeta {
  sheetId: number;
  title: string;
  rowCount?: number;
  columnCount?: number;
}

export interface SpreadsheetMetadata {
  spreadsheetId: string;
  title: string;
  spreadsheetUrl?: string;
  sheets: SheetTabMeta[];
}

const STATE_FILE_NAME = 'kruding_app_state.json';

function quoteSheetName(sheetTitle: string): string {
  return `'${sheetTitle.replace(/'/g, "''")}'`;
}

async function parseGoogleError(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    const msg = data?.error?.message || data?.message;
    if (res.status === 401) {
      return 'สิทธิ์การเชื่อมต่อ Google หมดอายุ กรุณาเข้าสู่ระบบด้วย Google ใหม่อีกครั้ง';
    }
    if (res.status === 403) {
      return `ไม่มีสิทธิ์เข้าถึงไฟล์หรือ API นี้ (${msg || '403 Forbidden'})`;
    }
    return msg || fallback;
  } catch {
    return fallback;
  }
}

export async function listDriveSpreadsheets(
  accessToken: string
): Promise<DriveSpreadsheetItem[]> {
  const query = encodeURIComponent(
    "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false"
  );
  const fields = encodeURIComponent('files(id,name,modifiedTime,webViewLink)');
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&orderBy=modifiedTime desc&pageSize=30&fields=${fields}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error(await parseGoogleError(res, 'ไม่สามารถดึงรายการ Google Sheets จาก Drive ได้'));
  }
  const data = await res.json();
  return Array.isArray(data.files) ? data.files : [];
}

export async function getSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetMetadata> {
  const fields = encodeURIComponent(
    'spreadsheetId,spreadsheetUrl,properties.title,sheets.properties(sheetId,title,gridProperties)'
  );
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=${fields}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error(await parseGoogleError(res, 'ไม่สามารถอ่านโครงสร้างไฟล์ Google Sheet ได้'));
  }
  const data = await res.json();
  const sheets: SheetTabMeta[] = Array.isArray(data.sheets)
    ? data.sheets.map((s: any) => ({
        sheetId: s.properties?.sheetId ?? 0,
        title: s.properties?.title || 'Untitled',
        rowCount: s.properties?.gridProperties?.rowCount,
        columnCount: s.properties?.gridProperties?.columnCount,
      }))
    : [];

  return {
    spreadsheetId: data.spreadsheetId || spreadsheetId,
    title: data.properties?.title || 'Google Spreadsheet',
    spreadsheetUrl: data.spreadsheetUrl,
    sheets,
  };
}

export async function readSheetValues(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  rangeA1 = 'A1:Z200'
): Promise<string[][]> {
  const fullRange = `${quoteSheetName(sheetTitle)}!${rangeA1}`;
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(fullRange)}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error(await parseGoogleError(res, `ไม่สามารถอ่านข้อมูลแท็บ ${sheetTitle} ได้`));
  }
  const data = await res.json();
  return Array.isArray(data.values) ? data.values : [];
}

export async function ensureSheetTabsExist(
  accessToken: string,
  spreadsheetId: string,
  tabTitles: string[]
): Promise<SpreadsheetMetadata> {
  const meta = await getSpreadsheetMetadata(accessToken, spreadsheetId);
  const existingNames = new Set(meta.sheets.map((s) => s.title));
  const missing = tabTitles.filter((t) => !existingNames.has(t));

  if (missing.length > 0) {
    const requests = missing.map((title) => ({
      addSheet: {
        properties: { title },
      },
    }));
    const res = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        spreadsheetId
      )}:batchUpdate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ requests }),
      }
    );
    if (!res.ok) {
      throw new Error(await parseGoogleError(res, 'ไม่สามารถสร้างแท็บใหม่ใน Google Sheet ได้'));
    }
    return getSpreadsheetMetadata(accessToken, spreadsheetId);
  }
  return meta;
}

export async function writeValuesToSheetTab(
  accessToken: string,
  spreadsheetId: string,
  tabTitle: string,
  rows: (string | number | boolean)[][]
): Promise<void> {
  await ensureSheetTabsExist(accessToken, spreadsheetId, [tabTitle]);
  const clearRange = `${quoteSheetName(tabTitle)}!A:Z`;
  const clearRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(clearRange)}:clear`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    }
  );
  if (!clearRes.ok) {
    throw new Error(await parseGoogleError(clearRes, `ไม่สามารถล้างข้อมูลเดิมในแท็บ ${tabTitle} ได้`));
  }

  if (rows.length === 0) return;

  const updateRange = `${quoteSheetName(tabTitle)}!A1`;
  const updateRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(updateRange)}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        range: updateRange,
        majorDimension: 'ROWS',
        values: rows,
      }),
    }
  );
  if (!updateRes.ok) {
    throw new Error(await parseGoogleError(updateRes, `ไม่สามารถเขียนข้อมูลลงแท็บ ${tabTitle} ได้`));
  }
}

export async function readAppStateViaSheetsApi(
  accessToken: string,
  spreadsheetId: string,
  folderId?: string
): Promise<{ data: AppDatabaseState | null; sourceTab: string }> {
  const meta = await getSpreadsheetMetadata(accessToken, spreadsheetId);
  const hasAppStateTab = meta.sheets.some((s) => s.title === 'App_State');

  if (hasAppStateTab) {
    const rows = await readSheetValues(accessToken, spreadsheetId, 'App_State', 'A1:C500');
    if (rows.length >= 2) {
      const jsonStr = rows
        .slice(1)
        .map((r) => String(r[2] || ''))
        .join('');
      if (jsonStr && jsonStr.trim().startsWith('{')) {
        return {
          data: JSON.parse(jsonStr) as AppDatabaseState,
          sourceTab: 'App_State (Google Sheets API)',
        };
      }
    }
  }

  if (folderId) {
    const q = encodeURIComponent(
      `'${folderId}' in parents and name='${STATE_FILE_NAME}' and trashed=false`
    );
    const listRes = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime desc&pageSize=1&fields=files(id,name,modifiedTime)`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    if (listRes.ok) {
      const listData = await listRes.json();
      const fileId = listData?.files?.[0]?.id;
      if (fileId) {
        const mediaRes = await fetch(
          `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        );
        if (mediaRes.ok) {
          const text = await mediaRes.text();
          if (text && text.trim().startsWith('{')) {
            return {
              data: JSON.parse(text) as AppDatabaseState,
              sourceTab: `${STATE_FILE_NAME} (Google Drive API)`,
            };
          }
        }
      }
    }
  }

  return { data: null, sourceTab: '' };
}

async function upsertStateFileInDrive(
  accessToken: string,
  folderId: string,
  stateJson: string
): Promise<void> {
  const q = encodeURIComponent(
    `'${folderId}' in parents and name='${STATE_FILE_NAME}' and trashed=false`
  );
  const listRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime desc&fields=files(id,name)`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!listRes.ok) return;
  const listData = await listRes.json();
  const files: { id: string }[] = Array.isArray(listData.files) ? listData.files : [];

  if (files.length > 0) {
    const primaryId = files[0].id;
    await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(
        primaryId
      )}?uploadType=media`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'text/plain; charset=UTF-8',
        },
        body: stateJson,
      }
    );
  } else {
    const boundary = `kruding_boundary_${Date.now()}`;
    const metadataPart = JSON.stringify({
      name: STATE_FILE_NAME,
      parents: [folderId],
      mimeType: 'text/plain',
    });
    const body =
      `--${boundary}\r\n` +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      `${metadataPart}\r\n` +
      `--${boundary}\r\n` +
      'Content-Type: text/plain; charset=UTF-8\r\n\r\n' +
      `${stateJson}\r\n` +
      `--${boundary}--`;

    await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    });
  }
}

export async function syncFullStateViaSheetsApi(
  accessToken: string,
  spreadsheetId: string,
  folderId: string,
  state: AppDatabaseState
): Promise<{ updatedAt: string }> {
  const nowIso = new Date().toISOString();
  const stateJson = JSON.stringify(state);
  const chunkSize = 45000;
  const stateRows: (string | number | boolean)[][] = [['Key', 'UpdatedAt', 'ChunkData']];

  for (let i = 0; i < stateJson.length; i += chunkSize) {
    const idx = stateRows.length - 1;
    stateRows.push([
      `STATE_${idx}`,
      idx === 0 ? nowIso : '',
      stateJson.slice(i, i + chunkSize),
    ]);
  }

  await ensureSheetTabsExist(accessToken, spreadsheetId, ['App_State', 'Users', 'Certificates']);
  await writeValuesToSheetTab(accessToken, spreadsheetId, 'App_State', stateRows);

  const userRows: (string | number | boolean)[][] = [
    ['ID', 'Username', 'Role', 'FullName', 'StudentCode', 'GradeLevel', 'Classroom', 'XP', 'Status'],
    ...state.users.map((u) => [
      u.id || '',
      u.username || '',
      u.role || '',
      u.fullName || '',
      u.studentCode || '',
      u.gradeLevel || '',
      u.classroom || '',
      u.xp ?? 0,
      u.status || 'active',
    ]),
  ];
  await writeValuesToSheetTab(accessToken, spreadsheetId, 'Users', userRows);

  const certRows: (string | number | boolean)[][] = [
    ['CertNo', 'VerifyCode', 'StudentName', 'GradeLevel', 'CourseName', 'Achievement', 'IssuedDate', 'DriveUrl'],
    ...state.certificates.map((c) => [
      c.certNo || '',
      c.verifyCode || '',
      c.studentName || '',
      c.gradeLevel || '',
      c.courseName || '',
      c.achievementLevel || '',
      c.issuedDateThai || '',
      c.driveFileUrl || '',
    ]),
  ];
  await writeValuesToSheetTab(accessToken, spreadsheetId, 'Certificates', certRows);

  if (folderId) {
    try {
      await upsertStateFileInDrive(accessToken, folderId, stateJson);
    } catch (driveErr) {
      console.warn('Optional Drive JSON mirror update failed:', driveErr);
    }
  }

  return { updatedAt: nowIso };
}
