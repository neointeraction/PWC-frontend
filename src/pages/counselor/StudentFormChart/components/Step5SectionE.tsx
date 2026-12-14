import React from 'react';
import { RiAddLine, RiDeleteBinLine, RiEditLine } from 'react-icons/ri';
import { Button } from '@/components/Button';
import { Modal } from '@/components/Modal';
import {
  CounsellorFormChartData,
  RoadmapGridData,
  RoadmapTask,
  RoadmapTasks,
  ROADMAP_SENIOR_COLUMNS,
  roadmapColumnsFor,
  roadmapCellTasks,
  RoadmapSection,
  taskText,
  taskFromText,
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
  className?: string;
}

// FormTextarea plus a print-only copy of its text, so long entries aren't clipped in the PDF.
const RoadmapTextarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = props => (
  <>
    <FormTextarea {...props} />
    <PrintTextValue>{props.value || '—'}</PrintTextValue>
  </>
);

const emptyTasks = (): RoadmapTasks => ({ skillsActivitiesHabits: [], certificationsProjectsCompetitions: [] });

const iconBtn: React.CSSProperties = {
  border: 'none',
  background: 'none',
  cursor: 'pointer',
  padding: 2,
  display: 'inline-flex',
  alignItems: 'center',
};

// Class 9-10 NOW column: the three items are task lists (category = Career Portfolio tab).
const NOW_CELLS = [
  { category: 'skills', label: 'Skills to Build' },
  { category: 'activities', label: 'Activities to Join' },
  { category: 'achievements', label: 'Habits to Develop' },
];
// Skills / Activities / Habits show the task's description (title as fallback); the rest show the title.
const shownText = (t: RoadmapTask) => {
  const desc = t.actionPlan.split('\n').slice(t.actionPlan.split('\n')[0].trim() === t.title.trim() ? 1 : 0).join('\n').trim();
  return ['skills', 'activities', 'achievements'].includes(t.category ?? '') && desc ? desc : t.title;
};
const nowTasks = (tasks: RoadmapTasks, category: string) =>
  tasks.skillsActivitiesHabits.filter(t => t.category === category && !t.cell && t.title.trim());

// Title input + (optional) description textarea. Stored as one text value: the first line is
// the title and the rest is the description, matching the chart's task format.
const TaskFields: React.FC<{ text: string; onChange: (text: string) => void }> = ({
  text,
  onChange,
}) => {
  const [first = '', ...rest] = text.split('\n');
  const description = rest.join('\n');
  const join = (title: string, desc: string) => (desc ? `${title}\n${desc}` : title);
  return (
    <>
      <RoadmapCellLabel>Task Title</RoadmapCellLabel>
      <FormInput
        value={first}
        onChange={e => onChange(join(e.target.value.replace(/\n/g, ' '), description))}
        placeholder="Task title"
      />
      <RoadmapCellLabel>Task Description</RoadmapCellLabel>
      <RoadmapTextarea
        value={description}
        onChange={e => onChange(join(first, e.target.value))}
        placeholder="Add details..."
      />
    </>
  );
};

interface NowDraft {
  id: string;
  category: string;
  text: string;
  tags: string;
  isNew: boolean;
}

interface Draft {
  id: string;
  cell: RoadmapSection;
  text: string;
  tags: string;
  isNew: boolean;
}

const emptyTasksFrom = (t: RoadmapTasks | undefined): RoadmapTasks => t ?? emptyTasks();

// Class 11/12 roadmap: a column per phase (Class 11 hidden for Class 12 students), four sections each. Each section lists its entries as
// bullets (edit / delete beside each); "+" on a section opens a popup to add one.
const SeniorRoadmapGrid: React.FC<{ tasks: RoadmapTasks; onChange: (t: RoadmapTasks) => void; className?: string }> = ({
  tasks,
  onChange,
  className,
}) => {
  const columns = roadmapColumnsFor(className);
  const isReadOnly = useIsReadOnly();
  const [draft, setDraft] = React.useState<Draft | null>(null);

  const openNew = (cell: RoadmapSection) =>
    setDraft({ id: `task-${Date.now()}`, cell, text: '', tags: '', isNew: true });
  const openEdit = (t: RoadmapTask) =>
    setDraft({ id: t.id, cell: t.cell as RoadmapSection, text: taskText(t), tags: t.tags, isNew: false });
  const remove = (id: string) =>
    onChange({
      skillsActivitiesHabits: tasks.skillsActivitiesHabits.filter(t => t.id !== id),
      certificationsProjectsCompetitions: tasks.certificationsProjectsCompetitions.filter(t => t.id !== id),
    });
  const save = () => {
    if (!draft) return;
    const { title, actionPlan } = taskFromText(draft.text);
    if (!title) return;
        // Each field lands in a Career Portfolio tab, where the student tracks its status.
    const category = draft.cell.endsWith('Skills')
      ? 'skills'
      : draft.cell.endsWith('Activities')
        ? 'activities'
        : draft.cell.endsWith('Exams')
          ? 'competitions'
          : 'achievements';
    const row: RoadmapTask = {
      id: draft.id,
      title,
      actionPlan,
      tags: draft.tags,
      cell: draft.cell,
      category,
    };
    const rest: RoadmapTasks = {
      skillsActivitiesHabits: tasks.skillsActivitiesHabits.filter(t => t.id !== draft.id),
      certificationsProjectsCompetitions: tasks.certificationsProjectsCompetitions.filter(t => t.id !== draft.id),
    };
    const key: keyof RoadmapTasks =
      category === 'competitions' ? 'certificationsProjectsCompetitions' : 'skillsActivitiesHabits';
    const existing = tasks[key].findIndex(t => t.id === draft.id);
    onChange({
      ...rest,
      [key]: existing >= 0 ? tasks[key].map(t => (t.id === draft.id ? row : t)) : [...rest[key], row],
    });
    setDraft(null);
  };

  // Exams / Next Step are one free-text box per cell (first line = title), edited in place.
  const isInlineCell = (cell: string) => cell.endsWith('Exams') || cell.endsWith('NextStep');
  const setInline = (cell: RoadmapSection, text: string) => {
    const existing = roadmapCellTasks(tasks, cell);
    const base: RoadmapTasks = {
      skillsActivitiesHabits: tasks.skillsActivitiesHabits.filter(t => t.cell !== cell),
      certificationsProjectsCompetitions: tasks.certificationsProjectsCompetitions.filter(t => t.cell !== cell),
    };
    if (!text.trim()) return onChange(base);
    const { title, actionPlan } = taskFromText(text.replace(/^\s+/, ''));
    const category = cell.endsWith('Exams') ? 'competitions' : 'achievements';
    const row: RoadmapTask = {
      id: existing[0]?.id ?? `task-${cell}`,
      title,
      actionPlan,
      tags: existing[0]?.tags ?? '',
      cell,
      category,
    };
    const key: keyof RoadmapTasks =
      category === 'competitions' ? 'certificationsProjectsCompetitions' : 'skillsActivitiesHabits';
    onChange({ ...base, [key]: [...base[key], row] });
  };

  const rows = [0, 1, 2, 3, 4];
  return (
    <>
      <SectionBlock>
        <SectionBlockTitle>Strategic Roadmap</SectionBlockTitle>
        <Roadmap3x3Grid style={{ gridTemplateColumns: `repeat(${columns.length}, 1fr)` }}>
          {columns.map(col => (
            <RoadmapColumnHeader key={col.label}>{col.label}</RoadmapColumnHeader>
          ))}
          {rows.map(i =>
            columns.map(col => {
              const { cell, label } = col.cells[i];
              const items = roadmapCellTasks(tasks, cell);
              return (
                <RoadmapCell key={cell}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <RoadmapCellLabel>{label}</RoadmapCellLabel>
                    {!isReadOnly && !isInlineCell(cell) && (
                      <button type="button" aria-label={`Add to ${label}`} title="Add" style={{ ...iconBtn, color: '#5B2A86' }} onClick={() => openNew(cell)}>
                        <RiAddLine size={20} />
                      </button>
                    )}
                  </div>
                  {isInlineCell(cell) ? (
                    <RoadmapTextarea
                      value={items.map(t => taskText(t)).join('\n\n')}
                      onChange={e => setInline(cell, e.target.value)}
                      placeholder="Add details..."
                      disabled={isReadOnly}
                    />
                  ) : items.length ? (
                    <ul style={{ margin: 0, paddingLeft: 18 }}>
                      {items.map(t => (
                        <li key={t.id}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                            {shownText(t)}
                            {!isReadOnly && (
                              <>
                                <button type="button" aria-label="Edit" title="Edit" style={{ ...iconBtn, color: '#4B5563' }} onClick={() => openEdit(t)}>
                                  <RiEditLine size={15} />
                                </button>
                                <button type="button" aria-label="Delete" title="Delete" style={{ ...iconBtn, color: '#B91C1C' }} onClick={() => remove(t.id)}>
                                  <RiDeleteBinLine size={15} />
                                </button>
                              </>
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div style={{ color: '#9CA3AF' }}>—</div>
                  )}
                </RoadmapCell>
              );
            })
          )}
        </Roadmap3x3Grid>
      </SectionBlock>

      <Modal
        isOpen={!!draft && !isReadOnly}
        onClose={() => setDraft(null)}
        title={draft ? `${draft.isNew ? 'Add' : 'Edit'} · ${(() => { const col = ROADMAP_SENIOR_COLUMNS.find(c => c.cells.some(x => x.cell === draft.cell)); return col ? `${col.label} · ${col.cells.find(x => x.cell === draft.cell)?.label}` : ''; })()}` : ''}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDraft(null)}>Cancel</Button>
            <Button onClick={save} disabled={!draft || !draft.text.split("\n")[0].trim()}>
              {draft?.isNew ? 'Add' : 'Save'}
            </Button>
          </>
        }
      >
        {draft && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <TaskFields
              text={draft.text}
              onChange={text => setDraft({ ...draft, text })}
            />
          </div>
        )}
      </Modal>
    </>
  );
};

export const Step5SectionE: React.FC<Step5SectionEProps> = ({
  data,
  onChangeGrid,
  isSenior = false,
  className,
}) => {
  const { roadmapGrid } = data;
  const isReadOnly = useIsReadOnly();
  const [nowDraft, setNowDraft] = React.useState<NowDraft | null>(null);
  const allTasks = emptyTasksFrom(roadmapGrid.tasks);
  const setTasks = (tasks: RoadmapTasks) => onChangeGrid({ tasks });
  const removeNow = (id: string) =>
    setTasks({ ...allTasks, skillsActivitiesHabits: allTasks.skillsActivitiesHabits.filter(t => t.id !== id) });
  const saveNow = () => {
    if (!nowDraft) return;
    const { title, actionPlan } = taskFromText(nowDraft.text);
    if (!title) return;
    const row: RoadmapTask = { id: nowDraft.id, title, actionPlan, tags: nowDraft.tags, category: nowDraft.category };
    const list = allTasks.skillsActivitiesHabits;
    setTasks({
      ...allTasks,
      skillsActivitiesHabits: list.some(t => t.id === row.id) ? list.map(t => (t.id === row.id ? row : t)) : [...list, row],
    });
    setNowDraft(null);
  };
  const renderNowCell = (category: string) => {
    const label = NOW_CELLS.find(c => c.category === category)!.label;
    const items = nowTasks(allTasks, category);
    return (
      <RoadmapCell>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <RoadmapCellLabel>{label}</RoadmapCellLabel>
          {!isReadOnly && (
            <button
              type="button"
              aria-label={`Add to ${label}`}
              title="Add"
              style={{ ...iconBtn, color: '#5B2A86' }}
              onClick={() => setNowDraft({ id: `task-${Date.now()}`, category, text: '', tags: '', isNew: true })}
            >
              <RiAddLine size={20} />
            </button>
          )}
        </div>
        {items.length ? (
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {items.map(t => (
              <li key={t.id}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  {shownText(t)}
                  {!isReadOnly && (
                    <>
                      <button type="button" aria-label="Edit" title="Edit" style={{ ...iconBtn, color: '#4B5563' }}
                        onClick={() => setNowDraft({ id: t.id, category, text: taskText(t), tags: t.tags, isNew: false })}>
                        <RiEditLine size={15} />
                      </button>
                      <button type="button" aria-label="Delete" title="Delete" style={{ ...iconBtn, color: '#B91C1C' }} onClick={() => removeNow(t.id)}>
                        <RiDeleteBinLine size={15} />
                      </button>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div style={{ color: '#9CA3AF' }}>—</div>
        )}
      </RoadmapCell>
    );
  };

  if (isSenior) {
    return (
      <>
        <StepHeaderCard>
          <StepHeaderTitle>Roadmap</StepHeaderTitle>
        </StepHeaderCard>

        <SeniorRoadmapGrid
          tasks={emptyTasksFrom(roadmapGrid.tasks)}
          onChange={tasks => onChangeGrid({ tasks })}
          className={className}
        />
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
          {renderNowCell('skills')}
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
          {renderNowCell('activities')}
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
          {renderNowCell('achievements')}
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

      <Modal
        isOpen={!!nowDraft && !isReadOnly}
        onClose={() => setNowDraft(null)}
        title={nowDraft ? `${nowDraft.isNew ? 'Add' : 'Edit'} · ${NOW_CELLS.find(c => c.category === nowDraft.category)?.label ?? ''}` : ''}
        footer={
          <>
            <Button variant="secondary" onClick={() => setNowDraft(null)}>Cancel</Button>
            <Button onClick={saveNow} disabled={!nowDraft || !nowDraft.text.split("\n")[0].trim()}>
              {nowDraft?.isNew ? 'Add' : 'Save'}
            </Button>
          </>
        }
      >
        {nowDraft && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <TaskFields
              text={nowDraft.text}
              onChange={text => setNowDraft({ ...nowDraft, text })}
            />
          </div>
        )}
      </Modal>
    </>
  );
};
