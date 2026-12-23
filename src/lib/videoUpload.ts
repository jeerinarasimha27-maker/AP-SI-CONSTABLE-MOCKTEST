import type { User } from 'firebase/auth';
import {
  ACCEPTED_IMAGE_EXTENSIONS,
  ACCEPTED_VIDEO_EXTENSIONS,
  formatDurationSeconds,
  isUploadedThumbPath,
  isUploadedVideoPath,
  MAX_THUMB_UPLOAD_BYTES,
  MAX_VIDEO_UPLOAD_BYTES,
} from './videoUtils';

export interface UploadedMediaResult {
  url: string;
  fileName: string;
  sizeBytes: number;
  mimeType: string;
}

export interface LocalVideoMetadata {
  durationSeconds: number;
  durationLabel: string;
  width: number;
  height: number;
  isPortrait: boolean;
  posterFile: File | null;
  posterPreviewUrl: string | null;
}

const ALLOWED_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/x-m4v',
  'video/webm',
  'video/quicktime',
  'video/ogg',
]);

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function getExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  return idx >= 0 ? fileName.slice(idx).toLowerCase() : '';
}

export function validateVideoFile(file: File): string | null {
  const ext = getExtension(file.name);
  const mimeOk = file.type ? ALLOWED_VIDEO_MIMES.has(file.type.toLowerCase()) : false;
  const extOk = ACCEPTED_VIDEO_EXTENSIONS.includes(ext);
  if (!mimeOk && !extOk) {
    return 'Choose an MP4, WebM, MOV, M4V, or OGG video file.';
  }
  if (file.size <= 0) {
    return 'The selected video file is empty.';
  }
  if (file.size > MAX_VIDEO_UPLOAD_BYTES) {
    return 'Video file must be 150 MB or smaller.';
  }
  return null;
}

export function validateThumbnailFile(file: File): string | null {
  const ext = getExtension(file.name);
  const mimeOk = file.type ? ALLOWED_IMAGE_MIMES.has(file.type.toLowerCase()) : false;
  const extOk = ACCEPTED_IMAGE_EXTENSIONS.includes(ext);
  if (!mimeOk && !extOk) {
    return 'Choose a JPG, PNG, or WebP image for the cover thumbnail.';
  }
  if (file.size <= 0) {
    return 'The selected image file is empty.';
  }
  if (file.size > MAX_THUMB_UPLOAD_BYTES) {
    return 'Cover image must be 5 MB or smaller.';
  }
  return null;
}

export async function inspectVideoFile(file: File): Promise<LocalVideoMetadata> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = objectUrl;

    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error('timeout')), 8000);
      video.onloadedmetadata = () => {
        window.clearTimeout(timer);
        resolve();
      };
      video.onerror = () => {
        window.clearTimeout(timer);
        reject(new Error('metadata_error'));
      };
    });

    const durationSeconds = Number.isFinite(video.duration) ? video.duration : 0;
    const width = video.videoWidth || 0;
    const height = video.videoHeight || 0;
    const isPortrait = width > 0 && height > 0 && height > width;

    // Best-effort poster frame capture around ~15% (capped at 1.5s)
    let posterFile: File | null = null;
    let posterPreviewUrl: string | null = null;
    if (width > 0 && height > 0 && durationSeconds > 0) {
      try {
        const targetTime = Math.min(1.5, Math.max(0.1, durationSeconds * 0.15));
        await new Promise<void>((resolve, reject) => {
          const timer = window.setTimeout(() => reject(new Error('seek_timeout')), 4000);
          video.onseeked = () => {
            window.clearTimeout(timer);
            resolve();
          };
          video.onerror = () => {
            window.clearTimeout(timer);
            reject(new Error('seek_error'));
          };
          video.currentTime = targetTime;
        });

        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(width, height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.82),
          );
          if (blob && blob.size > 0 && blob.size <= MAX_THUMB_UPLOAD_BYTES) {
            posterFile = new File([blob], 'cover.jpg', { type: 'image/jpeg' });
            posterPreviewUrl = URL.createObjectURL(blob);
          }
        }
      } catch {
        // Poster capture is optional; continue gracefully if codec cannot seek/draw.
      }
    }

    return {
      durationSeconds,
      durationLabel: formatDurationSeconds(durationSeconds),
      width,
      height,
      isPortrait,
      posterFile,
      posterPreviewUrl,
    };
  } catch {
    return {
      durationSeconds: 0,
      durationLabel: '',
      width: 0,
      height: 0,
      isPortrait: false,
      posterFile: null,
      posterPreviewUrl: null,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function uploadMultipartFile(
  user: User,
  endpoint: string,
  fieldName: string,
  file: File,
  options?: {
    onProgress?: (percent: number) => void;
    signal?: AbortSignal;
  },
): Promise<UploadedMediaResult> {
  const token = await user.getIdToken();
  const formData = new FormData();
  formData.append(fieldName, file);

  return new Promise<UploadedMediaResult>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint, true);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    const onAbort = () => xhr.abort();
    if (options?.signal) {
      if (options.signal.aborted) {
        reject(new Error('Upload cancelled.'));
        return;
      }
      options.signal.addEventListener('abort', onAbort, { once: true });
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && options?.onProgress) {
        const pct = Math.min(100, Math.round((event.loaded / event.total) * 100));
        options.onProgress(pct);
      }
    };

    xhr.onload = () => {
      options?.signal?.removeEventListener('abort', onAbort);
      let payload: Record<string, unknown> = {};
      try {
        payload = JSON.parse(xhr.responseText || '{}') as Record<string, unknown>;
      } catch {
        payload = {};
      }
      if (xhr.status >= 200 && xhr.status < 300 && typeof payload.url === 'string') {
        resolve({
          url: payload.url,
          fileName: typeof payload.fileName === 'string' ? payload.fileName : file.name,
          sizeBytes: typeof payload.sizeBytes === 'number' ? payload.sizeBytes : file.size,
          mimeType: typeof payload.mimeType === 'string' ? payload.mimeType : file.type,
        });
        return;
      }
      const errMsg =
        typeof payload.error === 'string' && payload.error.trim()
          ? payload.error
          : `Upload failed (HTTP ${xhr.status}).`;
      reject(new Error(errMsg));
    };

    xhr.onerror = () => {
      options?.signal?.removeEventListener('abort', onAbort);
      reject(new Error('Network error while uploading the file. Please try again.'));
    };

    xhr.onabort = () => {
      options?.signal?.removeEventListener('abort', onAbort);
      reject(new Error('Upload cancelled.'));
    };

    xhr.send(formData);
  });
}

export function uploadVideoFile(
  user: User,
  file: File,
  options?: {
    onProgress?: (percent: number) => void;
    signal?: AbortSignal;
  },
): Promise<UploadedMediaResult> {
  return uploadMultipartFile(user, '/api/upload-video', 'video', file, options);
}

export function uploadThumbnailFile(
  user: User,
  file: File,
  options?: {
    signal?: AbortSignal;
  },
): Promise<UploadedMediaResult> {
  return uploadMultipartFile(user, '/api/upload-thumbnail', 'thumbnail', file, options);
}

export async function deleteUploadedMedia(user: User, mediaUrl: string): Promise<void> {
  const trimmed = mediaUrl.trim();
  let kind: 'videos' | 'thumbnails' | null = null;
  let fileName = '';

  if (isUploadedVideoPath(trimmed)) {
    kind = 'videos';
    fileName = trimmed.slice('/api/videos/'.length);
  } else if (isUploadedThumbPath(trimmed)) {
    kind = 'thumbnails';
    fileName = trimmed.slice('/api/thumbnails/'.length);
  } else {
    return;
  }

  try {
    const token = await user.getIdToken();
    await fetch(`/api/video-media/${kind}/${encodeURIComponent(fileName)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // Best-effort cleanup only
  }
}
