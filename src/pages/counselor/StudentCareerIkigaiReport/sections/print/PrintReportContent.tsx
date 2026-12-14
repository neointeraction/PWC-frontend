import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { StudentCareerIkigaiReportData } from '@/types/studentIkigaiReport.types';
import { CounsellorChartResponse } from '@/types/counsellorChart.types';
import { ScriBandGuidance } from '@/types';
import { getReportNotes } from '@/services/counsellorChart.service';
import {
  PrintRoot,
  PrintPageSetup,
  PRINT_PAGE_HEIGHT_MM,
  PRINT_PAGE_WIDTH_MM,
  PRINT_PAGE_VERTICAL_PADDING_PX,
  PRINT_BACKGROUND_IMAGES,
} from '../../StudentCareerIkigaiReportPage.print.styles';
import { PrintCoverPage } from './PrintCoverPage';
import { PrintBackCoverPage } from './PrintBackCoverPage';
import { PrintRunningHeader } from './PrintPageChrome';
import { PrintTocPage } from './PrintTocPage';
import { PrintAboutPage, PrintStudentLetterPage } from './PrintAboutPage';
import { PrintChampionProfilePage } from './PrintChampionProfilePage';
import { PrintTraitMapPage } from './PrintTraitMapPage';
import { PrintReliabilityPage } from './PrintReliabilityPage';
import { PrintStreamFitPage } from './PrintStreamFitPage';
import { PrintGraduationPathwaysPage } from './PrintGraduationPathwaysPage';
import { PrintEducationPathwaysPage } from './PrintEducationPathwaysPage';
import { PrintCareerCompassPage } from './PrintCareerCompassPage';
import { PrintKreateBlueprintPage } from './PrintKreateBlueprintPage';
import { NoteEntry } from './PrintInsightsSection';
import {
  PrintSeniorStreamFitPage,
  PrintSeniorGraduationPage,
  PrintSeniorCareerCompassPage,
  PrintSeniorBlueprintPage,
} from './PrintSeniorPages';
import { isClass1112 } from '@/utils/classBand';
import { SENIOR_GRADUATION_NOTE_CODES, SENIOR_STREAM_NOTE_CODES } from '../seniorNoteCodes';
import type { RoadmapTasks } from '@/mocks/studentFormChart.mock';

interface PrintReportContentProps {
  reportData: StudentCareerIkigaiReportData;
  counsellorChart: CounsellorChartResponse | undefined;
  scriBandGuidance: ScriBandGuidance[] | undefined;
  // Runs the pagination measurement immediately on mount instead of waiting for the
  // browser's `beforeprint` event, and calls onMeasured once done. Needed for the headless
  // report-PDF render (see PrintReportOnlyPage): Puppeteer's page.pdf() applies print CSS
  // but — unlike a real "Download as PDF"/Ctrl+P — never fires beforeprint/afterprint, a
  // long-standing Chromium limitation (those events are tied to the print-UI flow, not the
  // printToPDF command), so this render needs its own trigger.
  autoMeasureOnMount?: boolean;
  onMeasured?: () => void;
}

const groupNotesByPrefix = (notes: Record<string, string> | undefined) => {
  const groups: Record<string, NoteEntry[]> = {};
  Object.entries(notes ?? {}).forEach(([code, body]) => {
    if (!body || !body.trim()) return;
    const prefix = code[0];
    (groups[prefix] ??= []).push({ code, body });
  });
  Object.values(groups).forEach(list => list.sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true })));
  return groups;
};

// Kept alive for the page's lifetime so the images stay in the browser's memory cache —
// the print layout's CSS backgrounds then paint from it instantly instead of starting a
// fetch that the print snapshot (Ctrl+P, or Puppeteer's page.pdf()) won't wait for.
const preloadedBackgrounds: HTMLImageElement[] = [];
const preloadPrintBackgrounds = () =>
  Promise.all(
    PRINT_BACKGROUND_IMAGES.map(src => {
      let img = preloadedBackgrounds.find(existing => existing.src.endsWith(src));
      if (!img) {
        img = new Image();
        img.src = src;
        preloadedBackgrounds.push(img);
      }
      // A failed image shouldn't block the PDF — it just prints without that artwork.
      return img.decode().catch(() => undefined);
    }),
  );

const MM_TO_PX = 96 / 25.4;
// PRINT_PAGE_VERTICAL_PADDING_PX: PrintPage's top + bottom padding, repeated on every
// physical page a section spills onto (box-decoration-break: clone) — so it eats into each
// continuation page's usable height.

// Every PrintPage starts on a fresh sheet (break-after: page), but a long one (e.g. a big
// colleges table or insights list) spills onto more than one — so a fixed "one section =
// one page" numbering drifts. Height alone isn't enough either: a row or card that can't be
// split moves whole to the next sheet, leaving a gap behind. measureSection replays that on
// the off-screen layout, and returns the section's sheet count plus the sheet (0-based) each
// [data-toc] heading lands on.
interface SectionMeasure {
  pages: number;
  marks: Record<string, number>;
}

// Boxes the browser won't split across sheets, in document order.
const unbreakableBoxes = (parent: Element, usable: number): HTMLElement[] =>
  Array.from(parent.children).flatMap(child => {
    if (!(child instanceof HTMLElement) || child.tagName === 'THEAD') return [];
    const style = getComputedStyle(child);
    if (style.position === 'absolute') return [];
    const height = child.getBoundingClientRect().height;
    const isWhole =
      child.tagName === 'TR' ||
      style.breakInside.startsWith('avoid') ||
      // Short leaf blocks (headings, single lines) move as one.
      (child.children.length === 0 && height <= 40);
    return isWhole && height <= usable ? [child] : unbreakableBoxes(child, usable);
  });

const measureSection = (section: HTMLElement, usable: number): SectionMeasure => {
  const sectionBox = section.getBoundingClientRect();
  const contentTop = sectionBox.top + parseFloat(getComputedStyle(section).paddingTop);
  const marks: Record<string, number> = {};
  const headerPage = new Map<HTMLTableElement, number>();
  let shift = 0; // gap added so far by boxes pushed to the next sheet

  unbreakableBoxes(section, usable).forEach(el => {
    const table = el.tagName === 'TR' ? el.closest('table') : null;
    const headHeight = table?.tHead?.getBoundingClientRect().height ?? 0;
    const box = el.getBoundingClientRect();
    // A table's header travels with its first row.
    const isFirstRow = !!table && (el as HTMLTableRowElement).sectionRowIndex === 0;
    const top = box.top - contentTop - (isFirstRow ? headHeight : 0);
    const bottom = box.bottom - contentTop;
    const sheetEnd = (Math.floor((top + shift + 1) / usable) + 1) * usable;
    if (bottom + shift > sheetEnd + 1) shift = sheetEnd - top;

    const page = Math.floor((top + shift + 1) / usable);
    if (table) {
      // The header row repeats on every sheet the table continues onto.
      const previous = headerPage.get(table);
      if (previous !== undefined && page > previous) shift += headHeight;
      headerPage.set(table, page);
    }
    if (el.dataset.toc) marks[el.dataset.toc] = page;
  });

  const content = sectionBox.height - PRINT_PAGE_VERTICAL_PADDING_PX + shift;
  // Small tolerance so sub-pixel rounding doesn't add a phantom page.
  return { pages: Math.max(1, Math.ceil((content - 2) / usable)), marks };
};

const measureSections = (root: HTMLElement): SectionMeasure[] => {
  const usable = PRINT_PAGE_HEIGHT_MM * MM_TO_PX - PRINT_PAGE_VERTICAL_PADDING_PX;
  const prevStyle = root.getAttribute('style');
  root.setAttribute(
    'style',
    `display:block;position:absolute;left:-100000px;top:0;width:${PRINT_PAGE_WIDTH_MM}mm;visibility:hidden;`,
  );
  root.dataset.measuring = 'true';
  const measures = Array.from(root.children)
    .filter((el): el is HTMLElement => el.tagName === 'SECTION')
    .map(section => measureSection(section, usable));
  delete root.dataset.measuring;
  if (prevStyle === null) root.removeAttribute('style');
  else root.setAttribute('style', prevStyle);
  return measures;
};

// Renders the print/PDF-only view of the kREATE Compass Report, matching the reference
// "Design Destiny" PDF page-for-page. Stays display:none on screen (see PrintRoot) — the
// on-screen dashboard in StudentCareerIkigaiReportPage.tsx is a completely separate tree and
// is unaffected by anything in here.
export const PrintReportContent: React.FC<PrintReportContentProps> = ({
  reportData,
  counsellorChart,
  scriBandGuidance,
  autoMeasureOnMount,
  onMeasured,
}) => {
  const gradeClass = reportData.studentInfo.gradeClass;
  const isSenior = isClass1112(gradeClass);
  const notesByPrefix = groupNotesByPrefix(getReportNotes(counsellorChart));
  const eNotes = (codes: string[]) => notesByPrefix.E?.filter(n => codes.includes(n.code));
  const rootRef = useRef<HTMLDivElement>(null);
  // Physical page each section starts on (index-aligned with the sections below) — null
  // until the first print, when PrintTocPage falls back to one page per section.
  const [sectionStartPages, setSectionStartPages] = useState<number[] | null>(null);
  // Physical page of each [data-toc] heading inside a section (the contents' sub-rows).
  const [headingPages, setHeadingPages] = useState<Record<string, number>>({});

  // `sync`: use flushSync so the DOM reflects sectionStartPages before this call returns —
  // needed for the beforeprint case, where the browser takes its print snapshot immediately
  // after the event handler returns. The auto-measure-on-mount case doesn't need that: it
  // just does a normal setState and waits for the commit via the effect below, since
  // flushSync called synchronously from inside a mount effect trips React's "flushSync was
  // called from inside a lifecycle method" warning (there's no next paint to force yet).
  const runMeasurement = (opts?: { sync?: boolean }) => {
    const root = rootRef.current;
    if (!root) return;
    const sections = Array.from(root.children).filter(
      (el): el is HTMLElement => el.tagName === 'SECTION',
    );
    // Drop the heights set by a previous run first — an inline min-height would otherwise
    // override the measuring reset and inflate every count.
    sections.forEach(section => {
      section.style.minHeight = '';
    });
    const measures = measureSections(root);
    const counts = measures.map(m => m.pages);
    sections.forEach((section, index) => {
      const pages = counts[index] ?? 1;
      // Advance the footer's CSS page counter by the section's full page span, so the
      // footer (on the section's last sheet) shows the page it actually lands on.
      section.style.counterIncrement = `printPage ${pages}`;
      // Stretch the section to exactly its whole sheets, so its bottom edge — where
      // PrintFooter is pinned — is the bottom of its last sheet, not wherever content ends.
      section.style.minHeight = `${pages * PRINT_PAGE_HEIGHT_MM}mm`;
    });
    const starts: number[] = [];
    counts.reduce((page, count) => {
      starts.push(page);
      return page + count;
    }, 1);
    const headings: Record<string, number> = {};
    measures.forEach((m, index) => {
      Object.entries(m.marks).forEach(([name, offset]) => {
        headings[name] = starts[index] + offset;
      });
    });
    const apply = () => {
      setSectionStartPages(starts);
      setHeadingPages(headings);
    };
    if (opts?.sync) flushSync(apply);
    else apply();
  };

  // beforeprint fires for both the "Download as PDF" button and Ctrl/Cmd+P, and runs before
  // the print layout is taken — flushSync makes sure the TOC re-renders in time.
  useEffect(() => {
    const handler = () => runMeasurement({ sync: true });
    window.addEventListener('beforeprint', handler);
    return () => window.removeEventListener('beforeprint', handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Always preload, so the artwork is cached well before a user hits Ctrl+P / Download.
  // The headless render additionally waits for it before measuring (and so before
  // onMeasured signals the PDF service to snapshot).
  useEffect(() => {
    let cancelled = false;
    preloadPrintBackgrounds().then(() => {
      if (!cancelled && autoMeasureOnMount) runMeasurement();
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoMeasureOnMount]);

  // Fires onMeasured only once sectionStartPages has actually committed and re-rendered
  // (not right after calling setState, which merely schedules it) — that's the real
  // signal the print output is final and safe for the PDF service to snapshot.
  useEffect(() => {
    if (autoMeasureOnMount && sectionStartPages) onMeasured?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoMeasureOnMount, sectionStartPages]);

  return (
    <PrintRoot ref={rootRef}>
      <PrintPageSetup />
      {/* First, not last, so the final section keeps PrintPage's :last-child (no trailing
          blank sheet); not a <section>, so the pagination measurement ignores it. */}
      <PrintRunningHeader
        studentName={reportData.studentInfo.studentName}
        gradeClass={gradeClass}
      />
      <PrintCoverPage studentInfo={reportData.studentInfo} />
      <PrintTocPage
        gradeClass={gradeClass}
        isSenior={isSenior}
        sectionStartPages={sectionStartPages}
        headingPages={headingPages}
      />
      <PrintAboutPage gradeClass={gradeClass} />
      {isSenior && <PrintStudentLetterPage gradeClass={gradeClass} />}
      <PrintChampionProfilePage
        studentInfo={reportData.studentInfo}
        studentProfile={reportData.studentProfile}
        notesA={notesByPrefix.A}
        notesB={notesByPrefix.B}
        notesC={notesByPrefix.C}
      />
      <PrintTraitMapPage gradeClass={gradeClass} traits={reportData.traitMap} />
      <PrintReliabilityPage
        gradeClass={gradeClass}
        metrics={reportData.reliability}
        notesF={notesByPrefix.F}
      />
      {isSenior ? (
        <PrintSeniorStreamFitPage gradeClass={gradeClass} data={reportData.streamFit} notesE={eNotes(SENIOR_STREAM_NOTE_CODES)} />
      ) : (
        <PrintStreamFitPage gradeClass={gradeClass} data={reportData.streamFit} />
      )}
      {isSenior ? (
        <PrintSeniorGraduationPage gradeClass={gradeClass} data={reportData.graduation} />
      ) : (
        <PrintGraduationPathwaysPage gradeClass={gradeClass} data={reportData.graduation} />
      )}
      <PrintEducationPathwaysPage
        gradeClass={gradeClass}
        colleges={counsellorChart?.counsellor.collegesTable}
        exams={counsellorChart?.counsellor.entranceExamsTable}
        isSenior={isSenior}
        notesE={isSenior ? eNotes(SENIOR_GRADUATION_NOTE_CODES) : notesByPrefix.E}
      />
      {isSenior ? (
        <>
          <PrintSeniorCareerCompassPage
            gradeClass={gradeClass}
            cards={reportData.careerCompass}
            notesD={notesByPrefix.D}
          />
          <PrintSeniorBlueprintPage
            gradeClass={gradeClass}
            tasks={counsellorChart?.counsellor.roadmapGrid?.tasks as RoadmapTasks | undefined}
            cards={reportData.careerCompass}
            scri={counsellorChart?.counsellor.scri}
            bandGuidance={scriBandGuidance}
            alignmentRating={counsellorChart?.counsellor.alignmentRating}
            notesG={notesByPrefix.G}
          />
        </>
      ) : (
        <>
      <PrintCareerCompassPage
        gradeClass={gradeClass}
        cards={reportData.careerCompass}
        notesD={notesByPrefix.D}
      />
      <PrintKreateBlueprintPage
        gradeClass={gradeClass}
        roadmapGrid={counsellorChart?.counsellor.roadmapGrid}
        scri={counsellorChart?.counsellor.scri}
        bandGuidance={scriBandGuidance}
        alignmentRating={counsellorChart?.counsellor.alignmentRating}
        notesG={notesByPrefix.G}
      />
        </>
      )}
      <PrintBackCoverPage />
    </PrintRoot>
  );
};
