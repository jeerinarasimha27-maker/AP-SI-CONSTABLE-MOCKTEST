import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  FileUp,
  Image as ImageIcon,
  KeyRound,
  Loader2,
  Play,
  Plus,
  Save,
  Square,
  Trash2,
} from 'lucide-react';
import type {
  Difficulty,
  ExamCategory,
  ExamPaper,
  ExamTestType,
  PaperPattern,
  Question,
} from '../types/exam';
import { applyAnswerKey, parseAnswerKeyText } from '../lib/answerKeyParser';
import { getPaperCategory, getPaperTestType } from '../lib/storage';
import {
  AP_CONSTABLE_SUBJECTS,
  AP_SI_SUBJECTS,
  ATTACHED_SI_PDF_PATH,
  EXAM_TEST_TYPE_SHORT,
  TG_POLICE_SUBJECTS,
} from '../data/blueprintPaper';

interface ImportPaperViewProps {
  initialPaper: ExamPaper | null;
  defaultCategory?: ExamCategory;
  defaultTestType?: ExamTestType;
  defaultSubjectTag?: string;
  preloadAttachedPdf?: boolean;
  onSavePaper: (paper: ExamPaper, startImmediately: boolean) => void;
  onCancel: () => void;
}

type ImportTab = 'pdf' | 'images' | 'text' | 'json';

function arrayBufferToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

function normalizeQuestion(raw: Record<string, unknown>, fallbackNum: number): Question {
  const options = Array.isArray(raw.options)
    ? raw.options.map((o) => String(o).trim()).filter(Boolean)
    : ['Option A', 'Option B', 'Option C', 'Option D'];
  const rawIdx = typeof raw.correctOptionIndex === 'number' ? raw.correctOptionIndex : 0;
  const safeIdx = Math.max(0, Math.min(options.length - 1, Math.floor(rawIdx)));
  const rawDiff = String(raw.difficulty ?? 'Medium');
  const difficulty: Difficulty =
    rawDiff === 'Easy' || rawDiff === 'Hard' ? rawDiff : 'Medium';
  const rawSource = String(raw.answerSource ?? 'solved');
  const answerSource =
    rawSource === 'key' || rawSource === 'manual' ? rawSource : 'solved';
  const questionNumber =
    typeof raw.questionNumber === 'number' && Number.isFinite(raw.questionNumber) && raw.questionNumber > 0
      ? Math.floor(raw.questionNumber)
      : fallbackNum;

  return {
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${questionNumber}`,
    questionNumber,
    section: String(raw.section ?? 'General').trim() || 'General',
    topic: String(raw.topic ?? 'General').trim() || 'General',
    difficulty,
    text: String(raw.text ?? '').trim(),
    options: options.length >= 2 ? options : ['Option A', 'Option B', 'Option C', 'Option D'],
    correctOptionIndex: safeIdx,
    answerSource,
    explanation: String(raw.explanation ?? '').trim(),
    hasDiagram: Boolean(raw.hasDiagram),
    diagramNote: String(raw.diagramNote ?? '').trim(),
  };
}

function mergeQuestionsByNumber(existing: Question[], incoming: Question[]): Question[] {
  const byNum = new Map<number, Question>();
  for (const q of existing) {
    byNum.set(q.questionNumber, q);
  }
  for (const q of incoming) {
    if (!q.text) continue;
    byNum.set(q.questionNumber, q);
  }
  return Array.from(byNum.values()).sort((a, b) => a.questionNumber - b.questionNumber);
}

const DEFAULT_PATTERN: PaperPattern = {
  durationMinutes: 180,
  marksPerCorrect: 1,
  negativeMarks: 0.25,
  shuffleQuestions: false,
  shuffleOptions: false,
  instructions:
    'Read every question carefully before answering. Negative marking applies to incorrect answers. Unattempted questions carry zero marks.',
};

export const ImportPaperView: React.FC<ImportPaperViewProps> = ({
  initialPaper,
  defaultCategory = 'ap-si',
  defaultTestType = 'full-mock',
  defaultSubjectTag = '',
  preloadAttachedPdf = false,
  onSavePaper,
  onCancel,
}) => {
  const [activeTab, setActiveTab] = useState<ImportTab>('pdf');
  const [title, setTitle] = useState(initialPaper?.title ?? '');
  const [description, setDescription] = useState(initialPaper?.description ?? '');
  const [examCategory, setExamCategory] = useState<ExamCategory>(() =>
    initialPaper ? getPaperCategory(initialPaper) : defaultCategory,
  );
  const [testType, setTestType] = useState<ExamTestType>(() =>
    initialPaper ? getPaperTestType(initialPaper) : defaultTestType,
  );
  const [subjectTag, setSubjectTag] = useState<string>(
    initialPaper?.subjectTag ?? defaultSubjectTag,
  );
  const [pattern, setPattern] = useState<PaperPattern>(
    initialPaper?.pattern ?? {
      ...DEFAULT_PATTERN,
      durationMinutes:
        defaultTestType === 'full-mock' || defaultTestType === 'pyq'
          ? 180
          : defaultTestType === 'sectional'
            ? 45
            : 25,
      negativeMarks: 0,
    },
  );
  const [questions, setQuestions] = useState<Question[]>(initialPaper?.questions ?? []);

  // PDF chunking state
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfTotalPages, setPdfTotalPages] = useState<number>(0);
  const [pageStart, setPageStart] = useState<number>(1);
  const [pageEnd, setPageEnd] = useState<number>(1);
  const [pagesPerBatch, setPagesPerBatch] = useState<number>(3);
  const pdfDocRef = useRef<PDFDocument | null>(null);
  const cancelRef = useRef(false);

  // Image / Text / JSON inputs
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [rawTextInput, setRawTextInput] = useState('');
  const [jsonInput, setJsonInput] = useState('');

  // Progress / Errors
  const [isExtracting, setIsExtracting] = useState(false);
  const [progressLabel, setProgressLabel] = useState('');
  const [progressPercent, setProgressPercent] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Answer key patcher
  const [showKeyPatcher, setShowKeyPatcher] = useState(false);
  const [answerKeyText, setAnswerKeyText] = useState('');

  // Question list filter & editing
  const [sectionFilter, setSectionFilter] = useState('ALL');
  const [editingId, setEditingId] = useState<string | null>(null);

  const sectionsList = useMemo(
    () => Array.from(new Set(questions.map((q) => q.section))),
    [questions],
  );

  const filteredQuestions = useMemo(() => {
    if (sectionFilter === 'ALL') return questions;
    return questions.filter((q) => q.section === sectionFilter);
  }, [questions, sectionFilter]);

  const handlePdfSelected = async (file: File | null) => {
    setErrorMsg(null);
    setStatusMsg(null);
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
      const count = doc.getPageCount();
      pdfDocRef.current = doc;
      setPdfFile(file);
      setPdfTotalPages(count);
      setPageStart(1);
      setPageEnd(count);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' '));
      }
      setStatusMsg(`Loaded ${file.name} (${count} pages). Ready for chunked extraction.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Could not open PDF: ${err.message}`
          : 'Could not read the selected PDF file.',
      );
    }
  };

  const handleLoadAttachedPdf = async () => {
    setErrorMsg(null);
    setStatusMsg('Loading attached AP SI Prelims Mock Test - 7 PDF…');
    try {
      const resp = await fetch(ATTACHED_SI_PDF_PATH);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const blob = await resp.blob();
      const buffer = await blob.arrayBuffer();
      const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
      const count = doc.getPageCount();
      pdfDocRef.current = doc;
      setPdfFile(new File([blob], 'AP_SI_Prelims_Mock_Test_7.pdf', { type: 'application/pdf' }));
      setPdfTotalPages(count);
      setPageStart(count >= 3 ? 3 : 1);
      setPageEnd(count >= 63 ? 63 : count);
      setPagesPerBatch(3);
      setTitle('AP SI Prelims Mock Test - 7 (Set B-1)');
      setExamCategory('ap-si');
      setTestType('full-mock');
      setSubjectTag('');
      setDescription(
        '200 questions across 8 sections (Arithmetic, Reasoning, General Science, Geography, Indian Polity, History, Indian Economy, Current Affairs). 180 minutes, +1 mark per correct answer, no negative marking.',
      );
      setPattern({
        durationMinutes: 180,
        marksPerCorrect: 1,
        negativeMarks: 0,
        shuffleQuestions: false,
        shuffleOptions: false,
        instructions:
          'This test contains 200 questions to be answered in 180 minutes. One mark is awarded for every correct answer. There are NO negative marks. In case of translation ambiguity, the English text is final.',
      });
      setStatusMsg(
        `Loaded attached AP SI PDF (${count} pages). Range auto-set to pages 3–63 (Q1–Q200), +1 / 0 marking, 180 min. Click "Extract Questions from PDF" to begin.`,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Could not load attached PDF: ${err.message}`
          : 'Could not load attached PDF.',
      );
    }
  };

  useEffect(() => {
    if (preloadAttachedPdf) {
      void handleLoadAttachedPdf();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preloadAttachedPdf]);

  const handleExtractPdf = async () => {
    const doc = pdfDocRef.current;
    if (!doc) {
      setErrorMsg('Select a PDF file first.');
      return;
    }
    const start = Math.max(1, Math.min(pdfTotalPages, pageStart));
    const end = Math.max(start, Math.min(pdfTotalPages, pageEnd));
    const batchSize = Math.max(1, Math.min(6, pagesPerBatch));

    cancelRef.current = false;
    setIsExtracting(true);
    setErrorMsg(null);
    setStatusMsg(null);

    const batches: Array<{ s: number; e: number }> = [];
    for (let p = start; p <= end; p += batchSize) {
      batches.push({ s: p, e: Math.min(end, p + batchSize - 1) });
    }

    let runningQuestions = [...questions];
    let extractedCount = 0;

    try {
      for (let i = 0; i < batches.length; i++) {
        if (cancelRef.current) {
          setStatusMsg(`Extraction stopped at batch ${i} of ${batches.length}. Saved ${extractedCount} questions extracted so far.`);
          break;
        }
        const { s, e } = batches[i];
        setProgressLabel(`Extracting pages ${s}–${e} of ${end} (batch ${i + 1}/${batches.length})…`);
        setProgressPercent(Math.round((i / batches.length) * 100));

        const chunkDoc = await PDFDocument.create();
        const indices: number[] = [];
        for (let p = s; p <= e; p++) {
          indices.push(p - 1);
        }
        const copiedPages = await chunkDoc.copyPages(doc, indices);
        copiedPages.forEach((page) => chunkDoc.addPage(page));
        const chunkBytes = await chunkDoc.save();
        const fileBase64 = arrayBufferToBase64(chunkBytes);

        const existingSections = Array.from(new Set(runningQuestions.map((q) => q.section)));

        const resp = await fetch('/api/extract-questions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileBase64,
            mimeType: 'application/pdf',
            pageStart: s,
            pageEnd: e,
            existingSections,
          }),
        });

        const payload = (await resp.json()) as {
          error?: string;
          detectedPaperTitle?: string;
          questions?: Array<Record<string, unknown>>;
        };

        if (!resp.ok) {
          throw new Error(payload.error || `Failed on pages ${s}–${e} (HTTP ${resp.status}).`);
        }

        if (payload.detectedPaperTitle && !title.trim()) {
          setTitle(payload.detectedPaperTitle);
        }

        const rawList = Array.isArray(payload.questions) ? payload.questions : [];
        const normalized = rawList.map((item, idx) =>
          normalizeQuestion(item, runningQuestions.length + idx + 1),
        );
        extractedCount += normalized.length;
        runningQuestions = mergeQuestionsByNumber(runningQuestions, normalized);
        setQuestions(runningQuestions);
      }

      if (!cancelRef.current) {
        setProgressPercent(100);
        setStatusMsg(
          `Finished extracting pages ${start}–${end}. Total unique questions in paper: ${runningQuestions.length}.`,
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Extraction interrupted due to a network or server error.',
      );
    } finally {
      setIsExtracting(false);
      setProgressLabel('');
    }
  };

  const handleExtractImages = async () => {
    if (selectedImages.length === 0) {
      setErrorMsg('Select one or more page images first.');
      return;
    }
    cancelRef.current = false;
    setIsExtracting(true);
    setErrorMsg(null);
    setStatusMsg(null);
    let runningQuestions = [...questions];

    try {
      for (let i = 0; i < selectedImages.length; i++) {
        if (cancelRef.current) break;
        const file = selectedImages[i];
        setProgressLabel(`Extracting image ${i + 1} of ${selectedImages.length}: ${file.name}…`);
        setProgressPercent(Math.round((i / selectedImages.length) * 100));

        const dataUrl = await fileToBase64(file);
        const resp = await fetch('/api/extract-questions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileBase64: dataUrl,
            mimeType: file.type || 'image/png',
            existingSections: Array.from(new Set(runningQuestions.map((q) => q.section))),
          }),
        });
        const payload = (await resp.json()) as {
          error?: string;
          detectedPaperTitle?: string;
          questions?: Array<Record<string, unknown>>;
        };
        if (!resp.ok) {
          throw new Error(payload.error || `Failed on ${file.name}`);
        }
        if (payload.detectedPaperTitle && !title.trim()) {
          setTitle(payload.detectedPaperTitle);
        }
        const normalized = (payload.questions ?? []).map((item, idx) =>
          normalizeQuestion(item, runningQuestions.length + idx + 1),
        );
        runningQuestions = mergeQuestionsByNumber(runningQuestions, normalized);
        setQuestions(runningQuestions);
      }
      setProgressPercent(100);
      setStatusMsg(`Image extraction finished. Total questions: ${runningQuestions.length}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Image extraction failed.');
    } finally {
      setIsExtracting(false);
      setProgressLabel('');
    }
  };

  const handleExtractText = async () => {
    if (!rawTextInput.trim()) {
      setErrorMsg('Paste question paper text before extracting.');
      return;
    }
    setIsExtracting(true);
    setErrorMsg(null);
    setStatusMsg(null);
    setProgressLabel('Extracting MCQs from pasted text…');
    setProgressPercent(35);

    try {
      const resp = await fetch('/api/extract-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawText: rawTextInput,
          existingSections: sectionsList,
        }),
      });
      const payload = (await resp.json()) as {
        error?: string;
        detectedPaperTitle?: string;
        questions?: Array<Record<string, unknown>>;
      };
      if (!resp.ok) {
        throw new Error(payload.error || 'Failed to parse question text.');
      }
      if (payload.detectedPaperTitle && !title.trim()) {
        setTitle(payload.detectedPaperTitle);
      }
      const normalized = (payload.questions ?? []).map((item, idx) =>
        normalizeQuestion(item, questions.length + idx + 1),
      );
      const merged = mergeQuestionsByNumber(questions, normalized);
      setQuestions(merged);
      setProgressPercent(100);
      setStatusMsg(`Extracted ${normalized.length} questions. Paper now has ${merged.length} questions.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Text extraction failed.');
    } finally {
      setIsExtracting(false);
      setProgressLabel('');
    }
  };

  const handleImportJson = () => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const parsed = JSON.parse(jsonInput) as
        | {
            title?: string;
            description?: string;
            examCategory?: ExamCategory;
            testType?: ExamTestType;
            subjectTag?: string;
            pattern?: Partial<PaperPattern>;
            questions?: Array<Record<string, unknown>>;
          }
        | Array<Record<string, unknown>>;

      const rawQs = Array.isArray(parsed) ? parsed : parsed.questions;
      if (!Array.isArray(rawQs) || rawQs.length === 0) {
        throw new Error('JSON must be an array of questions or an object containing a non-empty "questions" array.');
      }

      if (!Array.isArray(parsed)) {
        if (parsed.title) setTitle(parsed.title);
        if (parsed.description) setDescription(parsed.description);
        if (
          parsed.examCategory === 'ap-si' ||
          parsed.examCategory === 'ap-constable' ||
          parsed.examCategory === 'tg-police'
        ) {
          setExamCategory(parsed.examCategory);
        }
        if (
          parsed.testType === 'full-mock' ||
          parsed.testType === 'sectional' ||
          parsed.testType === 'chapter' ||
          parsed.testType === 'pyq'
        ) {
          setTestType(parsed.testType);
        }
        if (typeof parsed.subjectTag === 'string') {
          setSubjectTag(parsed.subjectTag);
        }
        if (parsed.pattern) {
          setPattern((prev) => ({ ...prev, ...parsed.pattern }));
        }
      }

      const normalized = rawQs.map((item, idx) => normalizeQuestion(item, idx + 1));
      const merged = mergeQuestionsByNumber(questions, normalized);
      setQuestions(merged);
      setStatusMsg(`Imported ${normalized.length} questions from JSON.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid JSON format.');
    }
  };

  const handleDownloadTemplate = () => {
    const template = {
      title: 'My Competitive Exam Paper',
      description: 'Imported question bank',
      pattern: DEFAULT_PATTERN,
      questions: [
        {
          questionNumber: 1,
          section: 'Quantitative Aptitude',
          topic: 'Percentages',
          difficulty: 'Medium',
          text: 'Exact question stem goes here?',
          options: ['10%', '20%', '25%', '30%'],
          correctOptionIndex: 1,
          answerSource: 'key',
          explanation: 'Step-by-step derivation goes here.',
        },
      ],
    };
    const blob = new Blob([JSON.stringify(template, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'exambench-paper-template.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleApplyAnswerKey = () => {
    setErrorMsg(null);
    const keyMap = parseAnswerKeyText(answerKeyText);
    if (keyMap.size === 0) {
      setErrorMsg('Could not find valid mappings. Try formats like "1-A, 2-C, 3-B" or "1. D".');
      return;
    }
    const { updated, matchedCount } = applyAnswerKey(questions, keyMap);
    setQuestions(updated);
    setStatusMsg(`Updated official answers for ${matchedCount} matching questions (parsed ${keyMap.size} entries).`);
  };

  const handleAddManualQuestion = () => {
    const nextNum = questions.length > 0 ? Math.max(...questions.map((q) => q.questionNumber)) + 1 : 1;
    const created: Question = {
      id: `q-manual-${Date.now()}`,
      questionNumber: nextNum,
      section: sectionsList[0] ?? 'General',
      topic: 'General',
      difficulty: 'Medium',
      text: 'New question text',
      options: ['Option A', 'Option B', 'Option C', 'Option D'],
      correctOptionIndex: 0,
      answerSource: 'manual',
      explanation: '',
    };
    setQuestions((prev) => [...prev, created]);
    setEditingId(created.id);
  };

  const handleUpdateQuestion = (id: string, patch: Partial<Question>) => {
    setQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  };

  const handleDeleteQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
    if (editingId === id) setEditingId(null);
  };

  const handleSave = (startNow: boolean) => {
    if (questions.length === 0) {
      setErrorMsg('Add or extract at least one question before saving the paper.');
      return;
    }
    const finalPaper: ExamPaper = {
      id: initialPaper && !initialPaper.isBlueprintSample ? initialPaper.id : `paper-${Date.now()}`,
      title: title.trim() || `Mock Test Paper (${questions.length} Qs)`,
      description: description.trim() || `${questions.length} questions across ${sectionsList.length} sections.`,
      examCategory,
      testType,
      subjectTag: subjectTag.trim() || undefined,
      createdAt:
        initialPaper && !initialPaper.isBlueprintSample
          ? initialPaper.createdAt
          : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isBlueprintSample: false,
      pattern,
      questions: [...questions].sort((a, b) => a.questionNumber - b.questionNumber),
    };
    onSavePaper(finalPaper, startNow);
  };

  const optLabels = ['A', 'B', 'C', 'D', 'E', 'F'];

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-5 sm:py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {initialPaper ? 'Edit Paper & Exam Pattern' : 'Import Exact Question Paper'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Upload your PDF in chunks, paste raw text or JSON, patch official answer keys, and
            configure exact exam rules.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            Back
          </button>
          <button
            onClick={() => handleSave(false)}
            disabled={questions.length === 0 || isExtracting}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            Save Paper
          </button>
          <button
            onClick={() => handleSave(true)}
            disabled={questions.length === 0 || isExtracting}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            Save & Start Test
          </button>
        </div>
      </div>

      {/* Feedback messages */}
      {errorMsg && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-900"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-700" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}
      {statusMsg && (
        <div className="mt-6 flex items-start gap-3 p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Top Split: Source Importer + Pattern Config */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Source Importer */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg max-w-full overflow-x-auto w-fit">
            {(
              [
                { id: 'pdf', label: 'PDF Paper', icon: FileUp },
                { id: 'images', label: 'Images', icon: ImageIcon },
                { id: 'text', label: 'Paste Text', icon: FileText },
                { id: 'json', label: 'JSON Import', icon: Download },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>

          {activeTab === 'pdf' && (
            <div className="mt-5 space-y-4">
              <label className="block border border-dashed border-slate-300 hover:border-blue-500 rounded-lg p-6 text-center cursor-pointer transition-colors bg-slate-50/60">
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => handlePdfSelected(e.target.files?.[0] ?? null)}
                />
                <FileUp className="w-6 h-6 text-blue-700 mx-auto" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  {pdfFile ? pdfFile.name : 'Choose a PDF question paper'}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {pdfTotalPages > 0
                    ? `${pdfTotalPages} pages detected · Sliced client-side into small batches for complete extraction`
                    : 'Supports full 60+ page exam PDFs. Each batch extracts verbatim MCQs, options, and solutions.'}
                </p>
              </label>

              {pdfTotalPages > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                  <label className="text-xs font-medium text-slate-700">
                    Start page
                    <input
                      type="number"
                      min={1}
                      max={pdfTotalPages}
                      value={pageStart}
                      onChange={(e) => setPageStart(Number(e.target.value) || 1)}
                      className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </label>
                  <label className="text-xs font-medium text-slate-700">
                    End page
                    <input
                      type="number"
                      min={pageStart}
                      max={pdfTotalPages}
                      value={pageEnd}
                      onChange={(e) => setPageEnd(Number(e.target.value) || pdfTotalPages)}
                      className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </label>
                  <label className="text-xs font-medium text-slate-700">
                    Pages / batch
                    <select
                      value={pagesPerBatch}
                      onChange={(e) => setPagesPerBatch(Number(e.target.value))}
                      className="mt-1 w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value={2}>2 (dense)</option>
                      <option value={3}>3 (balanced)</option>
                      <option value={4}>4 (fast)</option>
                    </select>
                  </label>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                {!isExtracting ? (
                  <>
                    <button
                      onClick={handleExtractPdf}
                      disabled={!pdfFile}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                    >
                      Extract Questions from PDF
                    </button>
                    <button
                      onClick={handleLoadAttachedPdf}
                      className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-normal text-left sm:whitespace-nowrap"
                    >
                      Load Attached AP SI Mock Test - 7 (66 pgs)
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => {
                      cancelRef.current = true;
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    Stop After Current Batch
                  </button>
                )}
              </div>
            </div>
          )}

          {activeTab === 'images' && (
            <div className="mt-5 space-y-4">
              <label className="block border border-dashed border-slate-300 hover:border-blue-500 rounded-lg p-6 text-center cursor-pointer transition-colors bg-slate-50/60">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => setSelectedImages(Array.from(e.target.files ?? []))}
                />
                <ImageIcon className="w-6 h-6 text-blue-700 mx-auto" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  {selectedImages.length > 0
                    ? `${selectedImages.length} image page(s) selected`
                    : 'Upload screenshots or scans of paper pages'}
                </p>
                <p className="mt-1 text-xs text-slate-500">PNG, JPG, or WebP supported.</p>
              </label>

              <button
                onClick={handleExtractImages}
                disabled={selectedImages.length === 0 || isExtracting}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
              >
                Extract from Images
              </button>
            </div>
          )}

          {activeTab === 'text' && (
            <div className="mt-5 space-y-4">
              <textarea
                rows={7}
                value={rawTextInput}
                onChange={(e) => setRawTextInput(e.target.value)}
                placeholder="Paste question text copied from your PDF, document, or webpage…"
                className="w-full p-3 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 font-sans"
              />
              <button
                onClick={handleExtractText}
                disabled={!rawTextInput.trim() || isExtracting}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
              >
                Parse Text into MCQs
              </button>
            </div>
          )}

          {activeTab === 'json' && (
            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-slate-600">
                  Paste an exported ExamBench JSON file to load questions instantly.
                </p>
                <button
                  onClick={handleDownloadTemplate}
                  className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
                >
                  Download Template
                </button>
              </div>
              <textarea
                rows={7}
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder='{ "title": "...", "questions": [ ... ] }'
                className="w-full p-3 text-xs font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                onClick={handleImportJson}
                disabled={!jsonInput.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
              >
                Load JSON Questions
              </button>
            </div>
          )}

          {isExtracting && (
            <div className="mt-5 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between text-xs text-slate-700">
                <span className="inline-flex items-center gap-2 font-medium">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-700" aria-hidden="true" />
                  {progressLabel}
                </span>
                <span className="font-mono tabular-nums">{progressPercent}%</span>
              </div>
              <div className="mt-2 h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-700 transition-transform duration-300 origin-left"
                  style={{ transform: `scaleX(${Math.max(0.05, progressPercent / 100)})` }}
                />
              </div>
            </div>
          )}
        </section>

        {/* Pattern Config */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Exam Pattern & Marking Rules</h2>

          <div>
            <span className="block text-xs font-medium text-slate-700 mb-1.5">Exam section</span>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-slate-100">
              <button
                type="button"
                onClick={() => setExamCategory('ap-si')}
                className={`py-2 px-1 sm:px-2 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap truncate ${
                  examCategory === 'ap-si'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                AP SI
              </button>
              <button
                type="button"
                onClick={() => setExamCategory('ap-constable')}
                className={`py-2 px-1 sm:px-2 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap truncate ${
                  examCategory === 'ap-constable'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                AP Constable
              </button>
              <button
                type="button"
                onClick={() => setExamCategory('tg-police')}
                className={`py-2 px-1 sm:px-2 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap truncate ${
                  examCategory === 'tg-police'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                TG Police
              </button>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 mb-1.5">Test type</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-lg bg-slate-100">
              {(['full-mock', 'sectional', 'chapter', 'pyq'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTestType(t)}
                  className={`py-1.5 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    testType === t
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {EXAM_TEST_TYPE_SHORT[t]}
                </button>
              ))}
            </div>
          </div>

          {(testType === 'sectional' || testType === 'chapter') && (
            <label className="block text-xs font-medium text-slate-700">
              Subject / topic tag
              <select
                value={subjectTag}
                onChange={(e) => setSubjectTag(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">Any / Mixed subjects</option>
                {(examCategory === 'ap-constable'
                  ? AP_CONSTABLE_SUBJECTS
                  : examCategory === 'tg-police'
                    ? TG_POLICE_SUBJECTS
                    : AP_SI_SUBJECTS
                ).map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="block text-xs font-medium text-slate-700">
            Paper title
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                testType === 'pyq'
                  ? `e.g., ${
                      examCategory === 'ap-constable'
                        ? 'AP Constable'
                        : examCategory === 'tg-police'
                          ? 'TG Police'
                          : 'AP SI'
                    } 2023 Prelims PYQ`
                  : testType === 'sectional'
                    ? `e.g., ${subjectTag || 'Arithmetic'} Sectional Test - 1`
                    : testType === 'chapter'
                      ? `e.g., Percentages Chapter Test - 1`
                      : examCategory === 'ap-constable'
                        ? 'e.g., AP Constable Prelims Mock Test - 1'
                        : examCategory === 'tg-police'
                          ? 'e.g., TG Police SI Prelims Mock Test - 1'
                          : 'e.g., AP SI Prelims Mock Test - 8'
              }
              className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Description (optional)
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="200 questions · 8 sections"
              className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="text-xs font-medium text-slate-700">
              Duration (min)
              <input
                type="number"
                min={1}
                max={600}
                value={pattern.durationMinutes}
                onChange={(e) =>
                  setPattern((p) => ({
                    ...p,
                    durationMinutes: Math.max(1, Number(e.target.value) || 60),
                  }))
                }
                className="mt-1 w-full px-2.5 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>
            <label className="text-xs font-medium text-slate-700">
              Correct (+)
              <input
                type="number"
                step="0.25"
                min={0.25}
                value={pattern.marksPerCorrect}
                onChange={(e) =>
                  setPattern((p) => ({
                    ...p,
                    marksPerCorrect: Math.max(0.25, Number(e.target.value) || 1),
                  }))
                }
                className="mt-1 w-full px-2.5 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>
            <label className="text-xs font-medium text-slate-700">
              Penalty (−)
              <input
                type="number"
                step="0.05"
                min={0}
                value={pattern.negativeMarks}
                onChange={(e) =>
                  setPattern((p) => ({
                    ...p,
                    negativeMarks: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="mt-1 w-full px-2.5 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1 text-sm text-slate-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={pattern.shuffleQuestions}
                onChange={(e) =>
                  setPattern((p) => ({ ...p, shuffleQuestions: e.target.checked }))
                }
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              Shuffle question order
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={pattern.shuffleOptions}
                onChange={(e) =>
                  setPattern((p) => ({ ...p, shuffleOptions: e.target.checked }))
                }
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              Shuffle options
            </label>
          </div>

          <label className="block text-xs font-medium text-slate-700">
            Candidate instructions
            <textarea
              rows={2}
              value={pattern.instructions}
              onChange={(e) => setPattern((p) => ({ ...p, instructions: e.target.value }))}
              className="mt-1 w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </label>
        </section>
      </div>

      {/* Answer Key Patcher + Question Bank */}
      <section className="mt-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Question Bank ({questions.length})
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              {sectionsList.length > 0
                ? `${sectionsList.length} sections · Verify exact wording, topics, or override answers.`
                : 'Extracted and manually added questions will appear here.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {sectionsList.length > 1 && (
              <select
                value={sectionFilter}
                onChange={(e) => setSectionFilter(e.target.value)}
                aria-label="Filter by section"
                className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="ALL">All Sections ({questions.length})</option>
                {sectionsList.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec} ({questions.filter((q) => q.section === sec).length})
                  </option>
                ))}
              </select>
            )}
            <button
              onClick={() => setShowKeyPatcher((v) => !v)}
              disabled={questions.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
              Patch Official Answer Key
            </button>
            <button
              onClick={handleAddManualQuestion}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Question
            </button>
          </div>
        </div>

        {showKeyPatcher && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">Bulk Answer Key Override</h3>
            <p className="mt-1 text-xs text-slate-600">
              Paste official answers separated by commas or newlines (e.g.,{' '}
              <code className="font-mono text-slate-800">1-A, 2-D, 3-B, 4-C</code> or{' '}
              <code className="font-mono text-slate-800">1: 2, 2: 4</code>).
            </p>
            <textarea
              rows={3}
              value={answerKeyText}
              onChange={(e) => setAnswerKeyText(e.target.value)}
              placeholder="1-C, 2-B, 3-B, 4-A..."
              className="mt-3 w-full p-2.5 text-xs font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <div className="mt-3 flex justify-end gap-2">
              <button
                onClick={() => setShowKeyPatcher(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                Close
              </button>
              <button
                onClick={handleApplyAnswerKey}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
              >
                Apply Answer Key
              </button>
            </div>
          </div>
        )}

        {filteredQuestions.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-6 sm:p-10 text-center text-sm text-slate-500">
            No questions loaded yet. Upload your PDF above or paste questions to begin.
          </div>
        ) : (
          <div className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {filteredQuestions.map((q) => {
              const isEditing = editingId === q.id;
              return (
                <div key={q.id} className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        Q{q.questionNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{q.section}</span>
                      <span aria-hidden="true">·</span>
                      <span>{q.topic}</span>
                      <span aria-hidden="true">·</span>
                      <span>{q.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Answer:{' '}
                        <strong className="font-mono text-emerald-700">
                          {optLabels[q.correctOptionIndex] ?? q.correctOptionIndex + 1}
                        </strong>{' '}
                        ({q.answerSource})
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => setEditingId(isEditing ? null : q.id)}
                        className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
                      >
                        {isEditing ? 'Done' : 'Edit'}
                      </button>
                      <button
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="p-1 text-slate-400 hover:text-red-700 rounded"
                        aria-label={`Delete question ${q.questionNumber}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {!isEditing ? (
                    <div className="mt-2">
                      <p className="text-sm text-slate-900 whitespace-pre-line break-words leading-relaxed">
                        {q.text}
                      </p>
                      <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-600">
                        {q.options.map((opt, idx) => (
                          <div
                            key={idx}
                            className={
                              idx === q.correctOptionIndex
                                ? 'text-emerald-800 font-medium'
                                : ''
                            }
                          >
                            <span className="font-mono mr-1.5">{optLabels[idx]}.</span>
                            {opt}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <label className="text-xs font-medium text-slate-600">
                          Number
                          <input
                            type="number"
                            value={q.questionNumber}
                            onChange={(e) =>
                              handleUpdateQuestion(q.id, {
                                questionNumber: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-300"
                          />
                        </label>
                        <label className="text-xs font-medium text-slate-600">
                          Section
                          <input
                            type="text"
                            value={q.section}
                            onChange={(e) => handleUpdateQuestion(q.id, { section: e.target.value })}
                            className="mt-1 w-full px-2.5 py-1.5 text-xs rounded border border-slate-300"
                          />
                        </label>
                        <label className="text-xs font-medium text-slate-600">
                          Topic
                          <input
                            type="text"
                            value={q.topic}
                            onChange={(e) => handleUpdateQuestion(q.id, { topic: e.target.value })}
                            className="mt-1 w-full px-2.5 py-1.5 text-xs rounded border border-slate-300"
                          />
                        </label>
                        <label className="text-xs font-medium text-slate-600">
                          Difficulty
                          <select
                            value={q.difficulty}
                            onChange={(e) =>
                              handleUpdateQuestion(q.id, {
                                difficulty: e.target.value as Difficulty,
                              })
                            }
                            className="mt-1 w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white"
                          >
                            <option value="Easy">Easy</option>
                            <option value="Medium">Medium</option>
                            <option value="Hard">Hard</option>
                          </select>
                        </label>
                      </div>

                      <label className="block text-xs font-medium text-slate-600">
                        Question stem
                        <textarea
                          rows={3}
                          value={q.text}
                          onChange={(e) => handleUpdateQuestion(q.id, { text: e.target.value })}
                          className="mt-1 w-full p-2.5 text-sm rounded border border-slate-300"
                        />
                      </label>

                      <div className="space-y-2">
                        <span className="text-xs font-medium text-slate-600 block">
                          Options (select the correct radio button)
                        </span>
                        {q.options.map((opt, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`correct-${q.id}`}
                              checked={q.correctOptionIndex === idx}
                              onChange={() =>
                                handleUpdateQuestion(q.id, {
                                  correctOptionIndex: idx,
                                  answerSource: 'manual',
                                })
                              }
                              aria-label={`Mark option ${optLabels[idx]} correct`}
                            />
                            <span className="font-mono text-xs w-5 text-slate-500">
                              {optLabels[idx]}.
                            </span>
                            <input
                              type="text"
                              value={opt}
                              onChange={(e) => {
                                const nextOpts = [...q.options];
                                nextOpts[idx] = e.target.value;
                                handleUpdateQuestion(q.id, { options: nextOpts });
                              }}
                              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded border border-slate-300"
                            />
                          </div>
                        ))}
                      </div>

                      <label className="block text-xs font-medium text-slate-600">
                        Explanation
                        <textarea
                          rows={2}
                          value={q.explanation}
                          onChange={(e) =>
                            handleUpdateQuestion(q.id, { explanation: e.target.value })
                          }
                          className="mt-1 w-full p-2.5 text-xs rounded border border-slate-300"
                        />
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
