import { apiClient } from './api';
import { formatDate, toTitleCase, dedupeFullName } from '@/utils';
import {
  AssessmentLayer,
  EnrichedTraitScore,
  LayerReport,
  DominantCareerStyle,
  DominantPersonalityStyle,
  StreamFitResult,
  GraduationFitResult,
  CareerFitResult,
  DomainFit,
  AriResult,
  AciResult,
  OriResult,
  RvsResult,
} from '@/types/counsellorChart.types';
import {
  StudentCareerIkigaiReportData,
  TraitMapItem,
  ReliabilityMetric,
  StreamFitItem,
  GraduationPathwayItem,
  CareerRecommendationCard,
} from '@/types/studentIkigaiReport.types';

// GET /api/v1/reports/students/{studentId}/assessment response shape — see
// assembleStudentAssessmentReport in PWC-backend/src/modules/reports/reports.service.ts.
// 404 until the student has a computed assessment result.
interface ApiStudentAssessmentReport {
  student: {
    id: string;
    name: string;
    studentCode: string;
    institute: string;
    class: string;
    division: string;
  };
  championProfile: {
    dominantCareerStyle: DominantCareerStyle;
    dominantPersonalityStyle: DominantPersonalityStyle;
  };
  traitMap: {
    traitScores: Record<string, number>;
    riasec: LayerReport;
    bigFive: LayerReport;
    aptitude: LayerReport;
    cognitive: LayerReport;
  };
  careerCompass: CareerFitResult | null;
  streamFit: StreamFitResult;
  graduationPathways: GraduationFitResult;
  reliability: {
    ari: AriResult;
    aci: AciResult;
    ori: OriResult;
    rvs: RvsResult;
  };
  counsellorNarrative: {
    strengths: string[];
    hobbies: string[];
  } | null;
  accepted: boolean;
  acceptedAt: string | null;
  meta: {
    generatedAt: string;
  };
}

const LAYER_LABEL: Record<AssessmentLayer, string> = {
  RIASEC: 'RIASEC',
  BIG_FIVE: 'BIG Five',
  APTITUDE: 'Aptitude',
  COGNITIVE: 'Cognitive & Decision',
};

const toTraitRow = (s: EnrichedTraitScore, no: number): TraitMapItem => ({
  no,
  layerTrait: `${LAYER_LABEL[s.layer]} - ${toTitleCase(s.trait)}`,
  traitName: s.traitName,
  whatItMeasures: s.description,
  grade: s.level,
  gradeMeaning: s.levelMeaning,
});

// Top-ranked trait of a layer, for the Champion's Profile 3-column summary table.
const topTraitOf = (layer: LayerReport) => {
  const topKey = layer.ranking[0];
  return layer.scores.find(s => s.trait === topKey) ?? layer.scores[0];
};

const mapReport = (
  api: ApiStudentAssessmentReport,
  counselorName: string
): StudentCareerIkigaiReportData => {
  const { dominantCareerStyle: dcs, dominantPersonalityStyle: dps } = api.championProfile;
  const topCognitiveTrait = topTraitOf(api.traitMap.cognitive);

  const traitMap: TraitMapItem[] = [
    ...api.traitMap.riasec.scores,
    ...api.traitMap.bigFive.scores,
    ...api.traitMap.cognitive.scores,
    ...api.traitMap.aptitude.scores,
  ].map((s, i) => toTraitRow(s, i + 1));

  // Display order is EIM > HRS > ACI > AAI, matching the counsellor chart's Reliability
  // step (counsellorChart.service.ts).
  const reliability: ReliabilityMetric[] = [
    {
      code: 'EIM',
      name: 'Engagement Integrity Measure',
      score: `${api.reliability.rvs.score}%`,
      status: api.reliability.rvs.level,
      guidance: api.reliability.rvs.meaning,
    },
    {
      code: 'HRS',
      name: 'Holistic Reliability Score',
      score: `${api.reliability.ori.completionMinutes} min`,
      status: api.reliability.ori.level,
      guidance: api.reliability.ori.meaning,
    },
    {
      code: 'ACI',
      name: 'Aptitude Test Coherence Index',
      score: api.reliability.ari.ari
        ? `${api.reliability.ari.ari.score}%`
        : `${api.reliability.ari.dc}%`,
      status: api.reliability.ari.ari?.level ?? 'Pending Timing Data',
      guidance:
        api.reliability.ari.ari?.meaning ??
        'Full coherence score needs per-question timing data, not yet collected for this attempt.',
    },
    {
      code: 'AAI',
      name: 'Aptitude Accuracy Indicator',
      score: `${(100 - api.reliability.aci.dkPercent).toFixed(0)}%`,
      status: api.reliability.aci.level,
      guidance: api.reliability.aci.meaning,
    },
  ];

  const streamFitTable: StreamFitItem[] = api.streamFit.top3.map((sf, i) => ({
    id: `sf-${i}`,
    mainStream: sf.mainStream,
    subStream: sf.subStream,
    coreSubjects: sf.coreSubjects ?? '',
    electives: sf.electiveSubjects ?? '',
    reasoning: sf.explanation ?? '',
    careerFeasibility: sf.careerFeasibility ?? '',
    fitScore: sf.fitScore ?? null,
  }));
  const whyTheseStreams =
    api.streamFit.top3
      .map(sf => sf.explanation)
      .filter(Boolean)
      .join(' ') || 'Stream fit explanation not yet available.';

  const pathways: GraduationPathwayItem[] = api.graduationPathways.top3.map((gf, i) => ({
    id: `gp-${i}`,
    cluster: gf.clusterHead ?? gf.mainStream,
    mainStream: gf.mainStream,
    subStream: gf.subStream,
    specialisations: gf.specialisations ?? '',
    keyExams: gf.keyExams ?? '',
    reasoning: gf.explanation ?? '',
    fitScore: gf.fitScore ?? null,
  }));

  const careerCompass: CareerRecommendationCard[] = (api.careerCompass?.top6Domains ?? [])
    .filter(d => d.representativeCareer)
    .map((d, i) => {
      const rc = d.representativeCareer!;
      return {
        id: `cc-${i}`,
        role: rc.jobRole,
        cluster: d.cluster,
        industry: d.industry,
        domain: d.domain,
        whyItFits: rc.oneLineDescription,
        topEmployers: rc.topCompanies.join(', '),
        // A manual entry has a grade but no comment (and older ones have neither).
        aiResilience: [
          rc.aiResilienceGrade && toTitleCase(rc.aiResilienceGrade),
          rc.aiResilienceComment,
        ]
          .filter(Boolean)
          .join(' — '),
        salaryIndia: rc.salaryIndiaRangeText ?? 'Not available',
        salaryAbroad: rc.salaryGlobalRangeText ?? 'Not available',
        fitScore: d.fitScore,
        level: d.level,
        addedByCounsellor: d.addedByCounsellor,
        isManualEntry: d.isManualEntry,
      };
    });

  return {
    studentInfo: {
      studentName: dedupeFullName(api.student.name),
      studentId: api.student.studentCode,
      gradeClass: [api.student.class, api.student.division].filter(Boolean).join(' - '),
      schoolName: api.student.institute,
      counselorName,
      reportDate: formatDate(api.meta.generatedAt),
    },
    studentProfile: {
      archetype: `${dcs.style} · ${dps.style}`,
      snapshotSummary: `${dcs.explanation} ${dps.explanation}`.trim(),
      coreStrengths: api.counsellorNarrative?.strengths ?? [],
      hobbies: api.counsellorNarrative?.hobbies ?? [],
      careerStyle: { name: dcs.style, description: dcs.description, explanation: dcs.explanation },
      personalSignature: { name: dps.style, description: dps.description, explanation: dps.explanation },
      thinkingMode: {
        name: topCognitiveTrait.traitName,
        description: topCognitiveTrait.description,
        explanation: topCognitiveTrait.studentFriendlyExplanation ?? topCognitiveTrait.levelMeaning,
      },
    },
    traitMap,
    reliability,
    streamFit: { table: streamFitTable, whyTheseStreams },
    graduation: { pathways },
    careerCompass,
    accepted: api.accepted,
    acceptedAt: api.acceptedAt,
  };
};

// Compact career card used on the student dashboard (from GET /reports/students/{id}/summary).
export interface SummaryCareerCard {
  cardKey: string;
  role: string;
  cluster: string;
  industry: string;
  domain: string;
  /** Grading level for the career fit (e.g. 'Strong Fit'). */
  level: string;
}

interface ApiStudentSummary {
  available: boolean;
  finalized: boolean;
  accepted: boolean;
  championProfile: {
    dominantCareerStyle: DominantCareerStyle;
    dominantPersonalityStyle: DominantPersonalityStyle;
  } | null;
  topCareers: DomainFit[];
  roadmapTasks?: { cell: string; title: string; category?: string | null; description?: string }[];
  domainFits?: { industry: string; domain: string; fitScore: number | null; level: string }[];
}

export interface StudentSummary {
  available: boolean;
  finalized: boolean;
  accepted: boolean;
  championProfile: ApiStudentSummary['championProfile'];
  topCareers: SummaryCareerCard[];
  /** Fit level for every scored domain (key: `industry|domain`, lower-cased). */
  domainLevels: Record<string, string>;
  /** Class 11/12 roadmap entries, tagged with their phase cell (e.g. c11Skills). */
  roadmapTasks: { cell: string; title: string; category?: string | null; description?: string }[];
}

export const reportsService = {
  // GET /reports/students/{studentId}/summary — safe for the dashboard: unlike a student's
  // fetch of /assessment it never closes the case. 200 with available:false before scoring.
  getStudentSummary: async (studentId: string): Promise<StudentSummary> => {
    const { data } = await apiClient.get<ApiStudentSummary>(`/reports/students/${studentId}/summary`);
    return {
      available: data.available,
      finalized: data.finalized,
      accepted: data.accepted,
      championProfile: data.championProfile ?? null,
      roadmapTasks: data.roadmapTasks ?? [],
      domainLevels: Object.fromEntries(
        (data.domainFits ?? []).map(d => [
          `${d.industry}|${d.domain}`.trim().toLowerCase(),
          d.level,
        ])
      ),
      topCareers: (data.topCareers ?? [])
        .filter(d => d.cardKey && d.representativeCareer)
        .map(d => ({
          cardKey: d.cardKey!,
          role: d.representativeCareer!.jobRole,
          cluster: d.cluster,
          industry: d.industry,
          domain: d.domain,
          level: d.level,
        })),
    };
  },

  // GET /reports/students/{studentId}/assessment
  getStudentAssessmentReport: async (
    studentId: string,
    counselorName: string
  ): Promise<StudentCareerIkigaiReportData> => {
    const { data } = await apiClient.get<ApiStudentAssessmentReport>(
      `/reports/students/${studentId}/assessment`
    );
    return mapReport(data, counselorName);
  },

  // POST /reports/students/{studentId}/accept — the student/parent accepts the
  // finalized report after Session 2, so the counsellor knows to move them to the
  // Feedback step. Idempotent: calling it again after acceptance returns the original
  // acceptedAt.
  acceptReport: async (studentId: string): Promise<{ acceptedAt: string }> => {
    const { data } = await apiClient.post<{ acceptedAt: string }>(
      `/reports/students/${studentId}/accept`
    );
    return data;
  },
};
