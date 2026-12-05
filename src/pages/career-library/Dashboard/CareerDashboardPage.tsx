import React, { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import {
  RiSearchLine,
  RiAddLine,
  RiCalendarLine,
  RiDeleteBinLine,
  RiFlashlightFill,
  RiGraduationCapLine,
  RiCodeSSlashLine,
  RiBarChartBoxLine,
  RiSettings3Line,
  RiFlaskLine,
  RiNewspaperLine,
} from 'react-icons/ri';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useAuthStore } from '@/store';
import { careerNewsService } from '@/services/careerNews.service';
import { getApiErrorMessage } from '@/utils';
import { CareerNewsItem } from '@/mocks/careerNews.mock';
import { useToast } from '@/hooks';
import { getLinkHost, getLinkKind, LINK_META } from './newsLink';
import { htmlToText } from '@/utils/richText';
import { AddNewsModal } from './AddNewsModal';
import { NewsDetailModal } from './NewsDetailModal';
import {
  Container,
  Hero,
  HeroMountains,
  HeroContent,
  HeroTitle,
  HeroTagline,
  HeroDescription,
  HeroOrbit,
  OrbitPath,
  OrbitIcon,
  SectionHeader,
  SectionTitleBlock,
  SectionEyebrow,
  LiveDot,
  SectionTitle,
  SectionSubtitle,
  Toolbar,
  FeaturedCard,
  FeaturedImageWrap,
  FeaturedBody,
  FeaturedHeading,
  FeaturedDescription,
  PillRow,
  LatestPill,
  KindBadge,
  DateText,
  CtaButton,
  ListHeading,
  NewsList,
  NewsRow,
  RowImageWrap,
  RowBody,
  RowHeading,
  RowDescription,
  RowFooter,
  HostText,
  AdminActions,
  IconButton,
} from './CareerDashboardPage.styles';

// Icons placed along the hero's dotted arc (x/y in % of the orbit box).
const ORBIT_ICONS = [
  { icon: <RiGraduationCapLine size={20} />, x: 6, y: 78 },
  { icon: <RiCodeSSlashLine size={20} />, x: 26, y: 34 },
  { icon: <RiBarChartBoxLine size={20} />, x: 50, y: 16 },
  { icon: <RiSettings3Line size={20} />, x: 74, y: 34 },
  { icon: <RiFlaskLine size={20} />, x: 94, y: 78 },
];

const formatDate = (d: string) => dayjs(d).format('DD MMMM YYYY');

export const CareerDashboardPage: React.FC = () => {
  const { role } = useAuthStore();
  const canManage = role === 'super_admin';
  const toast = useToast();
  const queryClient = useQueryClient();
  const { data: news = [] } = useQuery({
    queryKey: ['career-news'],
    queryFn: careerNewsService.list,
  });
  const addNews = useMutation({
    mutationFn: careerNewsService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['career-news'] });
      setIsAddOpen(false);
      toast.success('News Published', 'The update is now live on the Career Library dashboard.');
    },
    onError: err => toast.error('Could not publish news', getApiErrorMessage(err)),
  });
  const removeNews = useMutation({
    mutationFn: careerNewsService.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['career-news'] });
      toast.info('News Removed', 'The update was removed from the dashboard.');
    },
    onError: err => toast.error('Could not remove news', getApiErrorMessage(err)),
  });

  const [search, setSearch] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [viewing, setViewing] = useState<CareerNewsItem | null>(null);
  const [deleting, setDeleting] = useState<CareerNewsItem | null>(null);

  const sorted = useMemo(
    () => [...news].sort((a, b) => b.postedAt.localeCompare(a.postedAt)),
    [news]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter(
      n => n.heading.toLowerCase().includes(q) || htmlToText(n.description).toLowerCase().includes(q)
    );
  }, [sorted, search]);

  // The newest story is featured only when not searching.
  const featured = search.trim() ? null : filtered[0];
  const rest = featured ? filtered.slice(1) : filtered;

  const renderCta = (item: CareerNewsItem) => {
    const meta = LINK_META[getLinkKind(item.link)];
    return (
      <CtaButton
        type="button"
        onClick={e => {
          e.stopPropagation();
          setViewing(item);
        }}
      >
        {meta.cta === 'Watch video' ? 'Read more / Watch video' : 'Read more'}
        {meta.icon}
      </CtaButton>
    );
  };

  return (
    <Container>
      {/* Hero header */}
      <Hero>
        <HeroMountains viewBox="0 0 1200 90" preserveAspectRatio="none" aria-hidden>
          <path
            d="M0 90 L0 55 L120 30 L240 58 L360 22 L500 62 L640 35 L760 60 L900 28 L1040 55 L1200 38 L1200 90 Z"
            fill="rgba(30, 11, 75, 0.55)"
          />
          <path
            d="M0 90 L0 70 L180 52 L320 74 L470 48 L620 76 L800 54 L980 78 L1200 58 L1200 90 Z"
            fill="rgba(17, 6, 46, 0.75)"
          />
        </HeroMountains>

        <HeroContent>
          <HeroTitle>Explore The World of Work</HeroTitle>
          <HeroTagline>
            DISCOVER <span className="sep" /> DECIDE <span className="sep" /> DESIGN
          </HeroTagline>
          <HeroDescription>
            A comprehensive career library that connects possibilities to careers across the world
            of work.
          </HeroDescription>
        </HeroContent>

        <HeroOrbit aria-hidden>
          <OrbitPath viewBox="0 0 100 100" preserveAspectRatio="none">
            <path
              d="M6 78 Q 50 -14 94 78"
              fill="none"
              stroke="rgba(255,255,255,0.55)"
              strokeWidth="0.6"
              strokeDasharray="1.5 2"
              vectorEffect="non-scaling-stroke"
            />
          </OrbitPath>
          {ORBIT_ICONS.map((o, i) => (
            <OrbitIcon key={i} $x={o.x} $y={o.y} $delay={i * 0.4}>
              {o.icon}
            </OrbitIcon>
          ))}
        </HeroOrbit>
      </Hero>

      {/* News section */}
      <SectionHeader>
        <SectionTitleBlock>
          <SectionEyebrow>
            <LiveDot /> What's new
          </SectionEyebrow>
          <SectionTitle>Career News</SectionTitle>
          <SectionSubtitle>
            Latest developments in careers, jobs, industries and emerging technologies.
          </SectionSubtitle>
        </SectionTitleBlock>

        <Toolbar>
          <Input
            placeholder="Search news…"
            leftIcon={<RiSearchLine size={16} />}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {canManage && (
            <Button leftIcon={<RiAddLine size={16} />} onClick={() => setIsAddOpen(true)}>
              Add News
            </Button>
          )}
        </Toolbar>
      </SectionHeader>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<RiNewspaperLine size={32} />}
          title={search ? 'No news matches your search' : 'No news yet'}
          description={
            search
              ? 'Try a different keyword.'
              : canManage
                ? 'Add the first career update for students and counsellors.'
                : 'Check back soon for the latest career updates.'
          }
        />
      ) : (
        <>
          {featured && (
            <FeaturedCard>
              <FeaturedImageWrap>
                <img src={featured.imageUrl} alt="" />
                {getLinkKind(featured.link) !== 'article' && (
                  <KindBadge>
                    {LINK_META[getLinkKind(featured.link)].icon}
                    {LINK_META[getLinkKind(featured.link)].badge}
                  </KindBadge>
                )}
              </FeaturedImageWrap>
              <FeaturedBody>
                <PillRow>
                  <LatestPill>
                    <RiFlashlightFill size={12} /> Latest
                  </LatestPill>
                  <DateText>
                    <RiCalendarLine size={14} /> {formatDate(featured.postedAt)}
                  </DateText>
                </PillRow>
                <FeaturedHeading>{featured.heading}</FeaturedHeading>
                <FeaturedDescription>{htmlToText(featured.description)}</FeaturedDescription>
                {renderCta(featured)}
              </FeaturedBody>
              {canManage && (
                <AdminActions data-admin-actions>
                  <IconButton
                    type="button"
                    aria-label="Delete news"
                    onClick={() => setDeleting(featured)}
                  >
                    <RiDeleteBinLine size={16} />
                  </IconButton>
                </AdminActions>
              )}
            </FeaturedCard>
          )}

          {rest.length > 0 && (
            <>
              {featured && <ListHeading>More stories</ListHeading>}
              <NewsList>
                {rest.map((item, index) => (
                  <NewsRow key={item.id} $index={index} onClick={() => setViewing(item)}>
                    <RowImageWrap>
                      <img src={item.imageUrl} alt="" loading="lazy" />
                      {getLinkKind(item.link) !== 'article' && (
                        <KindBadge>
                          {LINK_META[getLinkKind(item.link)].icon}
                          {LINK_META[getLinkKind(item.link)].badge}
                        </KindBadge>
                      )}
                    </RowImageWrap>
                    <RowBody>
                      <DateText>
                        <RiCalendarLine size={14} /> {formatDate(item.postedAt)}
                      </DateText>
                      <RowHeading>{item.heading}</RowHeading>
                      <RowDescription>{htmlToText(item.description)}</RowDescription>
                      <RowFooter>
                        {renderCta(item)}
                        {item.link && <HostText>{getLinkHost(item.link)}</HostText>}
                      </RowFooter>
                    </RowBody>

                    {canManage && (
                      <AdminActions data-admin-actions>
                        <IconButton
                          type="button"
                          aria-label="Delete news"
                          onClick={e => {
                            e.stopPropagation();
                            setDeleting(item);
                          }}
                        >
                          <RiDeleteBinLine size={16} />
                        </IconButton>
                      </AdminActions>
                    )}
                  </NewsRow>
                ))}
              </NewsList>
            </>
          )}
        </>
      )}

      <NewsDetailModal item={viewing} onClose={() => setViewing(null)} />

      <AddNewsModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onSave={item => addNews.mutate(item)}
      />

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) removeNews.mutate(deleting.id);
          setDeleting(null);
        }}
        title="Delete news?"
        description={`"${deleting?.heading}" will be removed from the dashboard.`}
        confirmLabel="Delete"
        isDangerous
      />
    </Container>
  );
};

export default CareerDashboardPage;
