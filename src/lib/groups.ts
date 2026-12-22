import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { sanitizeId, sanitizeName, sanitizeRoll } from './db';
import type {
  GroupAttachment,
  GroupMember,
  GroupMessage,
  GroupMessageKind,
  UserGroupRef,
} from '../types/exam';

// Constants matching firebase-blueprint.json & firestore.rules verbatim
export const GROUP_NAME_MIN = 2;
export const GROUP_NAME_MAX = 60;
export const GROUP_DESC_MAX = 160;
export const MESSAGE_TEXT_MAX = 1500;
export const QUESTION_REF_MAX = 24;
export const SUBJECT_MAX = 40;
export const ATTACHMENT_NAME_MAX = 120;
export const ATTACHMENT_MAX_BYTES = 380000;
export const ATTACHMENT_MAX_DATA_URL_LEN = 450000;
export const INVITE_CODE_REGEX = /^[A-Z0-9]{6,8}$/;

export const STUDY_SUBJECTS = [
  'General',
  'Arithmetic',
  'Reasoning',
  'General Science',
  'Geography',
  'Indian Polity',
  'History',
  'Indian Economy',
  'Current Affairs',
] as const;

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val.length > 0) return val;
  return new Date().toISOString();
}

export function generateInviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  for (let i = 0; i < 6; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return code;
}

export function normalizeInviteCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

/**
 * Compresses any uploaded photo/scan of a written answer into a crisp, readable
 * JPEG data URL guaranteed under Firestore's rule limits (<= 450,000 chars).
 */
export async function compressWrittenAnswerImage(file: File): Promise<{
  fileName: string;
  mimeType: 'image/jpeg';
  dataUrl: string;
  sizeBytes: number;
}> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please upload an image file (JPG, PNG, or WebP).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image.'));
      el.src = objectUrl;
    });

    const maxDims = [1280, 1024, 860, 720];
    const qualities = [0.76, 0.62, 0.5, 0.4];

    let bestUrl = '';
    for (let i = 0; i < maxDims.length; i++) {
      const maxDim = maxDims[i];
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas image compression is not supported in this browser.');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      for (const q of qualities) {
        const candidate = canvas.toDataURL('image/jpeg', q);
        if (candidate.length <= ATTACHMENT_MAX_DATA_URL_LEN) {
          bestUrl = candidate;
          break;
        }
      }
      if (bestUrl) break;
    }

    if (!bestUrl) {
      throw new Error('Image is still too large after compression. Try cropping or taking a closer photo.');
    }

    const base64Part = bestUrl.split(',')[1] || '';
    const sizeBytes = Math.max(1, Math.min(ATTACHMENT_MAX_BYTES, Math.round((base64Part.length * 3) / 4)));
    const safeName = (file.name || 'written-answer.jpg')
      .replace(/\.[^.]+$/, '')
      .replace(/[^\w\- ]+/g, '_')
      .slice(0, ATTACHMENT_NAME_MAX - 5) + '.jpg';

    return {
      fileName: safeName,
      mimeType: 'image/jpeg',
      dataUrl: bestUrl,
      sizeBytes,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function createStudyGroup(params: {
  uid: string;
  creatorName: string;
  rollNumber: string;
  name: string;
  description: string;
}): Promise<UserGroupRef> {
  const safeUid = sanitizeId(params.uid);
  const groupId = sanitizeId(`grp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const cleanName = params.name.trim().replace(/\s+/g, ' ').slice(0, GROUP_NAME_MAX);
  if (cleanName.length < GROUP_NAME_MIN) {
    throw new Error(`Group name must be at least ${GROUP_NAME_MIN} characters.`);
  }
  const cleanDesc = params.description.trim().slice(0, GROUP_DESC_MAX);
  const cleanCreator = sanitizeName(params.creatorName);
  const finalCreator = cleanCreator.length >= 2 ? cleanCreator : 'Candidate';
  const cleanRoll = sanitizeRoll(params.rollNumber);
  const inviteCode = generateInviteCode();

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'studyGroups', groupId), {
      id: groupId,
      name: cleanName,
      description: cleanDesc,
      inviteCode,
      creatorId: safeUid,
      creatorName: finalCreator,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'groupInvites', inviteCode), {
      inviteCode,
      groupId,
      groupName: cleanName,
      creatorId: safeUid,
      creatorName: finalCreator,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'studyGroups', groupId, 'members', safeUid), {
      userId: safeUid,
      groupId,
      displayName: finalCreator,
      rollNumber: cleanRoll,
      role: 'owner',
      joinedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', safeUid, 'groups', groupId), {
      userId: safeUid,
      groupId,
      groupName: cleanName,
      inviteCode,
      creatorName: finalCreator,
      role: 'owner',
      joinedAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      groupId,
      groupName: cleanName,
      inviteCode,
      creatorName: finalCreator,
      role: 'owner',
      joinedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `studyGroups/${groupId}`);
  }
}

export async function joinGroupByInviteCode(params: {
  uid: string;
  displayName: string;
  rollNumber: string;
  inviteCode: string;
}): Promise<UserGroupRef> {
  const code = normalizeInviteCode(params.inviteCode);
  if (!INVITE_CODE_REGEX.test(code)) {
    throw new Error('Enter a valid 6-character invite code.');
  }
  const safeUid = sanitizeId(params.uid);
  const cleanName = sanitizeName(params.displayName);
  const finalName = cleanName.length >= 2 ? cleanName : 'Candidate';
  const cleanRoll = sanitizeRoll(params.rollNumber);

  let inviteData: { groupId: string; groupName: string; creatorName: string } | null = null;
  try {
    const inviteSnap = await getDoc(doc(db, 'groupInvites', code));
    if (!inviteSnap.exists()) {
      throw new Error('No study group found for that invite code.');
    }
    const d = inviteSnap.data();
    inviteData = {
      groupId: String(d.groupId),
      groupName: String(d.groupName),
      creatorName: String(d.creatorName),
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('No study group found')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, `groupInvites/${code}`);
  }

  const groupId = sanitizeId(inviteData.groupId);

  try {
    const existingMember = await getDoc(doc(db, 'studyGroups', groupId, 'members', safeUid));
    if (existingMember.exists()) {
      return {
        groupId,
        groupName: inviteData.groupName,
        inviteCode: code,
        creatorName: inviteData.creatorName,
        role: (existingMember.data().role as 'owner' | 'member') || 'member',
        joinedAt: timestampToIso(existingMember.data().joinedAt),
      };
    }

    const batch = writeBatch(db);
    batch.set(doc(db, 'studyGroups', groupId, 'members', safeUid), {
      userId: safeUid,
      groupId,
      displayName: finalName,
      rollNumber: cleanRoll,
      role: 'member',
      joinedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', safeUid, 'groups', groupId), {
      userId: safeUid,
      groupId,
      groupName: inviteData.groupName.slice(0, GROUP_NAME_MAX),
      inviteCode: code,
      creatorName: inviteData.creatorName.slice(0, 80),
      role: 'member',
      joinedAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      groupId,
      groupName: inviteData.groupName,
      inviteCode: code,
      creatorName: inviteData.creatorName,
      role: 'member',
      joinedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `studyGroups/${groupId}/members/${safeUid}`);
  }
}

export async function leaveStudyGroup(uid: string, groupId: string): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeGroupId = sanitizeId(groupId);
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'studyGroups', safeGroupId, 'members', safeUid));
    batch.delete(doc(db, 'users', safeUid, 'groups', safeGroupId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${safeUid}/groups/${safeGroupId}`);
  }
}

export async function loadUserGroups(uid: string): Promise<UserGroupRef[]> {
  if (!auth.currentUser) return [];
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/groups`;
  try {
    const q = query(
      collection(db, 'users', safeUid, 'groups'),
      where('userId', '==', safeUid),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((dSnap) => {
        const d = dSnap.data();
        return {
          groupId: String(d.groupId ?? dSnap.id),
          groupName: String(d.groupName ?? 'Study Group'),
          inviteCode: String(d.inviteCode ?? ''),
          creatorName: String(d.creatorName ?? 'Host'),
          role: d.role === 'owner' ? ('owner' as const) : ('member' as const),
          joinedAt: timestampToIso(d.joinedAt),
        };
      })
      .sort((a, b) => b.joinedAt.localeCompare(a.joinedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeGroupMembers(
  groupId: string,
  onData: (members: GroupMember[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const safeGroupId = sanitizeId(groupId);
  const path = `studyGroups/${safeGroupId}/members`;
  const q = query(
    collection(db, 'studyGroups', safeGroupId, 'members'),
    where('groupId', '==', safeGroupId),
    limit(100),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const members: GroupMember[] = snapshot.docs
        .map((dSnap) => {
          const d = dSnap.data();
          return {
            userId: String(d.userId ?? dSnap.id),
            groupId: String(d.groupId ?? safeGroupId),
            displayName: String(d.displayName ?? 'Friend'),
            rollNumber: String(d.rollNumber ?? ''),
            role: d.role === 'owner' ? ('owner' as const) : ('member' as const),
            joinedAt: timestampToIso(d.joinedAt),
          };
        })
        .sort((a, b) => {
          if (a.role !== b.role) return a.role === 'owner' ? -1 : 1;
          return a.displayName.localeCompare(b.displayName);
        });
      onData(members);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged
      }
    },
  );
}

export function subscribeGroupMessages(
  groupId: string,
  onData: (messages: GroupMessage[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const safeGroupId = sanitizeId(groupId);
  const path = `studyGroups/${safeGroupId}/messages`;
  const q = query(
    collection(db, 'studyGroups', safeGroupId, 'messages'),
    where('groupId', '==', safeGroupId),
    limit(120),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: GroupMessage[] = snapshot.docs
        .map((dSnap) => {
          const d = dSnap.data();
          return {
            id: String(d.id ?? dSnap.id),
            groupId: String(d.groupId ?? safeGroupId),
            authorId: String(d.authorId ?? ''),
            authorName: String(d.authorName ?? 'Friend'),
            authorRoll: String(d.authorRoll ?? ''),
            kind: (d.kind === 'doubt' || d.kind === 'answer' ? d.kind : 'chat') as GroupMessageKind,
            subject: String(d.subject ?? ''),
            questionRef: String(d.questionRef ?? ''),
            text: String(d.text ?? ''),
            attachmentId: String(d.attachmentId ?? ''),
            attachmentName: String(d.attachmentName ?? ''),
            replyToId: String(d.replyToId ?? ''),
            replyToAuthor: String(d.replyToAuthor ?? ''),
            replyToSnippet: String(d.replyToSnippet ?? ''),
            resolved: Boolean(d.resolved),
            sentAt: timestampToIso(d.sentAt),
          };
        })
        .sort((a, b) => a.sentAt.localeCompare(b.sentAt));
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged
      }
    },
  );
}

export async function fetchGroupAttachment(
  groupId: string,
  attachmentId: string,
): Promise<GroupAttachment | null> {
  const safeGroupId = sanitizeId(groupId);
  const safeAttId = sanitizeId(attachmentId);
  const path = `studyGroups/${safeGroupId}/attachments/${safeAttId}`;
  try {
    const snap = await getDoc(doc(db, 'studyGroups', safeGroupId, 'attachments', safeAttId));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      id: String(d.id ?? safeAttId),
      groupId: String(d.groupId ?? safeGroupId),
      authorId: String(d.authorId ?? ''),
      fileName: String(d.fileName ?? 'written-answer.jpg'),
      mimeType: String(d.mimeType ?? 'image/jpeg'),
      dataUrl: String(d.dataUrl ?? ''),
      sizeBytes: Number(d.sizeBytes ?? 0),
      createdAt: timestampToIso(d.createdAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function sendGroupMessage(params: {
  groupId: string;
  authorId: string;
  authorName: string;
  authorRoll: string;
  kind: GroupMessageKind;
  subject: string;
  questionRef: string;
  text: string;
  replyTo?: { id: string; authorName: string; snippet: string } | null;
  attachment?: {
    fileName: string;
    mimeType: 'image/jpeg';
    dataUrl: string;
    sizeBytes: number;
  } | null;
}): Promise<void> {
  const safeGroupId = sanitizeId(params.groupId);
  const safeAuthorId = sanitizeId(params.authorId);
  const cleanText = params.text.trim().slice(0, MESSAGE_TEXT_MAX);
  if (!cleanText && !params.attachment) {
    throw new Error('Write a message or attach a written answer photo.');
  }

  const msgId = sanitizeId(`msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const attId = params.attachment
    ? sanitizeId(`att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`)
    : '';
  const cleanAuthor = sanitizeName(params.authorName);

  try {
    const batch = writeBatch(db);
    if (params.attachment && attId) {
      batch.set(doc(db, 'studyGroups', safeGroupId, 'attachments', attId), {
        id: attId,
        groupId: safeGroupId,
        authorId: safeAuthorId,
        fileName: params.attachment.fileName.slice(0, ATTACHMENT_NAME_MAX),
        mimeType: params.attachment.mimeType,
        dataUrl: params.attachment.dataUrl,
        sizeBytes: Math.max(1, Math.min(ATTACHMENT_MAX_BYTES, Math.round(params.attachment.sizeBytes))),
        createdAt: serverTimestamp(),
      });
    }
    batch.set(doc(db, 'studyGroups', safeGroupId, 'messages', msgId), {
      id: msgId,
      groupId: safeGroupId,
      authorId: safeAuthorId,
      authorName: cleanAuthor.length >= 2 ? cleanAuthor : 'Candidate',
      authorRoll: sanitizeRoll(params.authorRoll),
      kind: params.kind,
      subject: params.subject.trim().slice(0, SUBJECT_MAX),
      questionRef: params.questionRef.trim().slice(0, QUESTION_REF_MAX),
      text: cleanText,
      attachmentId: attId,
      attachmentName: params.attachment ? params.attachment.fileName.slice(0, ATTACHMENT_NAME_MAX) : '',
      replyToId: params.replyTo ? sanitizeId(params.replyTo.id) : '',
      replyToAuthor: params.replyTo ? sanitizeName(params.replyTo.authorName) : '',
      replyToSnippet: params.replyTo ? params.replyTo.snippet.trim().slice(0, 140) : '',
      resolved: false,
      sentAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `studyGroups/${safeGroupId}/messages/${msgId}`);
  }
}

export async function toggleDoubtResolved(
  groupId: string,
  messageId: string,
  resolved: boolean,
): Promise<void> {
  const safeGroupId = sanitizeId(groupId);
  const safeMsgId = sanitizeId(messageId);
  const path = `studyGroups/${safeGroupId}/messages/${safeMsgId}`;
  try {
    await updateDoc(doc(db, 'studyGroups', safeGroupId, 'messages', safeMsgId), {
      resolved,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteGroupMessage(
  groupId: string,
  messageId: string,
  attachmentId: string,
): Promise<void> {
  const safeGroupId = sanitizeId(groupId);
  const safeMsgId = sanitizeId(messageId);
  const path = `studyGroups/${safeGroupId}/messages/${safeMsgId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'studyGroups', safeGroupId, 'messages', safeMsgId));
    if (attachmentId) {
      batch.delete(doc(db, 'studyGroups', safeGroupId, 'attachments', sanitizeId(attachmentId)));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
