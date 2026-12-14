import React from 'react';
import { CounsellorFormChartData, AcademicRecord } from '@/mocks/studentFormChart.mock';
import styled from 'styled-components';
import { ComparisonTable } from './ComparisonTable';
import { SynthesisNotesPanel } from './SynthesisNotesPanel';
import {
  StepHeaderCard,
  StepHeaderTitle,
  StepHeaderDescription,
  SectionBlock,
  SectionBlockTitle,
  CompTableContainer,
  CompTableHeaderRow,
  CompTableHeaderCell,
  CompDataRow,
  CompParamCell,
  CompResponseCell,
} from '../StudentFormChartPage.styles';

const ReadOnlyField = styled.div`
  padding: 4px 0;
  color: ${({ theme }) => theme.colors.text};
  font-size: 0.875rem;
  font-weight: 500;
`;

interface Step1SectionAProps {
  data: CounsellorFormChartData['sectionA'];
  studentInfo: CounsellorFormChartData['studentInfo'];
  onChangeNotes: (code: string, value: string) => void;
  // Class 11 / 12 layout: stream-based academic record + senior-secondary synthesis notes.
  isSenior?: boolean;
}

// Class 11 / 12 Academic Record rows (Q1 table of the pre-counselling form).
const SENIOR_ACADEMIC_ROWS = [
  { key: 'first_language', label: 'First Language' },
  { key: 'second_language', label: 'Second Language' },
  { key: 'subject_1', label: 'Subject 1' },
  { key: 'subject_2', label: 'Subject 2' },
  { key: 'subject_3', label: 'Subject 3' },
  { key: 'subject_4', label: 'Subject 4' },
  { key: 'subject_5', label: 'Subject 5' },
  { key: 'subject_6', label: 'Subject 6' },
  { key: 'subject_7', label: 'Subject 7' },
];

const seniorSynthesisRowsDef = [
  {
    code: 'A1',
    placeholder:
      "Stream conviction : Compare how the current stream was chosen (A1.1) and the student's stated confidence in it (A1.2) against the parent's account of the process; note whether the choice was self-driven, jointly discussed, guided, or a default, and flag any confidence gap worth probing.",
  },
  {
    code: 'A2',
    placeholder:
      'Subject / stream fit : Compare the favourite (A2.1–A2.3) and least enjoyed subjects (A2.4–A2.6) against the subjects actually mandated by the current stream; a student consistently enjoying subjects outside their own stream is an early misalignment signal to carry into the Stream Fit section.',
  },
  {
    code: 'A3',
    placeholder:
      'Free-time / RIASEC cues : Read the primary non-academic activity (A3.1) for early trait signals (e.g. creative hobby -> Artistic, tech tinkering -> Realistic/Investigative, organising events -> Enterprising) and cross-check these against the assessed RIASEC scores later in this form.',
  },
  {
    code: 'A4',
    placeholder:
      'Consistency & learning mode : Note whether interests have stayed consistent over time (A3.2) and how the preferred learning mode (A3.3) should shape the study-strategy guidance built into the Roadmap.',
  },
  {
    code: 'A5',
    placeholder:
      'Divergence flag : Record any notable gap between student and parent responses in this section (e.g. parent unaware of a genuine subject struggle, or overestimating the student\'s confidence) to raise sensitively during the session.',
  },
];

const synthesisRowsDef = [
  {
    code: 'A1',
    placeholder:
      "Compare student's favourite/least-liked subjects (A1.1–A1.2) against the parent's perception. If the favourite subject matches what the parent identifies as a strength, that's an ideal anchor for stream recommendation. If they diverge, probe the direction of the gap: a parent-identified strength the child doesn't enjoy may mean the child is performing under pressure rather than genuine interest; a child-enjoyed subject the parent doesn't recognise may be a hidden passion not yet visible in performance. For the least-liked subject, distinguish whether the dislike is interest-based (“I find it boring”) or difficulty-based (“I struggle but would try if taught differently”).",
  },
  {
    code: 'A2',
    placeholder:
      'Hobby & free-time pattern, look for early RIASEC signals in the non-academic activity and hobbies (e.g. creative hobby -> Artistic, tinkering/building -> Realistic, reading -> Investigative).',
  },
  {
    code: 'A3',
    placeholder:
      'Learning mode preference (A2.5), note how this may point toward a stream or career style that will suit the student best.',
  },
  {
    code: 'A4',
    placeholder:
      'Engagement breadth is the student engaged in a wide range of school activities (A2.4) or narrowly focused? Note whether this reflects genuine interest or lack of exposure/opportunity and point toward a stream or career style.',
  },
  {
    code: 'A5',
    placeholder:
      'Academic Trend : Improving/Stable/Declining/Not Assessed and point toward a stream or career style.',
  },
];

export const Step1SectionA: React.FC<Step1SectionAProps> = ({
  data,
  studentInfo,
  onChangeNotes,
  isSenior = false,
}) => {
  return (
    <>
      <StepHeaderCard>
        <StepHeaderTitle>Academics &amp; Non-Academics</StepHeaderTitle>
        <StepHeaderDescription>
          Side-by-side comparison of pre-counselling questionnaires regarding favourite subjects,
          extracurricular achievements, hobbies, and learning modes, followed by counsellor
          synthesis notes.
        </StepHeaderDescription>
      </StepHeaderCard>

      {isSenior ? (
        <SectionBlock>
          <SectionBlockTitle>Academic Record (Class 11 &amp; 12)</SectionBlockTitle>
          <CompTableContainer>
            <CompTableHeaderRow style={{ gridTemplateColumns: '220px 1fr 1fr' }}>
              <CompTableHeaderCell>Subject</CompTableHeaderCell>
              <CompTableHeaderCell>Class 11</CompTableHeaderCell>
              <CompTableHeaderCell>Class 12</CompTableHeaderCell>
            </CompTableHeaderRow>

            {SENIOR_ACADEMIC_ROWS.map(({ key, label }) => {
              const rec = studentInfo.academicRecords.find(r => r.key === key);
              const isLanguage = key.endsWith('_language');
              return (
                <CompDataRow key={key} style={{ gridTemplateColumns: '220px 1fr 1fr' }}>
                  {/* Subject rows show the name the student typed; language rows keep the
                      "First Language:" prefix so the two can be told apart. */}
                  <CompParamCell>
                    {!rec?.subjectName ? label : isLanguage ? `${label}: ${rec.subjectName}` : rec.subjectName}
                  </CompParamCell>
                  <CompResponseCell style={{ borderLeft: 'none' }}>
                    <ReadOnlyField>{rec?.class11}</ReadOnlyField>
                  </CompResponseCell>
                  <CompResponseCell style={{ borderLeft: 'none' }}>
                    <ReadOnlyField>{rec?.class12}</ReadOnlyField>
                  </CompResponseCell>
                </CompDataRow>
              );
            })}
          </CompTableContainer>
        </SectionBlock>
      ) : (
      <SectionBlock>
        <SectionBlockTitle>Academic Record (Class 7, 8 &amp; 9)</SectionBlockTitle>
        <CompTableContainer>
          <CompTableHeaderRow style={{ gridTemplateColumns: '220px 1fr 1fr 1fr' }}>
            <CompTableHeaderCell>Subject</CompTableHeaderCell>
            <CompTableHeaderCell>Class 7</CompTableHeaderCell>
            <CompTableHeaderCell>Class 8</CompTableHeaderCell>
            <CompTableHeaderCell>Class 9</CompTableHeaderCell>
          </CompTableHeaderRow>

          {studentInfo.academicRecords.map((rec: AcademicRecord) => (
            <CompDataRow key={rec.id} style={{ gridTemplateColumns: '220px 1fr 1fr 1fr' }}>
              {/* Baseline-align so ReadOnlyField's top padding doesn't push the value
                  below the "Subject:" label. */}
              <CompParamCell style={rec.specifiedLabel ? { alignItems: 'baseline' } : undefined}>
                {rec.specifiedLabel ? (
                  <>
                    {/* CompParamCell is a flex row, which drops the trailing space in
                        "Subject: " — margin keeps the label and value apart. */}
                    <span style={{ marginRight: 6 }}>{rec.subject}:</span>
                    <ReadOnlyField>{rec.specifiedLabel}</ReadOnlyField>
                  </>
                ) : (
                  rec.subject
                )}
              </CompParamCell>
              <CompResponseCell style={{ borderLeft: 'none' }}>
                <ReadOnlyField>{rec.class7}</ReadOnlyField>
              </CompResponseCell>
              <CompResponseCell style={{ borderLeft: 'none' }}>
                <ReadOnlyField>{rec.class8}</ReadOnlyField>
              </CompResponseCell>
              <CompResponseCell style={{ borderLeft: 'none' }}>
                <ReadOnlyField>{rec.class9}</ReadOnlyField>
              </CompResponseCell>
            </CompDataRow>
          ))}
        </CompTableContainer>
      </SectionBlock>
      )}

      <SectionBlock>
        <ComparisonTable groups={data.comparisonGroups} />
      </SectionBlock>

      <SynthesisNotesPanel
        title="Counsellor Notes ~ How you Learn and Engage"
        rows={isSenior ? seniorSynthesisRowsDef : synthesisRowsDef}
        notes={data.synthesisNotes}
        onChangeNote={onChangeNotes}
      />
    </>
  );
};
