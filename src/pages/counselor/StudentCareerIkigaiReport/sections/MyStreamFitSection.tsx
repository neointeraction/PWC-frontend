import React from 'react';
import { CounsellorInsightsCard } from './CounsellorInsightsCard';
import { pickNotes, SENIOR_STREAM_NOTE_CODES } from './seniorNoteCodes';
import { RiGitBranchLine } from 'react-icons/ri';
import { StudentCareerIkigaiReportData } from '@/types/studentIkigaiReport.types';
import { getStreamFitGrading } from '@/utils/careerFitGrading';
import {
  ReportSectionBlock,
  SectionHeaderGroup,
  SectionTitle,
  SectionSubtitle,
  TraitMapTableContainer,
  TraitMapHeaderRow,
  TraitMapDataRow,
  TraitCell,
} from '../StudentCareerIkigaiReportPage.styles';
import { ReasoningCards } from './ReasoningCards';

const INSIGHT_GROUPS = [{ prefix: 'E', title: 'What this Tells Us' }] as const;

interface MyStreamFitSectionProps {
  data: StudentCareerIkigaiReportData['streamFit'];
  // Class 11 / 12: only the student's current stream is shown (no alternative streams).
  isSenior?: boolean;
  notes?: Record<string, string>;
}

export const MyStreamFitSection: React.FC<MyStreamFitSectionProps> = ({ data, isSenior, notes = {} }) => {
  const rows = isSenior ? data.table.slice(0, 1) : data.table;
  return (
    <ReportSectionBlock id="stream-fit">
      <SectionHeaderGroup>
        <SectionTitle>
          <RiGitBranchLine size={24} />
          {isSenior ? 'Current Stream Fit — Class 11 & 12' : 'My Stream Fit — Class 11 & 12 Recommendation'}
        </SectionTitle>
        <SectionSubtitle>
          Optimal academic stream alignment and subject combinations tailored to student aptitude benchmarks and career target domains.
        </SectionSubtitle>
      </SectionHeaderGroup>

      {/* Stream Fit Table — same columns as the counsellor chart's Stream Fit table */}
      <TraitMapTableContainer>
        <TraitMapHeaderRow
          style={{
            gridTemplateColumns: '150px 180px 220px 1fr 130px 1fr',
            minWidth: '1100px',
          }}
        >
          <TraitCell>Main Stream</TraitCell>
          <TraitCell>Sub-Stream</TraitCell>
          <TraitCell>Core Subjects</TraitCell>
          <TraitCell>Electives</TraitCell>
          <TraitCell>Confidence Level</TraitCell>
          <TraitCell>Explanation</TraitCell>
        </TraitMapHeaderRow>

        {rows.map(row => (
          <TraitMapDataRow
            key={row.id}
            style={{
              gridTemplateColumns: '150px 180px 220px 1fr 130px 1fr',
              minWidth: '1100px',
            }}
          >
            <TraitCell style={{ fontWeight: 800, color: '#4F46E5' }}>{row.mainStream}</TraitCell>
            <TraitCell style={{ fontWeight: 700 }}>{row.subStream}</TraitCell>
            <TraitCell style={{ fontWeight: 500 }}>{row.coreSubjects}</TraitCell>
            <TraitCell style={{ fontWeight: 600 }}>{row.electives}</TraitCell>
            <TraitCell style={{ fontWeight: 700 }}>
              {getStreamFitGrading(row.fitScore ?? undefined)?.level ?? '—'}
            </TraitCell>
            <TraitCell style={{ fontWeight: 500 }}>
              {getStreamFitGrading(row.fitScore ?? undefined)?.explanation ?? '—'}
            </TraitCell>
          </TraitMapDataRow>
        ))}
      </TraitMapTableContainer>

      {isSenior && (
        <CounsellorInsightsCard notes={pickNotes(notes, SENIOR_STREAM_NOTE_CODES)} groups={INSIGHT_GROUPS} />
      )}

      {!isSenior && (
      <ReasoningCards
        items={data.table.map(row => ({
          id: row.id,
          eyebrow: row.mainStream,
          title: row.subStream,
          reasoning: row.reasoning,
          careerOutlook: row.careerFeasibility,
        }))}
      />
      )}
    </ReportSectionBlock>
  );
};
