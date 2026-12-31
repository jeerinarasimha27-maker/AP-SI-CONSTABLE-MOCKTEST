import React, { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Film,
  ImagePlus,
  Loader2,
  PlaySquare,
  RefreshCw,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import type { VideoExamScope, VideoLesson, VideoLessonKind } from '../types/exam';
import {
  formatFileSize,
  isSafeMediaImageUrl,
  isUploadedVideoPath,
  VIDEO_DESC_MAX,
  VIDEO_DURATION_MAX,
  VIDEO_EXAM_OPTIONS,
  VIDEO_SUBJECT_MAX,
  VIDEO_SUBJECT_SUGGESTIONS,
  VIDEO_TITLE_MAX,
} from '../lib/videoUtils';
import {
  deleteUploadedMedia,
  inspectVideoFile,
  uploadThumbnailFile,
  uploadVideoFile,
  validateThumbnailFile,
  validateVideoFile,
} from '../lib/videoUpload';
import type { VideoLessonInput } from '../lib/videosDb';

interface DeveloperUploadModalProps {
  open: boolean;
  authUser: User | null;
  editingLesson: VideoLesson | null;
  defaultKind?: VideoLessonKind;
  onClose: () => void;
  onSave: (
    input: VideoLessonInput,
    editingId: string | null,
    previousLesson?: VideoLesson | null,
  ) => Promise<void>;
}

export const DeveloperUploadModal: React.FC<DeveloperUploadModalProps> = ({
  open,
  authUser,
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
  const [durationLabel, setDurationLabel] = useState('');
  const [published, setPublished] = useState(true);

  // Selected video file state
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [localVideoUrl, setLocalVideoUrl] = useState<string | null>(null);
  const [videoResolution, setVideoResolution] = useState<string>('');
  const [inspectingVideo, setInspectingVideo] = useState(false);
  const [isDraggingVideo, setIsDraggingVideo] = useState(false);

  // Existing media state (when editing)
  const [existingVideoUrl, setExistingVideoUrl] = useState('');
  const [existingThumbUrl, setExistingThumbUrl] = useState('');
  const [removeExistingThumb, setRemoveExistingThumb] = useState(false);

  // Thumbnail file state (auto-captured poster or custom picked image)
  const [customThumbFile, setCustomThumbFile] = useState<File | null>(null);
  const [autoPosterFile, setAutoPosterFile] = useState<File | null>(null);
  const [localThumbPreviewUrl, setLocalThumbPreviewUrl] = useState<string | null>(null);
  const [thumbSource, setThumbSource] = useState<'none' | 'existing' | 'auto' | 'custom'>('none');

  // Upload & submit progress
  const [submitting, setSubmitting] = useState(false);
  const [uploadStage, setUploadStage] = useState<string>('');
  const [uploadPercent, setUploadPercent] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);

  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const thumbInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const localVideoUrlRef = useRef<string | null>(null);
  const localThumbUrlRef = useRef<string | null>(null);
  const inspectTokenRef = useRef(0);
  const customThumbFileRef = useRef<File | null>(null);
  customThumbFileRef.current = customThumbFile;

  const revokeVideoPreview = () => {
    if (localVideoUrlRef.current) {
      URL.revokeObjectURL(localVideoUrlRef.current);
      localVideoUrlRef.current = null;
    }
    setLocalVideoUrl(null);
  };

  const revokeThumbPreview = () => {
    if (localThumbUrlRef.current) {
      URL.revokeObjectURL(localThumbUrlRef.current);
      localThumbUrlRef.current = null;
    }
    setLocalThumbPreviewUrl(null);
  };

  useEffect(() => {
    if (!open) {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      revokeVideoPreview();
      revokeThumbPreview();
      return;
    }

    inspectTokenRef.current += 1;
    revokeVideoPreview();
    revokeThumbPreview();

    if (editingLesson) {
      setKind(editingLesson.kind);
      setTitle(editingLesson.title);
      setDescription(editingLesson.description);
      setExamCategory(editingLesson.examCategory);
      setSubject(editingLesson.subject);
      setDurationLabel(editingLesson.durationLabel);
      setPublished(editingLesson.published);
      setExistingVideoUrl(editingLesson.videoUrl);
      setExistingThumbUrl(editingLesson.thumbnailUrl);
      setRemoveExistingThumb(false);
      setThumbSource(isSafeMediaImageUrl(editingLesson.thumbnailUrl) ? 'existing' : 'none');
    } else {
      setKind(defaultKind);
      setTitle('');
      setDescription('');
      setExamCategory('all');
      setSubject('');
      setDurationLabel('');
      setPublished(true);
      setExistingVideoUrl('');
      setExistingThumbUrl('');
      setRemoveExistingThumb(false);
      setThumbSource('none');
    }

    setVideoFile(null);
    setVideoResolution('');
    setInspectingVideo(false);
    setIsDraggingVideo(false);
    setCustomThumbFile(null);
    setAutoPosterFile(null);
    setSubmitting(false);
    setUploadStage('');
    setUploadPercent(0);
    setFormError(null);
  }, [open, editingLesson, defaultKind]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, submitting, onClose]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (localVideoUrlRef.current) URL.revokeObjectURL(localVideoUrlRef.current);
      if (localThumbUrlRef.current) URL.revokeObjectURL(localThumbUrlRef.current);
    };
  }, []);

  if (!open) return null;

  const processSelectedVideo = async (file: File) => {
    const validationErr = validateVideoFile(file);
    if (validationErr) {
      setFormError(validationErr);
      return;
    }

    setFormError(null);
    revokeVideoPreview();
    const previewUrl = URL.createObjectURL(file);
    localVideoUrlRef.current = previewUrl;
    setLocalVideoUrl(previewUrl);
    setVideoFile(file);
    setVideoResolution('');

    // Suggest a clean title from the filename if creating a new lesson and title is still empty
    if (!editingLesson && !title.trim()) {
      const cleaned = file.name
        .replace(/\.[^/.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, VIDEO_TITLE_MAX);
      if (cleaned.length >= 3) {
        setTitle(cleaned);
      }
    }

    const token = ++inspectTokenRef.current;
    setInspectingVideo(true);
    try {
      const meta = await inspectVideoFile(file);
      if (inspectTokenRef.current !== token) {
        if (meta.posterPreviewUrl) URL.revokeObjectURL(meta.posterPreviewUrl);
        return;
      }

      if (meta.width > 0 && meta.height > 0) {
        setVideoResolution(`${meta.width}×${meta.height}`);
        if (!editingLesson) {
          setKind(meta.isPortrait ? 'reel' : 'video');
        }
      }
      if (meta.durationLabel) {
        setDurationLabel((prev) => (!editingLesson || !prev.trim() ? meta.durationLabel : prev));
      }

      if (meta.posterFile && meta.posterPreviewUrl) {
        setAutoPosterFile(meta.posterFile);
        if (!customThumbFileRef.current) {
          revokeThumbPreview();
          localThumbUrlRef.current = meta.posterPreviewUrl;
          setLocalThumbPreviewUrl(meta.posterPreviewUrl);
          setRemoveExistingThumb(false);
          setThumbSource('auto');
        } else {
          URL.revokeObjectURL(meta.posterPreviewUrl);
        }
      }
    } finally {
      if (inspectTokenRef.current === token) {
        setInspectingVideo(false);
      }
    }
  };

  const handleVideoFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) void processSelectedVideo(file);
  };

  const handleVideoDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingVideo(false);
    if (submitting) return;
    const file = e.dataTransfer.files?.[0];
    if (file) void processSelectedVideo(file);
  };

  const handleRemoveSelectedVideo = () => {
    inspectTokenRef.current += 1;
    revokeVideoPreview();
    setVideoFile(null);
    setVideoResolution('');
    setInspectingVideo(false);
    setAutoPosterFile(null);
    if (thumbSource === 'auto') {
      revokeThumbPreview();
      if (existingThumbUrl && !removeExistingThumb && isSafeMediaImageUrl(existingThumbUrl)) {
        setThumbSource('existing');
      } else {
        setThumbSource('none');
      }
    }
  };

  const handleThumbFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validationErr = validateThumbnailFile(file);
    if (validationErr) {
      setFormError(validationErr);
      return;
    }

    setFormError(null);
    revokeThumbPreview();
    const previewUrl = URL.createObjectURL(file);
    localThumbUrlRef.current = previewUrl;
    setLocalThumbPreviewUrl(previewUrl);
    setCustomThumbFile(file);
    setRemoveExistingThumb(false);
    setThumbSource('custom');
  };

  const handleClearCover = () => {
    revokeThumbPreview();
    setCustomThumbFile(null);
    setAutoPosterFile(null);
    if (existingThumbUrl) setRemoveExistingThumb(true);
    setThumbSource('none');
  };

  const handleCancelOrClose = () => {
    if (submitting) {
      abortControllerRef.current?.abort();
      return;
    }
    onClose();
  };

  const activeThumbPreview =
    localThumbPreviewUrl ||
    (!removeExistingThumb && isSafeMediaImageUrl(existingThumbUrl) ? existingThumbUrl : '');

  const existingVideoLabel = isUploadedVideoPath(existingVideoUrl)
    ? 'Uploaded video file'
    : 'Existing video';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!authUser) {
      setFormError('Sign in with the verified developer account to upload videos.');
      return;
    }
    if (title.trim().length < 3) {
      setFormError('Enter a clear title (at least 3 characters).');
      return;
    }
    if (!videoFile && !existingVideoUrl) {
      setFormError('Select a video file (.mp4, .webm, .mov, .m4v, or .ogg) to upload.');
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let newlyUploadedVideoUrl = '';
    let newlyUploadedThumbUrl = '';

    setSubmitting(true);
    setUploadPercent(0);
    try {
      let finalVideoUrl = existingVideoUrl;
      if (videoFile) {
        setUploadStage('Uploading video file...');
        const uploadedVideo = await uploadVideoFile(authUser, videoFile, {
          onProgress: (pct) => setUploadPercent(pct),
          signal: controller.signal,
        });
        finalVideoUrl = uploadedVideo.url;
        newlyUploadedVideoUrl = uploadedVideo.url;
      }

      let finalThumbUrl = removeExistingThumb ? '' : existingThumbUrl;
      const thumbFileToUpload = customThumbFile || (thumbSource === 'auto' ? autoPosterFile : null);
      if (thumbFileToUpload) {
        setUploadStage('Uploading cover image...');
        setUploadPercent(100);
        try {
          const uploadedThumb = await uploadThumbnailFile(authUser, thumbFileToUpload, {
            signal: controller.signal,
          });
          finalThumbUrl = uploadedThumb.url;
          newlyUploadedThumbUrl = uploadedThumb.url;
        } catch (thumbErr) {
          // If only the auto-captured poster fails, continue without blocking the video save.
          if (customThumbFile) throw thumbErr;
        }
      }

      setUploadStage('Publishing lesson...');
      await onSave(
        {
          title,
          description,
          kind,
          examCategory,
          subject,
          videoUrl: finalVideoUrl,
          thumbnailUrl: finalThumbUrl,
          durationLabel,
          published,
        },
        editingLesson ? editingLesson.id : null,
        editingLesson,
      );
    } catch (err) {
      // Roll back newly uploaded files if saving metadata failed or was cancelled.
      if (newlyUploadedVideoUrl) {
        void deleteUploadedMedia(authUser, newlyUploadedVideoUrl);
      }
      if (newlyUploadedThumbUrl) {
        void deleteUploadedMedia(authUser, newlyUploadedThumbUrl);
      }

      const msg = err instanceof Error ? err.message : 'Could not save this lesson.';
      if (msg.includes('Missing or insufficient permissions')) {
        setFormError('Only the verified developer account can upload or edit video lessons.');
      } else {
        setFormError(msg);
      }
    } finally {
      abortControllerRef.current = null;
      setSubmitting(false);
      setUploadStage('');
      setUploadPercent(0);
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
                disabled={submitting}
                onClick={() => setKind('video')}
                className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-colors disabled:opacity-60 ${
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
                disabled={submitting}
                onClick={() => setKind('reel')}
                className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-colors disabled:opacity-60 ${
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

          {/* Video File Upload */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Video File {!editingLesson && <span className="text-rose-600">*</span>}
            </span>

            <input
              ref={videoInputRef}
              id="video-file-input"
              type="file"
              accept="video/mp4,video/webm,video/quicktime,video/x-m4v,video/ogg,.mp4,.webm,.mov,.m4v,.ogg"
              onChange={handleVideoFileInputChange}
              disabled={submitting}
              className="sr-only"
            />

            {videoFile && localVideoUrl ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 space-y-3">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div
                    className={`rounded-lg overflow-hidden bg-slate-950 border border-slate-200 shrink-0 mx-auto sm:mx-0 ${
                      kind === 'reel' ? 'w-28 aspect-[9/16] max-h-44' : 'w-full sm:w-44 aspect-video'
                    }`}
                  >
                    <video
                      src={localVideoUrl}
                      controls
                      muted
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-contain bg-black"
                    />
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                    <div>
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        Ready to upload
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-900 break-all line-clamp-2">
                        {videoFile.name}
                      </p>
                      <p className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-600">
                        {formatFileSize(videoFile.size)}
                        {videoResolution ? ` · ${videoResolution}` : ''}
                        {durationLabel ? ` · ${durationLabel}` : ''}
                        {inspectingVideo ? ' · Reading details...' : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => videoInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-50"
                      >
                        <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                        Change File
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleRemoveSelectedVideo}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded-lg disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!submitting) setIsDraggingVideo(true);
                }}
                onDragLeave={() => setIsDraggingVideo(false)}
                onDrop={handleVideoDrop}
                className={`rounded-xl border-2 border-dashed p-5 sm:p-6 text-center transition-colors ${
                  isDraggingVideo
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-blue-50/30'
                }`}
              >
                <div className="mx-auto w-11 h-11 rounded-xl bg-white border border-slate-200 shadow-xs flex items-center justify-center text-blue-700">
                  <UploadCloud className="w-5 h-5" aria-hidden="true" />
                </div>

                {editingLesson && existingVideoUrl ? (
                  <>
                    <p className="mt-3 text-sm font-semibold text-slate-900">
                      Keeping current {existingVideoLabel.toLowerCase()}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Drop a new video file here or browse to replace it.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-3 text-sm font-semibold text-slate-900">
                      Drop your video file here, or browse
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Supports MP4, WebM, MOV, M4V, or OGG (up to 150 MB)
                    </p>
                  </>
                )}

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => videoInputRef.current?.click()}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-50"
                >
                  <UploadCloud className="w-4 h-4" aria-hidden="true" />
                  {editingLesson && existingVideoUrl ? 'Choose Replacement File' : 'Choose Video File'}
                </button>
              </div>
            )}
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
              disabled={submitting}
              maxLength={VIDEO_TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                kind === 'reel'
                  ? 'e.g., 60s Trick: Simple Interest Formula Shortcut'
                  : 'e.g., TG SI Prelims Arithmetic Full Marathon'
              }
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 disabled:bg-slate-50"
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
                disabled={submitting}
                value={examCategory}
                onChange={(e) => setExamCategory(e.target.value as VideoExamScope)}
                className="w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 disabled:bg-slate-50"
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
                disabled={submitting}
                list="video-subject-suggestions"
                maxLength={VIDEO_SUBJECT_MAX}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Arithmetic"
                className="w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 disabled:bg-slate-50"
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
                disabled={submitting}
                maxLength={VIDEO_DURATION_MAX}
                value={durationLabel}
                onChange={(e) => setDurationLabel(e.target.value)}
                placeholder={kind === 'reel' ? 'Auto (e.g., 0:58)' : 'Auto (e.g., 24:10)'}
                className="w-full px-3 py-2.5 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 disabled:bg-slate-50"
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
              disabled={submitting}
              maxLength={VIDEO_DESC_MAX}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summarize key formulas, topics covered, or exam tips for students..."
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 resize-none disabled:bg-slate-50"
            />
          </div>

          {/* Optional Cover Image File */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Cover Image (optional)
            </span>
            <input
              ref={thumbInputRef}
              id="video-thumb-file-input"
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              onChange={handleThumbFileChange}
              disabled={submitting}
              className="sr-only"
            />

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/70">
              {activeThumbPreview ? (
                <div
                  className={`overflow-hidden rounded-lg border border-slate-200 bg-slate-200 shrink-0 ${
                    kind === 'reel' ? 'w-14 aspect-[9/16]' : 'w-28 aspect-video'
                  }`}
                >
                  <img
                    src={activeThumbPreview}
                    alt="Cover preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div
                  className={`rounded-lg border border-dashed border-slate-300 bg-white flex items-center justify-center text-slate-400 shrink-0 ${
                    kind === 'reel' ? 'w-14 aspect-[9/16]' : 'w-28 aspect-video'
                  }`}
                >
                  <ImagePlus className="w-5 h-5" aria-hidden="true" />
                </div>
              )}

              <div className="flex-1 min-w-0 space-y-1.5">
                <p className="text-xs text-slate-600">
                  {thumbSource === 'auto'
                    ? 'Auto-captured frame from your selected video. You can replace it with a custom image.'
                    : thumbSource === 'custom'
                      ? `Custom cover selected (${customThumbFile?.name ?? 'image'}).`
                      : thumbSource === 'existing'
                        ? 'Using existing cover image.'
                        : 'Automatically captured from the video, or upload a JPG, PNG, or WebP cover (up to 5 MB).'}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => thumbInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-50"
                  >
                    <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                    {activeThumbPreview ? 'Replace Cover' : 'Upload Cover Image'}
                  </button>
                  {activeThumbPreview && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleClearCover}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg disabled:opacity-50"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Publish Toggle */}
          <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              disabled={submitting}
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

          {/* Upload Progress Bar */}
          {submitting && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-blue-900">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-700" aria-hidden="true" />
                  {uploadStage || 'Saving...'}
                </span>
                {videoFile && uploadStage.startsWith('Uploading video') && (
                  <span className="font-mono tabular-nums text-blue-800">{uploadPercent}%</span>
                )}
              </div>
              <div className="h-2 w-full rounded-full bg-blue-100 overflow-hidden">
                <div
                  className="h-full bg-blue-700 transition-all duration-200"
                  style={{
                    width: `${videoFile ? Math.max(4, uploadPercent) : 100}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="pt-2 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
            <button
              type="button"
              onClick={handleCancelOrClose}
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              {submitting ? 'Cancel Upload' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting || inspectingVideo}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 sm:py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              {editingLesson
                ? 'Save Changes'
                : published
                  ? `Upload & Publish ${kind === 'reel' ? 'Reel' : 'Video'}`
                  : 'Upload & Save Draft'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
