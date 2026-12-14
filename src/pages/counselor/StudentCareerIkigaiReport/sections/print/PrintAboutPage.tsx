import React from 'react';
import {
  PrintSectionTitle,
  PrintSectionSubtitle,
  PrintSectionRule,
  PrintBody,
  PrintTable,
} from '../../StudentCareerIkigaiReportPage.print.styles';
import { PrintPageChrome } from './PrintPageChrome';
import { isClass1112 } from '@/utils/classBand';

const HOW_WE_LOOK_ROWS = [
  {
    area: 'Career Interest',
    measures: 'The types of activities, subjects, careers and work environments the student is naturally drawn towards.',
    notMeasures: 'Intelligence, academic performance, character, or future success.',
  },
  {
    area: 'Personality Style',
    measures: 'Typical behavioural tendencies, interaction styles and ways of approaching work and learning situations.',
    notMeasures: 'Good vs bad personality, values, morality, or personal worth.',
  },
  {
    area: 'Ability Potential',
    measures: 'Areas where the student is likely to learn faster, solve problems more effectively, and perform well with training and practice.',
    notMeasures: 'Effort, discipline, motivation, interest, or academic marks.',
  },
  {
    area: 'Thinking Capability',
    measures: 'How the student prefers to process information, learn, evaluate options and make decisions.',
    notMeasures: 'Intelligence level, right vs wrong thinking, or maturity.',
  },
];

interface PrintAboutPageProps {
  gradeClass: string;
}

const PARENT_QUESTIONS = [
  'What kinds of activities and subjects naturally interest the student?',
  "What type of work environment is likely to bring out the student's best performance?",
  'How does the student prefer to learn, think, and make decisions?',
  'Which skills and competencies may need further development for future success?',
];

// The Class 11 / 12 reference carries these two letters in full.
const SeniorParentLetter: React.FC = () => (
  <>
    <PrintSectionTitle as="h3" data-toc="parent" style={{ fontSize: '14px', marginTop: '18px' }}>
      TO THE PARENT
    </PrintSectionTitle>
    <PrintBody>
      This report is not an evaluation of your child&apos;s character, personality, or personal
      worth. It is a career-development report designed to understand how your child naturally
      approaches learning, work, decision-making, and career-related situations.
    </PrintBody>
    <PrintBody>
      The assessment analyses patterns in the student&apos;s interests, work preferences, thinking
      styles, abilities, and motivations. It seeks to answer important career-related questions
      such as:
    </PrintBody>
    <PrintBody as="ul" style={{ listStyle: 'disc', paddingLeft: 22 }}>
      {PARENT_QUESTIONS.map(question => (
        <li key={question}>{question}</li>
      ))}
    </PrintBody>
    <PrintBody>
      Based on these insights, the report provides recommendations regarding educational streams,
      career pathways, and developmental priorities.
    </PrintBody>
    <PrintBody>
      Many professionals experience what is commonly known as a &quot;mid-career crisis&quot; — a
      stage where individuals feel disengaged, unfulfilled, or disconnected from their work.
      Often, this occurs when career choices are not aligned with their interests, strengths, or
      preferred ways of working. Such misalignment can contribute to reduced motivation, lower
      learning agility, burnout, frustration, and career stagnation.
    </PrintBody>
    <PrintBody>
      We believe that most skills can be developed through learning, practice, and experience.
      Therefore, identifying a suitable direction early enables students to focus their efforts on
      developing the right competencies and making purposeful educational choices. The objective
      is not to predict success or failure, but to provide a career compass that helps students
      make more informed decisions about their future.
    </PrintBody>
  </>
);

// Its own page, as in the reference (and so both sheets carry a page number).
export const PrintStudentLetterPage: React.FC<PrintAboutPageProps> = ({ gradeClass }) => (
  <PrintPageChrome gradeClass={gradeClass}>
    <PrintSectionTitle as="h3" data-toc="student" style={{ fontSize: '14px' }}>
      TO THE STUDENT
    </PrintSectionTitle>
    <PrintBody>
      This report is designed to help you understand yourself better from a career perspective.
    </PrintBody>
    <PrintBody>
      It does not tell you who you are as a person, nor does it decide what you must become.
      Instead, it helps you discover your interests, strengths, learning preferences, and work
      styles so that you can make better decisions about your future.
    </PrintBody>
    <PrintBody>
      Think of this report as a compass rather than a map. It points you in a direction that is
      likely to suit you, but the journey and the destination will ultimately be shaped by your
      choices, effort, learning, and experiences.
    </PrintBody>
    <PrintBody>
      When you understand what motivates you and where your natural strengths lie, it becomes
      easier to choose the right subjects, educational pathways, and career opportunities.
      Learning becomes more meaningful when you understand how it connects to your future goals.
    </PrintBody>
    <PrintBody>
      The more your education, interests, abilities, and career choices are aligned, the greater
      the likelihood that you will enjoy your work, continue learning, and create a meaningful
      impact throughout your professional life.
    </PrintBody>
    <PrintBody>
      Your career journey is not about becoming what others expect you to be; it is about
      discovering where your strengths, interests, values, and opportunities come together to
      create a fulfilling future.
    </PrintBody>
    <PrintBody>
      We wish you the very best as you take the next steps in your unique career journey.
    </PrintBody>
  </PrintPageChrome>
);

export const PrintAboutPage: React.FC<PrintAboutPageProps> = ({ gradeClass }) => (
  <PrintPageChrome gradeClass={gradeClass}>
    <PrintSectionTitle>What is Career kREATE Report</PrintSectionTitle>
    <PrintSectionSubtitle>Discover · Decide · Design</PrintSectionSubtitle>
    <PrintSectionRule />

    <PrintBody>
      Career kREATE is a report that helps you make intentional decisions about your future -
      helping you find a career you love, that you&apos;re good at, and that the world is
      willing to pay for. It offers insights into the streams and career paths where you&apos;re
      likely to find greater engagement, satisfaction, and opportunities for success, based on
      how you tend to respond to different learning, work, and career-related situations.
    </PrintBody>
    <PrintBody>
      The report is NOT judging your character or personality, labelling you as good or bad,
      predicting success or failure or restricting future possibilities.
    </PrintBody>

    {isClass1112(gradeClass) && (
      <PrintSectionTitle as="h3" data-toc="how" style={{ fontSize: '14px' }}>
        How we look at Career
      </PrintSectionTitle>
    )}

    <PrintTable>
      <thead>
        <tr>
          <th>Assessment Area</th>
          <th>What It Measures</th>
          <th>What It Does NOT Measure</th>
        </tr>
      </thead>
      <tbody>
        {HOW_WE_LOOK_ROWS.map(row => (
          <tr key={row.area}>
            <td>{row.area}</td>
            <td>{row.measures}</td>
            <td>{row.notMeasures}</td>
          </tr>
        ))}
      </tbody>
    </PrintTable>

    {isClass1112(gradeClass) ? <SeniorParentLetter /> : (
      <>
    <PrintSectionTitle as="h3" style={{ fontSize: '14px', marginTop: '18px' }}>
      TO THE PARENT
    </PrintSectionTitle>
    <PrintBody>
      This report is not an evaluation of your child&apos;s character, personality, or personal
      worth. It is a career-development report designed to understand how your child naturally
      approaches learning, work, decision-making, and career-related situations. Based on these
      insights, the report provides recommendations regarding educational streams, career
      pathways, and developmental priorities. We believe that most skills can be developed
      through learning, practice, and experience — the objective is not to predict success or
      failure, but to provide a career compass that helps students make more informed decisions
      about their future.
    </PrintBody>

    <PrintSectionTitle as="h3" style={{ fontSize: '14px', marginTop: '18px' }}>
      TO THE STUDENT
    </PrintSectionTitle>
    <PrintBody>
      This report is designed to help you understand yourself better from a career perspective.
      Think of it as a compass rather than a map — it points you in a direction that is likely
      to suit you, but the journey and the destination will ultimately be shaped by your
      choices, effort, learning, and experiences. We wish you the very best as you take the next
      steps in your unique career journey.
    </PrintBody>
      </>
    )}
  </PrintPageChrome>
);
