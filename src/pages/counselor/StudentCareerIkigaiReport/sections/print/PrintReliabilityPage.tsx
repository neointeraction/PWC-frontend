import React from 'react';
import { StudentCareerIkigaiReportData } from '@/types/studentIkigaiReport.types';
import {
  PrintSectionTitle,
  PrintSectionSubtitle,
  PrintSectionRule,
  PrintTable,
  PrintBody,
} from '../../StudentCareerIkigaiReportPage.print.styles';
import { PrintPageChrome } from './PrintPageChrome';
import { isClass1112 } from '@/utils/classBand';
import { PrintInsightsSection, NoteEntry } from './PrintInsightsSection';

interface PrintReliabilityPageProps {
  gradeClass: string;
  metrics: StudentCareerIkigaiReportData['reliability'];
  notesF: NoteEntry[] | undefined;
}

// Same student-facing guiding question per code as ReliabilityDashboardSection.tsx (the
// live report) — the template deliberately hides the underlying percentage/score.
const METRIC_QUESTION: Record<string, string> = {
  EIM: 'How consistent were your personality answers?',
  ACI: 'How logically did aptitude answers progress?',
  AAI: "How many questions were marked 'Not Sure'?",
  HRS: 'Whether you moved through the assessment at a comfortable, thoughtful pace?',
};

// Class 11 / 12 names the four measures in plain language, in this order.
const SENIOR_METRICS: [code: string, name: string][] = [
  ['EIM', 'Consistency Score'],
  ['ACI', 'Clear Thinking Score'],
  ['AAI', 'Skill Confidence Score'],
  ['HRS', 'Natural Pace Score'],
];
const seniorMetrics = (metrics: PrintReliabilityPageProps['metrics']) =>
  SENIOR_METRICS.flatMap(([code, name]) =>
    metrics.filter(m => m.code === code).map(m => ({ ...m, name })),
  );

export const PrintReliabilityPage: React.FC<PrintReliabilityPageProps> = ({
  gradeClass,
  metrics,
  notesF,
}) => (
  <PrintPageChrome gradeClass={gradeClass}>
    <PrintSectionTitle>How Is My Assessment Reliability</PrintSectionTitle>
    <PrintSectionSubtitle>Assessment Integrity Check</PrintSectionSubtitle>
    <PrintSectionRule />

    <PrintBody>
      This isn&apos;t a score on you. It&apos;s a check on how steady, confident and natural your
      responses were.
    </PrintBody>

    {(isClass1112(gradeClass) ? seniorMetrics(metrics) : metrics).map(item => (
      <div key={item.code}>
        <PrintSectionTitle as="h3" style={{ fontSize: '13px', marginTop: '10px' }}>
          {item.name}
        </PrintSectionTitle>
        <PrintTable>
          <thead>
            <tr>
              <th style={{ width: '18%' }}>Status</th>
              <th style={{ width: '46%' }}>Measure</th>
              <th>Explanation</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{item.status}</td>
              <td>{METRIC_QUESTION[item.code] ?? item.name}</td>
              <td>{item.guidance}</td>
            </tr>
          </tbody>
        </PrintTable>
      </div>
    ))}

    <PrintInsightsSection groups={[{ heading: 'What this Tells Us', notes: notesF }]} />
  </PrintPageChrome>
);
