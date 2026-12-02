import { requiresStream } from '@/constants/academicStreams';

// The counsellor chart branches on the student's class: Class 11 / 12 students get the
// senior-secondary layout (stream-based academic record, Class 11 / Class 12 roadmap,
// 3 graduation options); Class 9 / 10 keep the existing layout.
export const isClass1112 = (className?: string): boolean => requiresStream(className);
