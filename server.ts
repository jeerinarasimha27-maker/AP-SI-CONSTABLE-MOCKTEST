import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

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
