import React, { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { RiAddLine, RiDeleteBinLine } from 'react-icons/ri';
import {
  CounsellorFormChartData,
  StreamFitItem,
  GraduationItem,
  CareerCompassItem,
  EntranceExamItem,
  CollegesAfterItem,
  CareerCompassClusterItem,
} from '@/mocks/studentFormChart.mock';
import { Tooltip } from '@/components/Tooltip';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { SelectOption } from '@/components/Select';
import { useToast } from '@/hooks';
import { careerService } from '@/services/career.service';
import { assessmentService } from '@/services/assessment.service';
import { fitKey } from '@/services/counsellorChart.service';
import { getCareerFitGrading, getStreamFitGrading, getRoleExplanation } from '@/utils/careerFitGrading';

import { ComparisonTable } from './ComparisonTable';
import { SynthesisNotesPanel } from './SynthesisNotesPanel';
import { AddRowModal, AddRowFieldConfig } from './AddRowModal';
import { AI_RESILIENCE_OPTIONS } from './manualEntryViewFields';
import { useIsReadOnly } from '../ReadOnlyContext';
import {
  StepHeaderCard,
  StepHeaderTitle,
  SectionBlock,
  SectionBlockTitle,
  CompTableContainer,
  CompTableHeaderRow,
  CompTableHeaderCell,
  CompDataRow,
  CompParamCell,
  CompResponseCell,
  RowActionsCell,
  RowDeleteButton,
  StreamFitTableContainer,
  StreamFitTableHeaderRow,
  StreamFitTableHeaderCell,
  StreamFitDataRow,
  StreamFitCell,
  TraitScoreBadge,
  ScreenOnly,
} from '../StudentFormChartPage.styles';

interface Step3SectionCProps {
  studentId: string;
  data: CounsellorFormChartData['sectionC'];
  onChangeNotesPre: (code: string, value: string) => void;
  onChangeStreamTable?: (table: StreamFitItem[]) => void;
  onChangeWhyStream1?: (value: string) => void;
  onChangeGraduationTable: (table: GraduationItem[]) => void;
  onChangeNotesE: (code: string, value: string) => void;
  onChangeEntranceExamsTable: (table: EntranceExamItem[]) => void;
  onChangeCollegesTable: (table: CollegesAfterItem[]) => void;
  // Sets both tables in one state update/save — used by the Target Role auto-suggestion
  // sync below, which otherwise needs to change both at once (calling the two setters
  // above back-to-back would race on the parent's stale `formData` closure).
  onChangeCollegesAndExamsTable: (colleges: CollegesAfterItem[], exams: EntranceExamItem[]) => void;
  onChangeCompassClusterTable: (table: CareerCompassClusterItem[]) => void;
  onChangeCompassTable: (table: CareerCompassItem[]) => void;
  isSenior?: boolean;
}

const synthesisRowsPreDef = [
  {
    code: 'D1',
    placeholder:
      "Career Goal Alignment : Compare the student's stated goal (C1.1) with the parent's preferred path (C1.1 parent column); note whether they match, partially match, or diverge.",
  },
  {
    code: 'D2',
    placeholder:
      'Motivation Driver : Compare the underlying reason for interest on both sides (C1.2) - passion, stability, prestige, earning potential and note if student and parent are optimising for the same thing.',
  },
  {
    code: 'D3',
    placeholder:
      "Influencer Mapping : Note who is shaping the student's career thinking (C2.1) and how well the parent actually understands the student's interests (C2.2); flag if an external influencer is dominating over self-driven interest.",
  },
  {
    code: 'D4',
    placeholder:
      "Openness Check : Compare the parent's stated openness to unconventional careers (C3.1) against what the assessment is likely to recommend; flag early if a mismatch is expected so the session can address it directly.",
  },
  {
    code: 'D5',
    placeholder:
      'Practical Constraints : Capture financial, relocation, and decision-ownership constraints (C3.2–C3.6) that must shape a realistic roadmap, plus any specific concern (C3.7–C3.8) to raise carefully with the family.',
  },
];

// Class 11 / 12 notes. Career Direction notes (D1–D5 in the chart).
const seniorSynthesisRowsPreDef = [
  {
    code: 'D1',
    placeholder:
      "Career goal alignment : Compare the student's stated career goal (C1.1) with the parent's preferred path (C1.1, parent column); note whether they fully match, partially match, or diverge.",
  },
  {
    code: 'D2',
    placeholder:
      'Motivation driver : Compare the underlying reason for interest on both sides (C1.2) — passion, stability, prestige, or earning potential — and note whether student and parent are optimising for the same thing.',
  },
  {
    code: 'D3',
    placeholder:
      "Influencer mapping : Note who is shaping the student's career thinking (C2.1) and how well the parent is perceived to understand the student's interests (C2.2); flag if an external influencer is dominating over self-driven interest.",
  },
  {
    code: 'D4',
    placeholder:
      'Higher-ed openness & entrance readiness : Cross-check relocation / study-abroad openness (C3.1–C3.2) against the entrance exam preparation status (C4.1–C4.2) to set a realistic timeline in the Roadmap.',
  },
  {
    code: 'D5',
    placeholder:
      'Parental constraints : Capture financial constraints, decision-ownership, and any specific concern the parent has raised (C5.1–C5.6) that must shape a realistic and sensitively-framed roadmap.',
  },
];

// Class 11 / 12 stream-alignment notes (E1–E3 in the chart) and graduation notes
// (F1–F3 in the chart). Both are stored under the existing E1–E6 note codes.
const seniorStreamAlignmentRowsDef = [
  {
    code: 'E1',
    placeholder:
      "Student alignment : Compare this stream fit result against the student's own stated career goal (C1.1); note whether it confirms, refines, or challenges what the student already believes.",
  },
  {
    code: 'E2',
    placeholder:
      "Parent alignment : Compare against the parent's preferred path and stated confidence in the stream (Section A1.2 / A2 parent column); flag framing needs if the score falls in Not Decisive or Misaligned.",
  },
  {
    code: 'E3',
    placeholder:
      'Course correction plan : If misaligned, actively bridge the gap by exploring the right support system.',
  },
];

const seniorGraduationRowsDef = [
  {
    code: 'E4',
    placeholder:
      'Fit score confirmation : Record the actual computed Career Fit Score (%) and Grading Level for each graduation degree option listed above.',
  },
  {
    code: 'E5',
    placeholder:
      "Entrance exam timeline : Note which Key Exams need preparation to start immediately given the student's current class (Class 11 has more runway; Class 12 needs an active exam calendar now), and build this into the Roadmap.",
  },
  {
    code: 'E6',
    placeholder:
      "Goal cross-check : Compare the student's stated career goal (C1.1) against the actual Career Compass output below; note whether this confirms the goal or opens a new direction worth discussing.",
  },
];

const synthesisRowsEDef = [
  {
    code: 'E1',
    placeholder:
      "Student alignment : Compare the recommended stream against the student's stated career interest (C1.1); note if the recommendation confirms, refines, or challenges what the student already believes.",
  },
  {
    code: 'E2',
    placeholder:
      "Parent alignment : Compare the recommended stream against the parent's preferred path (C1.1 parent column); flag if this needs careful framing given the parent's stance on unconventional paths (C3.1).",
  },
  {
    code: 'E3',
    placeholder:
      "Skill gap to bridge : Note any subject/skill gap (e.g. Numerical Reasoning) that should be actively worked on if the chosen stream differs from the student's current strongest academic area.",
  },
  {
    code: 'E4',
    placeholder:
      "Constraint cross-check : Weigh these degree options against the parent's financial and relocation constraints (C3.2–C3.4); flag any option that may not be practically viable.",
  },
  {
    code: 'E5',
    placeholder:
      'Exam-prep timeline : Note if any of the listed Key Exams need preparation to start as early as Class 11, and build this into the roadmap.',
  },
  {
    code: 'E6',
    placeholder:
      "Goal cross-check : Compare the student's stated career goal (C1.1) with the actual Career Compass output below; note whether this confirms the goal or opens a new direction worth discussing.",
  },
];

// Every counsellor-editable Career Compass table on this step, keyed for the shared
// add/delete modal plumbing below.
type TableKey =
  | 'cluster'
  | 'targetRole'
  | 'streamFit'
  | 'graduation'
  | 'colleges'
  | 'entranceExam';

const MAX_ROWS: Record<TableKey, number> = {
  cluster: 3,
  targetRole: 6,
  streamFit: 2,
  graduation: 3,
  colleges: 6,
  entranceExam: 6,
};

const ManualBadge: React.FC = () => <Badge variant="warning">Manual Entry</Badge>;

// Career Compass target-role table: Cluster, Industry, Domain, Target Role, Why It Fits,
// Salary (India), Salary (Abroad), Fit Score, Student-Friendly Explanation, actions.
// No Top Employers column — dropped so the text-heavy columns get the room.
const TARGET_ROLE_GRID: React.CSSProperties = {
  gridTemplateColumns: '110px 120px 140px 150px 1fr 110px 110px 110px 1fr 40px',
  minWidth: '1180px',
};

const sameIds = (a: { id: string }[], b: { id: string }[]) =>
  a.length === b.length && a.every((row, i) => row.id === b[i].id);

export const Step3SectionC: React.FC<Step3SectionCProps> = ({
  studentId: _studentId,
  data,
  onChangeNotesPre,
  onChangeStreamTable,
  onChangeGraduationTable,
  onChangeNotesE,
  onChangeEntranceExamsTable,
  onChangeCollegesTable,
  onChangeCollegesAndExamsTable,
  onChangeCompassClusterTable,
  onChangeCompassTable,
  isSenior = false,
}) => {
  const toast = useToast();
  const isReadOnly = useIsReadOnly();

  const [activeAddTable, setActiveAddTable] = useState<TableKey | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ table: TableKey; id: string } | null>(null);
  // Target Role's Add popup is a 3-level cascade — Cluster → Industry → Domain — each
  // scoping the next dropdown's options, before the final Target Role dropdown (scoped
  // to Domain, as before).
  const [targetRoleClusterId, setTargetRoleClusterId] = useState('');
  const [targetRoleIndustryId, setTargetRoleIndustryId] = useState('');
  const [targetRoleDomainId, setTargetRoleDomainId] = useState('');
  // Scope the Stream Fit / Graduation Fit Sub-Stream dropdown to whichever Main Stream
  // was picked first in the same popup (same two-level pattern as Domain → Target Role).
  const [streamFitMainStream, setStreamFitMainStream] = useState('');
  const [graduationMainStream, setGraduationMainStream] = useState('');

  const { data: clusters = [] } = useQuery({
    queryKey: ['career-clusters-all'],
    queryFn: () => careerService.getClusters(),
    staleTime: 5 * 60 * 1000,
  });
  const { data: industriesForCluster = [], isFetching: isLoadingIndustries } = useQuery({
    queryKey: ['career-industries', targetRoleClusterId],
    queryFn: () => careerService.getIndustries(targetRoleClusterId),
    enabled: Boolean(targetRoleClusterId),
    staleTime: 60_000,
  });
  const { data: domainsForIndustry = [], isFetching: isLoadingDomains } = useQuery({
    queryKey: ['career-domains', targetRoleIndustryId],
    queryFn: () => careerService.getDomains(targetRoleIndustryId),
    enabled: Boolean(targetRoleIndustryId),
    staleTime: 60_000,
  });
  const { data: targetRoleOptions = [], isFetching: isLoadingTargetRoles } = useQuery({
    queryKey: ['career-job-roles', targetRoleDomainId],
    queryFn: () => careerService.getJobRoles(targetRoleDomainId),
    enabled: Boolean(targetRoleDomainId),
    staleTime: 60_000,
  });
  const { data: streamWeights = [] } = useQuery({
    queryKey: ['assessment-stream-weights'],
    queryFn: () => assessmentService.getStreamWeights(),
    staleTime: 5 * 60 * 1000,
  });
  const { data: graduateStreamWeights = [] } = useQuery({
    queryKey: ['assessment-graduate-stream-weights'],
    queryFn: () => assessmentService.getGraduateStreamWeights(),
    staleTime: 5 * 60 * 1000,
  });

  const clusterSelectOptions: SelectOption[] = clusters.map(c => ({ value: c.name, label: c.name }));
  const targetRoleClusterOptions: SelectOption[] = clusters.map(c => ({
    value: c.id,
    label: c.name,
  }));
  const targetRoleIndustryOptions: SelectOption[] = industriesForCluster.map(i => ({
    value: i.id,
    label: i.name,
  }));
  const targetRoleDomainOptions: SelectOption[] = domainsForIndustry.map(d => ({
    value: d.id,
    label: d.name,
  }));
  const streamFitMainStreamOptions: SelectOption[] = Array.from(
    new Set(streamWeights.map(s => s.mainStream))
  ).map(m => ({ value: m, label: m }));
  const streamFitSubStreamOptions: SelectOption[] = streamWeights
    .filter(s => s.mainStream === streamFitMainStream)
    .map(s => ({ value: s.id, label: s.subStream }));
  const graduationMainStreamOptions: SelectOption[] = Array.from(
    new Set(graduateStreamWeights.map(g => g.mainStream))
  ).map(m => ({ value: m, label: m }));
  const graduationSubStreamOptions: SelectOption[] = graduateStreamWeights
    .filter(g => g.mainStream === graduationMainStream)
    .map(g => ({ value: g.id, label: g.subStream }));

  const closeAddModal = () => {
    setActiveAddTable(null);
    setTargetRoleClusterId('');
    setTargetRoleIndustryId('');
    setTargetRoleDomainId('');
    setStreamFitMainStream('');
    setGraduationMainStream('');
  };

  const handleAddRow = (values: Record<string, string>, isManualEntry: boolean) => {
    const table = activeAddTable;
    if (!table) return;

    // Assessment-scored tables carry a natural-key lookup (`data.fitScoreLookup`) built
    // from the full ranked assessment output — not just the top N shown by default —
    // so a role/stream/domain picked from the career library gets scored immediately,
    // the same score it would be re-attached with on the next chart load. A manual free-
    // text entry (or one the assessment never scored) simply gets no match, and the
    // table shows "—" for it, same as today.
    const lookup = data.fitScoreLookup;

    switch (table) {
      case 'cluster': {
        const fitScore =
          lookup?.industry[fitKey(values.cluster, values.industry, values.domain)] ?? undefined;
        const row: CareerCompassClusterItem = {
          id: `ccc-${Date.now()}`,
          cluster: values.cluster || '',
          industry: values.industry || '',
          domain: values.domain || '',
          streamRequirement: values.streamRequirement || '',
          gradingLevel: values.gradingLevel || '',
          meaning: values.meaning || '',
          fitScore: fitScore ?? undefined,
          isManualEntry,
        };
        onChangeCompassClusterTable([...(data.careerCompassClusterTable || []), row]);
        break;
      }
      case 'targetRole': {
        const fitScore = lookup?.domain[fitKey(values.domain)] ?? undefined;
        const row: CareerCompassItem = {
          id: `cc-${Date.now()}`,
          cluster: values.cluster || '',
          industry: values.industry || '',
          domain: values.domain || '',
          role: values.role || '',
          whyItFits: values.whyItFits || '',
          topEmployers: values.topEmployers || '',
          salaryIndia: values.salaryIndia || '',
          salaryAbroad: values.salaryAbroad || '',
          aiResilienceGrade:
            (values.aiResilienceGrade as CareerCompassItem['aiResilienceGrade']) || undefined,
          fitScore: fitScore ?? undefined,
          isManualEntry,
          roleId: isManualEntry ? undefined : values.roleId || undefined,
        };
        onChangeCompassTable([...data.careerCompassTable, row]);
        break;
      }
      case 'streamFit': {
        const fitScore = lookup?.stream[fitKey(values.mainStream, values.subStream)] ?? undefined;
        const row: StreamFitItem = {
          id: `sf-${Date.now()}`,
          mainStream: values.mainStream || '',
          subStream: values.subStream || '',
          coreSubjects: values.coreSubjects || '',
          electives: values.electives || '',
          explanation: values.explanation || '',
          fitScore: fitScore ?? undefined,
          isManualEntry,
        };
        onChangeStreamTable?.([...data.streamFitTable, row]);
        break;
      }
      case 'graduation': {
        const fitScore =
          lookup?.graduation[fitKey(values.cluster, values.mainStream, values.subStream)] ??
          undefined;
        const row: GraduationItem = {
          id: `gr-${Date.now()}`,
          cluster: values.cluster || '',
          mainStream: values.mainStream || '',
          subStream: values.subStream || '',
          specialization: values.specialization || '',
          reasoning: values.reasoning || '',
          keyExams: values.keyExams || '',
          fitScore: fitScore ?? undefined,
          isManualEntry,
        };
        onChangeGraduationTable([...data.graduationTable, row]);
        break;
      }
      case 'colleges': {
        const row: CollegesAfterItem = {
          id: `col-${Date.now()}`,
          collegeName: values.collegeName || '',
          location: values.location || '',
          type: values.type || '',
          course: values.course || '',
          entranceExam: values.entranceExam || '',
          ranking: values.ranking || '',
          placementSalary: values.placementSalary || '',
          website: values.website || '',
          isManualEntry,
        };
        onChangeCollegesTable([...(data.collegesTable || []), row]);
        break;
      }
      case 'entranceExam': {
        const row: EntranceExamItem = {
          id: `ee-${Date.now()}`,
          fullName: values.fullName || '',
          conductingBody: values.conductingBody || '',
          level: values.level || '',
          applicableFor: values.applicableFor || '',
          subjectRequirements: values.subjectRequirements || '',
          examMonth: values.examMonth || '',
          urlLink: values.urlLink || '',
          isManualEntry,
        };
        onChangeEntranceExamsTable([...(data.entranceExamsTable || []), row]);
        break;
      }
    }

    toast.success('Row Added', isManualEntry ? 'Manual entry added and flagged for review.' : 'Row added.');
    closeAddModal();
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const { table, id } = deleteTarget;

    switch (table) {
      case 'cluster':
        onChangeCompassClusterTable((data.careerCompassClusterTable || []).filter(r => r.id !== id));
        break;
      case 'targetRole':
        onChangeCompassTable(data.careerCompassTable.filter(r => r.id !== id));
        break;
      case 'streamFit':
        onChangeStreamTable?.(data.streamFitTable.filter(r => r.id !== id));
        break;
      case 'graduation':
        onChangeGraduationTable(data.graduationTable.filter(r => r.id !== id));
        break;
      case 'colleges':
        onChangeCollegesTable((data.collegesTable || []).filter(r => r.id !== id));
        break;
      case 'entranceExam':
        onChangeEntranceExamsTable((data.entranceExamsTable || []).filter(r => r.id !== id));
        break;
    }
    toast.success('Row Removed', 'The row was removed from this report.');
    setDeleteTarget(null);
  };

  const getFieldsForTable = (table: TableKey): AddRowFieldConfig[] => {
    switch (table) {
      case 'cluster':
        return [
          { key: 'cluster', label: 'Cluster', dbSource: { options: clusterSelectOptions } },
          { key: 'industry', label: 'Industry' },
          { key: 'domain', label: 'Domain' },
          { key: 'streamRequirement', label: 'Stream Requirement' },
          { key: 'gradingLevel', label: 'Grading Level' },
          { key: 'meaning', label: 'Meaning', multiline: true },
        ];
      case 'targetRole':
        return [
          {
            key: 'cluster',
            label: 'Cluster',
            dbSource: {
              options: targetRoleClusterOptions,
              onSelect: (value, setValue) => {
                setTargetRoleClusterId(value);
                setTargetRoleIndustryId('');
                setTargetRoleDomainId('');
                const cluster = clusters.find(c => c.id === value);
                setValue('cluster', cluster?.name || '');
                setValue('industry', '');
                setValue('domain', '');
                setValue('role', '');
                setValue('whyItFits', '');
                setValue('topEmployers', '');
                setValue('salaryIndia', '');
                setValue('salaryAbroad', '');
                setValue('aiResilienceGrade', '');
              },
            },
          },
          {
            key: 'industry',
            label: 'Industry',
            dbSource: {
              options: targetRoleIndustryOptions,
              isLoading: isLoadingIndustries,
              onSelect: (value, setValue) => {
                setTargetRoleIndustryId(value);
                setTargetRoleDomainId('');
                const industry = industriesForCluster.find(i => i.id === value);
                setValue('industry', industry?.name || '');
                setValue('domain', '');
                setValue('role', '');
                setValue('whyItFits', '');
                setValue('topEmployers', '');
                setValue('salaryIndia', '');
                setValue('salaryAbroad', '');
                setValue('aiResilienceGrade', '');
              },
            },
          },
          {
            key: 'domain',
            label: 'Domain',
            dbSource: {
              options: targetRoleDomainOptions,
              isLoading: isLoadingDomains,
              onSelect: (value, setValue) => {
                setTargetRoleDomainId(value);
                const dom = domainsForIndustry.find(d => d.id === value);
                setValue('domain', dom?.name || '');
                setValue('role', '');
                setValue('whyItFits', '');
                setValue('topEmployers', '');
                setValue('salaryIndia', '');
                setValue('salaryAbroad', '');
                setValue('aiResilienceGrade', '');
              },
            },
          },
          {
            key: 'role',
            label: 'Target Role',
            dbSource: {
              options: targetRoleOptions.map(r => ({ value: r.id, label: r.jobRole })),
              isLoading: isLoadingTargetRoles,
              onSelect: (value, setValue) => {
                const role = targetRoleOptions.find(r => r.id === value);
                if (!role) return;
                setValue('roleId', role.id);
                setValue('role', role.jobRole);
                setValue('whyItFits', role.oneLineDescription || '');
                setValue('topEmployers', (role.topCompaniesRecruiting || []).join(', '));
                setValue('salaryIndia', role.approxSalaryRangeIndia || '');
                setValue('salaryAbroad', role.globalSalaryRange || '');
                setValue(
                  'aiResilienceGrade',
                  AI_RESILIENCE_OPTIONS.find(o => o.label === role.aiResilienceGrading)?.value || ''
                );
              },
            },
          },
          { key: 'whyItFits', label: 'Why It Fits', multiline: true, derivedOnly: true },
          { key: 'topEmployers', label: 'Top Employers', derivedOnly: true },
          {
            key: 'aiResilienceGrade',
            label: 'AI Resilience',
            options: AI_RESILIENCE_OPTIONS,
            derivedOnly: true,
            requiredForManual: true,
          },
          { key: 'salaryIndia', label: 'Salary (India)', derivedOnly: true },
          { key: 'salaryAbroad', label: 'Salary (Abroad)', derivedOnly: true },
        ];
      case 'streamFit':
        return [
          {
            key: 'mainStream',
            label: 'Main Stream',
            dbSource: {
              options: streamFitMainStreamOptions,
              onSelect: (value, setValue) => {
                setStreamFitMainStream(value);
                setValue('subStream', '');
                setValue('coreSubjects', '');
                setValue('electives', '');
                setValue('explanation', '');
              },
            },
          },
          {
            key: 'subStream',
            label: 'Sub-Streams',
            dbSource: {
              options: streamFitSubStreamOptions,
              onSelect: (value, setValue) => {
                const row = streamWeights.find(s => s.id === value);
                if (!row) return;
                setValue('subStream', row.subStream);
                setValue('coreSubjects', row.coreSubjects || '');
                setValue('electives', row.electiveSubjects || '');
                setValue('explanation', row.explanation || '');
              },
            },
          },
          { key: 'coreSubjects', label: 'Core Subjects Usually Offered', multiline: true, derivedOnly: true },
          { key: 'electives', label: 'Optional / Elective Subjects', multiline: true, derivedOnly: true },
          {
            key: 'explanation',
            label: 'Student Friendly Explanation',
            multiline: true,
            derivedOnly: true,
          },
        ];
      case 'graduation':
        return [
          {
            key: 'mainStream',
            label: 'Main Stream',
            dbSource: {
              options: graduationMainStreamOptions,
              onSelect: (value, setValue) => {
                setGraduationMainStream(value);
                setValue('subStream', '');
                setValue('cluster', '');
                setValue('specialization', '');
                setValue('reasoning', '');
                setValue('keyExams', '');
              },
            },
          },
          {
            key: 'subStream',
            label: 'Sub-Stream',
            dbSource: {
              options: graduationSubStreamOptions,
              onSelect: (value, setValue) => {
                const row = graduateStreamWeights.find(g => g.id === value);
                if (!row) return;
                setValue('subStream', row.subStream);
                setValue('cluster', row.clusterHead || '');
                setValue('specialization', row.specialisations || '');
                setValue('reasoning', row.explanation || '');
                setValue('keyExams', row.keyExams || '');
              },
            },
          },
          { key: 'cluster', label: 'Cluster', derivedOnly: true },
          { key: 'specialization', label: 'Specialization', derivedOnly: true },
          { key: 'reasoning', label: 'Reasoning', multiline: true, derivedOnly: true },
          { key: 'keyExams', label: 'Key Exams', derivedOnly: true },
        ];
      case 'colleges':
        // Colleges are always added as free-text manual entries now — the career-library
        // typeahead was surfacing a stale/partial subset of the canonical institution list,
        // so every add is treated as manual and flagged for Super Admin review instead.
        return [
          { key: 'collegeName', label: 'College Name' },
          { key: 'location', label: 'Location' },
          { key: 'type', label: 'Type' },
          { key: 'course', label: 'Course' },
          { key: 'entranceExam', label: 'Entrance Exam' },
          { key: 'ranking', label: 'Ranking' },
          { key: 'placementSalary', label: 'Placement Salary' },
          { key: 'website', label: 'Website' },
        ];
      case 'entranceExam':
        // Same as Colleges above — always free-text manual entry, flagged for review.
        return [
          { key: 'fullName', label: 'Exam Name' },
          { key: 'conductingBody', label: 'Conducting Body' },
          { key: 'level', label: 'Level' },
          { key: 'applicableFor', label: 'Applicable For' },
          { key: 'subjectRequirements', label: 'Subject Requirements', multiline: true },
          { key: 'examMonth', label: 'Exam Month' },
          { key: 'urlLink', label: 'Website' },
        ];
    }
  };

  const modalTitles: Record<TableKey, string> = {
    cluster: 'Add Indicative Cluster',
    targetRole: 'Add Target Role',
    streamFit: 'Add Stream Fit Row',
    graduation: 'Add Graduation Fit Row',
    colleges: 'Add College',
    entranceExam: 'Add Entrance Exam',
  };

  // A section title with an "+ Add" button on the right — used by every editable
  // table below except Career Compass (Indicative Clusters), which stays add-only via
  // the assessment (counsellors may still delete a row from it).
  const TableHeader: React.FC<{ title: string; table?: TableKey; count: number }> = ({
    title,
    table,
    count,
  }) => (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '12px',
      }}
    >
      <SectionBlockTitle style={{ marginBottom: 0 }}>{title}</SectionBlockTitle>
      {table && count < maxRows[table] && (
        <ScreenOnly>
          <Button
            leftIcon={<RiAddLine size={18} />}
            onClick={() => setActiveAddTable(table)}
            disabled={isReadOnly}
          >
            Add
          </Button>
        </ScreenOnly>
      )}
    </div>
  );

  const targetRoleRows = data.careerCompassTable;
  // Class 11 / 12: stream scoring is only for the student's existing stream (1 row).
  const maxRows: Record<TableKey, number> = isSenior ? { ...MAX_ROWS, streamFit: 1 } : MAX_ROWS;
  const streamFitRows = data.streamFitTable.slice(0, maxRows.streamFit);
  const graduationRows = isSenior ? data.graduationTable.slice(0, maxRows.graduation) : data.graduationTable;
  const streamGrid = isSenior
    ? '110px 1.3fr 1.4fr 1.5fr 100px 3fr 40px'
    : '110px 1.3fr 1.4fr 1.5fr 100px 3fr 3fr 40px';
  const graduationGrid = isSenior
    ? '120px 180px 180px 150px 1fr 1fr 100px 1fr 40px'
    : '120px 180px 180px 150px 1fr 100px 1fr 40px';
  const graduationMinWidth = isSenior ? '1320px' : '1140px';
  const collegesRows = data.collegesTable || [];
  const entranceExamRows = data.entranceExamsTable || [];

  // Colleges After Class 11&12 / Entrance Exams auto-suggestion sync: every time the
  // set of career-library-backed Target Roles changes, re-derive each role's linked
  // colleges/exams and merge them in — capped at the table's usual max, and always
  // behind any row the counsellor added or edited by hand (tracked by the absence of
  // `sourceRoleId`), which is never touched here. Manual (non-career-library) target
  // roles have no `roleId` and so contribute nothing to the suggestion set.
  const activeTargetRoleIds = Array.from(
    new Set(targetRoleRows.filter(r => !r.isManualEntry && r.roleId).map(r => r.roleId as string))
  ).sort();

  // Roles whose suggestions have already been merged in. A role is only auto-filled
  // ONCE (when it first becomes active); after that the counsellor's deletions stay
  // deleted — a refetch or an unrelated role change never resurrects them. Seeded from
  // existing auto rows on first run so a reloaded chart doesn't re-suggest.
  const syncedRoleIdsRef = useRef<Set<string> | null>(null);

  const { data: linkedCareerDetails } = useQuery({
    queryKey: ['career-linked-details', activeTargetRoleIds.join(',')],
    queryFn: () => Promise.all(activeTargetRoleIds.map(id => careerService.getById(id))),
    enabled: activeTargetRoleIds.length > 0,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (syncedRoleIdsRef.current === null) {
      syncedRoleIdsRef.current = new Set(
        [...collegesRows, ...entranceExamRows].map(r => r.sourceRoleId).filter((x): x is string => !!x)
      );
    }
    const synced = syncedRoleIdsRef.current;
    // Forget roles that were removed, so re-adding one suggests afresh.
    synced.forEach(id => {
      if (!activeTargetRoleIds.includes(id)) synced.delete(id);
    });

    if (activeTargetRoleIds.length === 0) {
      const keptColleges = collegesRows.filter(r => !r.sourceRoleId);
      const keptExams = entranceExamRows.filter(r => !r.sourceRoleId);
      const collegesChanged = !sameIds(keptColleges, collegesRows);
      const examsChanged = !sameIds(keptExams, entranceExamRows);
      if (collegesChanged || examsChanged) {
        onChangeCollegesAndExamsTable(
          collegesChanged ? keptColleges : collegesRows,
          examsChanged ? keptExams : entranceExamRows
        );
      }
      return;
    }
    if (!linkedCareerDetails) return;

    const suggestedColleges: CollegesAfterItem[] = [];
    const seenColleges = new Set<string>();
    const suggestedExams: EntranceExamItem[] = [];
    const seenExams = new Set<string>();

    const newRoleIds = activeTargetRoleIds.filter(id => !synced.has(id));

    activeTargetRoleIds.forEach((roleId, idx) => {
      if (!newRoleIds.includes(roleId)) return;
      const detail = linkedCareerDetails[idx];
      if (!detail) return;
      detail.institutions.forEach(inst => {
        const key = inst.name.toLowerCase();
        if (seenColleges.has(key)) return;
        seenColleges.add(key);
        suggestedColleges.push({
          id: `col-auto-${inst.id}`,
          collegeName: inst.name,
          location: inst.cityState,
          type: inst.badge,
          course: inst.programsOffered,
          entranceExam: inst.entranceExam,
          ranking: inst.ranking,
          placementSalary: inst.placementSalary,
          website: inst.website,
          sourceRoleId: roleId,
        });
      });
      detail.entranceExams.forEach(exam => {
        const key = exam.name.toLowerCase();
        if (seenExams.has(key)) return;
        seenExams.add(key);
        suggestedExams.push({
          id: `ee-auto-${exam.id}`,
          fullName: exam.fullTitle || exam.name,
          conductingBody: exam.conductedBy,
          level: exam.level,
          applicableFor: exam.applicableFor,
          subjectRequirements: exam.requirement12th,
          examMonth: exam.datesText || '',
          urlLink: exam.website,
          sourceRoleId: roleId,
        });
      });
    });

    // Keep manual rows plus existing auto rows of roles that are still active
    // (rows of removed roles drop out); only brand-new roles contribute suggestions.
    const isKept = (r: { sourceRoleId?: string }) => !r.sourceRoleId || activeTargetRoleIds.includes(r.sourceRoleId);
    const priorityColleges = collegesRows.filter(isKept);
    const priorityCollegeNames = new Set(priorityColleges.map(r => r.collegeName.toLowerCase()));
    const nextColleges = [
      ...priorityColleges,
      ...suggestedColleges.filter(r => !priorityCollegeNames.has(r.collegeName.toLowerCase())),
    ].slice(0, MAX_ROWS.colleges);

    const priorityExams = entranceExamRows.filter(isKept);
    const priorityExamNames = new Set(priorityExams.map(r => r.fullName.toLowerCase()));
    const nextExams = [
      ...priorityExams,
      ...suggestedExams.filter(r => !priorityExamNames.has(r.fullName.toLowerCase())),
    ].slice(0, MAX_ROWS.entranceExam);

    newRoleIds.forEach(id => synced.add(id));

    const collegesChanged = !sameIds(nextColleges, collegesRows);
    const examsChanged = !sameIds(nextExams, entranceExamRows);
    if (collegesChanged || examsChanged) {
      onChangeCollegesAndExamsTable(
        collegesChanged ? nextColleges : collegesRows,
        examsChanged ? nextExams : entranceExamRows
      );
    }
    // Only re-run when the active target-role set (or its fetched details) changes —
    // not on every unrelated Colleges/Entrance Exams edit, which would fight the
    // counsellor's own manual add/delete/edit on those tables.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTargetRoleIds.join(','), linkedCareerDetails]);

  const thrivingNotes = (
    <SynthesisNotesPanel
      title="Counsellor Notes ~ Where we see You Thriving"
      rows={isSenior ? seniorSynthesisRowsPreDef : synthesisRowsPreDef}
      notes={data.synthesisNotesPre}
      onChangeNote={onChangeNotesPre}
    />
  );

  return (
    <>
      <StepHeaderCard>
        <StepHeaderTitle>Setting the Compass – Career Direction</StepHeaderTitle>
      </StepHeaderCard>

      {/* Sub-Block 1: Pre-Counselling View */}
      <SectionBlock id="sec-c-pre-counselling">
        <SectionBlockTitle>Pre-Counselling View — Career Clarity & Awareness</SectionBlockTitle>
        <ComparisonTable groups={data.comparisonGroups} />
      </SectionBlock>

      {/* Class 11 / 12 keeps these notes here; for Class 9 / 10 they sit above Graduation Fit. */}
      {isSenior && thrivingNotes}

      {/* Career Compass (Indicative Clusters) table is hidden from this step —
          Target Roles & Compensation now carries Cluster/Industry directly. The
          underlying `careerCompassClusterTable` add/delete plumbing is left in place
          in case this table needs to reappear later. */}

      {/* Career Compass Job Roles Table */}
      <div id="sec-c-target-roles" style={{ marginTop: '20px' }}>
        <TableHeader
          title="Career Compass (Target Roles & Compensation)"
          table="targetRole"
          count={targetRoleRows.length}
        />
        <div style={{ fontSize: '0.85rem', color: '#6B7280', marginBottom: '12px' }}>
          All 18 trait scores were matched against the full career domain library.
        </div>
        <CompTableContainer style={{ overflowX: 'auto' }}>
          <CompTableHeaderRow
            style={TARGET_ROLE_GRID}
          >
            <CompTableHeaderCell>Cluster</CompTableHeaderCell>
            <CompTableHeaderCell>Industry</CompTableHeaderCell>
            <CompTableHeaderCell>Domain</CompTableHeaderCell>
            <CompTableHeaderCell>Target Role</CompTableHeaderCell>
            <CompTableHeaderCell>Why It Fits</CompTableHeaderCell>
            <CompTableHeaderCell>Salary (India)</CompTableHeaderCell>
            <CompTableHeaderCell>Salary (Abroad)</CompTableHeaderCell>
            <CompTableHeaderCell>Fit Score</CompTableHeaderCell>
            <CompTableHeaderCell>Student-Friendly Explanation</CompTableHeaderCell>
            <CompTableHeaderCell />
          </CompTableHeaderRow>

          {targetRoleRows.map(row => (
            <CompDataRow
              key={row.id}
              style={TARGET_ROLE_GRID}
            >
              <CompParamCell style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
                <span>{row.cluster}</span>
                {row.isManualEntry && <ManualBadge />}
              </CompParamCell>
              <CompResponseCell style={{ borderLeft: 'none' }}>{row.industry}</CompResponseCell>
              <CompResponseCell style={{ borderLeft: 'none' }}>{row.domain}</CompResponseCell>
              <CompResponseCell style={{ borderLeft: 'none' }}>{row.role}</CompResponseCell>
              <CompResponseCell style={{ borderLeft: 'none' }}>{row.whyItFits}</CompResponseCell>
              <CompResponseCell style={{ borderLeft: 'none' }}>{row.salaryIndia}</CompResponseCell>
              <CompResponseCell style={{ borderLeft: 'none' }}>{row.salaryAbroad}</CompResponseCell>
              <CompResponseCell style={{ borderLeft: 'none' }}>
                {row.fitScore !== undefined ? (
                  <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                    {getCareerFitGrading(row.fitScore)?.level}
                    <TraitScoreBadge>{row.fitScore}%</TraitScoreBadge>
                  </span>
                ) : (
                  '—'
                )}
              </CompResponseCell>
              <CompResponseCell style={{ borderLeft: 'none' }}>
                {getRoleExplanation(row)}
              </CompResponseCell>
              <RowActionsCell>
                <Tooltip content="Delete Row">
                  <RowDeleteButton
                    type="button"
                    onClick={() => setDeleteTarget({ table: 'targetRole', id: row.id })}
                  >
                    <RiDeleteBinLine size={14} />
                  </RowDeleteButton>
                </Tooltip>
              </RowActionsCell>
            </CompDataRow>
          ))}
        </CompTableContainer>
      </div>

      {/* Sub-Block 2: Assessment Result View */}
      <SectionBlock id="sec-c-stream-fit">
        <TableHeader
          title={isSenior ? 'Current Stream Alignment (10+2)' : 'Assessment Result View — Stream Fit & Pathways'}
          table="streamFit"
          count={streamFitRows.length}
        />

        {/* 1. Stream Fit Table */}
        <StreamFitTableContainer>
          <StreamFitTableHeaderRow style={{ gridTemplateColumns: streamGrid }}>
            <StreamFitTableHeaderCell>Main Stream</StreamFitTableHeaderCell>
            <StreamFitTableHeaderCell>{isSenior ? 'Sub-Stream' : 'Sub-Streams'}</StreamFitTableHeaderCell>
            <StreamFitTableHeaderCell>{isSenior ? 'Core Subjects Offered' : 'Core Subjects Usually Offered'}</StreamFitTableHeaderCell>
            <StreamFitTableHeaderCell>Optional / Elective Subjects</StreamFitTableHeaderCell>
            <StreamFitTableHeaderCell>{isSenior ? 'Grading' : 'Fit Score'}</StreamFitTableHeaderCell>
            <StreamFitTableHeaderCell>Level Meaning</StreamFitTableHeaderCell>
            {!isSenior && (
              <StreamFitTableHeaderCell>Student Friendly Explanation</StreamFitTableHeaderCell>
            )}
            <StreamFitTableHeaderCell />
          </StreamFitTableHeaderRow>

          {streamFitRows.map(row => (
            <StreamFitDataRow
              key={row.id}
              style={{ gridTemplateColumns: streamGrid }}
            >
              <StreamFitCell $bold>
                {row.mainStream}
                {row.isManualEntry && (
                  <div style={{ marginTop: 6 }}>
                    <ManualBadge />
                  </div>
                )}
              </StreamFitCell>
              <StreamFitCell $bold>{row.subStream}</StreamFitCell>
              <StreamFitCell>{row.coreSubjects}</StreamFitCell>
              <StreamFitCell>{row.electives}</StreamFitCell>
              <StreamFitCell>
                {row.fitScore !== undefined ? (
                  <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                    {getStreamFitGrading(row.fitScore)?.level}
                    <TraitScoreBadge>{row.fitScore}%</TraitScoreBadge>
                  </span>
                ) : (
                  '—'
                )}
              </StreamFitCell>
              <StreamFitCell $secondary>
                {getStreamFitGrading(row.fitScore)?.explanation || '—'}
              </StreamFitCell>
              {!isSenior && <StreamFitCell $secondary>{row.explanation || '—'}</StreamFitCell>}
              <RowActionsCell>
                <Tooltip content="Delete Row">
                  <RowDeleteButton
                    type="button"
                    onClick={() => setDeleteTarget({ table: 'streamFit', id: row.id })}
                  >
                    <RiDeleteBinLine size={14} />
                  </RowDeleteButton>
                </Tooltip>
              </RowActionsCell>
            </StreamFitDataRow>
          ))}
        </StreamFitTableContainer>

        {isSenior && (
          <div style={{ marginTop: '20px' }}>
            <SynthesisNotesPanel
              title="Counsellor Notes ~ What to Keep in Mind — Current Stream Alignment"
              rows={seniorStreamAlignmentRowsDef}
              extraCodes={['E7', 'E8']}
              notes={data.synthesisNotesE}
              onChangeNote={onChangeNotesE}
            />
          </div>
        )}

        {!isSenior && <div style={{ marginTop: '20px' }}>{thrivingNotes}</div>}

        {/* 2. Graduation Table */}
        <div id="sec-c-graduation-fit" style={{ marginTop: '20px' }}>
          <TableHeader title="Graduation Fit" table="graduation" count={graduationRows.length} />
          <CompTableContainer style={{ overflowX: 'auto' }}>
            <CompTableHeaderRow
              style={{
                gridTemplateColumns: graduationGrid,
                minWidth: graduationMinWidth,
              }}
            >
              <CompTableHeaderCell>Cluster</CompTableHeaderCell>
              <CompTableHeaderCell>Main Stream</CompTableHeaderCell>
              <CompTableHeaderCell>Sub-Stream</CompTableHeaderCell>
              <CompTableHeaderCell>Specialization</CompTableHeaderCell>
              <CompTableHeaderCell>Reasoning</CompTableHeaderCell>
              {isSenior && <CompTableHeaderCell>Key Exams</CompTableHeaderCell>}
              <CompTableHeaderCell>Fit Score</CompTableHeaderCell>
              <CompTableHeaderCell>Student-Friendly Explanation</CompTableHeaderCell>
              <CompTableHeaderCell />
            </CompTableHeaderRow>

            {graduationRows.map(row => (
              <CompDataRow
                key={row.id}
                style={{
                  gridTemplateColumns: graduationGrid,
                  minWidth: graduationMinWidth,
                }}
              >
                <CompParamCell style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
                  <span>{row.cluster}</span>
                  {row.isManualEntry && <ManualBadge />}
                </CompParamCell>
                <CompResponseCell style={{ borderLeft: 'none' }}>{row.mainStream}</CompResponseCell>
                <CompResponseCell style={{ borderLeft: 'none' }}>{row.subStream}</CompResponseCell>
                <CompResponseCell style={{ borderLeft: 'none' }}>{row.specialization}</CompResponseCell>
                <CompResponseCell style={{ borderLeft: 'none' }}>{row.reasoning}</CompResponseCell>
                {isSenior && (
                  <CompResponseCell style={{ borderLeft: 'none' }}>{row.keyExams || '—'}</CompResponseCell>
                )}
                <CompResponseCell style={{ borderLeft: 'none' }}>
                  {row.fitScore !== undefined ? (
                    <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                      {getCareerFitGrading(row.fitScore)?.level}
                      <TraitScoreBadge>{row.fitScore}%</TraitScoreBadge>
                    </span>
                  ) : (
                    '—'
                  )}
                </CompResponseCell>
                <CompResponseCell style={{ borderLeft: 'none' }}>
                  {getCareerFitGrading(row.fitScore)?.explanation || '—'}
                </CompResponseCell>
                <RowActionsCell>
                  <Tooltip content="Delete Row">
                    <RowDeleteButton
                      type="button"
                      onClick={() => setDeleteTarget({ table: 'graduation', id: row.id })}
                    >
                      <RiDeleteBinLine size={14} />
                    </RowDeleteButton>
                  </Tooltip>
                </RowActionsCell>
              </CompDataRow>
            ))}
          </CompTableContainer>
        </div>

        {/* Colleges After Class 11 & 12 Table */}
        <div id="sec-c-colleges" style={{ marginTop: '20px' }}>
          <TableHeader title="Colleges After Class 11&12" table="colleges" count={collegesRows.length} />
          <CompTableContainer style={{ overflowX: 'auto' }}>
            <CompTableHeaderRow
              style={{
                gridTemplateColumns:
                  '200px 140px 120px minmax(200px, 1fr) 130px minmax(220px, 1fr) 40px',
                minWidth: '1090px',
              }}
            >
              <CompTableHeaderCell>College Name</CompTableHeaderCell>
              <CompTableHeaderCell>Location</CompTableHeaderCell>
              <CompTableHeaderCell>Type</CompTableHeaderCell>
              <CompTableHeaderCell>Course</CompTableHeaderCell>
              <CompTableHeaderCell>Ranking</CompTableHeaderCell>
              <CompTableHeaderCell>Website</CompTableHeaderCell>
              <CompTableHeaderCell />
            </CompTableHeaderRow>

            {collegesRows.map(row => (
              <CompDataRow
                key={row.id}
                style={{
                  gridTemplateColumns:
                    '200px 140px 120px minmax(200px, 1fr) 130px minmax(220px, 1fr) 40px',
                  minWidth: '1090px',
                }}
              >
                <CompParamCell style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
                  <span>{row.collegeName}</span>
                  {row.isManualEntry && <ManualBadge />}
                </CompParamCell>
                <CompResponseCell style={{ borderLeft: 'none' }}>{row.location}</CompResponseCell>
                <CompResponseCell style={{ borderLeft: 'none' }}>{row.type}</CompResponseCell>
                <CompResponseCell style={{ borderLeft: 'none' }}>{row.course}</CompResponseCell>
                <CompResponseCell style={{ borderLeft: 'none' }}>{row.ranking}</CompResponseCell>
                <CompResponseCell style={{ borderLeft: 'none', overflowWrap: 'anywhere' }}>{row.website}</CompResponseCell>
                <RowActionsCell>
                  <Tooltip content="Delete Row">
                    <RowDeleteButton
                      type="button"
                      onClick={() => setDeleteTarget({ table: 'colleges', id: row.id })}
                    >
                      <RiDeleteBinLine size={14} />
                    </RowDeleteButton>
                  </Tooltip>
                </RowActionsCell>
              </CompDataRow>
            ))}
          </CompTableContainer>
        </div>

        {/* Entrance Exams Section */}
        <div id="sec-c-entrance-exams" style={{ marginTop: '20px' }}>
          <TableHeader title="Entrance Exams" table="entranceExam" count={entranceExamRows.length} />
          <CompTableContainer style={{ overflowX: 'auto' }}>
            <CompTableHeaderRow
              style={{
                gridTemplateColumns: '1fr 160px 120px 140px 140px 120px 160px 40px',
                minWidth: '1040px',
              }}
            >
              <CompTableHeaderCell>Exam Name</CompTableHeaderCell>
              <CompTableHeaderCell>Conducting Body</CompTableHeaderCell>
              <CompTableHeaderCell>Level</CompTableHeaderCell>
              <CompTableHeaderCell>Applicable For</CompTableHeaderCell>
              <CompTableHeaderCell>Subject Requirements</CompTableHeaderCell>
              <CompTableHeaderCell>Exam Month</CompTableHeaderCell>
              <CompTableHeaderCell>Website</CompTableHeaderCell>
              <CompTableHeaderCell />
            </CompTableHeaderRow>

            {entranceExamRows.map(exam => (
              <CompDataRow
                key={exam.id}
                style={{
                  gridTemplateColumns: '1fr 160px 120px 140px 140px 120px 160px 40px',
                  minWidth: '1040px',
                }}
              >
                <CompParamCell style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
                  <span>{exam.fullName}</span>
                  {exam.isManualEntry && <ManualBadge />}
                </CompParamCell>
                <CompResponseCell style={{ borderLeft: 'none' }}>{exam.conductingBody}</CompResponseCell>
                <CompResponseCell style={{ borderLeft: 'none' }}>{exam.level}</CompResponseCell>
                <CompResponseCell style={{ borderLeft: 'none' }}>{exam.applicableFor}</CompResponseCell>
                <CompResponseCell style={{ borderLeft: 'none' }}>{exam.subjectRequirements}</CompResponseCell>
                <CompResponseCell style={{ borderLeft: 'none' }}>{exam.examMonth}</CompResponseCell>
                <CompResponseCell style={{ borderLeft: 'none' }}>{exam.urlLink}</CompResponseCell>
                <RowActionsCell>
                  <Tooltip content="Delete Row">
                    <RowDeleteButton
                      type="button"
                      onClick={() => setDeleteTarget({ table: 'entranceExam', id: exam.id })}
                    >
                      <RiDeleteBinLine size={14} />
                    </RowDeleteButton>
                  </Tooltip>
                </RowActionsCell>
              </CompDataRow>
            ))}
          </CompTableContainer>
        </div>

        {/* Synthesis Notes. Class 11 / 12 shows these as two panels placed next to their
            tables (stream alignment above, graduation here). */}
        {isSenior ? (
          <SynthesisNotesPanel
            title="Counsellor Notes ~ What to Keep in Mind — Graduation"
            rows={seniorGraduationRowsDef}
            extraCodes={['E9', 'E10']}
            notes={data.synthesisNotesE}
            onChangeNote={onChangeNotesE}
          />
        ) : (
          <SynthesisNotesPanel
            title="Counsellor Notes ~ What to Keep in Mind"
            rows={synthesisRowsEDef}
            notes={data.synthesisNotesE}
            onChangeNote={onChangeNotesE}
          />
        )}
      </SectionBlock>

      <AddRowModal
        isOpen={activeAddTable !== null}
        onClose={closeAddModal}
        title={activeAddTable ? modalTitles[activeAddTable] : ''}
        fields={activeAddTable ? getFieldsForTable(activeAddTable) : []}
        onSubmit={handleAddRow}
      />

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Row"
        description="This will remove the row from this report. This cannot be undone."
        confirmLabel="Delete"
        isDangerous
      />
    </>
  );
};
