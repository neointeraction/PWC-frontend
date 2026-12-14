import React from 'react';
import { useNavigate } from 'react-router-dom';
import styled, { css } from 'styled-components';
import {
  RiUser3Line,
  RiCompass3Line,
  RiBookmarkLine,
  RiFocus3Line,
  RiBriefcase4Line,
  RiArrowRightSLine,
  RiArrowRightLine,
  RiLightbulbFlashLine,
  RiTeamLine,
  RiBrainLine,
  RiStackLine,
  RiGroupLine,
  RiSeedlingLine,
  RiCheckLine,
  RiTrophyFill,
  RiAddLine,
  RiCloseLine,
  RiGraduationCapLine,
  RiFlag2Line,
  RiFileTextLine,
  RiArrowRightCircleLine,
} from 'react-icons/ri';
import { ROUTES } from '@/constants';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { portfolioService, WishList, Portfolio } from '@/services/portfolio.service';
import { reportsService, SummaryCareerCard } from '@/services/reports.service';
import { useCurrentStudent, useToast } from '@/hooks';
import { getApiErrorMessage } from '@/utils';
import { roadmapColumnsFor } from '@/mocks/studentFormChart.mock';
import { careerService } from '@/services/career.service';
import { PORTFOLIO_CATEGORIES } from '@/pages/student/CareerPortfolioPage/portfolioConfig';

// UI mockup — kREATE Compass summary shown on the student dashboard once the report is
// complete. Pulls from the report mock; Wish List + portfolio counts live in a local store.

const WHO_AM_I = [
  {
    label: 'Career Style',
    title: 'Innovative Thinker',
    icon: <RiLightbulbFlashLine size={22} />,
    text: 'You are at your best when exploring new ideas, solving problems in fresh ways and building things from scratch. You enjoy understanding how systems work.',
  },
  {
    label: 'Personal Signature',
    title: 'Creative Collaborator',
    icon: <RiTeamLine size={22} />,
    text: 'You naturally share ideas, listen to others and bring people together. You do your best work in teams where everyone contributes.',
  },
  {
    label: 'Thinking Mode',
    title: 'Knowledge Agility',
    icon: <RiBrainLine size={22} />,
    text: 'You pick up new skills quickly and adapt when things change. You connect what you learn across subjects to find smart answers.',
  },
];

/* ---------------- styles ---------------- */

const Wrapper = styled.section`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const SectionHead = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;

  h2 {
    margin: 0;
    font-size: 20px;
    font-weight: 700;
    color: ${({ theme }) => theme.colors.text};
  }

  span {
    font-size: 13px;
    color: ${({ theme }) => theme.colors.textSecondary};
  }
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 16px;

  @media (max-width: 1100px) {
    grid-template-columns: 1fr;
  }
`;

const Block = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px;
  border-radius: 10px;
  border: 1px solid #e9ddfb;
  background: linear-gradient(180deg, #faf5ff 0%, #ffffff 60%);
  box-shadow: 0 2px 10px rgba(91, 33, 182, 0.06);
`;

const BlockTitle = styled.h3`
  margin: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 18px;
  font-weight: 700;
  color: #3b0f7a;

  svg {
    color: #6d28d9;
  }
`;

const BlockTitleRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
`;

const Muted = styled.span`
  font-size: 12px;
  font-weight: 500;
  color: ${({ theme }) => theme.colors.textMuted};
`;

/* Who am I */

const TraitRow = styled.div`
  display: grid;
  grid-template-columns: 52px 150px minmax(0, 1fr);
  gap: 14px;
  align-items: center;
  padding: 12px;
  border-radius: 8px;
  background: #fff;
  border: 1px solid #f1e8fd;

  @media (max-width: 640px) {
    grid-template-columns: 44px minmax(0, 1fr);
    p {
      grid-column: 1 / -1;
    }
  }
`;

const TraitIcon = styled.div`
  width: 48px;
  height: 48px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #6d28d9;
  background: #f3e8ff;
  border: 2px solid #e9d5ff;
`;

const TraitLabel = styled.div`
  span {
    display: block;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: ${({ theme }) => theme.colors.textMuted};
  }
  strong {
    display: block;
    margin-top: 2px;
    font-size: 15px;
    color: #5b21b6;
  }
`;

const TraitText = styled.p`
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: ${({ theme }) => theme.colors.textSecondary};
`;

/* Career directions + wish list */

const CardPair = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;

  @media (max-width: 640px) {
    grid-template-columns: 1fr;
  }
`;

const CareerCard = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border-radius: 8px;
  background: #fff;
  border: 1px solid #f1e8fd;
`;

const CardTopRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
`;

const Tag = styled.span<{ $tone?: 'purple' | 'green' }>`
  padding: 3px 10px;
  font-size: 11px;
  font-weight: 700;
  border-radius: 999px;
  ${({ $tone }) =>
    $tone === 'green'
      ? css`
          color: #15803d;
          background: #dcfce7;
        `
      : css`
          color: #fff;
          background: linear-gradient(90deg, #5b21b6, #7c3aed);
        `}
`;

const CareerHead = styled.div`
  display: flex;
  gap: 10px;
  align-items: center;
`;

const CareerRole = styled.div`
  font-size: 14px;
  font-weight: 700;
  line-height: 1.3;
  color: #5b21b6;
`;

const MetaList = styled.dl`
  margin: 0;
  display: grid;
  grid-template-columns: 70px minmax(0, 1fr);
  gap: 4px 8px;
  font-size: 11px;

  dt {
    font-weight: 700;
    color: ${({ theme }) => theme.colors.text};
  }
  dd {
    margin: 0;
    color: ${({ theme }) => theme.colors.textSecondary};
  }
`;

const EmptyWish = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border-radius: 8px;
  border: 1.5px dashed #d8b4fe;
  background: #fdfaff;
`;

interface WishPick {
  cluster: string;
  industry: string;
  domain: string;
  role: string;
}
const EMPTY_PICK: WishPick = { cluster: '', industry: '', domain: '', role: '' };

const TASK_CATEGORIES = ['skills', 'activities', 'achievements'];
// Class 11/12 roadmap: phase headers, and the five sub-headings shown under the selected one.
const PHASE_ICONS = { class11: RiFocus3Line, class12: RiGraduationCapLine, after: RiFlag2Line };
const SENIOR_FIELDS = [
  { suffix: 'Skills', label: 'Skills', Icon: RiStackLine, color: '#6d28d9', bg: '#f5f3ff' },
  { suffix: 'Activities', label: 'Activities', Icon: RiGroupLine, color: '#2563eb', bg: '#eff6ff' },
  { suffix: 'Habits', label: 'Habits', Icon: RiSeedlingLine, color: '#16a34a', bg: '#f0fdf4' },
  { suffix: 'Exams', label: 'Entrance Exams', Icon: RiFileTextLine, color: '#c2410c', bg: '#fff7ed' },
  { suffix: 'NextStep', label: 'Next Step', Icon: RiArrowRightCircleLine, color: '#0f766e', bg: '#f0fdfa' },
];

const WishSelect = styled.select`
  width: 100%;
  padding: 8px 10px;
  font: inherit;
  font-size: 12px;
  border-radius: 6px;
  border: 1px solid ${({ theme }) => theme.colors.border};
  background: #fff;
  color: ${({ theme }) => theme.colors.text};
`;

const SmallIconBtn = styled.button`
  width: 24px;
  height: 24px;
  border: none;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.colors.textMuted};
  background: ${({ theme }) => theme.colors.surfaceHover};
  cursor: pointer;

  &:hover {
    color: ${({ theme }) => theme.colors.danger};
  }
`;

/* Roadmap */

const RoadmapCols = styled.div<{ $count: number }>`
  display: grid;
  grid-template-columns: repeat(${({ $count }) => $count}, minmax(0, 1fr));
  gap: 10px;

  @media (max-width: 640px) {
    grid-template-columns: 1fr;
  }
`;

const RoadmapCol = styled.div<{ $color: string; $bg: string }>`
  padding: 10px;
  border-radius: 8px;
  background: ${({ $bg }) => $bg};

  h4 {
    margin: 0 0 8px;
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    font-weight: 700;
    color: ${({ $color }) => $color};
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  li {
    display: flex;
    gap: 6px;
    font-size: 12px;
    line-height: 1.4;
    color: ${({ theme }) => theme.colors.text};

    svg {
      flex-shrink: 0;
      margin-top: 2px;
      color: ${({ $color }) => $color};
    }
  }
`;

const PhaseTabs = styled.div`
  display: flex;
`;

// Chevron-shaped step header; every tab after the first is notched to nest into the previous one.
const PhaseTab = styled.button<{ $active: boolean }>`
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 18px;
  border: none;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  color: ${({ $active }) => ($active ? '#fff' : '#3b0f7a')};
  background: ${({ $active }) => ($active ? 'linear-gradient(90deg, #3b0f7a, #7c3aed)' : '#ede9fe')};
  clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%, 14px 50%);

  & + & {
    margin-left: -8px;
  }

  &:first-child {
    border-radius: 8px 0 0 8px;
    clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%);
  }

  &:focus-visible {
    text-decoration: underline;
  }

  svg {
    flex-shrink: 0;
  }
`;

const FieldGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 10px;
`;

const FieldCard = styled.div<{ $color: string; $bg: string }>`
  padding: 10px;
  border-radius: 8px;
  background: ${({ $bg }) => $bg};

  h4 {
    margin: 0 0 8px;
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 700;
    color: ${({ $color }) => $color};
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  li {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px;
    border-radius: 8px;
    background: #fff;
    font-size: 12px;
    line-height: 1.4;
    color: ${({ theme }) => theme.colors.text};
    overflow-wrap: anywhere;

    svg {
      flex-shrink: 0;
      color: ${({ $color }) => $color};
    }
  }
`;

/* Portfolio */

const TileGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
`;

const Tile = styled.button`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 12px 8px;
  border-radius: 8px;
  border: 1px solid #f1e8fd;
  background: #fff;
  cursor: pointer;
  font: inherit;
  transition: all 0.15s ease;

  svg {
    color: #6d28d9;
  }
  strong {
    font-size: 13px;
    color: ${({ theme }) => theme.colors.text};
  }
  span {
    font-size: 11px;
    color: ${({ theme }) => theme.colors.textMuted};
  }

  &:hover {
    border-color: #c4b5fd;
    box-shadow: 0 4px 12px rgba(91, 33, 182, 0.12);
    transform: translateY(-1px);
  }
`;

const PortfolioFooter = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: auto;
`;

const TrophyArt = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  color: #f59e0b;
  background: radial-gradient(circle, #fef3c7 0%, #fde68a 100%);
`;

const ViewPortfolioBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  border: none;
  border-radius: 999px;
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  color: #fff;
  cursor: pointer;
  background: linear-gradient(90deg, #4c1d95, #7c3aed);
  transition: box-shadow 0.15s ease;

  &:hover {
    box-shadow: 0 6px 16px rgba(91, 33, 182, 0.35);
  }
`;

/* ---------------- component ---------------- */

export const CompassOverview: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { data: me } = useCurrentStudent();

  // /summary (not /assessment) — fetching the full report as a student closes their case.
  const { data: summary } = useQuery({
    queryKey: ['student-report-summary', me?.id],
    queryFn: () => reportsService.getStudentSummary(me!.id),
    enabled: !!me?.id,
    staleTime: 60_000,
  });
  const careerCompass: SummaryCareerCard[] = summary?.topCareers ?? [];
  // Career Style + Personal Signature come from the report; Thinking Mode has no summary
  // field yet, so it (and the placeholder copy while loading) stays as defined in WHO_AM_I.
  const dcs = summary?.championProfile?.dominantCareerStyle;
  const dps = summary?.championProfile?.dominantPersonalityStyle;
  const whoAmI = WHO_AM_I.map(t =>
    t.label === 'Career Style' && dcs
      ? { ...t, title: dcs.style, text: dcs.explanation || dcs.description }
      : t.label === 'Personal Signature' && dps
        ? { ...t, title: dps.style, text: dps.explanation || dps.description }
        : t
  );

  const { data: portfolio } = useQuery({
    queryKey: ['student-portfolio'],
    queryFn: portfolioService.get,
  });
  const items = portfolio?.items ?? [];
  const wishList: WishList = portfolio?.wishList ?? ['', ''];
  const wishMutation = useMutation({
    mutationFn: portfolioService.setWishList,
    onMutate: async next => {
      await queryClient.cancelQueries({ queryKey: ['student-portfolio'] });
      const prev = queryClient.getQueryData<Portfolio>(['student-portfolio']);
      if (prev) queryClient.setQueryData<Portfolio>(['student-portfolio'], { ...prev, wishList: next });
      return { prev };
    },
    onError: (err, _next, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['student-portfolio'], ctx.prev);
      toast.error('Could not update wish list', getApiErrorMessage(err));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['student-portfolio'] }),
  });
  const setWish = (slot: 0 | 1, cardKey: string) => {
    const next: WishList = [...wishList] as WishList;
    next[slot] = cardKey;
    wishMutation.mutate(next);
  };

  // Class 11/12 show the chart's phases (Class 11 is skipped for Class 12 students).
  const isSenior = /\b(11|12|XI|XII)\b/i.test(me?.division?.className ?? '');
  const seniorColumns = roadmapColumnsFor(me?.division?.className);
  // The first column is the student's current year, so it opens by default.
  const [phaseKey, setPhaseKey] = React.useState('');
  const phase = seniorColumns.find(c => c.key === phaseKey) ?? seniorColumns[0];
  const directions = careerCompass.slice(0, 2);

  // Wish list can be any career in the library, picked cluster → industry → domain → role.
  const { data: library = [] } = useQuery({
    queryKey: ['career-library-all'],
    queryFn: () => careerService.getJobRoles(),
    staleTime: 5 * 60_000,
  });
  const cardKeyOf = (c: { industry: string; domain: string; jobRole: string }) =>
    [c.industry, c.domain, c.jobRole].map(p => (p ?? '').trim().toLowerCase()).join('|');
  const resolveWish = (key: string): SummaryCareerCard | undefined => {
    if (!key) return undefined;
    const top = careerCompass.find(c => c.cardKey === key);
    if (top) return top;
    const lib = library.find(c => cardKeyOf(c) === key);
    return lib
      ? { cardKey: key, role: lib.jobRole, cluster: lib.careerCluster, industry: lib.industry, domain: lib.domain, level: '' }
      : undefined;
  };
  // Top matches carry their own level; any other career falls back to its domain's fit level.
  const levelFor = (key: string) =>
    careerCompass.find(c => c.cardKey === key)?.level ||
    summary?.domainLevels?.[key.split('|').slice(0, 2).join('|')] ||
    '';
  const [picks, setPicks] = React.useState<[WishPick, WishPick]>([{ ...EMPTY_PICK }, { ...EMPTY_PICK }]);
  const setPick = (slot: 0 | 1, level: keyof WishPick, value: string) =>
    setPicks(prev => {
      const next = [...prev] as [WishPick, WishPick];
      const order: (keyof WishPick)[] = ['cluster', 'industry', 'domain', 'role'];
      const cur = { ...next[slot], [level]: value };
      order.slice(order.indexOf(level) + 1).forEach(k => (cur[k] = ''));
      next[slot] = cur;
      return next;
    });
  const pickOptions = (slot: 0 | 1, level: keyof WishPick): string[] => {
    const p = picks[slot];
    const rows = library.filter(
      c =>
        (level === 'cluster' || c.careerCluster === p.cluster) &&
        (level === 'cluster' || level === 'industry' || c.industry === p.industry) &&
        (level !== 'role' || c.domain === p.domain)
    );
    const vals = rows.map(c =>
      level === 'cluster' ? c.careerCluster : level === 'industry' ? c.industry : level === 'domain' ? c.domain : c.jobRole
    );
    return Array.from(new Set(vals)).sort((a, b) => a.localeCompare(b));
  };
  const choosePick = (slot: 0 | 1, role: string) => {
    const p = picks[slot];
    const match = library.find(
      c => c.careerCluster === p.cluster && c.industry === p.industry && c.domain === p.domain && c.jobRole === role
    );
    if (!match) return;
    const key = cardKeyOf(match);
    if (key === wishList[slot === 0 ? 1 : 0]) {
      toast.error('Already on your wish list', 'Pick a different career for this slot.');
      return;
    }
    setPick(slot, 'role', role);
    setWish(slot, key);
    setPicks(prev => {
      const next = [...prev] as [WishPick, WishPick];
      next[slot] = { ...EMPTY_PICK };
      return next;
    });
  };
  // Counsellor-assigned items; anything the student has completed drops off the roadmap.
  const pending = items.filter(i => i.source === 'counsellor' && i.status !== 'completed');
  const roadmap = {
    skillsToBuild: pending.filter(i => i.category === 'skills').map(i => i.description || i.title),
    activitiesToJoin: pending.filter(i => i.category === 'activities').map(i => i.description || i.title),
    habitsToDevelop: pending.filter(i => i.category === 'achievements').map(i => i.description || i.title),
  };

  const renderCareerMeta = (c: SummaryCareerCard) => (
    <MetaList>
      <dt>Cluster:</dt>
      <dd>{c.cluster}</dd>
      <dt>Industry:</dt>
      <dd>{c.industry}</dd>
      <dt>Domain:</dt>
      <dd>{c.domain}</dd>
    </MetaList>
  );

  return (
    <Wrapper>
      <SectionHead>
        <h2>Your kREATE Compass</h2>
        <span>Highlights from your report — keep building on them.</span>
      </SectionHead>

      <Grid>
        {/* Who am I */}
        <Block>
          <BlockTitle>
            <RiUser3Line size={22} /> Who am I?
          </BlockTitle>
          {whoAmI.map(t => (
            <TraitRow key={t.label}>
              <TraitIcon>{t.icon}</TraitIcon>
              <TraitLabel>
                <span>{t.label}</span>
                <strong>{t.title}</strong>
              </TraitLabel>
              <TraitText>{t.text}</TraitText>
            </TraitRow>
          ))}
        </Block>

        {/* Career directions + wish list */}
        <Block>
          <BlockTitle>
            <RiCompass3Line size={22} /> My Career Directions
          </BlockTitle>
          <CardPair>
            {directions.map((c, i) => (
              <CareerCard key={c.cardKey}>
                <CardTopRow>
                  <Tag>Direction 0{i + 1}</Tag>
                  {c.level && <Tag $tone="green">{c.level}</Tag>}
                </CardTopRow>
                <CareerHead>
                  <CareerRole>{c.role}</CareerRole>
                </CareerHead>
                {renderCareerMeta(c)}
              </CareerCard>
            ))}
          </CardPair>

          <BlockTitleRow>
            <BlockTitle as="h4" style={{ fontSize: 15 }}>
              <RiBookmarkLine size={18} /> My Wish List
            </BlockTitle>
            <Muted>Add up to 2 more careers you're interested in</Muted>
          </BlockTitleRow>
          <CardPair>
            {([0, 1] as const).map(slot => {
              const selected = resolveWish(wishList[slot]);
              if (!selected) {
                return (
                  <EmptyWish key={slot}>
                    <Tag style={{ alignSelf: 'flex-start' }}>Wish List 0{slot + 1}</Tag>
                    <Muted>
                      <RiAddLine size={12} /> Pick a career to explore
                    </Muted>
                    {(
                      [
                        ['cluster', 'Select cluster…', ''],
                        ['industry', 'Select industry…', 'cluster'],
                        ['domain', 'Select domain…', 'industry'],
                        ['role', 'Select job role…', 'domain'],
                      ] as [keyof WishPick, string, keyof WishPick | ''][]
                    ).map(([level, label, parent]) => (
                      <WishSelect
                        key={level}
                        value={picks[slot][level]}
                        disabled={parent !== '' && !picks[slot][parent]}
                        onChange={e =>
                          level === 'role' ? choosePick(slot, e.target.value) : setPick(slot, level, e.target.value)
                        }
                        aria-label={`Wish list ${slot + 1} ${level}`}
                      >
                        <option value="">{label}</option>
                        {pickOptions(slot, level).map(o => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </WishSelect>
                    ))}
                  </EmptyWish>
                );
              }
              return (
                <CareerCard key={slot}>
                  <CardTopRow>
                    <Tag>Wish List 0{slot + 1}</Tag>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    {levelFor(selected.cardKey) && <Tag $tone="green">{levelFor(selected.cardKey)}</Tag>}
                    <SmallIconBtn
                      type="button"
                      aria-label="Remove from wish list"
                      onClick={() => setWish(slot, '')}
                    >
                      <RiCloseLine size={14} />
                    </SmallIconBtn>
                    </span>
                  </CardTopRow>
                  <CareerHead>
                    <CareerRole>{selected.role}</CareerRole>
                  </CareerHead>
                  {renderCareerMeta(selected)}
                </CareerCard>
              );
            })}
          </CardPair>
        </Block>

        {/* Development roadmap */}
        <Block>
          <BlockTitle>
            <RiFocus3Line size={22} /> My Development Roadmap
          </BlockTitle>
          {isSenior ? (
            <>
              <PhaseTabs>
                {seniorColumns.map(col => {
                  const PhaseIcon = PHASE_ICONS[col.key];
                  return (
                    <PhaseTab
                      key={col.key}
                      type="button"
                      $active={col.key === phase.key}
                      aria-pressed={col.key === phase.key}
                      onClick={() => setPhaseKey(col.key)}
                    >
                      <PhaseIcon size={18} />
                      {col.label}
                    </PhaseTab>
                  );
                })}
              </PhaseTabs>
              <FieldGrid>
                {SENIOR_FIELDS.map(({ suffix, label, Icon, color, bg }) => {
                  const cell = phase.cells.find(c => c.cell.endsWith(suffix));
                  const tasks = (summary?.roadmapTasks ?? []).filter(t => t.cell === cell?.cell);
                  return (
                    <FieldCard key={suffix} $color={color} $bg={bg}>
                      <h4>
                        <Icon size={16} /> {label} ({tasks.length})
                      </h4>
                      {tasks.length === 0 ? (
                        <div style={{ fontSize: 12, opacity: 0.6 }}>—</div>
                      ) : (
                        <ul>
                          {tasks.map((t, k) => (
                            <li key={k}>
                              <Icon size={18} />
                              {TASK_CATEGORIES.includes(t.category ?? '') ? t.description || t.title : t.title}
                            </li>
                          ))}
                        </ul>
                      )}
                    </FieldCard>
                  );
                })}
              </FieldGrid>
            </>
          ) : (
          <RoadmapCols $count={3}>
            <RoadmapCol $color="#6d28d9" $bg="#f5f3ff">
              <h4>
                <RiStackLine size={14} /> Skills to Build ({roadmap.skillsToBuild.length})
              </h4>
              <ul>
                {roadmap.skillsToBuild.map(s => (
                  <li key={s}>
                    <RiCheckLine size={12} /> {s}
                  </li>
                ))}
              </ul>
            </RoadmapCol>
            <RoadmapCol $color="#2563eb" $bg="#eff6ff">
              <h4>
                <RiGroupLine size={14} /> Activities to Join ({roadmap.activitiesToJoin.length})
              </h4>
              <ul>
                {roadmap.activitiesToJoin.map(s => (
                  <li key={s}>
                    <RiCheckLine size={12} /> {s}
                  </li>
                ))}
              </ul>
            </RoadmapCol>
            <RoadmapCol $color="#16a34a" $bg="#f0fdf4">
              <h4>
                <RiSeedlingLine size={14} /> Habits to Develop ({roadmap.habitsToDevelop.length})
              </h4>
              <ul>
                {roadmap.habitsToDevelop.map(s => (
                  <li key={s}>
                    <RiCheckLine size={12} /> {s}
                  </li>
                ))}
              </ul>
            </RoadmapCol>
          </RoadmapCols>
          )}
        </Block>

        {/* Career portfolio */}
        <Block>
          <BlockTitleRow>
            <BlockTitle>
              <RiBriefcase4Line size={22} /> My Career Portfolio
            </BlockTitle>
            <Muted>Showcase • Build • Grow</Muted>
          </BlockTitleRow>
          <TileGrid>
            {PORTFOLIO_CATEGORIES.map(cat => {
              const catItems = items.filter(i => i.category === cat.id);
              // An entry is pending until finished, as on the roadmap beside it.
              const inProgress = catItems.filter(i => i.status !== 'completed' && i.status !== 'discontinued').length;
              const completed = catItems.filter(i => i.status === 'completed').length;
              return (
                <Tile
                  key={cat.id}
                  type="button"
                  onClick={() => navigate(`${ROUTES.CAREER_PORTFOLIO}?tab=${cat.id}`)}
                >
                  {cat.icon(22)}
                  <strong>{cat.label}</strong>
                  <span>
                    {inProgress} in progress, {completed} completed <RiArrowRightSLine size={12} style={{ verticalAlign: -2 }} />
                  </span>
                </Tile>
              );
            })}
          </TileGrid>
          <PortfolioFooter>
            <TrophyArt>
              <RiTrophyFill size={28} />
            </TrophyArt>
            <ViewPortfolioBtn type="button" onClick={() => navigate(ROUTES.CAREER_PORTFOLIO)}>
              View My Portfolio <RiArrowRightLine size={16} />
            </ViewPortfolioBtn>
          </PortfolioFooter>
        </Block>
      </Grid>
    </Wrapper>
  );
};

export default CompassOverview;
