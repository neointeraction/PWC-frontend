// Backend: PWC-backend/src/modules/counsellor-chart/* + assessment/scoring/*.
// GET/PUT /api/v1/counsellor-chart/students/{studentId} — docs/api-list.md "Counsellor Chart".
// Raw JSON, no envelope.

export type TraitKey =
  | 'REALISTIC'
  | 'INVESTIGATIVE'
  | 'ARTISTIC'
  | 'SOCIAL'
  | 'ENTERPRISING'
  | 'CONVENTIONAL'
  | 'OPENNESS'
  | 'CONSCIENTIOUSNESS'
  | 'EXTRAVERSION'
  | 'AGREEABLENESS'
  | 'EMOTIONAL_STABILITY'
  | 'NUMERICAL'
  | 'VERBAL'
  | 'LOGICAL'
  | 'SPATIAL'
  | 'LEARNING_VELOCITY'
  | 'UNCERTAINTY_TOLERANCE'
  | 'AUTONOMY_PREFERENCE';

export type AssessmentLayer = 'RIASEC' | 'BIG_FIVE' | 'APTITUDE' | 'COGNITIVE';

export interface EnrichedTraitScore {
  trait: TraitKey;
  score: number;
  level: string;
  levelMeaning: string;
  neutralCount: number;
  layer: AssessmentLayer;
  traitName: string;
  description: string;
  // Not yet returned by the backend — see docs/thinking-mode-trait-definition-backend-prompt.md.
  // AssessmentTraitDefinition.studentQuality ("Student Quality - Pre-Counselling", a real-life
  // example) and .studentFriendlyExplanation (only populated for the 3 Cognitive traits today).
  studentQuality?: string;
  studentFriendlyExplanation?: string | null;
}

export interface LayerReport {
  scores: EnrichedTraitScore[];
  ranking: TraitKey[];
  flags: string[];
}

export interface DominantCareerStyle {
  code: string;
  traits: TraitKey[];
  style: string;
  description: string;
  explanation: string;
}

export interface DominantPersonalityStyle {
  code: string;
  style: string;
  description: string;
  explanation: string;
}

export interface StreamFit {
  mainStream: string;
  subStream: string;
  coreSubjects: string | null;
  electiveSubjects: string | null;
  explanation: string | null;
  careerFeasibility?: string | null;
  fitScore: number;
  level: string;
  meaning: string;
  weights: Partial<Record<TraitKey, number>>;
}

export interface StreamFitResult {
  ranked: StreamFit[];
  top3: StreamFit[];
  /** Class 11/12: fit of the student's own current sub-stream (null/absent when unknown). */
  current?: StreamFit | null;
}

export interface GraduationFit {
  clusterHead: string | null;
  mainStream: string;
  subStream: string;
  specialisations: string | null;
  eligibility: string | null;
  keyExams: string | null;
  explanation: string | null;
  fitScore: number;
  level: string;
  meaning: string;
}

export interface GraduationFitResult {
  ranked: GraduationFit[];
  top3: GraduationFit[];
}

export interface RepresentativeCareer {
  jobRole: string;
  cluster: string;
  industry: string;
  domain: string;
  aiResilienceGrade: 'VERY_HIGH' | 'HIGH' | 'MEDIUM' | 'LOW';
  aiResilienceComment: string;
  oneLineDescription: string;
  topCompanies: string[];
  salaryIndiaRangeText: string | null;
  salaryGlobalRangeText: string | null;
}

export interface DomainFit {
  /** `industry|domain|jobRole`, lower-cased — stable id used by the portfolio wish list. */
  cardKey?: string;
  cluster: string;
  industry: string;
  domain: string;
  fitScore: number | null;
  level: string;
  meaning: string;
  bestAiResilienceRank: number;
  representativeCareer: RepresentativeCareer | null;
  addedByCounsellor: boolean;
  isManualEntry?: boolean;
}

export interface IndustryRollup {
  cluster: string;
  industry: string;
  domain: string;
  fitScore: number;
  level: string;
  meaning: string;
}

export interface CareerFitResult {
  rankedDomains: DomainFit[];
  top6Domains: DomainFit[];
  top3Industries: IndustryRollup[];
}

export interface AriResult {
  dc: number;
  tc: number | null;
  ari: { score: number; level: string; meaning: string } | null;
  timingAvailable: boolean;
}

export interface AciResult {
  notSureCount: number;
  totalQuestions: number;
  dkPercent: number;
  level: string;
  meaning: string;
}

export interface OriResult {
  completionMinutes: number;
  level: string;
  meaning: string;
}

export interface MirrorPairResult {
  code: string;
  a: string;
  b: string;
  responseA: number;
  responseB: number;
  gap: number;
  severity: 'good' | 'acceptable' | 'mild' | 'strong';
  penalty: number;
}

export interface RvsResult {
  score: number;
  level: string;
  meaning: string;
  totalPenalty: number;
  baseScore?: number; // average of per-pair scores (100 / 95 / 90)
  contradictionDeduction?: number; // from the contradiction-count table
  contradictionCount: number;
  mildCount: number;
  strongCount: number;
  evaluatedPairs: number;
  pairs: MirrorPairResult[];
}

export interface AssessmentReport {
  traitScores: Record<string, number>;
  riasec: LayerReport;
  bigFive: LayerReport;
  aptitude: LayerReport;
  cognitive: LayerReport;
  dominantCareerStyle: DominantCareerStyle;
  dominantPersonalityStyle: DominantPersonalityStyle;
  streamFit: StreamFitResult;
  graduationPathways: GraduationFitResult;
  careerFit: CareerFitResult | null;
  reliability: {
    ari: AriResult;
    aci: AciResult;
    ori: OriResult;
    rvs: RvsResult;
  };
  meta: {
    computedAt: string;
    timingAvailable: boolean;
    pending: string[];
  };
}

export interface ChartParameter {
  code: string;
  group: string;
  label: string;
  student: unknown | null;
  parent: unknown | null;
}

export interface ChartSection {
  key: 'academics' | 'strengths' | 'compass' | 'goals';
  title: string;
  parameters: ChartParameter[];
}

export type AcademicTrend = 'IMPROVING' | 'STABLE' | 'DECLINING' | 'NOT_ASSESSED';
export type AlignmentRating =
  | 'STRONGLY_ALIGNED'
  | 'PARTIALLY_ALIGNED'
  | 'MISALIGNED'
  | 'NOT_YET_ASSESSED';

// Session-local-only fields (roadmap grid, DNA narrative, why-this-stream, entrance
// exams/colleges) — now persisted as JSON columns on CounsellorChart (PWC-backend
// prisma/migrations/20260908095437_counsellor_chart_session_local_fields).
export interface RoadmapGridJson {
  nowSkills: string;
  nowActivities: string;
  nowHabits: string;
  c11Stream: string;
  c11Exams: string;
  c11Electives: string;
  afterDegrees: string;
  afterCertifications: string;
  afterAbroad: string;
  senior?: unknown;
  tasks?: unknown;
}

export interface CareerDnaNarrativeJson {
  dnaDefinition: string;
  careerStyleReveals: string;
  personalityStyleReveals: string;
  thinkingModeReveals: string;
  aptitudeProfileReveals: string;
}

export interface WhyThisStreamJson {
  whyThisStream1: string;
  whyThisStream2: string;
}

export interface EntranceExamItemJson {
  id: string;
  fullName: string;
  conductingBody: string;
  level: string;
  applicableFor: string;
  subjectRequirements: string;
  examMonth: string;
  urlLink: string;
  // Free-text row a counsellor typed in directly instead of picking a career-library
  // record — surfaced to Super Admin for review since it isn't backed by a vetted entry.
  isManualEntry?: boolean;
  // Set when this row was auto-suggested from a Career Compass target role's linked
  // entrance exams (see careerCompassTable[].roleId) rather than added by hand — lets
  // the frontend drop it again if that target role is later removed, without touching
  // rows the counsellor added or edited themselves.
  sourceRoleId?: string;
}

export interface CollegesAfterItemJson {
  id: string;
  collegeName: string;
  location: string;
  type: string;
  course: string;
  entranceExam: string;
  ranking: string;
  placementSalary: string;
  website: string;
  isManualEntry?: boolean;
  // See EntranceExamItemJson.sourceRoleId — same auto-suggestion provenance tag.
  sourceRoleId?: string;
}

export interface StreamFitItemJson {
  id: string;
  mainStream: string;
  subStream: string;
  coreSubjects: string;
  electives: string;
  explanation?: string;
  streamRequirement?: string;
  gradingLevel?: string;
  meaning?: string;
  isManualEntry?: boolean;
}

export interface GraduationItemJson {
  id: string;
  cluster: string;
  mainStream: string;
  subStream: string;
  specialization: string;
  reasoning: string;
  keyExams: string;
  isManualEntry?: boolean;
}

export interface CareerCompassClusterItemJson {
  id: string;
  cluster: string;
  industry: string;
  domain: string;
  streamRequirement: string;
  gradingLevel: string;
  meaning: string;
  isManualEntry?: boolean;
}

export interface CareerCompassItemJson {
  id: string;
  cluster: string;
  industry: string;
  domain: string;
  role: string;
  whyItFits: string;
  topEmployers: string;
  salaryIndia: string;
  salaryAbroad: string;
  isManualEntry?: boolean;
  // Career-library id of the picked Target Role (absent for manual entries) — lets the
  // frontend re-derive the role's linked colleges/entrance exams for the Colleges After
  // Class 11&12 / Entrance Exams auto-suggestion sync (see CollegesAfterItemJson /
  // EntranceExamItemJson.sourceRoleId).
  roleId?: string;
}

// Static code/name/guiding-question text for the Reliability of the Assessment step's
// EIM/ACI/AAI/HRS cards, sourced from the backend's ReliabilityMeasureDefinition table.
// `code` here is the scoring engine's internal code (RVS/ARI/ACI/ORI) — distinct from
// the counsellor-chart display code (EIM/ACI/AAI/HRS); map RVS→EIM, ARI→ACI, ACI→AAI,
// ORI→HRS to pair each row with its `assessment.reliability.<key>` score.
export interface ReliabilityMeasureDefinition {
  code: 'RVS' | 'ARI' | 'ACI' | 'ORI';
  measure: string;
  friendlyName: string;
  whatItMeasures: string;
}

export interface CounsellorChartResponse {
  studentId: string;
  reliabilityMeasures: ReliabilityMeasureDefinition[];
  ourChampion: {
    name: string;
    currentAcademicYear: string;
    institute: string;
    instituteLocation: string;
    class: string;
    division: string;
    // Class 11/12 only; null/absent otherwise.
    streamLabel?: string | null;
    subStreamLabel?: string | null;
    fatherName: string | null;
    fatherOccupationCompany: string;
    motherName: string | null;
    motherOccupationCompany: string;
  };
  academicRecord: unknown | null;
  preCounselling: ChartSection[];
  // Freshly computed from the assessment (the `counsellor.*` copies win once saved).
  entranceExamsTable?: EntranceExamItemJson[];
  collegesTable?: CollegesAfterItemJson[];
  assessment: AssessmentReport | null;
  flaggedMirrorPairs: MirrorPairResult[];
  hasAssessment: boolean;
  counsellor: {
    strengths: string[];
    hobbies: string[];
    careerShortlist: string[];
    academicTrend: AcademicTrend | null;
    alignmentRating: AlignmentRating | null;
    scri: {
      confidence: number | null;
      reasonedThinking: number | null;
      reducedAnxiety: number | null;
      selfAwareness: number | null;
      careerCuriosity: number | null;
      decisionOwnership: number | null;
      total: number | null;
      band: number | null;
      bandLabel: string | null;
    };
    notes: Record<string, string>;
    roadmapGrid: RoadmapGridJson | null;
    careerDnaNarrative: CareerDnaNarrativeJson | null;
    whyThisStream: WhyThisStreamJson | null;
    entranceExamsTable: EntranceExamItemJson[] | null;
    collegesTable: CollegesAfterItemJson[] | null;
    // Counsellor-edited overrides for the assessment-derived Career Compass tables — null
    // until the counsellor adds/removes a row for the first time, at which point the
    // whole edited array becomes the source of truth instead of the report-computed one.
    streamFitTable: StreamFitItemJson[] | null;
    graduationTable: GraduationItemJson[] | null;
    careerCompassClusterTable: CareerCompassClusterItemJson[] | null;
    careerCompassTable: CareerCompassItemJson[] | null;
    lastEditedBy: string | null;
    finalizedAt: string | null;
    updatedAt: string;
  };
}

// Only the note codes the backend actually recognises (SYNTHESIS_NOTE_CODES) — a save
// with any other code 400s the whole PUT, so the frontend must filter to this set.
export const VALID_SYNTHESIS_NOTE_CODES = new Set([
  'A1', 'A2', 'A3', 'A4', 'A5',
  'B1', 'B2', 'B3', 'B4', 'B5',
  'C1', 'C2', 'C3', 'C4', 'C5',
  'D1', 'D2', 'D3', 'D4', 'D5',
  'E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8', 'E9', 'E10',
  'F1', 'F2', 'F3', 'F4', 'F5',
  'G1', 'G2', 'G3', 'G4', 'G5',
  'H1', 'H2', 'H3', 'H4', 'H5',
  'I1', 'I2', 'I3', 'I4', 'I5',
]);

export interface PutCounsellorChartBody {
  strengths?: string[];
  hobbies?: string[];
  careerShortlist?: string[];
  academicTrend?: AcademicTrend;
  alignmentRating?: AlignmentRating;
  scri?: Partial<{
    confidence: number;
    reasonedThinking: number;
    reducedAnxiety: number;
    selfAwareness: number;
    careerCuriosity: number;
    decisionOwnership: number;
  }>;
  notes?: Array<{ code: string; body: string }>;
  roadmapGrid?: RoadmapGridJson;
  careerDnaNarrative?: CareerDnaNarrativeJson;
  whyThisStream?: WhyThisStreamJson;
  entranceExamsTable?: EntranceExamItemJson[];
  collegesTable?: CollegesAfterItemJson[];
  streamFitTable?: StreamFitItemJson[];
  graduationTable?: GraduationItemJson[];
  careerCompassClusterTable?: CareerCompassClusterItemJson[];
  careerCompassTable?: CareerCompassItemJson[];
  lastEditedBy?: string;
}

// One flagged "Manual Entry" row from any of the 6 Career Compass tables on Step 3
// (Setting the Compass), surfaced across every student for Super Admin review. See
// docs/compass-tables-manual-entry-backend-prompt.md for the endpoint this backs.
export interface ManualEntryRow {
  id: string;
  studentId: string;
  studentName: string;
  // The counselling session backing this student's chart — lets Super Admin's "View"
  // action route straight to /counselor/student-chart/:sessionId?readOnly=1.
  sessionId: string;
  projectName: string | null;
  tableLabel: string;
  fields: Record<string, string>;
  addedBy: string | null;
  addedAt: string;
}

export interface AmendMirrorPairBody {
  questionCode: string;
  amendedOption: number;
  counsellorId?: string;
}

// POST/DELETE mirror-pair-amendments — the raw AssessmentResult row, distinct in shape
// from `assessment` above (report nested one level in, plus denormalized scalars).
export interface AssessmentResultRow {
  id: string;
  attemptId: string;
  traitScores: Record<string, number>;
  report: AssessmentReport;
  recommendedStreams: string[];
  dominantCareerStyle: string | null;
  dominantPersonalityStyle: string | null;
  engineVersion: string;
  summary: string | null;
  createdAt: string;
}
