import React from 'react';
import {
  CounsellorFormChartData,
  RoadmapGridData,
  SeniorRoadmap,
  SeniorRoadmapPhaseKey,
  SeniorRoadmapFieldKey,
} from '@/mocks/studentFormChart.mock';
import { useIsReadOnly } from '../ReadOnlyContext';
import {
  StepHeaderCard,
  StepHeaderTitle,
  SectionBlock,
  SectionBlockTitle,
  Roadmap3x3Grid,
  RoadmapColumnHeader,
  RoadmapCell,
  RoadmapCellLabel,
  FormInput,
  FormTextarea,
  PrintTextValue,
} from '../StudentFormChartPage.styles';

interface Step5SectionEProps {
  data: CounsellorFormChartData['sectionE'];
  onChangeGrid: (grid: Partial<RoadmapGridData>) => void;
  isSenior?: boolean;
}

// Class 11 / 12 roadmap: one 3-phase table per class, each with the same four rows.
const SENIOR_PHASES: Record<'class11' | 'class12', { key: SeniorRoadmapPhaseKey; label: string }[]> = {
  class11: [
    { key: 'now', label: 'Right Now (0–3 Months)' },
    { key: 'year', label: 'This Academic Year (3–12 Months, covering Class 11)' },
    { key: 'after', label: 'After Class 11 (13–24 Months)' },
  ],
  class12: [
    { key: 'now', label: 'Right Now (0–3 Months)' },
    { key: 'year', label: 'This Academic Year (3–12 Months, covering Class 12)' },
    { key: 'after', label: 'After Class 12' },
  ],
};

const SENIOR_FIELDS: { key: SeniorRoadmapFieldKey; label: string }[] = [
  { key: 'skills', label: 'Skills to Build' },
  { key: 'activities', label: 'Activities / Exams' },
  { key: 'exams', label: 'Entrance Exams to Watch' },
  { key: 'nextStep', label: 'Immediate Next Step' },
];

const emptyPhase = () => ({ skills: '', activities: '', exams: '', nextStep: '' });
const emptySeniorRoadmap = (): SeniorRoadmap => ({
  class11: { now: emptyPhase(), year: emptyPhase(), after: emptyPhase() },
  class12: { now: emptyPhase(), year: emptyPhase(), after: emptyPhase() },
});


// FormTextarea plus a print-only copy of its text, so long entries aren't clipped in the PDF.
const RoadmapTextarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = props => (
  <>
    <FormTextarea {...props} />
    <PrintTextValue>{props.value || '—'}</PrintTextValue>
  </>
);

export const Step5SectionE: React.FC<Step5SectionEProps> = ({
  data,
  onChangeGrid,
  isSenior = false,
}) => {
  const { roadmapGrid } = data;
  const isReadOnly = useIsReadOnly();
  const senior: SeniorRoadmap = roadmapGrid.senior ?? emptySeniorRoadmap();

  const setSeniorField = (
    cls: 'class11' | 'class12',
    phase: SeniorRoadmapPhaseKey,
    field: SeniorRoadmapFieldKey,
    value: string
  ) =>
    onChangeGrid({
      senior: { ...senior, [cls]: { ...senior[cls], [phase]: { ...senior[cls][phase], [field]: value } } },
    });

  if (isSenior) {
    return (
      <>
        <StepHeaderCard>
          <StepHeaderTitle>Roadmap</StepHeaderTitle>
        </StepHeaderCard>

        {(['class11', 'class12'] as const).map(cls => {
          const filled = SENIOR_PHASES[cls].some(ph =>
            SENIOR_FIELDS.some(f => senior[cls][ph.key][f.key].trim())
          );
          // Whichever class table is filled is the only one that reaches the final report.
          if (isReadOnly && !filled) return null;
          return (
            <SectionBlock key={cls}>
              <SectionBlockTitle>{cls === 'class11' ? 'Class 11' : 'Class 12'}</SectionBlockTitle>
              <Roadmap3x3Grid>
                {SENIOR_PHASES[cls].map(ph => (
                  <RoadmapColumnHeader key={ph.key}>{ph.label}</RoadmapColumnHeader>
                ))}
                {SENIOR_FIELDS.map(f =>
                  SENIOR_PHASES[cls].map(ph => (
                    <RoadmapCell key={`${f.key}-${ph.key}`}>
                      <RoadmapCellLabel>{f.label}</RoadmapCellLabel>
                      <RoadmapTextarea
                        value={senior[cls][ph.key][f.key]}
                        onChange={e => setSeniorField(cls, ph.key, f.key, e.target.value)}
                        placeholder={`Enter ${f.label.toLowerCase()}...`}
                      />
                    </RoadmapCell>
                  ))
                )}
              </Roadmap3x3Grid>
            </SectionBlock>
          );
        })}
      </>
    );
  }

  return (
    <>
      <StepHeaderCard>
        <StepHeaderTitle>Roadmap</StepHeaderTitle>
      </StepHeaderCard>

      {/* 3x3 Roadmap Grid */}
      <SectionBlock>
        <SectionBlockTitle>3-Phase Strategic Roadmap</SectionBlockTitle>

        <Roadmap3x3Grid>
          {/* Column Headers */}
          <RoadmapColumnHeader>NOW (Class 9–10)</RoadmapColumnHeader>
          <RoadmapColumnHeader>Class 11–12</RoadmapColumnHeader>
          <RoadmapColumnHeader>After Class 12</RoadmapColumnHeader>

          {/* Row 1 */}
          <RoadmapCell>
            <RoadmapCellLabel>Skills to Build</RoadmapCellLabel>
            <RoadmapTextarea
              value={roadmapGrid.nowSkills}
              onChange={e => onChangeGrid({ nowSkills: e.target.value })}
              placeholder="e.g. Python, Speed Math..."
            />
          </RoadmapCell>
          <RoadmapCell>
            <RoadmapCellLabel>Stream to Choose</RoadmapCellLabel>
            <FormInput
              value={roadmapGrid.c11Stream}
              onChange={e => onChangeGrid({ c11Stream: e.target.value })}
              placeholder="e.g. Science (PCM + CS)"
            />
          </RoadmapCell>
          <RoadmapCell>
            <RoadmapCellLabel>Degrees to Target</RoadmapCellLabel>
            <RoadmapTextarea
              value={roadmapGrid.afterDegrees}
              onChange={e => onChangeGrid({ afterDegrees: e.target.value })}
              placeholder="e.g. B.Tech CS / AI..."
            />
          </RoadmapCell>

          {/* Row 2 */}
          <RoadmapCell>
            <RoadmapCellLabel>Activities to Join</RoadmapCellLabel>
            <RoadmapTextarea
              value={roadmapGrid.nowActivities}
              onChange={e => onChangeGrid({ nowActivities: e.target.value })}
              placeholder="e.g. Robotics Club, Olympiad..."
            />
          </RoadmapCell>
          <RoadmapCell>
            <RoadmapCellLabel>Exams to Watch</RoadmapCellLabel>
            <RoadmapTextarea
              value={roadmapGrid.c11Exams}
              onChange={e => onChangeGrid({ c11Exams: e.target.value })}
              placeholder="e.g. JEE Main, BITSAT..."
            />
          </RoadmapCell>
          <RoadmapCell>
            <RoadmapCellLabel>Certifications</RoadmapCellLabel>
            <RoadmapTextarea
              value={roadmapGrid.afterCertifications}
              onChange={e => onChangeGrid({ afterCertifications: e.target.value })}
              placeholder="e.g. AWS ML, TensorFlow..."
            />
          </RoadmapCell>

          {/* Row 3 */}
          <RoadmapCell>
            <RoadmapCellLabel>Habits to Develop</RoadmapCellLabel>
            <RoadmapTextarea
              value={roadmapGrid.nowHabits}
              onChange={e => onChangeGrid({ nowHabits: e.target.value })}
              placeholder="e.g. Time blocking, logic puzzles..."
            />
          </RoadmapCell>
          <RoadmapCell>
            <RoadmapCellLabel>Electives to Pick</RoadmapCellLabel>
            <RoadmapTextarea
              value={roadmapGrid.c11Electives}
              onChange={e => onChangeGrid({ c11Electives: e.target.value })}
              placeholder="e.g. Computer Science, Economics..."
            />
          </RoadmapCell>
          <RoadmapCell>
            <RoadmapCellLabel>Study Abroad Options</RoadmapCellLabel>
            <RoadmapTextarea
              value={roadmapGrid.afterAbroad}
              onChange={e => onChangeGrid({ afterAbroad: e.target.value })}
              placeholder="e.g. US MS Programs, GRE/TOEFL..."
            />
          </RoadmapCell>
        </Roadmap3x3Grid>
      </SectionBlock>


    </>
  );
};
