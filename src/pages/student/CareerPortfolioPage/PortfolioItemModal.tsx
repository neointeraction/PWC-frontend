import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import dayjs from 'dayjs';
import { RiSave3Line } from 'react-icons/ri';
import { Modal } from '@/components/Modal';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { PortfolioItem, PortfolioStatus } from '@/services/portfolio.service';
import { CategoryConfig, PORTFOLIO_STATUSES } from './portfolioConfig';

const Body = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const Label = styled.label`
  display: block;
  margin-bottom: 6px;
  font-size: ${({ theme }) => theme.fontSize.sm};
  font-weight: 600;
  color: ${({ theme }) => theme.colors.text};
`;

const TextArea = styled.textarea`
  width: 100%;
  min-height: 90px;
  padding: 10px 12px;
  font: inherit;
  font-size: ${({ theme }) => theme.fontSize.base};
  line-height: 1.5;
  color: ${({ theme }) => theme.colors.text};
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: 4px;
  resize: vertical;

  &:focus {
    outline: none;
    border-color: ${({ theme }) => theme.colors.primary};
  }
`;

const StatusSelect = styled.select`
  width: 200px;
  padding: 9px 12px;
  font: inherit;
  font-size: ${({ theme }) => theme.fontSize.base};
  color: ${({ theme }) => theme.colors.text};
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: 4px;

  &:focus {
    outline: none;
    border-color: ${({ theme }) => theme.colors.primary};
  }
`;

export type Draft = Pick<PortfolioItem, 'title' | 'description' | 'tags' | 'date'> & {
  status: PortfolioStatus | null;
};

const emptyDraft = (): Draft => ({
  title: '',
  description: '',
  tags: [],
  date: '',
  status: 'not_started',
});

interface PortfolioItemModalProps {
  isOpen: boolean;
  category: CategoryConfig;
  editing: PortfolioItem | null;
  onClose: () => void;
  onSave: (draft: Draft) => void;
}

export const PortfolioItemModal: React.FC<PortfolioItemModalProps> = ({
  isOpen,
  category,
  editing,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<Draft>(emptyDraft());
  const [titleError, setTitleError] = useState('');
  const [dateError, setDateError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setDraft(
        editing
          ? {
              title: editing.title,
              description: editing.description,
              tags: editing.tags,
              // Older entries hold YYYY-MM; the date input needs a day.
              date: editing.date.length === 7 ? `${editing.date}-01` : editing.date,
              status: editing.status ?? 'not_started',
            }
          : emptyDraft()
      );
      setTitleError('');
      setDateError('');
    }
  }, [isOpen, editing]);

  const isCompleted = draft.status === 'completed';

  const handleSave = () => {
    if (!draft.title.trim()) {
      setTitleError(`${category.singular} name is required.`);
      return;
    }
    if (isCompleted && !draft.date) {
      setDateError('Date of completion is required.');
      return;
    }
    onSave({
      ...draft,
      title: draft.title.trim(),
      description: draft.description.trim(),
      date: isCompleted ? draft.date : '',
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${editing ? 'Edit' : 'Add'} ${category.singular}`}
      subtitle="Add details about it — keep it short and specific."
      size="md"
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', width: '100%' }}>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button leftIcon={<RiSave3Line size={16} />} onClick={handleSave}>
            {editing ? 'Save Changes' : `Add ${category.singular}`}
          </Button>
        </div>
      }
    >
      <Body>
        <Input
          label={['skills', 'activities', 'achievements'].includes(category.id) ? 'Task title' : 'Title'}
          placeholder={category.titlePlaceholder}
          value={draft.title}
          maxLength={80}
          error={titleError}
          onChange={e => {
            setDraft(d => ({ ...d, title: e.target.value }));
            setTitleError('');
          }}
        />

        <div>
          <Label htmlFor="pf-description">Description</Label>
          <TextArea
            id="pf-description"
            placeholder={category.descriptionPlaceholder}
            value={draft.description}
            maxLength={240}
            onChange={e => setDraft(d => ({ ...d, description: e.target.value }))}
          />
        </div>

        <div>
          <Label htmlFor="pf-status">Status</Label>
          <StatusSelect
            id="pf-status"
            value={draft.status ?? 'not_started'}
            onChange={e => {
              setDraft(d => ({ ...d, status: e.target.value as PortfolioStatus }));
              setDateError('');
            }}
          >
            {PORTFOLIO_STATUSES.map(st => (
              <option key={st.id} value={st.id}>{st.label}</option>
            ))}
          </StatusSelect>
        </div>

        {isCompleted && (
          <Input
            type="date"
            label="Date of Completion"
            value={draft.date}
            max={dayjs().format('YYYY-MM-DD')}
            error={dateError}
            onChange={e => {
              setDraft(d => ({ ...d, date: e.target.value }));
              setDateError('');
            }}
          />
        )}
      </Body>
    </Modal>
  );
};

export default PortfolioItemModal;
