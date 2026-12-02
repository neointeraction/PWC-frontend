import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styled, { css } from 'styled-components';
import {
  RiUser3Line,
  RiCompass3Line,
  RiBookmarkLine,
  RiFocus3Line,
  RiRocket2Line,
  RiFlag2Line,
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
  RiCodeSSlashLine,
  RiRobot2Line,
  RiLineChartLine,
  RiShieldKeyholeLine,
  RiFlaskLine,
  RiCpuLine,
} from 'react-icons/ri';
import { ROUTES } from '@/constants';
import { getMockStudentIkigaiReportData } from '@/mocks/studentIkigaiReport.mock';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { portfolioService, WishList, Portfolio } from '@/services/portfolio.service';
import { reportsService, SummaryCareerCard } from '@/services/reports.service';
import { useCurrentStudent, useToast } from '@/hooks';
import { getApiErrorMessage } from '@/utils';
import { PORTFOLIO_CATEGORIES } from '@/pages/student/CareerPortfolioPage/portfolioConfig';

// UI mockup — kREATE Compass summary shown on the student dashboard once the report is
// complete. Pulls from the report mock; Wish List + portfolio counts live in a local store.

// Icons are decorative and assigned by the card's position in the top-6 list.
const CAREER_ICON_LIST: React.ReactNode[] = [
  <RiCodeSSlashLine size={26} />,
  <RiRobot2Line size={26} />,
  <RiLineChartLine size={26} />,
  <RiShieldKeyholeLine size={26} />,
  <RiFlaskLine size={26} />,
  <RiCpuLine size={26} />,
];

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

const CareerIcon = styled.div`
  flex-shrink: 0;
  width: 48px;
  height: 48px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  background: linear-gradient(135deg, #4c1d95, #8b5cf6);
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

const PhaseTabs = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
`;

const PhaseTab = styled.button<{ $active: boolean }>`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 8px;
  font: inherit;
  text-align: left;
  cursor: pointer;
  border: 1px solid ${({ $active }) => ($active ? 'transparent' : '#e9ddfb')};
  color: ${({ $active }) => ($active ? '#fff' : '#3b0f7a')};
  background: ${({ $active }) => ($active ? 'linear-gradient(90deg, #4c1d95, #7c3aed)' : '#fff')};

  strong {
    display: block;
    font-size: 13px;
  }
  span {
    display: block;
    font-size: 10px;
    opacity: 0.8;
  }
`;

const RoadmapCols = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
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

const PHASES = [
  { key: 'nowPhase', label: 'NOW', sub: '(Class 9–10)', icon: <RiFocus3Line size={16} /> },
  { key: 'c11Phase', label: 'Class 11–12', sub: '(Next Phase)', icon: <RiRocket2Line size={16} /> },
  {
    key: 'afterC12Phase',
    label: 'After Class 12',
    sub: '(Long-term)',
    icon: <RiFlag2Line size={16} />,
  },
] as const;

export const CompassOverview: React.FC = () => {
  const navigate = useNavigate();
  const report = useMemo(() => getMockStudentIkigaiReportData(), []);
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
      ? { ...t, title: dcs.style, text: dcs.description }
      : t.label === 'Personal Signature' && dps
        ? { ...t, title: dps.style, text: dps.description }
        : t
  );
  const iconFor = (cardKey: string) =>
    CAREER_ICON_LIST[careerCompass.findIndex(c => c.cardKey === cardKey)];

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
  const [phase, setPhase] = useState<(typeof PHASES)[number]['key']>('nowPhase');

  const directions = careerCompass.slice(0, 2);
  const wishOptions = careerCompass.slice(2);
  const roadmap = report.roadmap[phase];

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
                  <Tag $tone="green">Fit: High</Tag>
                </CardTopRow>
                <CareerHead>
                  <CareerIcon>{iconFor(c.cardKey)}</CareerIcon>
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
              const selected = careerCompass.find(c => c.cardKey === wishList[slot]);
              const taken = wishList[slot === 0 ? 1 : 0];
              if (!selected) {
                return (
                  <EmptyWish key={slot}>
                    <Tag style={{ alignSelf: 'flex-start' }}>Wish List 0{slot + 1}</Tag>
                    <Muted>
                      <RiAddLine size={12} /> Pick a career to explore
                    </Muted>
                    <WishSelect
                      value=""
                      onChange={e => setWish(slot, e.target.value)}
                      aria-label={`Wish list ${slot + 1}`}
                    >
                      <option value="">Select a career…</option>
                      {wishOptions
                        .filter(o => o.cardKey !== taken)
                        .map(o => (
                          <option key={o.cardKey} value={o.cardKey}>
                            {o.role}
                          </option>
                        ))}
                    </WishSelect>
                  </EmptyWish>
                );
              }
              return (
                <CareerCard key={slot}>
                  <CardTopRow>
                    <Tag>Wish List 0{slot + 1}</Tag>
                    <SmallIconBtn
                      type="button"
                      aria-label="Remove from wish list"
                      onClick={() => setWish(slot, '')}
                    >
                      <RiCloseLine size={14} />
                    </SmallIconBtn>
                  </CardTopRow>
                  <CareerHead>
                    <CareerIcon>{iconFor(selected.cardKey)}</CareerIcon>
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
          <PhaseTabs>
            {PHASES.map(p => (
              <PhaseTab
                key={p.key}
                type="button"
                $active={phase === p.key}
                onClick={() => setPhase(p.key)}
              >
                {p.icon}
                <div>
                  <strong>{p.label}</strong>
                  <span>{p.sub}</span>
                </div>
              </PhaseTab>
            ))}
          </PhaseTabs>
          <RoadmapCols>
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
              const count = items.filter(i => i.category === cat.id).length;
              return (
                <Tile
                  key={cat.id}
                  type="button"
                  onClick={() => navigate(`${ROUTES.CAREER_PORTFOLIO}?tab=${cat.id}`)}
                >
                  {cat.icon(22)}
                  <strong>{cat.label}</strong>
                  <span>
                    {count} Added <RiArrowRightSLine size={12} style={{ verticalAlign: -2 }} />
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
