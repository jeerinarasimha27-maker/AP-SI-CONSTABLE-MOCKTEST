import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  Film,
  Loader2,
  Pencil,
  Play,
  PlaySquare,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { VideoExamScope, VideoLesson, VideoLessonKind } from '../types/exam';
import {
  createVideoLesson,
  deleteVideoLesson,
  listVideoLessons,
  updateVideoLesson,
  type VideoLessonInput,
} from '../lib/videosDb';
import { getExamScopeLabel, isSafeMediaImageUrl, VIDEO_EXAM_OPTIONS } from '../lib/videoUtils';
import { deleteUploadedMedia } from '../lib/videoUpload';
import { BUILT_IN_VIDEO_LESSONS } from '../data/builtInVideos';
import { DeveloperUploadModal } from './DeveloperUploadModal';
import { VideoPlayerModal } from './VideoPlayerModal';

interface VideoLessonsViewProps {
  authUser: User | null;
  isDeveloper: boolean;
  onOpenAuth: () => void;
}

type FormatFilter = 'all' | 'video' | 'reel' | 'drafts';

export const VideoLessonsView: React.FC<VideoLessonsViewProps> = ({
  authUser,
  isDeveloper,
  onOpenAuth,
}) => {
  const [lessons, setLessons] = useState<VideoLesson[]>(BUILT_IN_VIDEO_LESSONS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');
  const [examFilter, setExamFilter] = useState<'all-exams' | VideoExamScope>('all-exams');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [activeLesson, setActiveLesson] = useState<VideoLesson | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadDefaultKind, setUploadDefaultKind] = useState<VideoLessonKind>('video');
  const [editingLesson, setEditingLesson] = useState<VideoLesson | null>(null);

  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>({});

  const flashNotice = useCallback((msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((curr) => (curr === msg ? null : curr));
    }, 3500);
  }, []);

  const fetchLessons = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await listVideoLessons(isDeveloper);
      const seen = new Set(items.map((item) => item.id));
      const merged = [
        ...items,
        ...BUILT_IN_VIDEO_LESSONS.filter((item) => !seen.has(item.id)),
      ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      setLessons(merged);
    } catch (err) {
      console.error('Failed to load video lessons:', err);
      setLessons(BUILT_IN_VIDEO_LESSONS);
      setError('Could not load video lessons right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [isDeveloper]);

  useEffect(() => {
    void fetchLessons();
  }, [fetchLessons]);

  useEffect(() => {
    if (!isDeveloper && formatFilter === 'drafts') {
      setFormatFilter('all');
    }
  }, [isDeveloper, formatFilter]);

  const availableSubjects = useMemo(() => {
    const set = new Set<string>();
    for (const item of lessons) {
      if (item.subject.trim()) set.add(item.subject.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [lessons]);

  const counts = useMemo(() => {
    let videos = 0;
    let reels = 0;
    let drafts = 0;
    for (const item of lessons) {
      if (!item.published) {
        drafts += 1;
      } else if (item.kind === 'reel') {
        reels += 1;
      } else {
        videos += 1;
      }
    }
    return {
      all: isDeveloper ? lessons.length : videos + reels,
      videos,
      reels,
      drafts,
    };
  }, [lessons, isDeveloper]);

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return lessons.filter((item) => {
      if (!isDeveloper && !item.published) return false;
      if (formatFilter === 'drafts') {
        if (item.published) return false;
      } else if (formatFilter === 'video') {
        if (item.kind !== 'video') return false;
        if (!item.published && !isDeveloper) return false;
      } else if (formatFilter === 'reel') {
        if (item.kind !== 'reel') return false;
        if (!item.published && !isDeveloper) return false;
      }

      if (examFilter !== 'all-exams' && item.examCategory !== examFilter) return false;
      if (subjectFilter !== 'all' && item.subject !== subjectFilter) return false;

      if (q) {
        const hay = `${item.title} ${item.description} ${item.subject} ${getExamScopeLabel(item.examCategory)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [lessons, isDeveloper, formatFilter, examFilter, subjectFilter, searchQuery]);

  const reelItems = useMemo(
    () => filteredLessons.filter((item) => item.kind === 'reel'),
    [filteredLessons],
  );
  const videoItems = useMemo(
    () => filteredLessons.filter((item) => item.kind === 'video'),
    [filteredLessons],
  );

  const playerPlaylist = useMemo(() => {
    if (!activeLesson) return [];
    return activeLesson.kind === 'reel' ? reelItems : videoItems;
  }, [activeLesson, reelItems, videoItems]);

  const handleOpenCreate = (kind: VideoLessonKind = 'video') => {
    if (!isDeveloper || !authUser) {
      onOpenAuth();
      return;
    }
    setEditingLesson(null);
    setUploadDefaultKind(kind);
    setUploadOpen(true);
  };

  const handleOpenEdit = (lesson: VideoLesson) => {
    if (!isDeveloper || !authUser) return;
    setEditingLesson(lesson);
    setUploadDefaultKind(lesson.kind);
    setUploadOpen(true);
  };

  const handleSaveLesson = async (
    input: VideoLessonInput,
    editingId: string | null,
    previousLesson?: VideoLesson | null,
  ) => {
    if (!isDeveloper || !authUser) {
      throw new Error('Only the developer account can publish or update videos and reels.');
    }

    if (editingId) {
      const updatedPatch = await updateVideoLesson(editingId, input);
      setLessons((prev) =>
        prev.map((item) => (item.id === editingId ? { ...item, ...updatedPatch } : item)),
      );
      setActiveLesson((prev) =>
        prev && prev.id === editingId ? { ...prev, ...updatedPatch } : prev,
      );
      if (previousLesson?.videoUrl && previousLesson.videoUrl !== updatedPatch.videoUrl) {
        void deleteUploadedMedia(authUser, previousLesson.videoUrl);
      }
      if (
        previousLesson?.thumbnailUrl &&
        previousLesson.thumbnailUrl !== updatedPatch.thumbnailUrl
      ) {
        void deleteUploadedMedia(authUser, previousLesson.thumbnailUrl);
      }
      flashNotice('Saved changes.');
    } else {
      const created = await createVideoLesson(authUser, input);
      setLessons((prev) => [created, ...prev]);
      flashNotice(
        created.published
          ? created.kind === 'reel'
            ? 'Reel published.'
            : 'Video lesson published.'
          : 'Saved as draft.',
      );
    }

    setUploadOpen(false);
    setEditingLesson(null);
  };

  const handleTogglePublish = async (lesson: VideoLesson) => {
    if (!isDeveloper || !authUser) return;
    setBusyId(lesson.id);
    setError(null);
    try {
      const nextPublished = !lesson.published;
      const updatedPatch = await updateVideoLesson(lesson.id, {
        title: lesson.title,
        description: lesson.description,
        kind: lesson.kind,
        examCategory: lesson.examCategory,
        subject: lesson.subject,
        videoUrl: lesson.videoUrl,
        thumbnailUrl: lesson.thumbnailUrl,
        durationLabel: lesson.durationLabel,
        published: nextPublished,
      });
      setLessons((prev) =>
        prev.map((item) => (item.id === lesson.id ? { ...item, ...updatedPatch } : item)),
      );
      flashNotice(nextPublished ? 'Published for all learners.' : 'Moved to drafts.');
    } catch (err) {
      console.error('Failed to update publish status:', err);
      setError('Could not update visibility. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async (lessonId: string) => {
    if (!isDeveloper || !authUser) return;
    const targetLesson = lessons.find((item) => item.id === lessonId);
    setBusyId(lessonId);
    setError(null);
    try {
      await deleteVideoLesson(lessonId);
      if (targetLesson?.videoUrl) {
        void deleteUploadedMedia(authUser, targetLesson.videoUrl);
      }
      if (targetLesson?.thumbnailUrl) {
        void deleteUploadedMedia(authUser, targetLesson.thumbnailUrl);
      }
      setLessons((prev) => prev.filter((item) => item.id !== lessonId));
      setActiveLesson((prev) => (prev?.id === lessonId ? null : prev));
      setPendingDeleteId(null);
      flashNotice('Removed from library.');
    } catch (err) {
      console.error('Failed to delete video lesson:', err);
      setError('Could not delete this item. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const clearFilters = () => {
    setFormatFilter('all');
    setExamFilter('all-exams');
    setSubjectFilter('all');
    setSearchQuery('');
  };

  const hasActiveFilters =
    formatFilter !== 'all' ||
    examFilter !== 'all-exams' ||
    subjectFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const renderDevActions = (lesson: VideoLesson, compact = false) => {
    if (!isDeveloper || lesson.isBuiltIn) return null;
    const isBusy = busyId === lesson.id;
    const isDeleting = pendingDeleteId === lesson.id;

    return (
      <div
        className={`flex items-center justify-between gap-1.5 border-t border-slate-100 bg-slate-50/80 ${
          compact ? 'px-2.5 py-2' : 'px-3.5 py-2.5'
        }`}
      >
        {isDeleting ? (
          <div className="flex items-center justify-between w-full gap-1.5">
            <span className="text-[11px] font-medium text-rose-700 truncate">Delete?</span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleConfirmDelete(lesson.id)}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-md"
              >
                {isBusy ? (
                  <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="w-3 h-3" aria-hidden="true" />
                )}
                Yes
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setPendingDeleteId(null)}
                className="inline-flex items-center px-1.5 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-md"
                aria-label="Cancel delete"
              >
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleOpenEdit(lesson)}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 hover:text-blue-700 hover:bg-white rounded-md transition-colors"
              title="Edit"
            >
              <Pencil className="w-3 h-3" aria-hidden="true" />
              {!compact && <span>Edit</span>}
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleTogglePublish(lesson)}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md transition-colors ${
                lesson.published
                  ? 'text-slate-700 hover:text-amber-700 hover:bg-white'
                  : 'text-emerald-700 hover:bg-emerald-50'
              }`}
              title={lesson.published ? 'Unpublish' : 'Publish'}
            >
              {isBusy ? (
                <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
              ) : lesson.published ? (
                <EyeOff className="w-3 h-3" aria-hidden="true" />
              ) : (
                <Eye className="w-3 h-3" aria-hidden="true" />
              )}
              {!compact && <span>{lesson.published ? 'Hide' : 'Publish'}</span>}
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => setPendingDeleteId(lesson.id)}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors"
              title="Delete"
              aria-label={`Delete ${lesson.title}`}
            >
              <Trash2 className="w-3 h-3" aria-hidden="true" />
              {!compact && <span>Delete</span>}
            </button>
          </>
        )}
      </div>
    );
  };

  return (
    <main className="mx-auto max-w-[1200px] px-4 sm:px-6 py-5 sm:py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1
              className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Video Lessons &amp; Reels
            </h1>
            {isDeveloper && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-blue-800 bg-blue-50 border border-blue-200 rounded-md">
                <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                Developer
              </span>
            )}
          </div>
          <p className="mt-1.5 text-sm text-slate-600 max-w-xl">
            Topic lectures and short revision reels curated for AP SI, AP Constable, and TG Police
            exam preparation.
          </p>
        </div>

        {isDeveloper && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenCreate('reel')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
            >
              <Film className="w-3.5 h-3.5" aria-hidden="true" />
              Add Reel
            </button>
            <button
              type="button"
              onClick={() => handleOpenCreate('video')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Upload Video
            </button>
          </div>
        )}
      </div>

      {/* Inline status notice */}
      {notice && (
        <div className="mt-4 flex items-center justify-between gap-3 px-4 py-2.5 text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-emerald-700 hover:text-emerald-900"
            aria-label="Dismiss notice"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div className="mt-4 flex items-center justify-between gap-3 px-4 py-3 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => void fetchLessons()}
            className="inline-flex items-center gap-1 px-2.5 py-1 font-semibold bg-white border border-rose-200 rounded-md hover:bg-rose-100 shrink-0"
          >
            <RefreshCw className="w-3 h-3" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {/* Format Tabs & Filters */}
      <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Filter by format"
          className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 self-start max-w-full overflow-x-auto"
        >
          {(
            [
              { id: 'all', label: 'All', count: counts.all },
              { id: 'video', label: 'Videos', count: counts.videos },
              { id: 'reel', label: 'Reels', count: counts.reels },
              ...(isDeveloper ? [{ id: 'drafts' as const, label: 'Drafts', count: counts.drafts }] : []),
            ] as const
          ).map((tab) => {
            const active = formatFilter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setFormatFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono tabular-nums text-[11px] ${
                    active ? 'text-blue-700' : 'text-slate-400'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <div className="relative w-full sm:w-auto sm:flex-initial sm:min-w-[200px]">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title or topic..."
              aria-label="Search videos and reels"
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          <select
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value as 'all-exams' | VideoExamScope)}
            aria-label="Filter by exam"
            className="flex-1 sm:flex-none min-w-0 max-w-full px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all-exams">All Exams</option>
            {VIDEO_EXAM_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          {availableSubjects.length > 0 && (
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              aria-label="Filter by subject"
              className="flex-1 sm:flex-none min-w-0 max-w-full px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">All Subjects</option>
              {availableSubjects.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:text-blue-900"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Loading skeleton */}
      {loading ? (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse"
            >
              <div className="aspect-video bg-slate-200" />
              <div className="p-4 space-y-2.5">
                <div className="h-3 w-24 bg-slate-200 rounded" />
                <div className="h-4 w-4/5 bg-slate-200 rounded" />
                <div className="h-3 w-full bg-slate-100 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredLessons.length === 0 ? (
        /* Empty state */
        <div className="mt-10 bg-white border border-slate-200 rounded-xl px-4 sm:px-6 py-12 sm:py-16 text-center">
          <div className="mx-auto w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500">
            {formatFilter === 'reel' ? (
              <Film className="w-6 h-6" aria-hidden="true" />
            ) : (
              <PlaySquare className="w-6 h-6" aria-hidden="true" />
            )}
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-900">
            {hasActiveFilters
              ? 'No matching videos or reels'
              : isDeveloper
                ? 'Start building your video library'
                : 'No videos published yet'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
            {hasActiveFilters
              ? 'Try adjusting your search query or clearing the active filters.'
              : isDeveloper
                ? 'Upload widescreen topic lectures or short vertical revision reels directly from your device (MP4, WebM, MOV, M4V, or OGG).'
                : 'Published video lessons and quick revision reels will appear here soon.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg"
            >
              Clear filters
            </button>
          ) : (
            isDeveloper && (
              <button
                type="button"
                onClick={() => handleOpenCreate('video')}
                className="mt-5 inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Upload First Video or Reel
              </button>
            )
          )}
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          {/* Revision Reels Shelf */}
          {reelItems.length > 0 && (
            <section aria-labelledby="reels-heading">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <Film className="w-4 h-4 text-blue-700" aria-hidden="true" />
                  <h2
                    id="reels-heading"
                    className="text-lg font-bold tracking-tight text-slate-900"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Revision Reels
                  </h2>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    ({reelItems.length})
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
                {reelItems.map((reel) => {
                  const hasThumb =
                    isSafeMediaImageUrl(reel.thumbnailUrl) && !brokenThumbs[reel.id];
                  return (
                    <article
                      key={reel.id}
                      className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-slate-300 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => setActiveLesson(reel)}
                        className="relative w-full aspect-[9/16] bg-slate-900 overflow-hidden text-left focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600"
                      >
                        {hasThumb ? (
                          <img
                            src={reel.thumbnailUrl}
                            alt=""
                            loading="lazy"
                            onError={() =>
                              setBrokenThumbs((prev) => ({ ...prev, [reel.id]: true }))
                            }
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-blue-950 flex flex-col items-center justify-center p-4 text-center">
                            <Film
                              className="w-8 h-8 text-blue-300/80 mb-2"
                              aria-hidden="true"
                            />
                            <span className="text-[11px] font-medium text-slate-300 line-clamp-2">
                              {reel.subject || 'Revision Reel'}
                            </span>
                          </div>
                        )}

                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-transparent" />

                        {!reel.published && isDeveloper && (
                          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide bg-amber-500 text-slate-950 rounded">
                            Draft
                          </span>
                        )}

                        <span className="absolute inset-0 flex items-center justify-center">
                          <span className="w-11 h-11 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                            <Play className="w-5 h-5 fill-slate-900 ml-0.5" aria-hidden="true" />
                          </span>
                        </span>

                        {reel.durationLabel && (
                          <span className="absolute bottom-2.5 right-2.5 px-1.5 py-0.5 text-[10px] font-mono tabular-nums font-semibold text-white bg-slate-950/80 rounded">
                            {reel.durationLabel}
                          </span>
                        )}

                        <div className="absolute bottom-2.5 left-2.5 right-12 sm:right-14">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-200 truncate">
                            {reel.subject || getExamScopeLabel(reel.examCategory)}
                          </p>
                          <h3 className="mt-0.5 text-xs font-semibold text-white leading-snug line-clamp-2">
                            {reel.title}
                          </h3>
                        </div>
                      </button>

                      {renderDevActions(reel, true)}
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Full Video Lessons Grid */}
          {videoItems.length > 0 && (
            <section aria-labelledby="videos-heading">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <PlaySquare className="w-4 h-4 text-blue-700" aria-hidden="true" />
                  <h2
                    id="videos-heading"
                    className="text-lg font-bold tracking-tight text-slate-900"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Video Lessons
                  </h2>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    ({videoItems.length})
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {videoItems.map((video) => {
                  const hasThumb =
                    isSafeMediaImageUrl(video.thumbnailUrl) && !brokenThumbs[video.id];
                  return (
                    <article
                      key={video.id}
                      className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-slate-300 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => setActiveLesson(video)}
                        className="relative w-full aspect-video bg-slate-900 overflow-hidden text-left focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600"
                      >
                        {hasThumb ? (
                          <img
                            src={video.thumbnailUrl}
                            alt=""
                            loading="lazy"
                            onError={() =>
                              setBrokenThumbs((prev) => ({ ...prev, [video.id]: true }))
                            }
                            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-blue-950 flex items-center justify-center">
                            <PlaySquare
                              className="w-10 h-10 text-blue-300/80"
                              aria-hidden="true"
                            />
                          </div>
                        )}

                        <div className="absolute inset-0 bg-slate-950/15 group-hover:bg-slate-950/30 transition-colors flex items-center justify-center">
                          <span className="w-12 h-12 rounded-full bg-white/95 text-slate-900 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                            <Play className="w-5 h-5 fill-slate-900 ml-0.5" aria-hidden="true" />
                          </span>
                        </div>

                        {!video.published && isDeveloper && (
                          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide bg-amber-500 text-slate-950 rounded">
                            Draft
                          </span>
                        )}

                        {video.durationLabel && (
                          <span className="absolute bottom-2.5 right-2.5 px-1.5 py-0.5 text-[11px] font-mono tabular-nums font-semibold text-white bg-slate-950/80 rounded">
                            {video.durationLabel}
                          </span>
                        )}
                      </button>

                      <div className="p-4 flex-1 flex flex-col">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-700 truncate">
                          {getExamScopeLabel(video.examCategory)}
                          {video.subject ? ` · ${video.subject}` : ''}
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveLesson(video)}
                          className="mt-1 text-left focus:outline-none"
                        >
                          <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-blue-700 transition-colors">
                            {video.title}
                          </h3>
                        </button>
                        {video.description && (
                          <p className="mt-1.5 text-xs text-slate-600 leading-relaxed line-clamp-2">
                            {video.description}
                          </p>
                        )}
                      </div>

                      {renderDevActions(video, false)}
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Video / Reel Player Modal */}
      <VideoPlayerModal
        lesson={activeLesson}
        playlist={playerPlaylist}
        onClose={() => setActiveLesson(null)}
        onSelectLesson={setActiveLesson}
      />

      {/* Developer-only Upload / Edit Modal */}
      {isDeveloper && (
        <DeveloperUploadModal
          open={uploadOpen}
          authUser={authUser}
          editingLesson={editingLesson}
          defaultKind={uploadDefaultKind}
          onClose={() => {
            setUploadOpen(false);
            setEditingLesson(null);
          }}
          onSave={handleSaveLesson}
        />
      )}
    </main>
  );
};
