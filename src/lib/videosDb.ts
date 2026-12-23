import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import { sanitizeId } from './db';
import {
  DEVELOPER_EMAIL,
  parseVideoUrl,
  sanitizeDurationLabel,
  validateOptionalThumbnailUrl,
  VIDEO_DESC_MAX,
  VIDEO_DURATION_REGEX,
  VIDEO_SUBJECT_MAX,
  VIDEO_TITLE_MAX,
  VIDEO_TITLE_MIN,
} from './videoUtils';
import type { VideoExamScope, VideoLesson, VideoLessonKind } from '../types/exam';

export interface VideoLessonInput {
  title: string;
  description: string;
  kind: VideoLessonKind;
  examCategory: VideoExamScope;
  subject: string;
  videoUrl: string;
  thumbnailUrl: string;
  durationLabel: string;
  published: boolean;
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function docToVideoLesson(id: string, data: Record<string, unknown>): VideoLesson {
  return {
    id: typeof data.id === 'string' ? data.id : id,
    title: typeof data.title === 'string' ? data.title : 'Untitled Lesson',
    description: typeof data.description === 'string' ? data.description : '',
    kind: data.kind === 'reel' ? 'reel' : 'video',
    examCategory:
      data.examCategory === 'ap-si' ||
      data.examCategory === 'ap-constable' ||
      data.examCategory === 'tg-police'
        ? data.examCategory
        : 'all',
    subject: typeof data.subject === 'string' ? data.subject : '',
    sourceType:
      data.sourceType === 'vimeo' || data.sourceType === 'direct' ? data.sourceType : 'youtube',
    videoUrl: typeof data.videoUrl === 'string' ? data.videoUrl : '',
    thumbnailUrl: typeof data.thumbnailUrl === 'string' ? data.thumbnailUrl : '',
    durationLabel: typeof data.durationLabel === 'string' ? data.durationLabel : '',
    published: Boolean(data.published),
    uploadedByUid: typeof data.uploadedByUid === 'string' ? data.uploadedByUid : '',
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export async function checkIsDeveloper(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === DEVELOPER_EMAIL.toLowerCase()) return true;

  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists() && snap.data()?.role === 'developer';
  } catch {
    return false;
  }
}

export async function listVideoLessons(isDeveloper: boolean): Promise<VideoLesson[]> {
  const path = 'videoLessons';
  try {
    const colRef = collection(db, path);
    // Avoid requiring a composite index on (published, createdAt):
    // non-developers filter published == true to satisfy Firestore rule query enforcement, then sort client-side.
    const q = isDeveloper
      ? query(colRef, orderBy('createdAt', 'desc'), limit(100))
      : query(colRef, where('published', '==', true), limit(100));

    const snap = await getDocs(q);
    const items = snap.docs.map((d) => docToVideoLesson(d.id, d.data() as Record<string, unknown>));
    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export function validateVideoLessonInput(input: VideoLessonInput): {
  error: string | null;
  normalized:
    | (Omit<VideoLessonInput, 'videoUrl' | 'thumbnailUrl' | 'durationLabel'> & {
        sourceType: 'youtube' | 'vimeo' | 'direct';
        videoUrl: string;
        thumbnailUrl: string;
        durationLabel: string;
      })
    | null;
} {
  const title = input.title.trim().replace(/\s+/g, ' ');
  if (title.length < VIDEO_TITLE_MIN || title.length > VIDEO_TITLE_MAX) {
    return {
      error: `Title must be between ${VIDEO_TITLE_MIN} and ${VIDEO_TITLE_MAX} characters.`,
      normalized: null,
    };
  }

  const description = input.description.trim();
  if (description.length > VIDEO_DESC_MAX) {
    return {
      error: `Description must be ${VIDEO_DESC_MAX} characters or fewer.`,
      normalized: null,
    };
  }

  const subject = input.subject.trim().replace(/\s+/g, ' ');
  if (subject.length > VIDEO_SUBJECT_MAX) {
    return {
      error: `Subject must be ${VIDEO_SUBJECT_MAX} characters or fewer.`,
      normalized: null,
    };
  }

  const { media, error: mediaError } = parseVideoUrl(input.videoUrl);
  if (mediaError || !media) {
    return { error: mediaError || 'Enter a valid HTTPS video URL.', normalized: null };
  }

  const thumbError = validateOptionalThumbnailUrl(input.thumbnailUrl);
  if (thumbError) {
    return { error: thumbError, normalized: null };
  }

  const durationLabel = sanitizeDurationLabel(input.durationLabel);
  if (!VIDEO_DURATION_REGEX.test(durationLabel)) {
    return { error: 'Duration can contain only numbers, colons, letters, and spaces.', normalized: null };
  }

  const finalThumbnail = input.thumbnailUrl.trim() || media.autoThumbnailUrl;

  return {
    error: null,
    normalized: {
      title,
      description,
      kind: input.kind === 'reel' ? 'reel' : 'video',
      examCategory: input.examCategory,
      subject,
      sourceType: media.sourceType,
      videoUrl: media.normalizedUrl,
      thumbnailUrl: finalThumbnail,
      durationLabel,
      published: Boolean(input.published),
    },
  };
}

export async function createVideoLesson(
  user: User,
  input: VideoLessonInput,
): Promise<VideoLesson> {
  const { error, normalized } = validateVideoLessonInput(input);
  if (error || !normalized) {
    throw new Error(error || 'Invalid video lesson details.');
  }

  const randomSuffix = Math.random().toString(36).slice(2, 8);
  const lessonId = sanitizeId(`${normalized.kind}-${Date.now()}-${randomSuffix}`);
  const path = `videoLessons/${lessonId}`;

  try {
    await setDoc(doc(db, 'videoLessons', lessonId), {
      id: lessonId,
      title: normalized.title,
      description: normalized.description,
      kind: normalized.kind,
      examCategory: normalized.examCategory,
      subject: normalized.subject,
      sourceType: normalized.sourceType,
      videoUrl: normalized.videoUrl,
      thumbnailUrl: normalized.thumbnailUrl,
      durationLabel: normalized.durationLabel,
      published: normalized.published,
      uploadedByUid: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const now = new Date().toISOString();
    return {
      id: lessonId,
      ...normalized,
      uploadedByUid: user.uid,
      createdAt: now,
      updatedAt: now,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateVideoLesson(
  lessonId: string,
  input: VideoLessonInput,
): Promise<Omit<VideoLesson, 'id' | 'uploadedByUid' | 'createdAt'>> {
  const { error, normalized } = validateVideoLessonInput(input);
  if (error || !normalized) {
    throw new Error(error || 'Invalid video lesson details.');
  }

  const path = `videoLessons/${lessonId}`;
  try {
    await updateDoc(doc(db, 'videoLessons', lessonId), {
      title: normalized.title,
      description: normalized.description,
      kind: normalized.kind,
      examCategory: normalized.examCategory,
      subject: normalized.subject,
      sourceType: normalized.sourceType,
      videoUrl: normalized.videoUrl,
      thumbnailUrl: normalized.thumbnailUrl,
      durationLabel: normalized.durationLabel,
      published: normalized.published,
      updatedAt: serverTimestamp(),
    });

    return {
      ...normalized,
      updatedAt: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteVideoLesson(lessonId: string): Promise<void> {
  const path = `videoLessons/${lessonId}`;
  try {
    await deleteDoc(doc(db, 'videoLessons', lessonId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
