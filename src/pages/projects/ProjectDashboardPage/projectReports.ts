// Builders for the two "Class 910" report templates (docs/*.xlsx) — real .xlsx output,
// column-for-column matched to the sample files the counsellor ops team already uses.
import { Project } from '@/types/project.types';
import { ProjectStudentDetail } from '@/types/project.types';
import { counsellorChartService, mapChartToFormData } from '@/services/counsellorChart.service';
import { formsService } from '@/services/forms.service';
import { toTitleCase } from '@/utils';
import { downloadXlsx, formatAnswerValue, XlsxHeaderColumn } from '@/utils/exportXlsx';
import { AssessmentLayer, EnrichedTraitScore, TraitKey } from '@/types/counsellorChart.types';
import { ComparisonSubGroup } from '@/mocks/studentFormChart.mock';

// The org runs a single cohort today — same constant used by the student-facing form
// pages (StudentFeedbackFormPage, ParentFeedbackFormPage, ParentPreCounsellingFormPage).
const COHORT = 'CLASS_9_10';

const LAYER_LABEL: Record<AssessmentLayer, string> = {
  RIASEC: 'RIASEC',
  BIG_FIVE: 'BIG Five',
  APTITUDE: 'Aptitude',
  COGNITIVE: 'Cognitive & Decision',
};

// The export's "Trait Name" column uses the Traits & Weightages workbook's "Trait" names
// (Realistic, Numerical Reasoning, …), not the student-friendly names the API returns as
// `traitName` (Applied Thinker, Computational Thinking, …) that the on-screen chart shows.
const TRAIT_EXPORT_NAME: Record<TraitKey, string> = {
  REALISTIC: 'Realistic',
  INVESTIGATIVE: 'Investigative',
  ARTISTIC: 'Artistic',
  SOCIAL: 'Social',
  ENTERPRISING: 'Enterprising',
  CONVENTIONAL: 'Conventional',
  OPENNESS: 'Openness',
  CONSCIENTIOUSNESS: 'Conscientiousness',
  EXTRAVERSION: 'Extraversion',
  AGREEABLENESS: 'Agreeableness',
  EMOTIONAL_STABILITY: 'Emotional Stability',
  NUMERICAL: 'Numerical Reasoning',
  VERBAL: 'Verbal Reasoning',
  LOGICAL: 'Logical Reasoning',
  SPATIAL: 'Spatial Reasoning',
  LEARNING_VELOCITY: 'Learning Velocity',
  UNCERTAINTY_TOLERANCE: 'Uncertainty Tolerance',
  AUTONOMY_PREFERENCE: 'Autonomy Preference',
};

// Portfolio categories a counsellor can assign tasks under ('achievements' is the Habits tab).
const TASK_EXPORT_CATEGORIES = [
  { id: 'skills', label: 'Skills' },
  { id: 'activities', label: 'Activities' },
  { id: 'achievements', label: 'Habits' },
  { id: 'certifications', label: 'Certifications' },
  { id: 'projects', label: 'Projects' },
  { id: 'competitions', label: 'Competitions' },
];

const blank = (v: string | number | null | undefined): string | number => v ?? '—';

// ---------------------------------------------------------------------------
// Counselor Chart report — one row per student, sourced from the counsellor
// chart (pre-counselling + computed assessment + counsellor-authored SCRI).
// ---------------------------------------------------------------------------
export const buildCounselorChartReport = async (
  project: Project | undefined,
  students: ProjectStudentDetail[]
): Promise<void> => {
  const charts = await Promise.all(
    students.map(s => counsellorChartService.getChart(s.id).catch(() => null))
  );

  // Pre-counselling section/parameter layout is driven by the (cohort-wide) form
  // templates, so it's the same across every student in the project — use the first
  // chart that actually has data as the canonical column layout.
  const sample = charts.find(c => c && c.preCounselling.length > 0);
  const preSections = sample?.preCounselling ?? [];

  const columns: XlsxHeaderColumn[] = [
    { group: null, header: 'Student Log-in ID' },
    { group: null, header: 'Class' },
    { group: null, header: 'Session Date' },
    { group: null, header: 'Location' },
  ];
  preSections.forEach(section => {
    section.parameters.forEach(p => {
      columns.push({ group: `Pre-counselling ${toTitleCase(section.key)}`, header: `${p.label} - Student` });
      columns.push({ group: `Pre-counselling ${toTitleCase(section.key)}`, header: `${p.label} - Parent` });
    });
  });
  for (let n = 1; n <= 18; n += 1) {
    columns.push({ group: n === 1 ? 'Assessment Traits' : null, header: `Trait No ${n} - Layer` });
    columns.push({ group: null, header: `Trait No ${n} - Trait Name` });
    columns.push({ group: null, header: `Trait No ${n} - %` });
    columns.push({ group: null, header: `Trait No ${n} - Grade` });
  }
  columns.push(
    { group: 'Career Style', header: 'Dominant Career Style' },
    { group: 'Personality Signature', header: 'Personality Style' },
    { group: 'Thinking Mode', header: 'Trait Name' }
  );
  for (let r = 1; r <= 3; r += 1) {
    columns.push({ group: r === 1 ? 'Stream Fit' : null, header: `Rank ${r} - Main Stream` });
    columns.push({ group: null, header: `Rank ${r} - Sub-Stream` });
    columns.push({ group: null, header: `Rank ${r} - Core Subjects` });
    columns.push({ group: null, header: `Rank ${r} - Electives` });
    columns.push({ group: null, header: `Rank ${r} - Fit Score %` });
    columns.push({ group: null, header: `Rank ${r} - Grading Level (Meaning)` });
  }
  for (let r = 1; r <= 3; r += 1) {
    columns.push({ group: r === 1 ? 'Graduation Path' : null, header: `Rank ${r} - Cluster` });
    columns.push({ group: null, header: `Rank ${r} - Degree` });
  }
  for (let r = 1; r <= 2; r += 1) {
    columns.push({ group: r === 1 ? 'Career Path' : null, header: `Rank ${r} - Domain` });
    columns.push({ group: null, header: `Rank ${r} - Job Role` });
  }
  columns.push(
    { group: 'Roadmap', header: 'NOW (Class 9-10) - Skills to Build' },
    { group: null, header: 'NOW - Activities to Join' },
    { group: null, header: 'NOW - Habits to Develop' },
    { group: null, header: 'CLASS 11-12 - Stream to Choose' },
    { group: null, header: 'CLASS 11-12 - Exams to Watch' },
    { group: null, header: 'CLASS 11-12 - Electives to Pick' },
    { group: null, header: 'AFTER CLASS 12 - Degrees to Target' },
    { group: null, header: 'AFTER CLASS 12 - Certifications' },
    { group: null, header: 'AFTER CLASS 12 - Study Abroad' },
    ...TASK_EXPORT_CATEGORIES.map(c => ({ group: null, header: `Tasks - ${c.label}` }))
  );
  columns.push(
    { group: 'Reliability', header: 'EIM % (Engagement Integrity Measure)' },
    { group: null, header: 'EIM Label' },
    { group: null, header: 'ACI (Aptitude Test Coherence Index)' },
    { group: null, header: 'ACI Label' },
    { group: null, header: 'AAI (Aptitude Accuracy Indicator - Not Sure count)' },
    { group: null, header: 'AAI Label' },
    { group: null, header: 'HRS (Holistic Reliability Score)' },
    { group: null, header: 'HRS Label' }
  );
  columns.push(
    { group: 'SCRI', header: 'S1 Confidence (1-4)' },
    { group: null, header: 'S2 Reasoned Thinking (1-4)' },
    { group: null, header: 'S3 Reduced Anxiety (1-4)' },
    { group: null, header: 'S4 Self-Awareness (1-4)' },
    { group: null, header: 'S5 Career Curiosity (1-4)' },
    { group: null, header: 'S6 Decision Ownership (1-4)' },
    { group: null, header: 'SCRI Total (/24)' },
    { group: null, header: 'SCRI Band (1-4)' },
    { group: null, header: 'SCRI Band Label' },
    { group: null, header: 'Academic x Career Alignment' }
  );

  const toTraitRow = (s: EnrichedTraitScore): (string | number)[] => [
    LAYER_LABEL[s.layer],
    TRAIT_EXPORT_NAME[s.trait] ?? s.traitName,
    s.score,
    s.level,
  ];

  const rows: (string | number | null | undefined)[][] = students.map((student, i) => {
    const chart = charts[i];
    const report = chart?.assessment;
    const row: (string | number | null | undefined)[] = [
      student.studentId || student.id,
      chart?.ourChampion.class || student.className || student.grade,
      student.session1?.date || student.session2?.date || student.stageCompletedDate,
      chart?.ourChampion.instituteLocation,
    ];

    // Resolve this student's pre-counselling answers through the exact same formatters
    // the on-screen Counsellor Chart uses (MCQ option codes -> full option text, matrix
    // answers -> bullet lists, etc.) — see CHART_PARAM_FORMATTERS in
    // counsellorChart.service.ts — instead of the raw "a"/"b"/"c" option codes, so the
    // export reads the same way the counsellor chart does.
    const formData = chart ? mapChartToFormData(chart, '') : null;
    const comparisonGroups: ComparisonSubGroup[] = formData
      ? [
          ...formData.sectionA.comparisonGroups,
          ...formData.sectionB.comparisonGroups,
          ...formData.sectionC.comparisonGroups,
          ...formData.sectionF.comparisonGroups,
        ]
      : [];
    const answerByCode = new Map(
      comparisonGroups.flatMap(g => g.items.map(item => [item.code, item]))
    );
    const paramValue = (code: string, side: 'student' | 'parent') => {
      const item = answerByCode.get(code);
      const value = item ? (side === 'student' ? item.studentResponse : item.parentResponse) : '';
      return value || '—';
    };
    preSections.forEach(section => {
      section.parameters.forEach(p => {
        row.push(paramValue(p.code, 'student'));
        row.push(paramValue(p.code, 'parent'));
      });
    });

    const traits = report
      ? [...report.riasec.scores, ...report.bigFive.scores, ...report.cognitive.scores, ...report.aptitude.scores]
      : [];
    for (let n = 0; n < 18; n += 1) {
      const t = traits[n];
      row.push(...(t ? toTraitRow(t) : ['—', '—', '—', '—']));
    }

    // Career Style / Personal Signature / Thinking Mode: one value each, exactly as the
    // on-screen chart's summary strip (Step2SectionB) shows them — Dominant Career Style,
    // Personality Style and the Thinking Mode Trait Name.
    const strip = report ? formData?.sectionB.summaryStrip : undefined;
    row.push(
      blank(strip?.careerStyle.style || undefined),
      blank(strip?.personalSignature.style || undefined),
      blank(strip?.thinkingMode.traitName || undefined)
    );

    const streamFit = report?.streamFit.top3 ?? [];
    for (let r = 0; r < 3; r += 1) {
      const sf = streamFit[r];
      row.push(
        blank(sf?.mainStream),
        blank(sf?.subStream),
        blank(sf?.coreSubjects),
        blank(sf?.electiveSubjects),
        blank(sf?.fitScore),
        sf ? `${sf.level} (${sf.meaning})` : '—'
      );
    }

    const gradPaths = report?.graduationPathways.top3 ?? [];
    for (let r = 0; r < 3; r += 1) {
      const gf = gradPaths[r];
      row.push(blank(gf?.clusterHead ?? gf?.mainStream), blank(gf?.subStream));
    }

    const careerDomains = report?.careerFit?.top6Domains ?? [];
    for (let r = 0; r < 2; r += 1) {
      const d = careerDomains[r];
      row.push(blank(d?.domain), blank(d?.representativeCareer?.jobRole));
    }

    // No backend field for the roadmap grid yet (see counsellorChart.service.ts) — the
    // counsellor fills this in outside the system today.
    row.push('—', '—', '—', '—', '—', '—', '—', '—', '—');

    // Counsellor-assigned tasks (Section E) — title and description, one cell per portfolio category.
    const tasks = formData?.sectionE.roadmapGrid.tasks;
    // An unset category falls back to the first one in its block, as the chart's dropdown does.
    const allTasks = [
      ...(tasks?.skillsActivitiesHabits ?? []).map(t => ({ ...t, category: t.category ?? 'skills' })),
      ...(tasks?.certificationsProjectsCompetitions ?? []).map(t => ({ ...t, category: t.category ?? 'certifications' })),
    ];
    TASK_EXPORT_CATEGORIES.forEach(c => {
      const titles = allTasks
        .filter(t => t.category === c.id && t.title.trim())
        .map(t => {
          const title = t.title.trim();
          const lines = t.actionPlan.split('\n');
          // The chart's task box is one text field: first line = title, the rest = description.
          const description = (lines[0].trim() === title ? lines.slice(1) : lines).join(' ').trim();
          return description ? `${title} — ${description}` : title;
        });
      row.push(titles.length ? titles.join('\n') : '—');
    });

    const reliability = report?.reliability;
    row.push(
      blank(reliability?.rvs.score),
      blank(reliability?.rvs.level),
      blank(reliability?.ari.ari?.score ?? reliability?.ari.dc),
      blank(reliability?.ari.ari?.level ?? (reliability ? 'Pending Timing Data' : undefined)),
      blank(reliability ? Number((100 - reliability.aci.dkPercent).toFixed(0)) : undefined),
      blank(reliability?.aci.level),
      blank(reliability?.ori.completionMinutes),
      blank(reliability?.ori.level)
    );

    const scri = chart?.counsellor.scri;
    row.push(
      blank(scri?.confidence),
      blank(scri?.reasonedThinking),
      blank(scri?.reducedAnxiety),
      blank(scri?.selfAwareness),
      blank(scri?.careerCuriosity),
      blank(scri?.decisionOwnership),
      blank(scri?.total),
      blank(scri?.band),
      blank(scri?.bandLabel),
      blank(chart?.counsellor.alignmentRating ? toTitleCase(chart.counsellor.alignmentRating) : undefined)
    );

    return row;
  });

  downloadXlsx(
    `${(project?.name ?? 'Project').replace(/\s+/g, '_')}_Counselor_Chart_Report`,
    'Project',
    columns,
    rows
  );
};

// ---------------------------------------------------------------------------
// Counselor Feedback Rating report — raw per-question section scores from the
// FEEDBACK_STUDENT / FEEDBACK_PARENT forms, one row per student.
//
// Column code -> real fieldKey, confirmed against PWC-backend's seed data
// (feedbackStudent.ts / feedbackParent.ts, cohort CLASS_9_10) by the backend dev.
// ---------------------------------------------------------------------------
const STUDENT_FIELD_KEYS: [code: string, fieldKey: string][] = [
  ['S-SE1', 'sse_q1'], ['S-SE2', 'sse_q2'], ['S-SE3', 'sse_q3'], ['S-SE4', 'sse_q4'],
  ['S-CD1', 'scd_q1'], ['S-CD2', 'scd_q2'], ['S-CD3', 'scd_q3'], ['S-CD4', 'scd_q4'],
  ['S-OQ1', 'soq_q1'], ['S-OQ2', 'soq_q2'], ['S-OQ3', 'soq_q3'],
  ['S-OS1', 'sos_q1'], ['S-OS2', 'sos_q2'],
  ['S-OF1', 'most_helpful_part'], ['S-OF2', 'could_be_improved'],
];
const PARENT_FIELD_KEYS: [code: string, fieldKey: string][] = [
  ['P-PE1', 'ppe_q1'], ['P-PE2', 'ppe_q2'], ['P-PE3', 'ppe_q3'],
  ['P-CE1', 'pce_q1'], ['P-CE2', 'pce_q2'], ['P-CE3', 'pce_q3'], ['P-CE4', 'pce_q4'],
  ['P-OA1', 'poa_q1'], ['P-OA2', 'poa_q2'], ['P-OA3', 'poa_q3'],
  ['P-DC1', 'pdc_q1'], ['P-DC2', 'pdc_q2'],
  ['P-RC1', 'prc_q1'],
  ['P-OF1', 'most_appreciated'], ['P-OF2', 'improve_suggestion'],
];
const STUDENT_CODES = STUDENT_FIELD_KEYS.map(([code]) => code);
const PARENT_CODES = PARENT_FIELD_KEYS.map(([code]) => code);

export const buildCounselorFeedbackRatingReport = async (
  project: Project | undefined,
  students: ProjectStudentDetail[]
): Promise<void> => {
  const submissions = await Promise.all(
    students.map(s =>
      Promise.all([
        formsService.getSubmission('FEEDBACK_STUDENT', s.id, COHORT).catch(() => null),
        formsService.getSubmission('FEEDBACK_PARENT', s.id, COHORT).catch(() => null),
      ])
    )
  );

  const columns: XlsxHeaderColumn[] = [
    { group: null, header: 'Project Code' },
    { group: null, header: 'Counsellor Code' },
    { group: null, header: 'Student Code' },
    { group: null, header: 'Current Stage' },
    ...STUDENT_CODES.map(c => ({ group: null, header: c })),
    ...PARENT_CODES.map(c => ({ group: null, header: c })),
  ];

  const rows = students.map((student, i) => {
    const [studentForm, parentForm] = submissions[i];
    const studentAnswers = new Map((studentForm?.answers ?? []).map(a => [a.fieldKey, a.answer]));
    const parentAnswers = new Map((parentForm?.answers ?? []).map(a => [a.fieldKey, a.answer]));

    const row: (string | number | null | undefined)[] = [
      project?.code,
      student.counselorId,
      student.studentId || student.id,
      student.stage,
    ];
    STUDENT_FIELD_KEYS.forEach(([, fieldKey]) => {
      row.push(studentAnswers.has(fieldKey) ? formatAnswerValue(studentAnswers.get(fieldKey)) : '—');
    });
    PARENT_FIELD_KEYS.forEach(([, fieldKey]) => {
      row.push(parentAnswers.has(fieldKey) ? formatAnswerValue(parentAnswers.get(fieldKey)) : '—');
    });
    return row;
  });

  downloadXlsx(
    `${(project?.name ?? 'Project').replace(/\s+/g, '_')}_Counselor_Feedback_Rating_Report`,
    'Format',
    columns,
    rows
  );
};
