import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { VideoLesson } from '../types/exam';
import { getExamScopeLabel, isSafeMediaImageUrl, parseVideoUrl } from '../lib/videoUtils';

interface VideoPlayerModalProps {
  lesson: VideoLesson | null;
  playlist: VideoLesson[];
  onClose: () => void;
  onSelectLesson: (lesson: VideoLesson) => void;
}

export const VideoPlayerModal: React.FC<VideoPlayerModalProps> = ({
  lesson,
  playlist,
  onClose,
  onSelectLesson,
}) => {
  const currentIndex = useMemo(() => {
    if (!lesson) return -1;
    return playlist.findIndex((item) => item.id === lesson.id);
  }, [lesson, playlist]);

  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < playlist.length - 1;

  const [playbackError, setPlaybackError] = useState(false);

  const media = useMemo(() => {
    if (!lesson) return null;
    return parseVideoUrl(lesson.videoUrl).media;
  }, [lesson]);

  useEffect(() => {
    setPlaybackError(false);
  }, [lesson?.id]);

  useEffect(() => {
    if (!lesson) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowUp') && hasPrev) {
        e.preventDefault();
        onSelectLesson(playlist[currentIndex - 1]);
      } else if ((e.key === 'ArrowRight' || e.key === 'ArrowDown') && hasNext) {
        e.preventDefault();
        onSelectLesson(playlist[currentIndex + 1]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lesson, hasPrev, hasNext, currentIndex, playlist, onClose, onSelectLesson]);

  if (!lesson) return null;

  const isReel = lesson.kind === 'reel';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Close button */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close player"
        className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10 p-2 rounded-full bg-slate-900/70 sm:bg-white/10 hover:bg-white/20 text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <X className="w-5 h-5" aria-hidden="true" />
      </button>

      {/* Prev / Next floating arrows */}
      {hasPrev && (
        <button
          type="button"
          onClick={() => onSelectLesson(playlist[currentIndex - 1])}
          aria-label={isReel ? 'Previous reel' : 'Previous video'}
          className="hidden sm:flex absolute left-4 lg:left-8 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <ChevronLeft className="w-6 h-6" aria-hidden="true" />
        </button>
      )}

      {hasNext && (
        <button
          type="button"
          onClick={() => onSelectLesson(playlist[currentIndex + 1])}
          aria-label={isReel ? 'Next reel' : 'Next video'}
          className="hidden sm:flex absolute right-4 lg:right-8 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <ChevronRight className="w-6 h-6" aria-hidden="true" />
        </button>
      )}

      {isReel ? (
        /* Vertical Reel Player Layout */
        <div className="w-full max-w-[400px] max-h-[92dvh] flex flex-col bg-slate-950 rounded-2xl overflow-hidden border border-white/15 shadow-2xl">
          <div className="relative w-full aspect-[9/16] max-h-[64dvh] bg-black">
            {media?.embedUrl ? (
              <iframe
                key={lesson.id}
                src={media.embedUrl}
                title={lesson.title}
                referrerPolicy="strict-origin-when-cross-origin"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                className="w-full h-full border-0"
              />
            ) : media?.isDirectVideo && !playbackError ? (
              <video
                key={lesson.id}
                src={media.normalizedUrl}
                poster={isSafeMediaImageUrl(lesson.thumbnailUrl) ? lesson.thumbnailUrl : undefined}
                controls
                playsInline
                autoPlay
                preload="metadata"
                onError={() => setPlaybackError(true)}
                className="w-full h-full object-contain bg-black"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center px-6 text-center text-sm text-slate-300">
                This reel file cannot be played right now.
              </div>
            )}
          </div>

          <div className="p-4 text-white space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
              {getExamScopeLabel(lesson.examCategory)}
              {lesson.subject ? ` · ${lesson.subject}` : ''}
              {lesson.durationLabel ? ` · ${lesson.durationLabel}` : ''}
            </p>
            <h2 id="player-modal-title" className="text-base font-bold leading-snug text-white">
              {lesson.title}
            </h2>
            {lesson.description && (
              <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                {lesson.description}
              </p>
            )}

            <div className="pt-2 flex items-center justify-between gap-2 sm:hidden">
              <button
                type="button"
                disabled={!hasPrev}
                onClick={() => hasPrev && onSelectLesson(playlist[currentIndex - 1])}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-white/10 rounded-lg disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                Prev
              </button>
              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                {currentIndex + 1} / {playlist.length}
              </span>
              <button
                type="button"
                disabled={!hasNext}
                onClick={() => hasNext && onSelectLesson(playlist[currentIndex + 1])}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-white/10 rounded-lg disabled:opacity-40"
              >
                Next
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Widescreen 16:9 Lesson Player Layout */
        <div className="w-full max-w-4xl max-h-[92dvh] overflow-y-auto bg-slate-900 rounded-2xl border border-white/15 shadow-2xl">
          <div className="relative w-full aspect-video bg-black">
            {media?.embedUrl ? (
              <iframe
                key={lesson.id}
                src={media.embedUrl}
                title={lesson.title}
                referrerPolicy="strict-origin-when-cross-origin"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                className="w-full h-full border-0"
              />
            ) : media?.isDirectVideo && !playbackError ? (
              <video
                key={lesson.id}
                src={media.normalizedUrl}
                poster={isSafeMediaImageUrl(lesson.thumbnailUrl) ? lesson.thumbnailUrl : undefined}
                controls
                playsInline
                autoPlay
                preload="metadata"
                onError={() => setPlaybackError(true)}
                className="w-full h-full object-contain bg-black"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center px-6 text-center text-sm text-slate-300">
                This video file cannot be played right now.
              </div>
            )}
          </div>

          <div className="p-5 sm:p-6 text-white space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                {getExamScopeLabel(lesson.examCategory)}
                {lesson.subject ? ` · ${lesson.subject}` : ''}
                {lesson.durationLabel ? ` · ${lesson.durationLabel}` : ''}
              </p>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {currentIndex + 1} / {playlist.length}
              </span>
            </div>
            <h2 id="player-modal-title" className="text-xl font-bold leading-snug text-white">
              {lesson.title}
            </h2>
            {lesson.description && (
              <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                {lesson.description}
              </p>
            )}

            <div className="pt-3 flex items-center justify-between gap-2 sm:hidden">
              <button
                type="button"
                disabled={!hasPrev}
                onClick={() => hasPrev && onSelectLesson(playlist[currentIndex - 1])}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-white/10 rounded-lg disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                Previous
              </button>
              <button
                type="button"
                disabled={!hasNext}
                onClick={() => hasNext && onSelectLesson(playlist[currentIndex + 1])}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-white/10 rounded-lg disabled:opacity-40"
              >
                Next
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
