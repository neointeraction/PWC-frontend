import React from 'react';
import { RoadmapGridJson, AlignmentRating } from '@/types/counsellorChart.types';
import { ScriBandGuidance } from '@/types';
import { roadmapNowTasks, type RoadmapTasks } from '@/mocks/studentFormChart.mock';
import { ALIGNMENT_MEANING } from '@/utils/academicAlignmentGuidance';
import {
  PrintSectionTitle,
  PrintSectionSubtitle,
  PrintSectionRule,
  PrintTable,
  PrintKeyValueTable,
  PrintPlaceholderNote,
} from '../../StudentCareerIkigaiReportPage.print.styles';
import { PrintPageChrome } from './PrintPageChrome';
import { PrintInsightsSection, NoteEntry } from './PrintInsightsSection';

interface Scri {
  total: number | null;
  band: number | null;
  bandLabel: string | null;
}

const ALIGNMENT_LABEL: Record<AlignmentRating, string> = {
  STRONGLY_ALIGNED: 'Strongly Aligned',
  PARTIALLY_ALIGNED: 'Partially Aligned',
  MISALIGNED: 'Misaligned',
  NOT_YET_ASSESSED: 'Not Yet Assessed',
};

interface PrintKreateBlueprintPageProps {
  gradeClass: string;
  roadmapGrid: RoadmapGridJson | null | undefined;
  scri: Scri | undefined;
  bandGuidance: ScriBandGuidance[] | undefined;
  alignmentRating: AlignmentRating | null | undefined;
  notesG: NoteEntry[] | undefined;
}

export const PrintKreateBlueprintPage: React.FC<PrintKreateBlueprintPageProps> = ({
  gradeClass,
  roadmapGrid,
  scri,
  bandGuidance,
  alignmentRating,
  notesG,
}) => {
  const currentBandDetail = bandGuidance?.find(b => b.band === scri?.band);
  const nowTasks = roadmapGrid?.tasks as RoadmapTasks | undefined;
  const renderNow = (category: string, legacy: string) => {
    const items = roadmapNowTasks(nowTasks, category);
    return items.length ? (
      <ul style={{ margin: 0, paddingLeft: 16 }}>
        {items.map(t => <li key={t.id}>{t.title}</li>)}
      </ul>
    ) : (
      legacy || '—'
    );
  };

  return (
    <PrintPageChrome gradeClass={gradeClass}>
    <PrintSectionTitle>My kREATE Blueprint</PrintSectionTitle>
    <PrintSectionSubtitle>Now · Class 11–12 · After Class 12</PrintSectionSubtitle>
    <PrintSectionRule />

    {roadmapGrid ? (
      <PrintTable>
        <thead>
          <tr>
            <th>NOW (Class 9–10)</th>
            <th>CLASS 11–12</th>
            <th>AFTER CLASS 12</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={{ fontWeight: 700 }}>Skills to Build</td>
            <td style={{ fontWeight: 700 }}>Stream to Choose</td>
            <td style={{ fontWeight: 700 }}>Degrees to Target</td>
          </tr>
          <tr>
            <td>{renderNow('skills', roadmapGrid.nowSkills)}</td>
            <td>{roadmapGrid.c11Stream}</td>
            <td>{roadmapGrid.afterDegrees}</td>
          </tr>
          <tr>
            <td style={{ fontWeight: 700 }}>Activities to Join</td>
            <td style={{ fontWeight: 700 }}>Exams to Watch</td>
            <td style={{ fontWeight: 700 }}>Certifications</td>
          </tr>
          <tr>
            <td>{renderNow('activities', roadmapGrid.nowActivities)}</td>
            <td>{roadmapGrid.c11Exams}</td>
            <td>{roadmapGrid.afterCertifications}</td>
          </tr>
          <tr>
            <td style={{ fontWeight: 700 }}>Habits to Develop</td>
            <td style={{ fontWeight: 700 }}>Electives to Pick</td>
            <td style={{ fontWeight: 700 }}>Study Abroad</td>
          </tr>
          <tr>
            <td>{renderNow('achievements', roadmapGrid.nowHabits)}</td>
            <td>{roadmapGrid.c11Electives}</td>
            <td>{roadmapGrid.afterAbroad}</td>
          </tr>
        </tbody>
      </PrintTable>
    ) : (
      <PrintPlaceholderNote>
        The counsellor hasn&apos;t filled in this student&apos;s kREATE Blueprint yet.
      </PrintPlaceholderNote>
    )}

    <PrintSectionTitle as="h3" style={{ fontSize: '14px', marginTop: '10px' }}>
      My Career Confidence Meter
    </PrintSectionTitle>
    {scri?.bandLabel ? (
      <>
        <PrintKeyValueTable>
          <tbody>
            <tr>
              <td>Label</td>
              <td>{scri.bandLabel}</td>
            </tr>
          </tbody>
        </PrintKeyValueTable>
        {currentBandDetail && (
          <>
            <PrintSectionSubtitle style={{ marginTop: '8px' }}>
              {currentBandDetail.labelMeaning}
            </PrintSectionSubtitle>
            <PrintTable>
              <thead>
                <tr>
                  <th>For Students</th>
                  <th>Tips for Students</th>
                  <th>Tips for Parent</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{currentBandDetail.forStudents}</td>
                  <td>{currentBandDetail.tipsForStudents}</td>
                  <td>{currentBandDetail.tipsForParent}</td>
                </tr>
              </tbody>
            </PrintTable>
          </>
        )}
      </>
    ) : (
      <PrintPlaceholderNote>
        The counsellor hasn&apos;t recorded a career confidence reading for this student yet.
      </PrintPlaceholderNote>
    )}

    <PrintSectionTitle as="h3" style={{ fontSize: '14px', marginTop: '10px' }}>
      My Overall Academic Orientation
    </PrintSectionTitle>
    <PrintKeyValueTable>
      <tbody>
        <tr>
          <td>Interest Alignment</td>
          <td>
            {ALIGNMENT_LABEL[alignmentRating ?? 'NOT_YET_ASSESSED']} —{' '}
            {ALIGNMENT_MEANING[alignmentRating ?? 'NOT_YET_ASSESSED']}
          </td>
        </tr>
      </tbody>
    </PrintKeyValueTable>

    <PrintInsightsSection groups={[{ heading: 'Parting Notes', notes: notesG }]} />
    </PrintPageChrome>
  );
};
