import type { VideoExamScope, VideoLessonKind, VideoSourceType } from '../types/exam';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const VIDEO_TITLE_MIN = 3;
export const VIDEO_TITLE_MAX = 120;
export const VIDEO_DESC_MAX = 600;
export const VIDEO_SUBJECT_MAX = 60;
export const VIDEO_URL_MIN = 12;
export const VIDEO_URL_MAX = 500;
export const VIDEO_DURATION_MAX = 20;
export const VIDEO_HTTPS_REGEX = /^https:\/\/[A-Za-z0-9._~:/?#[\]@!$&'()*+,;=%\-]+$/;
export const VIDEO_UPLOADED_PATH_REGEX =
  /^\/api\/videos\/vid-[0-9]{10,16}-[a-f0-9]{16,32}\.(mp4|webm|mov|m4v|ogg)$/;
export const THUMB_UPLOADED_PATH_REGEX =
  /^\/api\/thumbnails\/thm-[0-9]{10,16}-[a-f0-9]{16,32}\.(jpg|jpeg|png|webp)$/;
export const BUNDLED_VIDEO_PATH_REGEX =
  /^\/assets\/aistudio\/[A-Za-z0-9._-]+\.(mp4|webm|mov|m4v|ogg)$/;
export const BUNDLED_IMAGE_PATH_REGEX =
  /^\/assets\/aistudio\/[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp)$/;
export const VIDEO_DURATION_REGEX = /^[0-9:a-zA-Z ]*$/;

export const MAX_VIDEO_UPLOAD_BYTES = 150 * 1024 * 1024; // 150 MB
export const MAX_THUMB_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const ACCEPTED_VIDEO_EXTENSIONS = ['.mp4', '.webm', '.mov', '.m4v', '.ogg'];
export const ACCEPTED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

export const DEVELOPER_EMAIL = 'jeerinarasimha27@gmail.com';

export function isUploadedVideoPath(val: string): boolean {
  return VIDEO_UPLOADED_PATH_REGEX.test(val.trim());
}

export function isUploadedThumbPath(val: string): boolean {
  return THUMB_UPLOADED_PATH_REGEX.test(val.trim());
}

export function isBundledVideoPath(val: string): boolean {
  const trimmed = val.trim();
  return !trimmed.includes('..') && BUNDLED_VIDEO_PATH_REGEX.test(trimmed);
}

export function isBundledImagePath(val: string): boolean {
  const trimmed = val.trim();
  return !trimmed.includes('..') && BUNDLED_IMAGE_PATH_REGEX.test(trimmed);
}

export function isSafeMediaImageUrl(val: string): boolean {
  const trimmed = val.trim();
  return Boolean(
    trimmed &&
      (isUploadedThumbPath(trimmed) || isBundledImagePath(trimmed) || trimmed.startsWith('https://')),
  );
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDurationSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '';
  const total = Math.round(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export const VIDEO_EXAM_OPTIONS: Array<{ id: VideoExamScope; label: string }> = [
  { id: 'all', label: 'All Exams' },
  { id: 'ap-si', label: 'AP SI' },
  { id: 'ap-constable', label: 'AP Constable' },
  { id: 'tg-police', label: 'TG Police' },
];

export const VIDEO_SUBJECT_SUGGESTIONS: string[] = [
  'Arithmetic',
  'Reasoning',
  'English',
  'History',
  'Geography',
  'Indian Polity',
  'Economy',
  'General Science',
  'Current Affairs',
  'Telangana Movement',
  'Exam Strategy',
];

export interface ParsedVideoMedia {
  sourceType: VideoSourceType;
  normalizedUrl: string;
  embedUrl: string | null;
  autoThumbnailUrl: string;
  suggestedKind: VideoLessonKind;
  isDirectVideo: boolean;
}

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

const VIMEO_HOSTS = new Set(['vimeo.com', 'www.vimeo.com', 'player.vimeo.com']);

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{6,20}$/;
const VIMEO_ID_REGEX = /^\d{5,15}$/;

export function parseVideoUrl(rawUrl: string): { media: ParsedVideoMedia | null; error: string | null } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { media: null, error: 'Upload a video file.' };
  }
  // Uploaded video file served from our Express backend or bundled static asset
  if (isUploadedVideoPath(trimmed) || isBundledVideoPath(trimmed)) {
    return {
      media: {
        sourceType: 'direct',
        normalizedUrl: trimmed,
        embedUrl: null,
        autoThumbnailUrl: '',
        suggestedKind: 'video',
        isDirectVideo: true,
      },
      error: null,
    };
  }
  if (trimmed.length < VIDEO_URL_MIN || trimmed.length > VIDEO_URL_MAX) {
    return {
      media: null,
      error: `URL must be between ${VIDEO_URL_MIN} and ${VIDEO_URL_MAX} characters.`,
    };
  }
  if (!VIDEO_HTTPS_REGEX.test(trimmed)) {
    return {
      media: null,
      error: 'Only uploaded video files or valid HTTPS links are supported.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { media: null, error: 'Enter a valid HTTPS URL.' };
  }

  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
    return { media: null, error: 'Use a standard HTTPS link without embedded credentials.' };
  }

  const host = parsed.hostname.toLowerCase();

  // YouTube / YouTube Shorts
  if (YOUTUBE_HOSTS.has(host)) {
    let videoId = '';
    let isShort = false;

    if (host === 'youtu.be') {
      videoId = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
    } else if (parsed.pathname.startsWith('/shorts/')) {
      videoId = parsed.pathname.split('/')[2] ?? '';
      isShort = true;
    } else if (parsed.pathname.startsWith('/embed/')) {
      videoId = parsed.pathname.split('/')[2] ?? '';
    } else if (parsed.pathname.startsWith('/live/')) {
      videoId = parsed.pathname.split('/')[2] ?? '';
    } else {
      videoId = parsed.searchParams.get('v') ?? '';
    }

    if (!YOUTUBE_ID_REGEX.test(videoId)) {
      return {
        media: null,
        error: 'Could not read the YouTube video ID from this link. Use a watch, share, or Shorts URL.',
      };
    }

    const embedUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0&modestbranding=1`;
    const autoThumbnailUrl = `https://img.youtube.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;

    return {
      media: {
        sourceType: 'youtube',
        normalizedUrl: isShort
          ? `https://www.youtube.com/shorts/${videoId}`
          : `https://www.youtube.com/watch?v=${videoId}`,
        embedUrl,
        autoThumbnailUrl,
        suggestedKind: isShort ? 'reel' : 'video',
        isDirectVideo: false,
      },
      error: null,
    };
  }

  // Vimeo
  if (VIMEO_HOSTS.has(host)) {
    const parts = parsed.pathname.split('/').filter(Boolean);
    const maybeId = host === 'player.vimeo.com' && parts[0] === 'video' ? parts[1] : parts[parts.length - 1];
    if (!maybeId || !VIMEO_ID_REGEX.test(maybeId)) {
      return {
        media: null,
        error: 'Could not read the Vimeo video ID. Use a standard vimeo.com/12345678 link.',
      };
    }

    return {
      media: {
        sourceType: 'vimeo',
        normalizedUrl: `https://vimeo.com/${maybeId}`,
        embedUrl: `https://player.vimeo.com/video/${encodeURIComponent(maybeId)}?dnt=1`,
        autoThumbnailUrl: '',
        suggestedKind: 'video',
        isDirectVideo: false,
      },
      error: null,
    };
  }

  // Direct HTTPS Video (MP4 / WebM / MOV / M4V / OGG or Firebase Storage / CDN media URL)
  return {
    media: {
      sourceType: 'direct',
      normalizedUrl: trimmed,
      embedUrl: null,
      autoThumbnailUrl: '',
      suggestedKind: 'video',
      isDirectVideo: true,
    },
    error: null,
  };
}

export function validateOptionalThumbnailUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (isUploadedThumbPath(trimmed) || isBundledImagePath(trimmed)) return null;
  if (trimmed.length > VIDEO_URL_MAX || !VIDEO_HTTPS_REGEX.test(trimmed)) {
    return 'Thumbnail must be an uploaded image or valid HTTPS URL (or leave blank).';
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      return 'Thumbnail must use a plain HTTPS URL.';
    }
  } catch {
    return 'Thumbnail must be a valid HTTPS URL.';
  }
  return null;
}

export function sanitizeDurationLabel(raw: string): string {
  return raw.trim().replace(/[^0-9:a-zA-Z ]/g, '').slice(0, VIDEO_DURATION_MAX);
}

export function getExamScopeLabel(scope: VideoExamScope): string {
  const found = VIDEO_EXAM_OPTIONS.find((item) => item.id === scope);
  return found ? found.label : 'All Exams';
}
