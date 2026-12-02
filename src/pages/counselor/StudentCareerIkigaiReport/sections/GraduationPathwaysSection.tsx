import React from 'react';
import { RiGraduationCapLine } from 'react-icons/ri';
import { StudentCareerIkigaiReportData } from '@/types/studentIkigaiReport.types';
import { getCareerFitGrading } from '@/utils/careerFitGrading';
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

interface GraduationPathwaysSectionProps {
  data: StudentCareerIkigaiReportData['graduation'];
  // Class 11 / 12: 3 options with Reasoning inline, no confidence-level columns.
  isSenior?: boolean;
}

export const GraduationPathwaysSection: React.FC<GraduationPathwaysSectionProps> = ({ data, isSenior }) => {
  if (isSenior) {
    const cols = '150px 180px 180px 180px 1fr 200px';
    return (
      <ReportSectionBlock id="graduation-pathways">
        <SectionHeaderGroup>
          <SectionTitle>
            <RiGraduationCapLine size={24} />
            Graduation Pathways
          </SectionTitle>
          <SectionSubtitle>
            Based on the stream of Class 11 & 12, for the graduation programme, the below is recommended.
          </SectionSubtitle>
        </SectionHeaderGroup>
        <TraitMapTableContainer>
          <TraitMapHeaderRow style={{ gridTemplateColumns: cols, minWidth: '1100px' }}>
            <TraitCell>Cluster</TraitCell>
            <TraitCell>Main Stream</TraitCell>
            <TraitCell>Sub-Stream</TraitCell>
            <TraitCell>Specialization</TraitCell>
            <TraitCell>Reasoning</TraitCell>
            <TraitCell>Key Exams</TraitCell>
          </TraitMapHeaderRow>
          {data.pathways.slice(0, 3).map(row => (
            <TraitMapDataRow key={row.id} style={{ gridTemplateColumns: cols, minWidth: '1100px' }}>
              <TraitCell style={{ fontWeight: 700, color: '#4F46E5' }}>{row.cluster}</TraitCell>
              <TraitCell style={{ fontWeight: 600 }}>{row.mainStream}</TraitCell>
              <TraitCell style={{ fontWeight: 700 }}>{row.subStream}</TraitCell>
              <TraitCell style={{ fontWeight: 500 }}>{row.specialisations}</TraitCell>
              <TraitCell>{row.reasoning}</TraitCell>
              <TraitCell style={{ fontWeight: 600 }}>{row.keyExams}</TraitCell>
            </TraitMapDataRow>
          ))}
        </TraitMapTableContainer>
      </ReportSectionBlock>
    );
  }
  return (
    <ReportSectionBlock id="graduation-pathways">
      <SectionHeaderGroup>
        <SectionTitle>
          <RiGraduationCapLine size={24} />
          Graduation Pathways
        </SectionTitle>
        <SectionSubtitle>
          Higher education degrees and specialisations matched to student aptitude, with the
          reasoning behind each recommended pathway.
        </SectionSubtitle>
      </SectionHeaderGroup>

      <TraitMapTableContainer>
        <TraitMapHeaderRow
          style={{
            gridTemplateColumns: '150px 180px 180px 180px 200px 130px 1fr',
            minWidth: '1300px',
          }}
        >
          <TraitCell>Cluster</TraitCell>
          <TraitCell>Main Stream</TraitCell>
          <TraitCell>Sub-Stream</TraitCell>
          <TraitCell>Specialisation</TraitCell>
          <TraitCell>Key Exams</TraitCell>
          <TraitCell>Confidence Level</TraitCell>
          <TraitCell>Explanation</TraitCell>
        </TraitMapHeaderRow>

        {data.pathways.map(row => (
          <TraitMapDataRow
            key={row.id}
            style={{
              gridTemplateColumns: '150px 180px 180px 180px 200px 130px 1fr',
              minWidth: '1300px',
            }}
          >
            <TraitCell style={{ fontWeight: 700, color: '#4F46E5' }}>{row.cluster}</TraitCell>
            <TraitCell style={{ fontWeight: 600 }}>{row.mainStream}</TraitCell>
            <TraitCell style={{ fontWeight: 700 }}>{row.subStream}</TraitCell>
            <TraitCell style={{ fontWeight: 500 }}>{row.specialisations}</TraitCell>
            <TraitCell style={{ fontWeight: 600 }}>{row.keyExams}</TraitCell>
            <TraitCell style={{ fontWeight: 700 }}>
              {getCareerFitGrading(row.fitScore ?? undefined)?.level ?? '—'}
            </TraitCell>
            <TraitCell>{getCareerFitGrading(row.fitScore ?? undefined)?.explanation ?? '—'}</TraitCell>
          </TraitMapDataRow>
        ))}
      </TraitMapTableContainer>

      <ReasoningCards
        items={data.pathways.map(row => ({
          id: row.id,
          eyebrow: row.mainStream,
          title: row.subStream,
          reasoning: row.reasoning,
        }))}
      />
    </ReportSectionBlock>
  );
};
