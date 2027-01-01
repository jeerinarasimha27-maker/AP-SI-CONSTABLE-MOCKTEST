export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type AnswerSource = 'key' | 'solved' | 'manual';

export interface Question {
  id: string;
  questionNumber: number;
  section: string;
  topic: string;
  difficulty: Difficulty;
  text: string;
  options: string[];
  correctOptionIndex: number;
  answerSource: AnswerSource;
  explanation: string;
  hasDiagram?: boolean;
  diagramNote?: string;
  pdfPage?: number;
}

export interface PaperPattern {
  durationMinutes: number;
  marksPerCorrect: number;
  negativeMarks: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  instructions: string;
}

export type ExamCategory = 'ap-si' | 'ap-constable' | 'tg-police';

export type ExamTestType = 'full-mock' | 'sectional' | 'chapter' | 'pyq';

export interface ExamPaper {
  id: string;
  title: string;
  description: string;
  examCategory?: ExamCategory;
  testType?: ExamTestType;
  subjectTag?: string;
  createdAt: string;
  updatedAt: string;
  isBlueprintSample?: boolean;
  setCode?: string;
  bookletCode?: string;
  pdfAssetUrl?: string;
  isPdfBacked?: boolean;
  pattern: PaperPattern;
  questions: Question[];
}

export type QuestionVisitStatus = 'not_visited' | 'not_answered' | 'answered' | 'marked' | 'answered_marked';

export interface QuestionResponse {
  selectedOptionIndex: number | null;
  markedForReview: boolean;
  visited: boolean;
  timeSpentSeconds: number;
}

export interface ActiveSession {
  id: string;
  paperId: string;
  paperTitle: string;
  candidateName?: string;
  rollNumber?: string;
  isMistakeDrill?: boolean;
  startedAt: string;
  lastSavedAt: string;
  remainingSeconds: number;
  isPaused: boolean;
  currentIndex: number;
  questionOrder: string[];
  responses: Record<string, QuestionResponse>;
  optionMaps?: Record<string, number[]>;
}

export interface CompletedAttempt {
  id: string;
  paperId: string;
  paperTitle: string;
  candidateName?: string;
  rollNumber?: string;
  userId?: string;
  examCategory?: ExamCategory;
  testType?: ExamTestType;
  subjectTag?: string;
  isMistakeDrill?: boolean;
  isBlueprintSample?: boolean;
  completedAt: string;
  durationAllottedSeconds: number;
  timeTakenSeconds: number;
  pattern: PaperPattern;
  questionsSnapshot: Question[];
  responses: Record<string, QuestionResponse>;
  sectionScoresOverride?: Record<string, SectionScoreSummary>;
}

export type PerformanceBand = 'Strong' | 'Moderate' | 'Weak' | 'Unattempted';

export interface SectionStat {
  section: string;
  total: number;
  attempted: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  positiveMarks: number;
  negativeMarks: number;
  netScore: number;
  maxScore: number;
  accuracy: number;
  attemptRate: number;
  timeSpentSeconds: number;
  avgTimePerQuestion: number;
  avgTimePerAttempted: number;
  band: PerformanceBand;
}

export interface SectionScoreSummary {
  section: string;
  total: number;
  attempted: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  netScore: number;
  maxScore: number;
  accuracy: number;
  timeSpentSeconds: number;
  band: PerformanceBand;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  rollNumber: string;
  targetNote: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface LeaderboardEntry {
  id: string;
  userId: string;
  candidateName: string;
  rollNumber: string;
  paperId: string;
  paperTitle: string;
  netScore: number;
  maxScore: number;
  percentage: number;
  accuracy: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  timeTakenSeconds: number;
  durationAllottedSeconds: number;
  sectionScores: Record<string, SectionScoreSummary>;
  submittedAt: string;
}

export interface TopicDiagnostic {
  topic: string;
  section: string;
  total: number;
  attempted: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  accuracy: number;
  netScore: number;
  maxScore: number;
  recoverableMarks: number;
  avgTimeSeconds: number;
  band: PerformanceBand;
  isTimeTrap: boolean;
}

export interface AttemptAnalytics {
  totalQuestions: number;
  attempted: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  markedCount: number;
  positiveMarks: number;
  negativeMarks: number;
  netScore: number;
  maxScore: number;
  percentage: number;
  accuracy: number;
  attemptRate: number;
  timeTakenSeconds: number;
  durationAllottedSeconds: number;
  avgTimePerQuestion: number;
  avgTimePerAttempted: number;
  sections: SectionStat[];
  topics: TopicDiagnostic[];
  strongAreas: TopicDiagnostic[];
  moderateAreas: TopicDiagnostic[];
  weakAreas: TopicDiagnostic[];
  timeTraps: TopicDiagnostic[];
  priorityFixes: TopicDiagnostic[];
}

export type GroupMessageKind = 'chat' | 'doubt' | 'answer';

export interface UserGroupRef {
  groupId: string;
  groupName: string;
  inviteCode: string;
  creatorName: string;
  role: 'owner' | 'member';
  joinedAt: string;
}

export interface StudyGroup {
  id: string;
  name: string;
  description: string;
  inviteCode: string;
  creatorId: string;
  creatorName: string;
  createdAt: string;
}

export interface GroupMember {
  userId: string;
  groupId: string;
  displayName: string;
  rollNumber: string;
  role: 'owner' | 'member';
  joinedAt: string;
}

export interface GroupMessage {
  id: string;
  groupId: string;
  authorId: string;
  authorName: string;
  authorRoll: string;
  kind: GroupMessageKind;
  subject: string;
  questionRef: string;
  text: string;
  attachmentId: string;
  attachmentName: string;
  replyToId: string;
  replyToAuthor: string;
  replyToSnippet: string;
  resolved: boolean;
  sentAt: string;
}

export interface GroupAttachment {
  id: string;
  groupId: string;
  authorId: string;
  fileName: string;
  mimeType: string;
  dataUrl: string;
  sizeBytes: number;
  createdAt: string;
}

export interface DetailedExplanation {
  steps: string[];
  coreConcept: string;
  commonMistake: string;
  shortcut: string;
}

export type VideoLessonKind = 'video' | 'reel';
export type VideoSourceType = 'youtube' | 'vimeo' | 'direct';
export type VideoExamScope = 'all' | ExamCategory;

export interface VideoLesson {
  id: string;
  title: string;
  description: string;
  kind: VideoLessonKind;
  examCategory: VideoExamScope;
  subject: string;
  sourceType: VideoSourceType;
  videoUrl: string;
  thumbnailUrl: string;
  durationLabel: string;
  published: boolean;
  uploadedByUid: string;
  createdAt: string;
  updatedAt: string;
  isBuiltIn?: boolean;
}

export type AppView =
  | 'papers'
  | 'exam-page'
  | 'videos'
  | 'attempted'
  | 'ranks'
  | 'groups'
  | 'auth'
  | 'import'
  | 'exam'
  | 'results'
  | 'solutions'
  | 'astra'
  | 'archery';
