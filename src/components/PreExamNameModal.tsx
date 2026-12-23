import React, { useEffect, useState } from 'react';
import { Clock, Play, X } from 'lucide-react';
import {
  NAME_MAX,
  ROLL_MAX,
  sanitizeName,
  sanitizeRoll,
  validateCandidateName,
  validateRollNumber,
} from '../lib/db';
import type { ExamPaper } from '../types/exam';

interface PreExamNameModalProps {
  paper: ExamPaper;
  defaultName: string;
  defaultRoll: string;
  onConfirm: (candidateName: string, rollNumber: string) => void;
  onCancel: () => void;
}

export const PreExamNameModal: React.FC<PreExamNameModalProps> = ({
  paper,
  defaultName,
  defaultRoll,
  onConfirm,
  onCancel,
}) => {
  const [name, setName] = useState(defaultName);
  const [roll, setRoll] = useState(defaultRoll);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setName(defaultName);
    setRoll(defaultRoll);
  }, [defaultName, defaultRoll]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nameErr = validateCandidateName(name);
    if (nameErr) {
      setError(nameErr);
      return;
    }
    const rollErr = validateRollNumber(roll);
    if (rollErr) {
      setError(rollErr);
      return;
    }
    setError(null);
    onConfirm(sanitizeName(name), sanitizeRoll(roll));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pre-exam-title"
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">
              Candidate Verification
            </p>
            <h2 id="pre-exam-title" className="mt-1 text-lg font-bold text-slate-900">
              Enter your name to start
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close"
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-600">
          <p className="font-semibold text-slate-900">{paper.title}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono tabular-nums">
            <span>{paper.questions.length} Qs</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" aria-hidden="true" />
              {paper.pattern.durationMinutes} min
            </span>
            <span aria-hidden="true">·</span>
            <span>
              +{paper.pattern.marksPerCorrect} / -{Math.abs(paper.pattern.negativeMarks)}
            </span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="candidate-name-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Full Name <span className="text-red-600">*</span>
            </label>
            <input
              id="candidate-name-input"
              type="text"
              autoFocus
              required
              minLength={2}
              maxLength={NAME_MAX}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Narasimha Rao"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <p className="mt-1 text-xs text-slate-500">
              Your name is recorded on the scorecard and mock test rank list.
            </p>
          </div>

          <div>
            <label
              htmlFor="candidate-roll-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Hall Ticket / Roll Number <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="candidate-roll-input"
              type="text"
              maxLength={ROLL_MAX}
              value={roll}
              onChange={(e) => setRoll(e.target.value)}
              placeholder="e.g. APSI-2026-0142"
              className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {error && (
            <p className="text-xs text-red-700 font-medium" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 sm:py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              Begin Timed Exam
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
