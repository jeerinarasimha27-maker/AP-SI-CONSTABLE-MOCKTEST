import type { VideoLesson } from '../types/exam';

export const BUILT_IN_VIDEO_LESSONS: VideoLesson[] = [
  {
    id: 'builtin-reel-intro-indian-history',
    title: 'Introduction of Indian History',
    description:
      'Quick overview of Indian History in Telugu — from the Indus Valley Civilization (Harappa & Mohenjo-daro) to the Mauryas, Guptas, medieval empires, and British rule.',
    kind: 'reel',
    examCategory: 'all',
    subject: 'History',
    sourceType: 'direct',
    videoUrl: '/assets/aistudio/WhatsApp_Video_2026-12-23_at_6.12.12_PM_9331af5e.mp4',
    thumbnailUrl: '/assets/aistudio/indian_history_intro_thumb.jpg',
    durationLabel: '0:52',
    published: true,
    uploadedByUid: 'built-in',
    createdAt: '2026-12-23T14:45:00.000Z',
    updatedAt: '2026-12-23T14:45:00.000Z',
    isBuiltIn: true,
  },
];
