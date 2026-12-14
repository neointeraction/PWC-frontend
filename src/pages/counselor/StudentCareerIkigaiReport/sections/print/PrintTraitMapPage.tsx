import React from 'react';
import { TraitMapItem, StudentCareerIkigaiReportData } from '@/types/studentIkigaiReport.types';
import {
  PrintSectionTitle,
  PrintSectionSubtitle,
  PrintSectionRule,
  PrintTable,
  PrintBody,
} from '../../StudentCareerIkigaiReportPage.print.styles';
import { PrintPageChrome } from './PrintPageChrome';
import { isClass1112 } from '@/utils/classBand';

interface PrintTraitMapPageProps {
  gradeClass: string;
  traits: StudentCareerIkigaiReportData['traitMap'];
}

// item.layerTrait is "<category> - <layer>" (e.g. "RIASEC - REALISTIC", "BIG Five - OPENNESS").
// Mirrors the on-screen MyTraitMapSection.tsx split — one table per category instead of
// one long combined table.
const CATEGORY_SUBTITLES: Record<string, string> = {
  RIASEC: 'Career Traits — What You Are Drawn To',
  'BIG Five': 'Personality Traits — How You Show Up',
  'Cognitive & Decision': 'Thinking & Decision Traits — How You Process and Choose',
  Aptitude: 'Aptitude Traits — Your Natural Ability Areas',
};

// The Class 11 / 12 reference words these headings differently.
const SENIOR_SUBTITLES: Record<string, string> = {
  RIASEC: 'Career Traits — What You Are Drawn To',
  'BIG Five': 'Personality Traits — How You Show Up',
  'Cognitive & Decision': 'Cognitive & Learning Traits — How You Process',
  Aptitude: 'Skillsets — Where You Perform',
};

const categoryOf = (layerTrait: string): string => layerTrait.split(' - ')[0];

export const PrintTraitMapPage: React.FC<PrintTraitMapPageProps> = ({ gradeClass, traits }) => {
  const isSenior = isClass1112(gradeClass);
  const subtitles = isSenior ? SENIOR_SUBTITLES : CATEGORY_SUBTITLES;
  const categories: { name: string; items: TraitMapItem[] }[] = [];
  traits.forEach(item => {
    const name = categoryOf(item.layerTrait);
    let group = categories.find(c => c.name === name);
    if (!group) {
      group = { name, items: [] };
      categories.push(group);
    }
    group.items.push(item);
  });

  return (
    <PrintPageChrome gradeClass={gradeClass}>
      <PrintSectionTitle>My 4 Dimensional Strength Meter</PrintSectionTitle>
      <PrintSectionSubtitle>All Assessment Layers Combined</PrintSectionSubtitle>
      <PrintSectionRule />

      <PrintBody>
        Your assessment covers all {traits.length} traits across 4 dimensions. Here each trait is
        shown as a strength meter rather than a mark to chase. Any trait, like a skill, can still
        be built.
      </PrintBody>

      {categories.map(category => (
        <div key={category.name}>
          <PrintSectionTitle as="h3" style={{ fontSize: '14px', marginTop: '10px' }}>
            {subtitles[category.name] ?? category.name}
          </PrintSectionTitle>

          <PrintTable>
            <thead>
              <tr>
                {isSenior && <th style={{ width: '6%' }}>No</th>}
                <th style={{ width: '20%' }}>Trait Name</th>
                <th>What It Measures</th>
                <th style={{ width: '14%' }}>{isSenior ? 'Current Level' : 'Confidence Level'}</th>
                <th style={{ width: '22%' }}>What It Means</th>
              </tr>
            </thead>
            <tbody>
              {category.items.map((item, index) => (
                <tr key={item.no}>
                  {isSenior && <td>{index + 1}</td>}
                  <td>{item.traitName}</td>
                  <td>{item.whatItMeasures}</td>
                  <td>{item.grade}</td>
                  <td>{item.gradeMeaning}</td>
                </tr>
              ))}
            </tbody>
          </PrintTable>
        </div>
      ))}
    </PrintPageChrome>
  );
};
