import 'dotenv/config';
import crypto from 'crypto';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { initializeApp, getApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { GoogleGenAI } from '@google/genai';
import {
  calculateXpBreakdown,
  computeNextStreak,
  getLevelForXp,
  getLocalDayKey,
} from './src/lib/astraEngine.ts';
import { ASTRA_WEAPONS_BY_ID } from './src/data/astraConfig.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const DEVELOPER_EMAIL = 'jeerinarasimha27@gmail.com';
const MAX_VIDEO_BYTES = 150 * 1024 * 1024; // 150 MB
const MAX_THUMBNAIL_BYTES = 5 * 1024 * 1024; // 5 MB

const UPLOADS_ROOT = path.resolve(__dirname, 'uploads');
const VIDEO_UPLOAD_DIR = path.resolve(UPLOADS_ROOT, 'videos');
const THUMB_UPLOAD_DIR = path.resolve(UPLOADS_ROOT, 'thumbnails');
fs.mkdirSync(VIDEO_UPLOAD_DIR, { recursive: true });
fs.mkdirSync(THUMB_UPLOAD_DIR, { recursive: true });

const VIDEO_EXT_BY_MIME: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/x-m4v': 'm4v',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'video/ogg': 'ogg',
};

const VIDEO_MIME_BY_EXT: Record<string, string> = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  ogg: 'video/ogg',
};

const THUMB_EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const THUMB_MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

const ALLOWED_VIDEO_FILE_REGEX = /^vid-\d{10,16}-[a-f0-9]{16,32}\.(mp4|webm|mov|m4v|ogg)$/;
const ALLOWED_THUMB_FILE_REGEX = /^thm-\d{10,16}-[a-f0-9]{16,32}\.(jpg|jpeg|png|webp)$/;

function loadFirebaseProjectId(): string {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as { projectId?: string };
    return typeof parsed.projectId === 'string' ? parsed.projectId : '';
  } catch {
    return '';
  }
}

const firebaseProjectId = loadFirebaseProjectId();
const adminApp = firebaseProjectId
  ? getApps().length
    ? getApp()
    : initializeApp({ projectId: firebaseProjectId })
  : null;

function resolveSafeFile(baseDir: string, fileName: string): string | null {
  const resolved = path.resolve(baseDir, fileName);
  if (!resolved.startsWith(baseDir + path.sep)) return null;
  return resolved;
}

function safeUnlink(filePath: string | null | undefined): void {
  if (!filePath) return;
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch {
    // Best-effort cleanup
  }
}

function readHeaderBytes(filePath: string, count = 16): Buffer {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.alloc(count);
    const bytesRead = fs.readSync(fd, buf, 0, count, 0);
    return buf.subarray(0, bytesRead);
  } finally {
    fs.closeSync(fd);
  }
}

function isValidVideoSignature(filePath: string, ext: string): boolean {
  try {
    const header = readHeaderBytes(filePath, 16);
    if (header.length < 4) return false;
    if (ext === 'webm') {
      return header[0] === 0x1a && header[1] === 0x45 && header[2] === 0xdf && header[3] === 0xa3;
    }
    if (ext === 'ogg') {
      return header.subarray(0, 4).toString('ascii') === 'OggS';
    }
    if (ext === 'mp4' || ext === 'm4v' || ext === 'mov') {
      if (header.length < 8) return false;
      const box = header.subarray(4, 8).toString('ascii');
      return ['ftyp', 'moov', 'mdat', 'wide', 'free', 'skip', 'pnot'].includes(box);
    }
    return false;
  } catch {
    return false;
  }
}

function isValidImageSignature(filePath: string, ext: string): boolean {
  try {
    const header = readHeaderBytes(filePath, 16);
    if (header.length < 4) return false;
    if (ext === 'jpg' || ext === 'jpeg') {
      return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    }
    if (ext === 'png') {
      return (
        header.length >= 8 &&
        header[0] === 0x89 &&
        header[1] === 0x50 &&
        header[2] === 0x4e &&
        header[3] === 0x47
      );
    }
    if (ext === 'webp') {
      return (
        header.length >= 12 &&
        header.subarray(0, 4).toString('ascii') === 'RIFF' &&
        header.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    }
    return false;
  } catch {
    return false;
  }
}

function resolveExtensionFromFile(
  file: Express.Multer.File,
  mimeMap: Record<string, string>,
  allowedExts: Set<string>,
): string | null {
  const fromMime = mimeMap[file.mimetype?.toLowerCase() ?? ''];
  if (fromMime) return fromMime;
  const rawExt = path.extname(file.originalname || '').toLowerCase().replace(/^\./, '');
  if (allowedExts.has(rawExt)) return rawExt;
  return null;
}

async function requireDeveloperAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!adminApp) {
    res.status(503).json({ error: 'Authentication verification is not configured on the server.' });
    return;
  }
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sign in with the verified developer account to upload videos.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Missing authentication token.' });
    return;
  }
  try {
    const decoded = await getAuth(adminApp).verifyIdToken(token);
    const email = decoded.email?.toLowerCase() ?? '';
    if (!decoded.email_verified || email !== DEVELOPER_EMAIL.toLowerCase()) {
      res.status(403).json({ error: 'Only the verified developer account can manage video files.' });
      return;
    }
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
}

async function requireSignedInUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (!adminApp) {
    res.status(503).json({ error: 'Authentication verification is not configured on the server.' });
    return;
  }
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sign in required to calculate verified XP rewards.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Missing authentication token.' });
    return;
  }
  try {
    const decoded = await getAuth(adminApp).verifyIdToken(token);
    if (!decoded.uid) {
      res.status(401).json({ error: 'Invalid user session.' });
      return;
    }
    res.locals.verifiedUid = decoded.uid;
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
}

const videoStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, VIDEO_UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = resolveExtensionFromFile(
      file,
      VIDEO_EXT_BY_MIME,
      new Set(['mp4', 'webm', 'mov', 'm4v', 'ogg']),
    );
    if (!ext) {
      cb(new Error('Unsupported video format. Upload an MP4, WebM, MOV, M4V, or OGG file.'), '');
      return;
    }
    const token = crypto.randomBytes(12).toString('hex');
    cb(null, `vid-${Date.now()}-${token}.${ext}`);
  },
});

const thumbStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, THUMB_UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = resolveExtensionFromFile(
      file,
      THUMB_EXT_BY_MIME,
      new Set(['jpg', 'jpeg', 'png', 'webp']),
    );
    if (!ext) {
      cb(new Error('Unsupported image format. Upload a JPG, PNG, or WebP cover image.'), '');
      return;
    }
    const normalizedExt = ext === 'jpeg' ? 'jpg' : ext;
    const token = crypto.randomBytes(12).toString('hex');
    cb(null, `thm-${Date.now()}-${token}.${normalizedExt}`);
  },
});

const uploadVideoMiddleware = multer({
  storage: videoStorage,
  limits: { fileSize: MAX_VIDEO_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = resolveExtensionFromFile(
      file,
      VIDEO_EXT_BY_MIME,
      new Set(['mp4', 'webm', 'mov', 'm4v', 'ogg']),
    );
    if (!ext) {
      cb(new Error('Unsupported video format. Upload an MP4, WebM, MOV, M4V, or OGG file.'));
      return;
    }
    cb(null, true);
  },
});

const uploadThumbMiddleware = multer({
  storage: thumbStorage,
  limits: { fileSize: MAX_THUMBNAIL_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = resolveExtensionFromFile(
      file,
      THUMB_EXT_BY_MIME,
      new Set(['jpg', 'jpeg', 'png', 'webp']),
    );
    if (!ext) {
      cb(new Error('Unsupported image format. Upload a JPG, PNG, or WebP cover image.'));
      return;
    }
    cb(null, true);
  },
});

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const message = err instanceof Error ? err.message : String(err);
      const isTransient =
        message.includes('429') ||
        message.includes('503') ||
        message.includes('500') ||
        message.includes('ECONNRESET') ||
        message.includes('timeout');
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 1000 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : 'Unexpected server error.';
  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return { status: 500, message: raw };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('403') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'API key validation failed. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'API quota limit reached temporarily. Please wait a moment and retry this chunk.',
    };
  }
  return { status: 502, message: raw };
}

const extractionSchema = {
  type: 'object',
  properties: {
    detectedPaperTitle: {
      type: 'string',
      description: 'Title of the exam paper if visible on these pages, else empty string.',
    },
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          questionNumber: {
            type: 'integer',
            description: 'Original question number printed in the paper.',
          },
          section: {
            type: 'string',
            description:
              'Subject or section name (reuse matching names from existingSections whenever applicable).',
          },
          topic: {
            type: 'string',
            description:
              'Specific concept or sub-topic (e.g., Compound Interest, Syllogisms, Seating Arrangement, Constitutional Amendments, Monetary Policy).',
          },
          difficulty: {
            type: 'string',
            description: 'Estimated difficulty: Easy, Medium, or Hard.',
          },
          text: {
            type: 'string',
            description:
              'Exact verbatim question stem including any statements (I, II, A, B, C), directions, or lists. Use newlines cleanly.',
          },
          options: {
            type: 'array',
            items: { type: 'string' },
            description: 'Exact verbatim options in order (without A./B./1./2. prefixes).',
          },
          correctOptionIndex: {
            type: 'integer',
            description: '0-based index of the correct option (0=A, 1=B, 2=C, 3=D, 4=E).',
          },
          answerSource: {
            type: 'string',
            description: "'key' if answer was explicitly marked/printed in the document, else 'solved'.",
          },
          explanation: {
            type: 'string',
            description: 'Concise, accurate step-by-step derivation or factual reasoning.',
          },
          hasDiagram: {
            type: 'boolean',
            description: 'True if this question references a visual figure, matrix, chart, or geometric diagram.',
          },
          diagramNote: {
            type: 'string',
            description: 'Brief text description or table representation of the diagram if present, else empty string.',
          },
        },
        required: [
          'questionNumber',
          'section',
          'topic',
          'difficulty',
          'text',
          'options',
          'correctOptionIndex',
          'answerSource',
          'explanation',
          'hasDiagram',
          'diagramNote',
        ],
      },
    },
  },
  required: ['detectedPaperTitle', 'questions'],
};

const explanationSchema = {
  type: 'object',
  properties: {
    steps: {
      type: 'array',
      items: { type: 'string' },
      description: 'Ordered step-by-step solution lines.',
    },
    coreConcept: {
      type: 'string',
      description: 'Key formula, rule, or factual principle tested.',
    },
    commonMistake: {
      type: 'string',
      description: 'Why students commonly pick the wrong distractor.',
    },
    shortcut: {
      type: 'string',
      description: 'Faster exam technique or elimination tip if applicable.',
    },
  },
  required: ['steps', 'coreConcept', 'commonMistake', 'shortcut'],
};

const app = express();
app.use(express.json({ limit: '25mb' }));

function handleMulterUpload(
  middleware: express.RequestHandler,
  maxLabel: string,
): express.RequestHandler {
  return (req, res, next) => {
    middleware(req, res, (err: unknown) => {
      if (!err) {
        next();
        return;
      }
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          res.status(413).json({ error: `File is too large. Maximum allowed size is ${maxLabel}.` });
          return;
        }
        res.status(400).json({ error: err.message });
        return;
      }
      const message = err instanceof Error ? err.message : 'File upload failed.';
      res.status(400).json({ error: message });
    });
  };
}

app.post(
  '/api/upload-video',
  requireDeveloperAuth,
  handleMulterUpload(uploadVideoMiddleware.single('video'), '150 MB'),
  (req, res) => {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'Select a video file to upload.' });
    }
    const ext = path.extname(file.filename).toLowerCase().replace(/^\./, '');
    if (!ALLOWED_VIDEO_FILE_REGEX.test(file.filename) || !isValidVideoSignature(file.path, ext)) {
      safeUnlink(file.path);
      return res.status(400).json({
        error: 'This file does not look like a valid MP4, WebM, MOV, M4V, or OGG video.',
      });
    }
    return res.status(201).json({
      url: `/api/videos/${file.filename}`,
      fileName: file.filename,
      sizeBytes: file.size,
      mimeType: VIDEO_MIME_BY_EXT[ext] || 'video/mp4',
    });
  },
);

app.post(
  '/api/upload-thumbnail',
  requireDeveloperAuth,
  handleMulterUpload(uploadThumbMiddleware.single('thumbnail'), '5 MB'),
  (req, res) => {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'Select a cover image file to upload.' });
    }
    const ext = path.extname(file.filename).toLowerCase().replace(/^\./, '');
    if (!ALLOWED_THUMB_FILE_REGEX.test(file.filename) || !isValidImageSignature(file.path, ext)) {
      safeUnlink(file.path);
      return res.status(400).json({
        error: 'This file does not look like a valid JPG, PNG, or WebP image.',
      });
    }
    return res.status(201).json({
      url: `/api/thumbnails/${file.filename}`,
      fileName: file.filename,
      sizeBytes: file.size,
      mimeType: THUMB_MIME_BY_EXT[ext] || 'image/jpeg',
    });
  },
);

app.get('/api/videos/:fileName', (req, res) => {
  const fileName = req.params.fileName || '';
  if (!ALLOWED_VIDEO_FILE_REGEX.test(fileName)) {
    return res.status(404).end();
  }
  const resolved = resolveSafeFile(VIDEO_UPLOAD_DIR, fileName);
  if (!resolved || !fs.existsSync(resolved)) {
    return res.status(404).json({ error: 'Video file not found on the server.' });
  }
  const ext = path.extname(fileName).toLowerCase().replace(/^\./, '');
  res.setHeader('Content-Type', VIDEO_MIME_BY_EXT[ext] || 'application/octet-stream');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  return res.sendFile(resolved, { acceptRanges: true });
});

app.get('/api/thumbnails/:fileName', (req, res) => {
  const fileName = req.params.fileName || '';
  if (!ALLOWED_THUMB_FILE_REGEX.test(fileName)) {
    return res.status(404).end();
  }
  const resolved = resolveSafeFile(THUMB_UPLOAD_DIR, fileName);
  if (!resolved || !fs.existsSync(resolved)) {
    return res.status(404).end();
  }
  const ext = path.extname(fileName).toLowerCase().replace(/^\./, '');
  res.setHeader('Content-Type', THUMB_MIME_BY_EXT[ext] || 'application/octet-stream');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  return res.sendFile(resolved);
});

app.delete('/api/video-media/:kind/:fileName', requireDeveloperAuth, (req, res) => {
  const { kind, fileName } = req.params;
  if (kind === 'videos' && ALLOWED_VIDEO_FILE_REGEX.test(fileName)) {
    const resolved = resolveSafeFile(VIDEO_UPLOAD_DIR, fileName);
    safeUnlink(resolved);
    return res.json({ ok: true });
  }
  if (kind === 'thumbnails' && ALLOWED_THUMB_FILE_REGEX.test(fileName)) {
    const resolved = resolveSafeFile(THUMB_UPLOAD_DIR, fileName);
    safeUnlink(resolved);
    return res.json({ ok: true });
  }
  return res.status(400).json({ error: 'Invalid media identifier.' });
});

app.post('/api/extract-questions', async (req, res) => {
  try {
    const {
      fileBase64,
      mimeType,
      rawText,
      pageStart,
      pageEnd,
      existingSections,
    } = req.body as {
      fileBase64?: string;
      mimeType?: string;
      rawText?: string;
      pageStart?: number;
      pageEnd?: number;
      existingSections?: string[];
    };

    if (!fileBase64 && (!rawText || !rawText.trim())) {
      return res.status(400).json({ error: 'Provide either a PDF/image file chunk or question text.' });
    }

    const ai = getAiClient();
    const sectionsHint =
      Array.isArray(existingSections) && existingSections.length > 0
        ? `Existing section names to reuse consistently when appropriate: ${existingSections.join(', ')}.`
        : 'Assign clear, standardized section names (e.g., Quantitative Aptitude, Logical Reasoning, Data Interpretation, History & Culture, Indian Economy, Polity & Governance, Geography & Environment, Current Affairs, English Language).';

    const pageHint =
      typeof pageStart === 'number' && typeof pageEnd === 'number'
        ? `This input covers pages ${pageStart} to ${pageEnd} of the exam paper.`
        : '';

    const systemInstruction = `You are a high-precision competitive exam paper digitizer.
Extract EVERY complete multiple-choice question visible in the provided content verbatim, preserving original question numbering, statements (e.g., I/II/A/B/C), tables, equations, and exact option wording.
- Do NOT invent, skip, summarize, or paraphrase questions.
- Strip leading markers like "1.", "a)", "(A)" from inside individual option strings.
- If a paper includes both English and another language (bilingual), keep the English text clearly (preserving exact numbers/terms).
- If a question has an answer printed in the file, set answerSource="key" and use it. Otherwise solve it carefully with mathematical and factual rigor and set answerSource="solved".
- If a question is cut off across page edges with missing options, skip that incomplete stub only if options are completely absent.
- ${sectionsHint}
- ${pageHint}
- If no questions exist on these pages (e.g., cover page or blank instructions page), return an empty questions array.`;

    const inputBlocks: Array<
      | { type: 'document'; mime_type: string; data: string }
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    > = [];

    if (fileBase64 && mimeType) {
      const cleaned = fileBase64.includes(',') ? fileBase64.split(',')[1] : fileBase64;
      if (mimeType === 'application/pdf') {
        inputBlocks.push({
          type: 'document',
          mime_type: 'application/pdf',
          data: cleaned,
        });
      } else if (mimeType.startsWith('image/')) {
        inputBlocks.push({
          type: 'image',
          mime_type: mimeType,
          data: cleaned,
        });
      } else {
        return res.status(400).json({ error: `Unsupported MIME type: ${mimeType}` });
      }
      inputBlocks.push({
        type: 'text',
        text: 'Extract all complete MCQs from this document chunk accurately following the schema.',
      });
    } else if (rawText) {
      inputBlocks.push({
        type: 'text',
        text: `Extract all complete MCQs from the following exam paper text accurately following the schema:\n\n${rawText}`,
      });
    }

    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: 'gemini-helium',
        input: inputBlocks,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'medium',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: extractionSchema,
        },
        store: false,
      }),
    );

    const output = interaction.output_text?.trim();
    if (!output) {
      return res.status(502).json({ error: 'Empty response received from extraction service.' });
    }

    const parsed = JSON.parse(output) as {
      detectedPaperTitle?: string;
      questions?: Array<Record<string, unknown>>;
    };

    return res.json({
      detectedPaperTitle: parsed.detectedPaperTitle ?? '',
      questions: Array.isArray(parsed.questions) ? parsed.questions : [],
    });
  } catch (err) {
    const mapped = mapGeminiError(err);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/explain-question', async (req, res) => {
  try {
    const { questionText, options, correctOptionIndex, selectedOptionIndex, section, topic } =
      req.body as {
        questionText?: string;
        options?: string[];
        correctOptionIndex?: number;
        selectedOptionIndex?: number | null;
        section?: string;
        topic?: string;
      };

    if (!questionText || !Array.isArray(options) || typeof correctOptionIndex !== 'number') {
      return res.status(400).json({ error: 'Invalid question payload.' });
    }

    const ai = getAiClient();
    const labels = ['A', 'B', 'C', 'D', 'E', 'F'];
    const formattedOptions = options
      .map((opt, idx) => `${labels[idx] || idx + 1}) ${opt}`)
      .join('\n');
    const selectedLabel =
      typeof selectedOptionIndex === 'number' && selectedOptionIndex >= 0
        ? `${labels[selectedOptionIndex]}) ${options[selectedOptionIndex] ?? ''}`
        : 'Unattempted';
    const correctLabel = `${labels[correctOptionIndex]}) ${options[correctOptionIndex] ?? ''}`;

    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: 'gemini-helium',
        input: `Subject: ${section ?? 'General'}\nTopic: ${topic ?? 'General'}\n\nQuestion:\n${questionText}\n\nOptions:\n${formattedOptions}\n\nCorrect Answer: ${correctLabel}\nStudent Selected: ${selectedLabel}\n\nProvide a crisp, accurate step-by-step explanation, the core concept, why the student's distractor (or common trap) happens, and a faster exam shortcut.`,
        system_instruction:
          'You are an experienced competitive exam mentor. Keep steps clear, precise, and free of fluff. Verify arithmetic and factual accuracy.',
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: explanationSchema,
        },
        store: false,
      }),
    );

    const output = interaction.output_text?.trim();
    if (!output) {
      return res.status(502).json({ error: 'Empty explanation response.' });
    }

    return res.json(JSON.parse(output));
  } catch (err) {
    const mapped = mapGeminiError(err);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/astra/calculate-xp', requireSignedInUser, (req, res) => {
  const body = (req.body ?? {}) as {
    correct?: unknown;
    incorrect?: unknown;
    unattempted?: unknown;
    consecutiveBlocks?: unknown;
    bestConsecutiveCorrect?: unknown;
    previousTotalXp?: unknown;
    lastStudyDate?: unknown;
    currentStreak?: unknown;
    longestStreak?: unknown;
    isMockCompletion?: unknown;
  };

  const toSafeInt = (val: unknown, min: number, max: number): number => {
    const n = typeof val === 'number' && Number.isFinite(val) ? Math.floor(val) : 0;
    return Math.max(min, Math.min(max, n));
  };

  const correct = toSafeInt(body.correct, 0, 250);
  const incorrect = toSafeInt(body.incorrect, 0, 250);
  const unattempted = toSafeInt(body.unattempted, 0, 250);
  if (correct + incorrect + unattempted > 250) {
    return res.status(400).json({ error: 'Question counts exceed the maximum allowed per paper.' });
  }

  const maxPossibleBlocks = Math.floor(correct / 5);
  const consecutiveBlocks = toSafeInt(body.consecutiveBlocks, 0, maxPossibleBlocks);
  const bestConsecutiveCorrect = toSafeInt(body.bestConsecutiveCorrect, 0, correct);
  const previousTotalXp = toSafeInt(body.previousTotalXp, 0, 1000000);
  const currentStreakInput = toSafeInt(body.currentStreak, 0, 3650);
  const longestStreakInput = toSafeInt(body.longestStreak, 0, 3650);
  const lastStudyDate =
    typeof body.lastStudyDate === 'string' && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(body.lastStudyDate)
      ? body.lastStudyDate
      : '';

  const todayKey = getLocalDayKey(new Date());
  const streak = computeNextStreak(lastStudyDate, currentStreakInput, longestStreakInput, todayKey);
  const attempted = correct + incorrect;
  const accuracy = attempted > 0 ? Math.round((correct / attempted) * 1000) / 10 : 0;

  const breakdown = calculateXpBreakdown({
    correct,
    incorrect,
    unattempted,
    accuracy,
    consecutiveBlocks,
    bestConsecutiveCorrect,
    awardSevenDayStreak: streak.isSevenDayMilestone,
    isMockCompletion: body.isMockCompletion !== false,
  });

  const previousLevel = getLevelForXp(previousTotalXp);
  const nextTotalXp = Math.max(0, Math.min(1000000, previousTotalXp + breakdown.totalXpDelta));
  const nextLevel = getLevelForXp(nextTotalXp);
  const unlockedWeapon = ASTRA_WEAPONS_BY_ID[nextLevel.weaponId];

  return res.json({
    uid: res.locals.verifiedUid,
    breakdown,
    streak,
    previousTotalXp,
    nextTotalXp,
    previousLevel: previousLevel.level,
    nextLevel: nextLevel.level,
    title: nextLevel.title,
    unlockedWeaponId: unlockedWeapon.id,
    leveledUp: nextLevel.level > previousLevel.level,
  });
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ExamBench server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
