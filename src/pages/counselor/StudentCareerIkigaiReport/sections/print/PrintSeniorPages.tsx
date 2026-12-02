import React from 'react';
import { StudentCareerIkigaiReportData } from '@/types/studentIkigaiReport.types';
import { AlignmentRating } from '@/types/counsellorChart.types';
import { ScriBandGuidance } from '@/types';
import type { SeniorRoadmap, SeniorRoadmapPhaseKey, SeniorRoadmapFieldKey } from '@/mocks/studentFormChart.mock';
import { ALIGNMENT_MEANING } from '@/utils/academicAlignmentGuidance';
import { getCareerFitGrading, getStreamFitGrading } from '@/utils/careerFitGrading';
import {
  PrintSectionTitle,
  PrintSectionSubtitle,
  PrintSectionRule,
  PrintTable,
  PrintKeyValueTable,
  PrintPlaceholderNote,
  PrintBody,
} from '../../StudentCareerIkigaiReportPage.print.styles';
import { PrintPageChrome } from './PrintPageChrome';
import { orCompilingData } from '../CompilingData';
import { PrintInsightsSection, NoteEntry } from './PrintInsightsSection';

// Class 11 / 12 variants of the print pages that differ from the Class 9 / 10 report.
// Pages that don't differ (cover, about, champion profile, trait map, reliability,
// education pathways) are shared with the 9 / 10 report.

const ALIGNMENT_LABEL: Record<AlignmentRating, string> = {
  STRONGLY_ALIGNED: 'Strongly Aligned',
  PARTIALLY_ALIGNED: 'Partially Aligned',
  MISALIGNED: 'Misaligned',
  NOT_YET_ASSESSED: 'Not Yet Assessed',
};

interface PageProps {
  gradeClass: string;
}

export const PrintSeniorStreamFitPage: React.FC<
  PageProps & { data: StudentCareerIkigaiReportData['streamFit']; notesE: NoteEntry[] | undefined }
> = ({ gradeClass, data, notesE }) => {
  // Only the student's existing stream is shown — no alternative stream recommendations.
  const row = data.table[0];
  const grading = getStreamFitGrading(row?.fitScore ?? undefined);
  return (
    <PrintPageChrome gradeClass={gradeClass}>
      <PrintSectionTitle>Current Stream Fit — Class 11 &amp; 12</PrintSectionTitle>
      <PrintSectionSubtitle>Based on Complete 19 Trait Profile</PrintSectionSubtitle>
      <PrintSectionRule />
      <PrintBody>All 19 trait scores were matched.</PrintBody>
      <PrintTable>
        <thead>
          <tr>
            <th>Main Stream</th>
            <th>Sub-Stream</th>
            <th>Core Subjects</th>
            <th>Electives</th>
            <th>Stream Requirement</th>
            <th>Grading Level</th>
            <th>Meaning</th>
          </tr>
        </thead>
        <tbody>
          {row ? (
            <tr>
              <td>{row.mainStream}</td>
              <td>{row.subStream}</td>
              <td>{row.coreSubjects}</td>
              <td>{row.electives}</td>
              {/* TODO(backend): stream requirement text is not in the report payload yet. */}
              <td>{orCompilingData('')}</td>
              <td>{grading?.level ?? '—'}</td>
              <td>{grading?.explanation ?? '—'}</td>
            </tr>
          ) : (
            <tr>
              <td colSpan={7}>Stream fit is not available yet.</td>
            </tr>
          )}
        </tbody>
      </PrintTable>
      <PrintInsightsSection groups={[{ heading: 'What this Tells Us', notes: notesE }]} />
    </PrintPageChrome>
  );
};

export const PrintSeniorGraduationPage: React.FC<
  PageProps & { data: StudentCareerIkigaiReportData['graduation'] }
> = ({ gradeClass, data }) => (
  <PrintPageChrome gradeClass={gradeClass}>
    <PrintSectionTitle>Graduation Pathways</PrintSectionTitle>
    <PrintSectionSubtitle>Indicative · Based on Current Profile</PrintSectionSubtitle>
    <PrintSectionRule />
    <PrintBody>
      Based on the stream of Class 11 &amp; 12, for the graduation programme, the below is
      recommended.
    </PrintBody>
    <PrintTable>
      <thead>
        <tr>
          <th style={{ width: '11%' }}>Cluster</th>
          <th style={{ width: '13%' }}>Main Stream</th>
          <th style={{ width: '13%' }}>Sub-Stream</th>
          <th style={{ width: '13%' }}>Specialization</th>
          <th>Reasoning</th>
          <th style={{ width: '13%' }}>Key Exams</th>
        </tr>
      </thead>
      <tbody>
        {data.pathways.slice(0, 3).map(row => (
          <tr key={row.id}>
            <td>{row.cluster}</td>
            <td>{row.mainStream}</td>
            <td>{row.subStream}</td>
            <td>{row.specialisations}</td>
            <td>{row.reasoning}</td>
            <td>{row.keyExams}</td>
          </tr>
        ))}
      </tbody>
    </PrintTable>
  </PrintPageChrome>
);

export const PrintSeniorCareerCompassPage: React.FC<
  PageProps & { cards: StudentCareerIkigaiReportData['careerCompass']; notesD: NoteEntry[] | undefined }
> = ({ gradeClass, cards, notesD }) => (
  <PrintPageChrome gradeClass={gradeClass}>
    <PrintSectionTitle>My Career Compass — Careers Worth Exploring</PrintSectionTitle>
    <PrintSectionSubtitle>Top 2 Careers &amp; Domains</PrintSectionSubtitle>
    <PrintSectionRule />
    <PrintBody>
      All 19 trait scores were matched against the full career library. These reflect the
      student&apos;s current profile. Career recommendations will evolve as the student
      progresses in skill acquisition.
    </PrintBody>

    <PrintSectionTitle as="h3" style={{ fontSize: '14px' }}>
      Industry Choice
    </PrintSectionTitle>
    {cards.length === 0 ? (
      <PrintBody>No career recommendations available yet.</PrintBody>
    ) : (
      <PrintTable>
        <thead>
          <tr>
            <th>Cluster</th>
            <th>Industry</th>
            <th>Domain</th>
            <th>Stream Requirement</th>
            <th>Grading Level</th>
            <th>Meaning</th>
          </tr>
        </thead>
        <tbody>
          {cards.slice(0, 3).map(card => {
            const g = getCareerFitGrading(card.fitScore ?? undefined);
            return (
              <tr key={card.id}>
                <td>{card.cluster}</td>
                <td>{orCompilingData(card.industry)}</td>
                <td>{orCompilingData(card.domain)}</td>
                {/* TODO(backend): per-career stream requirement is not in the payload yet. */}
                <td>{orCompilingData('')}</td>
                <td>{g?.level || '—'}</td>
                <td>{g?.explanation || '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </PrintTable>
    )}

    <PrintSectionTitle as="h3" style={{ fontSize: '14px' }}>
      Job Roles to Explore
    </PrintSectionTitle>
    {cards.slice(0, 6).map((card, i) => (
      <PrintTable key={card.id} style={{ breakInside: 'avoid' }}>
        <thead>
          <tr>
            <th colSpan={2}>
              Job Role – Option {i + 1}
              {card.role ? ` · ${card.role}` : ''}
            </th>
          </tr>
        </thead>
        <tbody>
          {[
            ['Cluster', card.cluster],
            ['Industry', card.industry],
            ['Domain', card.domain],
            ['Why It Fits', card.whyItFits],
            ['Top Employers', card.topEmployers],
            ['AI Resilience', card.aiResilience],
            ['Salary — India', card.salaryIndia],
            ['Salary — Abroad', card.salaryAbroad],
          ].map(([label, value]) => (
            <tr key={label}>
              <td style={{ fontWeight: 700, width: '26%' }}>{label}</td>
              <td>{orCompilingData(value)}</td>
            </tr>
          ))}
        </tbody>
      </PrintTable>
    ))}

    <PrintInsightsSection groups={[{ heading: 'Where we see You Thriving', notes: notesD }]} />
  </PrintPageChrome>
);

const PHASES: { key: SeniorRoadmapPhaseKey; label: (cls: 11 | 12) => string }[] = [
  { key: 'now', label: () => 'Right Now (0–3 Months)' },
  {
    key: 'year',
    label: cls => `This Academic Year (3–12 Months, covering Class ${cls})`,
  },
  {
    key: 'after',
    label: cls => (cls === 11 ? 'After Class 11 (13–24 Months)' : 'After Class 12 (1–3 Years)'),
  },
];

const FIELDS: { key: SeniorRoadmapFieldKey; label: string }[] = [
  { key: 'skills', label: 'Skills to Build' },
  { key: 'activities', label: 'Activities / Exams' },
  { key: 'exams', label: 'Entrance Exams to Watch' },
  { key: 'nextStep', label: 'Immediate Next Step' },
];

const isClassFilled = (c: SeniorRoadmap['class11'] | undefined) =>
  !!c && PHASES.some(p => FIELDS.some(f => c[p.key]?.[f.key]?.trim()));

export const PrintSeniorBlueprintPage: React.FC<
  PageProps & {
    senior: SeniorRoadmap | undefined;
    cards: StudentCareerIkigaiReportData['careerCompass'];
    scri: { band: number | null; bandLabel: string | null } | undefined;
    bandGuidance: ScriBandGuidance[] | undefined;
    alignmentRating: AlignmentRating | null | undefined;
    notesG: NoteEntry[] | undefined;
    notesH: NoteEntry[] | undefined;
  }
> = ({ gradeClass, senior, cards, scri, bandGuidance, alignmentRating, notesG, notesH }) => {
  const band = bandGuidance?.find(b => b.band === scri?.band);
  const rating = alignmentRating ?? 'NOT_YET_ASSESSED';
  const tables = ([11, 12] as const).filter(cls =>
    isClassFilled(cls === 11 ? senior?.class11 : senior?.class12),
  );
  const topCareer = cards[0];

  return (
    <PrintPageChrome gradeClass={gradeClass}>
      <PrintSectionTitle>My kREATE Blueprint</PrintSectionTitle>
      <PrintSectionSubtitle>Now · Class 11–12 · After Class 12</PrintSectionSubtitle>
      <PrintSectionRule />

      {tables.length === 0 && (
        <PrintPlaceholderNote>
          The counsellor hasn&apos;t filled in this student&apos;s kREATE Blueprint yet.
        </PrintPlaceholderNote>
      )}
      {tables.map(cls => {
        const data = cls === 11 ? senior!.class11 : senior!.class12;
        return (
          <React.Fragment key={cls}>
            <PrintSectionTitle as="h3" style={{ fontSize: '14px', marginTop: '10px' }}>
              Class {cls}
            </PrintSectionTitle>
            {cls === 12 && (
              <PrintSectionSubtitle>
                Class 12 sits one board-exam cycle away from graduation, so the roadmap below
                shifts from broad exploration toward focused execution — active exam-taking,
                counselling/admission decisions, and the first steps into college life.
              </PrintSectionSubtitle>
            )}
            <PrintTable>
              <thead>
                <tr>
                  {PHASES.map(p => (
                    <th key={p.key}>{p.label(cls)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {FIELDS.map(f => (
                  <tr key={f.key}>
                    {PHASES.map(p => (
                      <td key={p.key}>
                        <strong>{f.label}</strong>
                        <br />
                        {data[p.key]?.[f.key] || '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </PrintTable>
          </React.Fragment>
        );
      })}

      <PrintSectionTitle as="h3" style={{ fontSize: '14px', marginTop: '10px' }}>
        My Career Confidence Meter
      </PrintSectionTitle>
      <PrintBody>
        How ready am I to explore career choices right now? Beyond interests, personality, and
        abilities, how comfortable and confident you feel exploring career choices matters too.
        This snapshot reflects how you engaged during your conversation. Like any skill,
        readiness grows with time, exposure, and practice, and this will be revisited at your
        next check-in.
      </PrintBody>
      <PrintTable>
        <thead>
          <tr>
            <th colSpan={2} style={{ textAlign: 'center' }}>
              My Overall Career Readiness Level
            </th>
          </tr>
        </thead>
      </PrintTable>
      <PrintKeyValueTable>
        <tbody>
          <tr>
            <td>Label</td>
            <td>{scri?.bandLabel ?? '—'}</td>
          </tr>
          <tr>
            <td>Label Meaning</td>
            <td>{band?.labelMeaning ?? '—'}</td>
          </tr>
          <tr>
            <td>What Student Can Do</td>
            <td>{band?.tipsForStudents ?? '—'}</td>
          </tr>
          <tr>
            <td>What Parent Can Do</td>
            <td>{band?.tipsForParent ?? '—'}</td>
          </tr>
        </tbody>
      </PrintKeyValueTable>

      <PrintTable>
        <thead>
          <tr>
            <th colSpan={2} style={{ textAlign: 'center' }}>
              My Overall Academic Orientation
            </th>
          </tr>
        </thead>
      </PrintTable>
      <PrintKeyValueTable>
        <tbody>
          <tr>
            <td>Label</td>
            <td>{ALIGNMENT_LABEL[rating]}</td>
          </tr>
          <tr>
            <td>Label Meaning</td>
            <td>{ALIGNMENT_MEANING[rating]}</td>
          </tr>
          <tr>
            <td>Focus Subjects</td>
            {/* TODO(backend): focus subjects per academic-orientation label not provided yet. */}
            <td>{orCompilingData('')}</td>
          </tr>
          <tr>
            <td>Top Career Industry/Domain</td>
            <td>
              {topCareer
                ? [topCareer.industry, topCareer.domain].filter(Boolean).join(' / ') || '—'
                : '—'}
            </td>
          </tr>
        </tbody>
      </PrintKeyValueTable>

      <PrintInsightsSection
        groups={[
          { heading: 'About Your Confidence', notes: notesG },
          { heading: 'Parting Notes', notes: notesH },
        ]}
      />
    </PrintPageChrome>
  );
};
