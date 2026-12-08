// Stream → sub-stream options for Class 11 / 12 students. Selected on the profile form;
// the backend uses the sub-stream to pick the assessment question set.
export const ACADEMIC_STREAMS = ['Science', 'Commerce', 'Humanities / Arts'] as const;
export type AcademicStream = (typeof ACADEMIC_STREAMS)[number];

export const SUB_STREAMS_BY_STREAM: Record<AcademicStream, string[]> = {
  Science: [
    'PCM (Physics, Chemistry, Maths)',
    'PCB (Physics, Chemistry, Biology)',
    'PCMB',
    'PCM + Computer Science',
    'PCM + Economics',
    'PCB + Psychology',
  ],
  Commerce: [
    'Commerce with Maths',
    'Commerce without Maths',
    'Commerce + Informatics Practices',
    'Commerce + Computer Science',
  ],
  'Humanities / Arts': [
    'Humanities with Economics',
    'Humanities with Psychology',
    'Humanities with Maths',
    'Humanities with Legal Studies',
    'Humanities with Fine Arts',
    'Humanities with Mass Media',
  ],
};

// Extra sub-stream choice: the student types their own sub-stream when it isn't listed.
export const OTHER_SUB_STREAM = 'Others';

// Class 11/12 students must pick a stream. Detected from the class name / cohort code.
export const requiresStream = (className?: string, cohortCode?: string): boolean =>
  /\b(11|12|XI|XII)\b/i.test(className ?? '') || /(^|_)(11|12)(_|$)/.test(cohortCode ?? '');
