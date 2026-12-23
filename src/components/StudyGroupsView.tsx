import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ImagePlus,
  Loader2,
  Lock,
  LogOut,
  MessageSquare,
  Plus,
  Reply,
  Send,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  GroupAttachment,
  GroupMember,
  GroupMessage,
  GroupMessageKind,
  UserGroupRef,
} from '../types/exam';
import {
  compressWrittenAnswerImage,
  createStudyGroup,
  deleteGroupMessage,
  fetchGroupAttachment,
  GROUP_DESC_MAX,
  GROUP_NAME_MAX,
  joinGroupByInviteCode,
  leaveStudyGroup,
  loadUserGroups,
  MESSAGE_TEXT_MAX,
  normalizeInviteCode,
  QUESTION_REF_MAX,
  sendGroupMessage,
  STUDY_SUBJECTS,
  subscribeGroupMembers,
  subscribeGroupMessages,
  toggleDoubtResolved,
} from '../lib/groups';

interface StudyGroupsViewProps {
  currentUserId: string | null;
  displayName: string;
  rollNumber: string;
  authReady: boolean;
  onOpenAuth: () => void;
}

type FeedFilter = 'all' | 'open_doubts' | 'solved' | 'photos';

function formatMessageTime(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) {
    return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatKb(bytes: number): string {
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

interface PendingAttachment {
  fileName: string;
  mimeType: 'image/jpeg';
  dataUrl: string;
  sizeBytes: number;
}

export const StudyGroupsView: React.FC<StudyGroupsViewProps> = ({
  currentUserId,
  displayName,
  rollNumber,
  authReady,
  onOpenAuth,
}) => {
  const [groups, setGroups] = useState<UserGroupRef[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [activeGroupId, setActiveGroupId] = useState<string>('');
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [loadingChat, setLoadingChat] = useState(false);
  const [showMembers, setShowMembers] = useState(false);

  // Create / Join modals
  const [modalMode, setModalMode] = useState<'none' | 'create' | 'join'>('none');
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [inviteInput, setInviteInput] = useState('');
  const [modalBusy, setModalBusy] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Message filter & composer
  const [feedFilter, setFeedFilter] = useState<FeedFilter>('all');
  const [msgKind, setMsgKind] = useState<GroupMessageKind>('doubt');
  const [subject, setSubject] = useState<string>('Arithmetic');
  const [questionRef, setQuestionRef] = useState('');
  const [draftText, setDraftText] = useState('');
  const [pendingAtt, setPendingAtt] = useState<PendingAttachment | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [sending, setSending] = useState(false);
  const [composerError, setComposerError] = useState<string | null>(null);
  const [replyTarget, setReplyTarget] = useState<GroupMessage | null>(null);

  // Lazy attachment cache & lightbox
  const [attachmentCache, setAttachmentCache] = useState<Record<string, GroupAttachment>>({});
  const [loadingAttIds, setLoadingAttIds] = useState<Record<string, boolean>>({});
  const [lightboxAtt, setLightboxAtt] = useState<{ att: GroupAttachment; caption: string; author: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const activeGroup = groups.find((g) => g.groupId === activeGroupId) ?? null;

  // Load user's joined groups
  useEffect(() => {
    if (!authReady || !currentUserId) {
      setGroups([]);
      setActiveGroupId('');
      return;
    }
    let cancelled = false;
    setLoadingGroups(true);
    loadUserGroups(currentUserId)
      .then((list) => {
        if (cancelled) return;
        setGroups(list);
        setActiveGroupId((prev) => (prev && list.some((g) => g.groupId === prev) ? prev : list[0]?.groupId ?? ''));
      })
      .catch((err) => {
        console.error('Failed to load study groups:', err);
      })
      .finally(() => {
        if (!cancelled) setLoadingGroups(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, currentUserId]);

  // Subscribe to live members & messages for active group
  useEffect(() => {
    if (!authReady || !currentUserId || !activeGroupId) {
      setMembers([]);
      setMessages([]);
      return;
    }
    setLoadingChat(true);
    const unsubMembers = subscribeGroupMembers(activeGroupId, (list) => {
      setMembers(list);
    });
    const unsubMessages = subscribeGroupMessages(
      activeGroupId,
      (list) => {
        setMessages(list);
        setLoadingChat(false);
      },
      () => {
        setLoadingChat(false);
      },
    );
    return () => {
      unsubMembers();
      unsubMessages();
    };
  }, [authReady, currentUserId, activeGroupId]);

  // Lazily fetch visible written answer images for the current group
  useEffect(() => {
    if (!activeGroupId) return;
    const missing = messages
      .filter((m) => m.attachmentId && !attachmentCache[m.attachmentId] && !loadingAttIds[m.attachmentId])
      .slice(-20);
    if (missing.length === 0) return;

    setLoadingAttIds((prev) => {
      const next = { ...prev };
      for (const m of missing) next[m.attachmentId] = true;
      return next;
    });

    for (const m of missing) {
      fetchGroupAttachment(activeGroupId, m.attachmentId)
        .then((att) => {
          if (att) {
            setAttachmentCache((prev) => ({ ...prev, [att.id]: att }));
          }
        })
        .catch((err) => {
          console.error('Attachment fetch failed:', err);
        })
        .finally(() => {
          setLoadingAttIds((prev) => {
            const next = { ...prev };
            delete next[m.attachmentId];
            return next;
          });
        });
    }
  }, [activeGroupId, messages, attachmentCache, loadingAttIds]);

  // Auto-scroll when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeGroupId]);

  const filteredMessages = useMemo(() => {
    if (feedFilter === 'open_doubts') return messages.filter((m) => m.kind === 'doubt' && !m.resolved);
    if (feedFilter === 'solved') return messages.filter((m) => m.kind === 'doubt' && m.resolved);
    if (feedFilter === 'photos') return messages.filter((m) => Boolean(m.attachmentId));
    return messages;
  }, [messages, feedFilter]);

  const openDoubtsCount = useMemo(
    () => messages.filter((m) => m.kind === 'doubt' && !m.resolved).length,
    [messages],
  );

  const handleCopyInvite = async () => {
    if (!activeGroup?.inviteCode) return;
    try {
      await navigator.clipboard.writeText(activeGroup.inviteCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId) return;
    setModalBusy(true);
    setModalError(null);
    try {
      const created = await createStudyGroup({
        uid: currentUserId,
        creatorName: displayName,
        rollNumber,
        name: newGroupName,
        description: newGroupDesc,
      });
      setGroups((prev) => [created, ...prev]);
      setActiveGroupId(created.groupId);
      setNewGroupName('');
      setNewGroupDesc('');
      setModalMode('none');
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Could not create study group.');
    } finally {
      setModalBusy(false);
    }
  };

  const handleJoinGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId) return;
    setModalBusy(true);
    setModalError(null);
    try {
      const joined = await joinGroupByInviteCode({
        uid: currentUserId,
        displayName,
        rollNumber,
        inviteCode: inviteInput,
      });
      setGroups((prev) => {
        const exists = prev.some((g) => g.groupId === joined.groupId);
        return exists ? prev : [joined, ...prev];
      });
      setActiveGroupId(joined.groupId);
      setInviteInput('');
      setModalMode('none');
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Could not join group.');
    } finally {
      setModalBusy(false);
    }
  };

  const handleLeaveGroup = async () => {
    if (!currentUserId || !activeGroup) return;
    try {
      await leaveStudyGroup(currentUserId, activeGroup.groupId);
      setGroups((prev) => {
        const remaining = prev.filter((g) => g.groupId !== activeGroup.groupId);
        setActiveGroupId(remaining[0]?.groupId ?? '');
        return remaining;
      });
      setShowMembers(false);
    } catch (err) {
      console.error('Leave group failed:', err);
    }
  };

  const handlePickImage = async (file: File | null | undefined) => {
    if (!file) return;
    setComposerError(null);
    setCompressing(true);
    try {
      const compressed = await compressWrittenAnswerImage(file);
      setPendingAtt(compressed);
      if (msgKind === 'chat') setMsgKind('answer');
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (cameraInputRef.current) cameraInputRef.current.value = '';
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!currentUserId || !activeGroupId) return;
    if (!draftText.trim() && !pendingAtt) {
      setComposerError('Type a doubt/message or upload a written answer photo.');
      return;
    }
    setSending(true);
    setComposerError(null);
    try {
      await sendGroupMessage({
        groupId: activeGroupId,
        authorId: currentUserId,
        authorName: displayName,
        authorRoll: rollNumber,
        kind: msgKind,
        subject,
        questionRef,
        text: draftText,
        replyTo: replyTarget
          ? {
              id: replyTarget.id,
              authorName: replyTarget.authorName,
              snippet:
                replyTarget.text ||
                (replyTarget.attachmentName ? `[Photo] ${replyTarget.attachmentName}` : 'Message'),
            }
          : null,
        attachment: pendingAtt,
      });
      setDraftText('');
      setQuestionRef('');
      setPendingAtt(null);
      setReplyTarget(null);
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleToggleResolved = async (msg: GroupMessage) => {
    if (!activeGroupId) return;
    try {
      await toggleDoubtResolved(activeGroupId, msg.id, !msg.resolved);
    } catch (err) {
      console.error('Could not update doubt status:', err);
    }
  };

  const handleDeleteMsg = async (msg: GroupMessage) => {
    if (!activeGroupId) return;
    try {
      await deleteGroupMessage(activeGroupId, msg.id, msg.attachmentId);
    } catch (err) {
      console.error('Could not delete message:', err);
    }
  };

  const handleDownloadAttachment = (att: GroupAttachment) => {
    const a = document.createElement('a');
    a.href = att.dataUrl;
    a.download = att.fileName || 'written-answer.jpg';
    a.click();
  };

  if (!authReady) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-16 sm:py-20 text-center text-sm text-slate-500">
        Loading study groups…
      </div>
    );
  }

  if (!currentUserId) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-12 sm:py-16">
        <div className="max-w-lg mx-auto rounded-xl border border-slate-200 bg-white p-6 sm:p-8 text-center">
          <Lock className="w-7 h-7 text-blue-700 mx-auto" aria-hidden="true" />
          <h1 className="mt-3 text-xl font-bold text-slate-900">Sign in to join study groups</h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Create a private group chat for your friends, share exam doubts in real time, and
            upload photos of your handwritten answers to help clear doubts.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
          >
            Login / Register
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Sidebar: My Study Groups */}
        <aside className="lg:col-span-3 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <h1 className="text-base font-bold text-slate-900">Friends Study Groups</h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Share doubts &amp; upload written answers
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setModalMode('create');
                  setModalError(null);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Create
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalMode('join');
                  setModalError(null);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                Join Code
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[180px] lg:max-h-[420px] overflow-y-auto">
            {loadingGroups ? (
              <div className="p-5 text-xs text-slate-500 text-center">Loading your groups…</div>
            ) : groups.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No study groups yet. Create a group and share its 6-character code with friends.
              </div>
            ) : (
              groups.map((g) => {
                const isActive = g.groupId === activeGroupId;
                return (
                  <button
                    key={g.groupId}
                    type="button"
                    onClick={() => {
                      setActiveGroupId(g.groupId);
                      setShowMembers(false);
                      setReplyTarget(null);
                    }}
                    className={`w-full text-left px-4 py-3 transition-colors ${
                      isActive
                        ? 'bg-blue-50 text-slate-900 border-r-2 border-blue-700'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <p className="text-sm font-semibold truncate">{g.groupName}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500 font-mono">
                      Code: {g.inviteCode} · {g.role === 'owner' ? 'Host' : 'Member'}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Main Chat Panel */}
        <section className="lg:col-span-9 rounded-xl border border-slate-200 bg-white flex flex-col min-h-[500px] h-[72dvh] lg:min-h-[620px] lg:h-[78dvh] overflow-hidden">
          {!activeGroup ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-10 text-center">
              <MessageSquare className="w-8 h-8 text-slate-300" aria-hidden="true" />
              <h2 className="mt-3 text-lg font-bold text-slate-900">
                Start a study group with your friends
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 max-w-md">
                Create a private room, share the 6-character invite code with your friends, ask
                subject-wise doubts, and upload photos of handwritten step-by-step solutions.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setModalMode('create');
                    setModalError(null);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Create Study Group
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModalMode('join');
                    setModalError(null);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  Join with Invite Code
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Group Top Bar */}
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white">
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-slate-900 truncate">
                    {activeGroup.groupName}
                  </h2>
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    {members.length} {members.length === 1 ? 'member' : 'members'}
                    {openDoubtsCount > 0 ? ` · ${openDoubtsCount} open doubts` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    title="Copy invite code to share with friends"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold font-mono text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Copied {activeGroup.inviteCode}
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        {activeGroup.inviteCode}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowMembers((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                  >
                    <Users className="w-3.5 h-3.5" aria-hidden="true" />
                    Members
                  </button>
                </div>
              </div>

              {/* Filter Strip */}
              <div className="px-4 sm:px-5 py-2 border-b border-slate-100 bg-slate-50/70 flex items-center gap-1 overflow-x-auto text-xs">
                {(
                  [
                    ['all', `All (${messages.length})`],
                    ['open_doubts', `Open Doubts (${openDoubtsCount})`],
                    ['solved', 'Solved'],
                    ['photos', 'Written Answers'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setFeedFilter(id)}
                    className={`px-3 py-1 rounded-md font-medium whitespace-nowrap transition-colors ${
                      feedFilter === id
                        ? 'bg-white text-slate-900 shadow-sm font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Optional Members Panel */}
              {showMembers && (
                <div className="px-4 sm:px-5 py-3 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                    {members.map((m) => (
                      <span key={m.userId} className="text-slate-800">
                        <strong>{m.displayName}</strong>
                        {m.role === 'owner' && <span className="text-blue-700 ml-1">(Host)</span>}
                        {m.rollNumber && (
                          <span className="text-slate-400 font-mono ml-1">{m.rollNumber}</span>
                        )}
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleLeaveGroup}
                    className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    Leave group
                  </button>
                </div>
              )}

              {/* Message Feed */}
              <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4 bg-[#F7F8FA]">
                {loadingChat ? (
                  <div className="py-12 text-center text-xs text-slate-500">
                    Syncing messages…
                  </div>
                ) : filteredMessages.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-500">
                    {messages.length === 0
                      ? 'No doubts posted yet. Share a question or upload a photo of your written solution below.'
                      : 'No messages match this filter.'}
                  </div>
                ) : (
                  filteredMessages.map((msg) => {
                    const isMine = msg.authorId === currentUserId;
                    const att = msg.attachmentId ? attachmentCache[msg.attachmentId] : undefined;
                    const isLoadingAtt = msg.attachmentId ? Boolean(loadingAttIds[msg.attachmentId]) : false;

                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <article
                          className={`max-w-[88%] sm:max-w-[72%] rounded-xl border p-3.5 ${
                            isMine
                              ? 'bg-blue-50/80 border-blue-200'
                              : 'bg-white border-slate-200'
                          }`}
                        >
                          {/* Header row */}
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-slate-900">
                                {isMine ? 'You' : msg.authorName}
                              </span>
                              {msg.kind === 'doubt' && (
                                <span
                                  className={`font-semibold ${
                                    msg.resolved ? 'text-emerald-700' : 'text-amber-700'
                                  }`}
                                >
                                  · {msg.resolved ? 'Solved Doubt' : 'Doubt'}
                                </span>
                              )}
                              {msg.kind === 'answer' && (
                                <span className="font-semibold text-blue-700">· Written Answer</span>
                              )}
                              {msg.subject && (
                                <span className="text-slate-500">· {msg.subject}</span>
                              )}
                              {msg.questionRef && (
                                <span className="font-mono text-slate-600">· {msg.questionRef}</span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-400 font-mono whitespace-nowrap">
                              {formatMessageTime(msg.sentAt)}
                            </span>
                          </div>

                          {/* Quoted Reply */}
                          {msg.replyToId && (
                            <div className="mt-2 rounded-lg bg-white/80 border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600">
                              <span className="font-semibold text-slate-800">
                                Replying to {msg.replyToAuthor}:
                              </span>{' '}
                              <span className="line-clamp-2">{msg.replyToSnippet}</span>
                            </div>
                          )}

                          {/* Text content */}
                          {msg.text && (
                            <p className="mt-2 text-sm text-slate-900 leading-relaxed whitespace-pre-wrap break-words">
                              {msg.text}
                            </p>
                          )}

                          {/* Written Answer Photo Attachment */}
                          {msg.attachmentId && (
                            <div className="mt-2.5">
                              {att ? (
                                <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setLightboxAtt({
                                        att,
                                        caption: msg.text || msg.questionRef || 'Written Answer',
                                        author: msg.authorName,
                                      })
                                    }
                                    className="block w-full text-left"
                                    title="Click to view full size"
                                  >
                                    <img
                                      src={att.dataUrl}
                                      alt={msg.attachmentName || 'Uploaded written answer'}
                                      className="max-h-64 w-full object-contain bg-slate-50"
                                    />
                                  </button>
                                  <div className="px-2.5 py-1.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                                    <span className="truncate font-mono">{att.fileName}</span>
                                    <button
                                      type="button"
                                      onClick={() => handleDownloadAttachment(att)}
                                      className="inline-flex items-center gap-1 text-blue-700 font-semibold hover:underline shrink-0"
                                    >
                                      <Download className="w-3 h-3" aria-hidden="true" />
                                      Save
                                    </button>
                                  </div>
                                </div>
                              ) : isLoadingAtt ? (
                                <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-xs text-slate-500">
                                  <Loader2 className="w-4 h-4 animate-spin mx-auto mb-1" />
                                  Loading written answer photo…
                                </div>
                              ) : (
                                <div className="rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2 text-xs text-slate-500">
                                  Photo unavailable
                                </div>
                              )}
                            </div>
                          )}

                          {/* Actions Footer */}
                          <div className="mt-2.5 pt-2 border-t border-slate-200/70 flex flex-wrap items-center gap-3 text-[11px] font-medium">
                            <button
                              type="button"
                              onClick={() => {
                                setReplyTarget(msg);
                                setMsgKind('answer');
                                if (msg.subject) setSubject(msg.subject);
                                if (msg.questionRef) setQuestionRef(msg.questionRef);
                              }}
                              className="inline-flex items-center gap-1 text-blue-700 hover:underline"
                            >
                              <Reply className="w-3 h-3" aria-hidden="true" />
                              Send Answer
                            </button>

                            {msg.kind === 'doubt' && (
                              <button
                                type="button"
                                onClick={() => void handleToggleResolved(msg)}
                                className={`inline-flex items-center gap-1 hover:underline ${
                                  msg.resolved ? 'text-slate-600' : 'text-emerald-700'
                                }`}
                              >
                                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                {msg.resolved ? 'Reopen' : 'Mark Solved'}
                              </button>
                            )}

                            {isMine && (
                              <button
                                type="button"
                                onClick={() => void handleDeleteMsg(msg)}
                                className="inline-flex items-center gap-1 text-slate-500 hover:text-red-700 ml-auto"
                              >
                                <Trash2 className="w-3 h-3" aria-hidden="true" />
                                Delete
                              </button>
                            )}
                          </div>
                        </article>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSend}
                className="border-t border-slate-200 bg-white p-3 sm:p-4 space-y-2.5"
              >
                {/* Reply preview */}
                {replyTarget && (
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-blue-50 border border-blue-200 px-3 py-1.5 text-xs text-blue-900">
                    <span className="truncate">
                      Replying to <strong>{replyTarget.authorName}</strong>:{' '}
                      {replyTarget.text || replyTarget.attachmentName}
                    </span>
                    <button
                      type="button"
                      onClick={() => setReplyTarget(null)}
                      aria-label="Cancel reply"
                      className="text-blue-700 hover:text-blue-900 shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Pending compressed photo preview */}
                {pendingAtt && (
                  <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2">
                    <img
                      src={pendingAtt.dataUrl}
                      alt="Preview"
                      className="w-14 h-14 object-cover rounded border border-slate-200 bg-white shrink-0"
                    />
                    <div className="min-w-0 flex-1 text-xs">
                      <p className="font-semibold text-slate-900 truncate">{pendingAtt.fileName}</p>
                      <p className="text-slate-500 font-mono">
                        Compressed · {formatKb(pendingAtt.sizeBytes)} · Ready to send
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingAtt(null)}
                      aria-label="Remove photo"
                      className="p-1.5 text-slate-500 hover:text-red-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Type / Subject / Q# bar */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <select
                    value={msgKind}
                    onChange={(e) => setMsgKind(e.target.value as GroupMessageKind)}
                    aria-label="Message type"
                    className="px-2.5 py-1.5 rounded-md border border-slate-300 bg-white font-medium text-slate-800 max-w-full"
                  >
                    <option value="doubt">Doubt</option>
                    <option value="answer">Written Answer</option>
                    <option value="chat">General Chat</option>
                  </select>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    aria-label="Subject"
                    className="px-2.5 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 max-w-full"
                  >
                    {STUDY_SUBJECTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={questionRef}
                    onChange={(e) => setQuestionRef(e.target.value)}
                    maxLength={QUESTION_REF_MAX}
                    placeholder="Q# (e.g. Q14)"
                    className="flex-1 min-w-[96px] sm:flex-none sm:w-28 px-2.5 py-1.5 rounded-md border border-slate-300 bg-white font-mono text-xs"
                  />
                </div>

                {/* Main input + photo upload + send */}
                <div className="flex items-end gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handlePickImage(e.target.files?.[0])}
                  />
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => void handlePickImage(e.target.files?.[0])}
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={compressing}
                    title="Upload written answer photo"
                    aria-label="Upload written answer photo"
                    className="p-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 shrink-0"
                  >
                    {compressing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ImagePlus className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    disabled={compressing}
                    title="Take photo of written answer"
                    aria-label="Take photo of written answer"
                    className="hidden sm:inline-flex p-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 shrink-0"
                  >
                    <Camera className="w-4 h-4" />
                  </button>

                  <textarea
                    rows={1}
                    maxLength={MESSAGE_TEXT_MAX}
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void handleSend();
                      }
                    }}
                    placeholder="Ask a doubt or explain your written answer… (Enter to send)"
                    className="flex-1 min-w-0 px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white resize-none focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />

                  <button
                    type="submit"
                    disabled={sending || compressing}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg shrink-0"
                  >
                    {sending ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">Send</span>
                  </button>
                </div>

                {composerError && (
                  <p className="text-xs text-red-700 font-medium" role="alert">
                    {composerError}
                  </p>
                )}
              </form>
            </>
          )}
        </section>
      </div>

      {/* Create / Join Group Modal */}
      {modalMode !== 'none' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalMode('none')}
        >
          <div
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900">
                {modalMode === 'create' ? 'Create Friends Study Group' : 'Join Study Group'}
              </h2>
              <button
                type="button"
                onClick={() => setModalMode('none')}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalMode === 'create' ? (
              <form onSubmit={handleCreateGroup} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Group Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={GROUP_NAME_MAX}
                    autoFocus
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    placeholder="e.g. AP SI Batch Friends"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Short Note <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    type="text"
                    maxLength={GROUP_DESC_MAX}
                    value={newGroupDesc}
                    onChange={(e) => setNewGroupDesc(e.target.value)}
                    placeholder="Share daily doubts and notebook solutions"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                {modalError && <p className="text-xs text-red-700 font-medium">{modalError}</p>}
                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalMode('none')}
                    className="w-full sm:w-auto px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={modalBusy}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg"
                  >
                    {modalBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                    Create Group
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleJoinGroup} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    6-Character Invite Code <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    maxLength={8}
                    value={inviteInput}
                    onChange={(e) => setInviteInput(normalizeInviteCode(e.target.value))}
                    placeholder="e.g. A7K9P2"
                    className="w-full px-3.5 py-2.5 text-base font-mono tracking-widest uppercase rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Ask your friend to click the invite code badge in their group chat to copy it.
                  </p>
                </div>
                {modalError && <p className="text-xs text-red-700 font-medium">{modalError}</p>}
                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalMode('none')}
                    className="w-full sm:w-auto px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={modalBusy}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg"
                  >
                    {modalBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                    Join Group
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Written Answer Lightbox */}
      {lightboxAtt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxAtt(null)}
        >
          <div
            className="max-w-4xl w-full max-h-[92dvh] rounded-xl bg-white overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">{lightboxAtt.caption}</p>
                <p className="text-xs text-slate-500">
                  Uploaded by {lightboxAtt.author} · {formatKb(lightboxAtt.att.sizeBytes)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownloadAttachment(lightboxAtt.att)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Download
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxAtt(null)}
                  className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
                  aria-label="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-slate-100 p-4 flex items-center justify-center">
              <img
                src={lightboxAtt.att.dataUrl}
                alt={lightboxAtt.att.fileName}
                className="max-h-[76dvh] w-auto object-contain rounded shadow-sm bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
