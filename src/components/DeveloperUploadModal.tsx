import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Film, Loader2, PlaySquare, X } from 'lucide-react';
import type { VideoExamScope, VideoLesson, VideoLessonKind } from '../types/exam';
import {
  parseVideoUrl,
  validateOptionalThumbnailUrl,
  VIDEO_DESC_MAX,
  VIDEO_DURATION_MAX,
  VIDEO_EXAM_OPTIONS,
  VIDEO_SUBJECT_MAX,
  VIDEO_SUBJECT_SUGGESTIONS,
  VIDEO_TITLE_MAX,
} from '../lib/videoUtils';
import type { VideoLessonInput } from '../lib/videosDb';

interface DeveloperUploadModalProps {
  open: boolean;
  editingLesson: VideoLesson | null;
  defaultKind?: VideoLessonKind;
  onClose: () => void;
  onSave: (input: VideoLessonInput, editingId: string | null) => Promise<void>;
}

export const DeveloperUploadModal: React.FC<DeveloperUploadModalProps> = ({
  open,
  editingLesson,
  defaultKind = 'video',
  onClose,
  onSave,
}) => {
  const [kind, setKind] = useState<VideoLessonKind>(defaultKind);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [examCategory, setExamCategory] = useState<VideoExamScope>('all');
  const [subject, setSubject] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [durationLabel, setDurationLabel] = useState('');
  const [published, setPublished] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingLesson) {
      setKind(editingLesson.kind);
      setTitle(editingLesson.title);
      setDescription(editingLesson.description);
      setExamCategory(editingLesson.examCategory);
      setSubject(editingLesson.subject);
      setVideoUrl(editingLesson.videoUrl);
      setThumbnailUrl(editingLesson.thumbnailUrl);
      setDurationLabel(editingLesson.durationLabel);
      setPublished(editingLesson.published);
    } else {
      setKind(defaultKind);
      setTitle('');
      setDescription('');
      setExamCategory('all');
      setSubject('');
      setVideoUrl('');
      setThumbnailUrl('');
      setDurationLabel('');
      setPublished(true);
    }
    setFormError(null);
    setSubmitting(false);
  }, [open, editingLesson, defaultKind]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, submitting, onClose]);

  const urlCheck = useMemo(() => {
    if (!videoUrl.trim()) return { media: null, error: null };
    return parseVideoUrl(videoUrl);
  }, [videoUrl]);

  const thumbError = useMemo(() => {
    if (!thumbnailUrl.trim()) return null;
    return validateOptionalThumbnailUrl(thumbnailUrl);
  }, [thumbnailUrl]);

  // Automatically switch format to 'reel' when pasting a YouTube Shorts link for a new entry
  const handleVideoUrlChange = (nextVal: string) => {
    setVideoUrl(nextVal);
    if (!editingLesson && nextVal.includes('/shorts/')) {
      setKind('reel');
    }
  };

  if (!open) return null;

  const previewThumb = thumbnailUrl.trim() || urlCheck.media?.autoThumbnailUrl || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < 3) {
      setFormError('Enter a clear title (at least 3 characters).');
      return;
    }
    if (!urlCheck.media) {
      setFormError(urlCheck.error || 'Paste a valid HTTPS video or reel URL.');
      return;
    }
    if (thumbError) {
      setFormError(thumbError);
      return;
    }

    setSubmitting(true);
    try {
      await onSave(
        {
          title,
          description,
          kind,
          examCategory,
          subject,
          videoUrl,
          thumbnailUrl,
          durationLabel,
          published,
        },
        editingLesson ? editingLesson.id : null,
      );
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save this lesson.';
      if (msg.includes('Missing or insufficient permissions')) {
        setFormError('Only the verified developer account can upload or edit video lessons.');
      } else {
        setFormError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dev-upload-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90dvh] flex flex-col bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
              Developer Publishing
            </p>
            <h2 id="dev-upload-title" className="text-lg font-bold text-slate-900 mt-0.5">
              {editingLesson ? 'Edit Video or Reel' : 'Upload Video Lesson or Reel'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-50"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto px-4 sm:px-6 py-5 space-y-5">
          {formError && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          {/* Format Selector */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">Content Format</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setKind('video')}
                className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-colors ${
                  kind === 'video'
                    ? 'border-blue-600 bg-blue-50 text-blue-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <PlaySquare
                  className={`w-5 h-5 shrink-0 ${kind === 'video' ? 'text-blue-700' : 'text-slate-400'}`}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold">Video Lesson</p>
                  <p className="text-[11px] text-slate-500">Widescreen 16:9 class</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setKind('reel')}
                className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-colors ${
                  kind === 'reel'
                    ? 'border-blue-600 bg-blue-50 text-blue-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <Film
                  className={`w-5 h-5 shrink-0 ${kind === 'reel' ? 'text-blue-700' : 'text-slate-400'}`}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold">Reel / Short</p>
                  <p className="text-[11px] text-slate-500">Vertical 9:16 quick clip</p>
                </div>
              </button>
            </div>
          </div>

          {/* Video URL */}
          <div>
            <label htmlFor="video-url-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Video or Reel HTTPS URL
            </label>
            <input
              id="video-url-input"
              type="url"
              required
              value={videoUrl}
              onChange={(e) => handleVideoUrlChange(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... or /shorts/... or direct MP4 URL"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
            <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
              {urlCheck.error ? (
                <span className="text-red-600">{urlCheck.error}</span>
              ) : urlCheck.media ? (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Detected:{' '}
                  {urlCheck.media.sourceType === 'youtube'
                    ? urlCheck.media.suggestedKind === 'reel'
                      ? 'YouTube Short'
                      : 'YouTube Video'
                    : urlCheck.media.sourceType === 'vimeo'
                      ? 'Vimeo Video'
                      : 'Direct HTTPS Video'}
                </span>
              ) : (
                <span className="text-slate-500">
                  Paste a YouTube (Public/Unlisted), Shorts, Vimeo, or direct HTTPS MP4/WebM link.
                </span>
              )}
            </div>
          </div>

          {/* Title */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="video-title-input" className="text-xs font-semibold text-slate-700">
                Title
              </label>
              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                {title.length}/{VIDEO_TITLE_MAX}
              </span>
            </div>
            <input
              id="video-title-input"
              type="text"
              required
              maxLength={VIDEO_TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                kind === 'reel'
                  ? 'e.g., 60s Trick: Simple Interest Formula Shortcut'
                  : 'e.g., TG SI Prelims Arithmetic Full Marathon'
              }
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          {/* Exam Scope, Subject & Duration */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="video-exam-select" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Exam Section
              </label>
              <select
                id="video-exam-select"
                value={examCategory}
                onChange={(e) => setExamCategory(e.target.value as VideoExamScope)}
                className="w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              >
                {VIDEO_EXAM_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="video-subject-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Subject
              </label>
              <input
                id="video-subject-input"
                type="text"
                list="video-subject-suggestions"
                maxLength={VIDEO_SUBJECT_MAX}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Arithmetic"
                className="w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
              <datalist id="video-subject-suggestions">
                {VIDEO_SUBJECT_SUGGESTIONS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="video-duration-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Duration
              </label>
              <input
                id="video-duration-input"
                type="text"
                maxLength={VIDEO_DURATION_MAX}
                value={durationLabel}
                onChange={(e) => setDurationLabel(e.target.value)}
                placeholder={kind === 'reel' ? '0:58' : '24:10'}
                className="w-full px-3 py-2.5 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="video-desc-input" className="text-xs font-semibold text-slate-700">
                Description (optional)
              </label>
              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                {description.length}/{VIDEO_DESC_MAX}
              </span>
            </div>
            <textarea
              id="video-desc-input"
              rows={3}
              maxLength={VIDEO_DESC_MAX}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summarize key formulas, topics covered, or exam tips for students..."
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 resize-none"
            />
          </div>

          {/* Optional Cover Thumbnail */}
          <div>
            <label htmlFor="video-thumb-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Cover Thumbnail HTTPS URL (optional)
            </label>
            <input
              id="video-thumb-input"
              type="url"
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
              placeholder="Auto-filled for YouTube links"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
            {thumbError && <p className="mt-1 text-[11px] text-red-600">{thumbError}</p>}
            {previewThumb && !thumbError && (
              <div className="mt-2.5 flex items-center gap-3">
                <div
                  className={`overflow-hidden rounded-lg border border-slate-200 bg-slate-100 shrink-0 ${
                    kind === 'reel' ? 'w-14 aspect-[9/16]' : 'w-28 aspect-video'
                  }`}
                >
                  <img
                    src={previewThumb}
                    alt="Cover preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  Cover preview ({thumbnailUrl.trim() ? 'custom image' : 'auto from YouTube'}).
                </p>
              </div>
            )}
          </div>

          {/* Publish Toggle */}
          <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            <div>
              <span className="block text-sm font-semibold text-slate-900">
                Publish immediately for learners
              </span>
              <span className="block text-xs text-slate-500 mt-0.5">
                Uncheck to save as a private draft visible only to you until ready.
              </span>
            </div>
          </label>

          {/* Actions */}
          <div className="pt-2 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 sm:py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              {editingLesson
                ? 'Save Changes'
                : published
                  ? `Publish ${kind === 'reel' ? 'Reel' : 'Video'}`
                  : 'Save Draft'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
