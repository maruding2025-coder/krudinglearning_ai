import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbwdUDqaev1bHxpfl6QjPZ4jkA1K6_vq2JtF5XI-HyDmCSYSJauvlvoY638ADYS7FZCUjg/exec';
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'kruding_db.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));
  app.use(express.urlencoded({ extended: true, limit: '25mb' }));

  // AI readiness check (never exposes key)
  app.get('/api/ai/status', (_req, res) => {
    const configured = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== '');
    res.json({ configured });
  });

  // AI Lesson Studio: Generate complete primary school lesson package
  app.post('/api/ai/generate-lesson', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY ใน Settings > Secrets ของระบบ กรุณาเพิ่ม API Key เพื่อเปิดใช้งานผู้ช่วยสอน AI',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const {
      subject,
      gradeLevel,
      topic,
      objectives,
      duration,
      teachingStyle,
      studentLevel,
      activityType,
      mediaType,
    } = req.body || {};

    try {
      const prompt = `สร้างชุดบทเรียนและแผนการจัดการเรียนรู้ภาษาไทยสำหรับนักเรียนระดับประถมศึกษา ${gradeLevel || 'ป.4'}
รายวิชา: ${subject || 'คอมพิวเตอร์'}
หัวข้อ: ${topic || 'การเรียนรู้ดิจิทัล'}
จุดประสงค์: ${objectives || 'นักเรียนสามารถเข้าใจและประยุกต์ใช้ความรู้ได้อย่างถูกต้อง'}
เวลาเรียน: ${duration || '50 นาที'}
รูปแบบการสอน: ${teachingStyle || 'Active Learning'}
ความสามารถของผู้เรียน: ${studentLevel || 'คละความสามารถ'}
รูปแบบกิจกรรม: ${activityType || 'กิจกรรมกลุ่มและใบงาน'}
รูปแบบสื่อ: ${mediaType || 'สไลด์และใบความรู้'}

กรุณาปรับภาษาให้อ่านง่าย สนุก อบอุ่น เหมาะกับเด็กประถมศึกษา พร้อมแบบทดสอบปรนัย 4 ตัวเลือก จำนวน 10 ข้อ พร้อมเฉลยและคำอธิบาย`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'คุณคือผู้เชี่ยวชาญด้านเทคโนโลยีการศึกษาและครูประถมศึกษามืออาชีพ ออกแบบบทเรียนภาษาไทยที่ถูกต้อง เข้าใจง่าย มีตัวอย่างชัดเจน และเป็นมิตรกับเด็กประถมศึกษา',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              lessonTitle: { type: Type.STRING },
              lessonPlan: { type: Type.STRING },
              knowledgeSheet: { type: Type.STRING },
              summary: { type: Type.STRING },
              slidesOutline: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    slideTitle: { type: Type.STRING },
                    bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                },
              },
              vocabulary: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    term: { type: Type.STRING },
                    meaning: { type: Type.STRING },
                  },
                },
              },
              activeLearningActivity: { type: Type.STRING },
              worksheetTasks: { type: Type.ARRAY, items: { type: Type.STRING } },
              gameIdea: { type: Type.STRING },
              infographicOutline: { type: Type.STRING },
              rubric: { type: Type.STRING },
              remedialActivity: { type: Type.STRING },
              enrichmentActivity: { type: Type.STRING },
              quizQuestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const raw = (response.text || '{}').trim();
      const parsed = JSON.parse(raw);
      res.json({ success: true, data: parsed });
    } catch (err: any) {
      console.error('Gemini lesson error:', err);
      res.status(500).json({
        error: err?.message || 'เกิดข้อผิดพลาดในการเรียกใช้ Gemini AI',
      });
    }
  });

  // AI Assignment Generator
  app.post('/api/ai/generate-assignment', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY ใน Settings > Secrets ของระบบ กรุณาเพิ่ม API Key ก่อนใช้งาน AI',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const { subject, gradeLevel, unitTitle, topic, maxScore } = req.body || {};
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `ออกแบบภาระงาน/ใบงานสำหรับนักเรียนประถมศึกษา ${gradeLevel || 'ป.4'} วิชา ${subject || 'คอมพิวเตอร์'} หน่วย ${unitTitle || ''} เรื่อง ${topic || ''} คะแนนเต็ม ${maxScore || 10} คะแนน`,
        config: {
          systemInstruction:
            'สร้างคำสั่งงานที่ชัดเจน สนุก เหมาะกับเด็กประถม พร้อมเกณฑ์การให้คะแนนและแนวคำตอบสำหรับครู',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              answerKey: { type: Type.STRING },
              rubric: { type: Type.STRING },
            },
          },
        },
      });
      const parsed = JSON.parse((response.text || '{}').trim());
      res.json({ success: true, data: parsed });
    } catch (err: any) {
      console.error('Gemini assignment error:', err);
      res.status(500).json({ error: err?.message || 'ไม่สามารถสร้างภาระงานด้วย AI ได้' });
    }
  });

  // AI Grading Assistant (supports text and/or image base64, teacher always confirms final score)
  app.post('/api/ai/grade-submission', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY ใน Settings > Secrets ของระบบ กรุณาเพิ่ม API Key ก่อนใช้งาน AI ตรวจงาน',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const {
      assignmentTitle,
      assignmentDescription,
      answerKey,
      rubric,
      maxScore,
      gradeLevel,
      studentAnswer,
      imageBase64,
      imageMimeType,
    } = req.body || {};

    try {
      const promptText = `ช่วยวิเคราะห์และเสนอคะแนนเบื้องต้นสำหรับงานของนักเรียนระดับประถมศึกษา (${gradeLevel || 'ป.4'})
ชื่องาน: ${assignmentTitle || ''}
คำชี้แจง: ${assignmentDescription || ''}
แนวคำตอบของครู: ${answerKey || 'พิจารณาตามความถูกต้อง ความคิดสร้างสรรค์ และความตั้งใจ'}
เกณฑ์การให้คะแนน: ${rubric || `คะแนนเต็ม ${maxScore || 10} คะแนน`}
คะแนนเต็ม: ${maxScore || 10}
คำตอบของนักเรียน: ${studentAnswer || '(นักเรียนแนบไฟล์/ภาพประกอบ)'}

โปรดประเมินอย่างยุติธรรม ให้กำลังใจแบบครูประถมศึกษา และระบุจุดแข็ง จุดที่ควรพัฒนา และคำแนะนำสำหรับนักเรียน`;

      const parts: any[] = [];
      if (imageBase64 && imageMimeType && imageMimeType.startsWith('image/')) {
        const cleanBase64 = String(imageBase64).includes(',')
          ? String(imageBase64).split(',')[1]
          : String(imageBase64);
        parts.push({
          inlineData: {
            mimeType: imageMimeType,
            data: cleanBase64,
          },
        });
      }
      parts.push({ text: promptText });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction:
            'คุณคือผู้ช่วยครูประถมศึกษา AI วิเคราะห์คำตอบของนักเรียนเพื่อเสนอคะแนนและข้อเสนอแนะให้ครูตรวจสอบและยืนยันขั้นสุดท้าย',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              suggestedScore: { type: Type.NUMBER },
              accuracySummary: { type: Type.STRING },
              errorAnalysis: { type: Type.STRING },
              strengths: { type: Type.STRING },
              improvementTips: { type: Type.STRING },
              studentFeedback: { type: Type.STRING },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim());
      res.json({ success: true, data: parsed });
    } catch (err: any) {
      console.error('Gemini grading error:', err);
      res.status(500).json({ error: err?.message || 'เกิดข้อผิดพลาดในการตรวจงานด้วย AI' });
    }
  });

  // Google Apps Script Proxy (Google Sheet Only — Strict Source of Truth)
  app.get('/api/gs', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    const query = new URLSearchParams(req.query as Record<string, string>).toString();
    try {
      const upstream = await fetch(`${APPS_SCRIPT_URL}?${query}`, {
        method: 'GET',
        redirect: 'follow',
        cache: 'no-store',
      });
      const text = await upstream.text();
      try {
        const json = JSON.parse(text);
        if (json && json.status === 'success' && json.data) {
          fs.writeFileSync(DB_FILE, JSON.stringify(json.data, null, 2), 'utf-8');
          res.json(json);
          return;
        }
        if (json && json.status === 'empty') {
          res.json({ status: 'empty', message: 'ยังไม่มีข้อมูลใน Google Sheet', data: null });
          return;
        }
        res.status(502).json({
          status: 'error',
          message: json?.message || 'ไม่สามารถอ่านข้อมูลจาก Google Sheet ได้',
        });
      } catch {
        res.status(502).json({
          status: 'error',
          message: 'การตอบกลับจาก Google Apps Script ไม่ใช่ JSON กรุณาตรวจสอบการ Deploy Web App',
        });
      }
    } catch (err: any) {
      res.status(502).json({
        status: 'error',
        message: err?.message || 'ไม่สามารถเชื่อมต่อฐานข้อมูล Google Sheet ได้',
      });
    }
  });

  app.post('/api/gs', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    const bodyObj = req.body || {};
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(bodyObj)) {
      if (value !== undefined && value !== null) {
        params.append(key, typeof value === 'string' ? value : JSON.stringify(value));
      }
    }

    try {
      const upstream = await fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        },
        body: params.toString(),
        redirect: 'follow',
        cache: 'no-store',
      });
      const text = await upstream.text();
      try {
        const json = JSON.parse(text);
        if (json && json.status === 'success' && bodyObj.action === 'saveState' && bodyObj.stateJson) {
          const parsed =
            typeof bodyObj.stateJson === 'string'
              ? JSON.parse(bodyObj.stateJson)
              : bodyObj.stateJson;

          // Verify Google Apps Script actually persisted stateJson (not just updatedAt)
          try {
            const verifyUrl = `${APPS_SCRIPT_URL}?action=getAll&sheetId=${encodeURIComponent(
              String(bodyObj.sheetId || '')
            )}&_t=${Date.now()}`;
            const verifyRes = await fetch(verifyUrl, {
              method: 'GET',
              redirect: 'follow',
              cache: 'no-store',
            });
            const verifyText = await verifyRes.text();
            const verifyJson = JSON.parse(verifyText);
            if (verifyJson && verifyJson.status === 'success' && verifyJson.data) {
              const remote = verifyJson.data;
              const matches =
                remote?.school?.schoolName === parsed?.school?.schoolName &&
                remote?.school?.academicYear === parsed?.school?.academicYear &&
                remote?.school?.semester === parsed?.school?.semester &&
                (remote?.users?.length ?? -1) === (parsed?.users?.length ?? -2) &&
                (remote?.certificates?.length ?? -1) === (parsed?.certificates?.length ?? -2) &&
                (remote?.courses?.length ?? -1) === (parsed?.courses?.length ?? -2) &&
                (remote?.assignments?.length ?? -1) === (parsed?.assignments?.length ?? -2) &&
                (remote?.submissions?.length ?? -1) === (parsed?.submissions?.length ?? -2) &&
                (remote?.attendance?.length ?? -1) === (parsed?.attendance?.length ?? -2) &&
                (remote?.quizAttempts?.length ?? -1) === (parsed?.quizAttempts?.length ?? -2) &&
                (remote?.worksheets?.length ?? -1) === (parsed?.worksheets?.length ?? -2) &&
                (remote?.announcements?.length ?? -1) === (parsed?.announcements?.length ?? -2) &&
                (remote?.users || []).map((u: any) => u.id).join(',') ===
                  (parsed?.users || []).map((u: any) => u.id).join(',') &&
                (remote?.certificates || []).map((c: any) => c.id).join(',') ===
                  (parsed?.certificates || []).map((c: any) => c.id).join(',');

              if (!matches) {
                res.status(502).json({
                  status: 'error',
                  message:
                    'Google Apps Script ยังไม่บันทึกข้อมูลล่าสุดลง Google Sheet (พบข้อมูลเดิมค้างอยู่ กรุณาอัปเดตโค้ด Code.gs ในแท็บซิงค์ Google Sheet แล้ว Deploy ใหม่)',
                });
                return;
              }
            }
          } catch (verifyErr) {
            console.error('Google Sheet write verification failed:', verifyErr);
          }

          try {
            fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), 'utf-8');
          } catch (e) {
            console.error('Local mirror write failed:', e);
          }
        }
        res.status(json?.status === 'error' ? 502 : 200).json(json);
      } catch {
        res.status(502).json({
          status: 'error',
          httpStatus: upstream.status,
          message: 'Google Apps Script ไม่สามารถบันทึกข้อมูลลง Google Sheet ได้',
          raw: text.slice(0, 300),
        });
      }
    } catch (err: any) {
      res.status(502).json({
        status: 'error',
        message: err?.message || 'การส่งข้อมูลไปยัง Google Apps Script ล้มเหลว',
      });
    }
  });

  // Vite middleware in development, static serve in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KRUDING SMART CLASS server running on http://localhost:${PORT}`);
  });
}

startServer();
