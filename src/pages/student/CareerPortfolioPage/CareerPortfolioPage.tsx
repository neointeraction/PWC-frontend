import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import dayjs from 'dayjs';
import styled from 'styled-components';
import {
  RiBriefcase4Line,
  RiAddLine,
  RiPencilLine,
  RiDeleteBinLine,
  RiCalendarLine,
} from 'react-icons/ri';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ROUTES } from '@/constants';
import { useToast } from '@/hooks';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  portfolioService,
  PortfolioCategory,
  PortfolioItem,
} from '@/services/portfolio.service';
import { getApiErrorMessage } from '@/utils';
import { PORTFOLIO_CATEGORIES, PORTFOLIO_STATUSES, getCategory } from './portfolioConfig';
import { PortfolioItemModal } from './PortfolioItemModal';

// UI mockup — student's Career Portfolio. Text-only entries (no image upload by design).

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const CategoryTabs = styled.div`
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 10px;

  @media (max-width: 900px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
`;

const CategoryTab = styled.button<{ $active: boolean }>`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 14px 8px;
  border-radius: 10px;
  font: inherit;
  cursor: pointer;
  border: 1px solid ${({ $active }) => ($active ? 'transparent' : '#e9ddfb')};
  color: ${({ $active }) => ($active ? '#fff' : '#3b0f7a')};
  background: ${({ $active }) =>
    $active ? 'linear-gradient(135deg, #4c1d95, #7c3aed)' : '#ffffff'};
  box-shadow: ${({ $active }) => ($active ? '0 8px 20px rgba(91, 33, 182, 0.3)' : 'none')};
  transition: all 0.15s ease;

  strong {
    font-size: 13px;
  }
  span {
    font-size: 12px;
    opacity: 0.85;
  }

  &::after {
    content: '';
    display: ${({ $active }) => ($active ? 'block' : 'none')};
    position: absolute;
    bottom: -7px;
    left: 50%;
    width: 14px;
    height: 14px;
    transform: translateX(-50%) rotate(45deg);
    background: #6d28d9;
  }

  &:hover {
    border-color: ${({ $active }) => ($active ? 'transparent' : '#c4b5fd')};
  }
`;

const Panel = styled.div`
  padding: 18px;
  border-radius: 10px;
  border: 1px solid #e9ddfb;
  background: linear-gradient(180deg, #faf5ff 0%, #ffffff 120px);
`;

const PanelHead = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;

  h2 {
    margin: 0;
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 20px;
    font-weight: 700;
    color: #3b0f7a;

    svg {
      color: #6d28d9;
    }
  }
`;

const List = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const Row = styled.div`
  display: grid;
  grid-template-columns: 56px minmax(0, 1fr) auto auto;
  gap: 16px;
  align-items: center;
  padding: 14px;
  border-radius: 8px;
  border: 1px solid #f1e8fd;
  background: #fff;
  transition: box-shadow 0.15s ease;

  &:hover {
    box-shadow: 0 4px 14px rgba(91, 33, 182, 0.08);
  }

  @media (max-width: 640px) {
    grid-template-columns: 44px minmax(0, 1fr);
  }
`;

const RowIcon = styled.div`
  width: 52px;
  height: 52px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #6d28d9;
  background: #f3e8ff;
`;

const RowMain = styled.div`
  min-width: 0;

  h3 {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
    color: #5b21b6;
  }
  p {
    margin: 4px 0 0;
    font-size: 13px;
    line-height: 1.5;
    color: ${({ theme }) => theme.colors.textSecondary};
  }
`;

const DateCell = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  padding-right: 16px;
  border-right: 1px solid ${({ theme }) => theme.colors.border};
  font-size: 12px;
  white-space: nowrap;
  color: ${({ theme }) => theme.colors.textSecondary};

  @media (max-width: 640px) {
    display: none;
  }
`;

const Actions = styled.div`
  display: flex;
  gap: 8px;

  @media (max-width: 640px) {
    grid-column: 1 / -1;
    justify-content: flex-end;
  }
`;

const IconBtn = styled.button<{ $danger?: boolean }>`
  width: 34px;
  height: 34px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.surfaceHover};
  color: ${({ theme }) => theme.colors.textSecondary};

  &:hover {
    color: ${({ theme, $danger }) => ($danger ? theme.colors.danger : theme.colors.primary)};
    border-color: ${({ theme, $danger }) => ($danger ? theme.colors.danger : theme.colors.primary)};
  }
`;

const StatusHeading = styled.h4`
  margin: 18px 0 8px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.textMuted};

  &:first-child {
    margin-top: 0;
  }
`;

const SkillCloud = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
`;

const SkillChip = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 8px 8px 14px;
  border-radius: 999px;
  border: 1px solid #e9d5ff;
  background: #fff;
  font-size: 13px;
  font-weight: 600;
  color: #5b21b6;

  button {
    width: 26px;
    height: 26px;
    border: none;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: #f5f3ff;
    color: ${({ theme }) => theme.colors.textSecondary};
    cursor: pointer;

    &:hover {
      color: ${({ theme }) => theme.colors.primary};
    }
  }
`;

const isCategory = (v: string | null): v is PortfolioCategory =>
  PORTFOLIO_CATEGORIES.some(c => c.id === v);

export const CareerPortfolioPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const tabParam = params.get('tab');
  const active: PortfolioCategory = isCategory(tabParam) ? tabParam : 'projects';
  const category = getCategory(active);

  const queryClient = useQueryClient();
  const { data: portfolio } = useQuery({
    queryKey: ['student-portfolio'],
    queryFn: portfolioService.get,
  });
  const items = portfolio?.items ?? [];
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['student-portfolio'] });
  const onError = (err: unknown) => toast.error('Something went wrong', getApiErrorMessage(err));
  const addItem = useMutation({
    mutationFn: portfolioService.addItem,
    onSuccess: () => {
      refresh();
      setIsModalOpen(false);
      toast.success('Added', `${category.singular} added to your portfolio.`);
    },
    onError,
  });
  const updateItem = useMutation({
    mutationFn: ({ id, ...patch }: { id: string } & Parameters<typeof portfolioService.updateItem>[1]) =>
      portfolioService.updateItem(id, patch),
    onSuccess: () => {
      refresh();
      setIsModalOpen(false);
      toast.success('Saved', `${category.singular} updated.`);
    },
    onError,
  });
  const removeItem = useMutation({
    mutationFn: portfolioService.removeItem,
    onSuccess: () => {
      refresh();
      toast.info('Removed', `${category.singular} removed from your portfolio.`);
    },
    onError,
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<PortfolioItem | null>(null);
  const [deleting, setDeleting] = useState<PortfolioItem | null>(null);

  // Subheadings per status, in workflow order; the student's own entries (no status) go last.
  // Skills / Activities / Habits are shown by their description (title as fallback).
  const shownText = (i: PortfolioItem) =>
    ['skills', 'activities', 'achievements'].includes(i.category) ? i.description || i.title : i.title;
  const groupOf = (i: PortfolioItem) => i.status ?? 'own';
  const groupOrder: { id: string; label: string }[] = [
    ...PORTFOLIO_STATUSES.map(st => ({ id: st.id as string, label: st.label })),
    { id: 'own', label: 'Added by me' },
  ];
  const list = items
    .filter(i => i.category === active)
    .sort((a, b) => b.date.localeCompare(a.date));

  const openAdd = () => {
    setEditing(null);
    setIsModalOpen(true);
  };

  const openEdit = (item: PortfolioItem) => {
    setEditing(item);
    setIsModalOpen(true);
  };

  return (
    <Container>
      <PageHeader
        title="My Career Portfolio"
        subtitle="Showcase your learning, projects, skills and habits in one place."
        breadcrumbs={[
          { label: 'Dashboard', href: ROUTES.STUDENT_PORTAL },
          { label: 'Career Portfolio' },
        ]}
        onBack={() => navigate(ROUTES.STUDENT_PORTAL)}
      />

      <CategoryTabs role="tablist">
        {PORTFOLIO_CATEGORIES.map(c => (
          <CategoryTab
            key={c.id}
            type="button"
            role="tab"
            aria-selected={c.id === active}
            $active={c.id === active}
            onClick={() => setParams({ tab: c.id }, { replace: true })}
          >
            {c.icon(22)}
            <strong>{c.label}</strong>
            <span>({items.filter(i => i.category === c.id).length})</span>
          </CategoryTab>
        ))}
      </CategoryTabs>

      <Panel>
        <PanelHead>
          <h2>
            {category.icon(24)} {category.label} ({list.length})
          </h2>
          <Button leftIcon={<RiAddLine size={16} />} onClick={openAdd}>
            Add {category.singular}
          </Button>
        </PanelHead>

        {list.length === 0 ? (
          <EmptyState
            icon={<RiBriefcase4Line size={32} />}
            title={`No ${category.label.toLowerCase()} yet`}
            description={`Add your first ${category.singular.toLowerCase()} to start building your portfolio.`}
          />
        ) : category.compact ? (
          <>
            {groupOrder.map(g => {
              const groupList = list.filter(i => groupOf(i) === g.id);
              if (groupList.length === 0) return null;
              return (
                <React.Fragment key={g.id}>
                  <StatusHeading>
                    {g.label} ({groupList.length})
                  </StatusHeading>
          <SkillCloud>
            {groupList.map(item => (
              <SkillChip key={item.id}>
                {shownText(item)}
                <button type="button" aria-label="Edit" onClick={() => openEdit(item)}>
                  <RiPencilLine size={13} />
                </button>
                {item.source !== 'counsellor' && (
                  <button type="button" aria-label="Delete" onClick={() => setDeleting(item)}>
                    <RiDeleteBinLine size={13} />
                  </button>
                )}
              </SkillChip>
            ))}
          </SkillCloud>
                </React.Fragment>
              );
            })}
          </>
        ) : (
          <>
            {groupOrder.map(g => {
              const groupList = list.filter(i => groupOf(i) === g.id);
              if (groupList.length === 0) return null;
              return (
                <React.Fragment key={g.id}>
                  <StatusHeading>
                    {g.label} ({groupList.length})
                  </StatusHeading>
          <List>
            {groupList.map(item => (
              <Row key={item.id}>
                <RowIcon>{category.icon(24)}</RowIcon>
                <RowMain>
                  <h3>{shownText(item)}</h3>
                </RowMain>
                <DateCell>
                  {item.source === 'counsellor' && item.status && (
                    <>{PORTFOLIO_STATUSES.find(st => st.id === item.status)?.label}{item.date ? ' · ' : ''}</>
                  )}
                  {item.date && (
                    <>
                      <RiCalendarLine size={14} /> {dayjs(`${item.date}-01`).format('MMM YYYY')}
                    </>
                  )}
                </DateCell>
                <Actions>
                  <IconBtn type="button" aria-label="Edit" onClick={() => openEdit(item)}>
                    <RiPencilLine size={16} />
                  </IconBtn>
                  {item.source !== 'counsellor' && (
                    <IconBtn
                      type="button"
                      $danger
                      aria-label="Delete"
                      onClick={() => setDeleting(item)}
                    >
                      <RiDeleteBinLine size={16} />
                    </IconBtn>
                  )}
                </Actions>
              </Row>
            ))}
          </List>
                </React.Fragment>
              );
            })}
          </>
        )}
      </Panel>

      <PortfolioItemModal
        isOpen={isModalOpen}
        category={category}
        editing={editing}
        onClose={() => setIsModalOpen(false)}
        onSave={draft => {
          if (editing?.source === 'counsellor')
            updateItem.mutate({ id: editing.id, title: draft.title, description: draft.description, date: draft.date, status: draft.status ?? 'not_started' });
          else if (editing) updateItem.mutate({ id: editing.id, title: draft.title, description: draft.description, tags: draft.tags, date: draft.date });
          else addItem.mutate({ title: draft.title, description: draft.description, tags: draft.tags, date: draft.date, category: active });
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) removeItem.mutate(deleting.id);
          setDeleting(null);
        }}
        title={`Delete ${category.singular.toLowerCase()}?`}
        description={`"${deleting?.title}" will be removed from your portfolio.`}
        confirmLabel="Delete"
        isDangerous
      />
    </Container>
  );
};

export default CareerPortfolioPage;
