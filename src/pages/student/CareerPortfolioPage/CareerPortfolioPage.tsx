import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import dayjs from 'dayjs';
import styled from 'styled-components';
import {
  RiBriefcase4Line,
  RiAddLine,
  RiPencilLine,
  RiDeleteBinLine,
} from 'react-icons/ri';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/Button';
import { Badge } from '@/components/Badge';
import { Table, Column } from '@/components/Table';
import { EmptyState } from '@/components/EmptyState';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ROUTES } from '@/constants';
import { useToast } from '@/hooks';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  portfolioService,
  PortfolioCategory,
  PortfolioItem,
  PortfolioStatus,
} from '@/services/portfolio.service';
import { getApiErrorMessage } from '@/utils';
import { PORTFOLIO_CATEGORIES, PORTFOLIO_STATUSES, getCategory } from './portfolioConfig';
import { PortfolioItemModal } from './PortfolioItemModal';

// Student's Career Portfolio. Text-only entries (no image upload by design).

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

const Actions = styled.div`
  display: flex;
  gap: 8px;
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

const STATUS_BADGE: Record<PortfolioStatus, 'default' | 'warning' | 'success' | 'danger'> = {
  not_started: 'default',
  in_progress: 'warning',
  completed: 'success',
  discontinued: 'danger',
};
// Row order in the table.
const STATUS_ORDER: PortfolioStatus[] = ['in_progress', 'completed', 'not_started', 'discontinued'];
// Entries saved before every item had a status read as not started.
const statusOf = (i: PortfolioItem): PortfolioStatus => i.status ?? 'not_started';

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

  // Skills / Activities / Habits are shown by their description (title as fallback).
  const shownText = (i: PortfolioItem) =>
    ['skills', 'activities', 'achievements'].includes(i.category) ? i.description || i.title : i.title;
  const list = items
    .filter(i => i.category === active)
    .sort((a, b) => STATUS_ORDER.indexOf(statusOf(a)) - STATUS_ORDER.indexOf(statusOf(b)));
  // Only completed entries are counted; the table lists every status.
  const completedCount = (id: PortfolioCategory) =>
    items.filter(i => i.category === id && i.status === 'completed').length;

  const columns: Column<PortfolioItem>[] = [
    { key: 'name', header: `${category.singular} Name`, width: '420px', render: shownText },
    {
      key: 'status',
      header: 'Status',
      width: '200px',
      render: i => (
        <Badge variant={STATUS_BADGE[statusOf(i)]} size="sm">
          {PORTFOLIO_STATUSES.find(st => st.id === statusOf(i))?.label}
        </Badge>
      ),
    },
    {
      key: 'date',
      header: 'Date of Completion',
      width: '200px',
      render: i =>
        statusOf(i) === 'completed' && i.date
          ? dayjs(i.date.length === 7 ? `${i.date}-01` : i.date).format(i.date.length === 7 ? 'MMM YYYY' : 'MMM DD, YYYY')
          : '—',
    },
    {
      key: 'actions',
      header: 'Actions',
      width: '120px',
      render: i => (
        <Actions>
          <IconBtn type="button" aria-label="Edit" onClick={() => openEdit(i)}>
            <RiPencilLine size={16} />
          </IconBtn>
          {i.source !== 'counsellor' && (
            <IconBtn type="button" $danger aria-label="Delete" onClick={() => setDeleting(i)}>
              <RiDeleteBinLine size={16} />
            </IconBtn>
          )}
        </Actions>
      ),
    },
  ];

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
            <span>({completedCount(c.id)})</span>
          </CategoryTab>
        ))}
      </CategoryTabs>

      <Panel>
        <PanelHead>
          <h2>
            {category.icon(24)} {category.label} ({completedCount(active)})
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
        ) : (
          <Table columns={columns} data={list} keyExtractor={i => i.id} />
        )}
      </Panel>

      <PortfolioItemModal
        isOpen={isModalOpen}
        category={category}
        editing={editing}
        onClose={() => setIsModalOpen(false)}
        onSave={draft => {
          const { title, description, tags, date } = draft;
          const status = draft.status ?? 'not_started';
          // A counsellor-assigned entry's tags can't be changed by the student.
          if (editing?.source === 'counsellor') updateItem.mutate({ id: editing.id, title, description, date, status });
          else if (editing) updateItem.mutate({ id: editing.id, title, description, tags, date, status });
          else addItem.mutate({ title, description, tags, date, status, category: active });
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
