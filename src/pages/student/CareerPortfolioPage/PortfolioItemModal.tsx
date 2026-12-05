import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { RiCloseLine, RiSave3Line } from 'react-icons/ri';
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

const TagBox = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
`;

const TagChip = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 4px 3px 10px;
  font-size: 12px;
  font-weight: 600;
  color: #5b21b6;
  background: #f3e8ff;
  border-radius: 999px;

  button {
    width: 18px;
    height: 18px;
    border: none;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: inherit;
    background: transparent;
    cursor: pointer;

    &:hover {
      background: #e9d5ff;
    }
  }
`;

const DateRow = styled.div`
  display: flex;
  gap: 8px;
`;

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

const DateInput = styled.select`
  width: 150px;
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
  date: new Date().toISOString().slice(0, 7),
  status: null,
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
  const [tagInput, setTagInput] = useState('');
  const [titleError, setTitleError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setDraft(
        editing
          ? {
              title: editing.title,
              description: editing.description,
              tags: editing.tags,
              date: editing.date,
              status: editing.status,
            }
          : emptyDraft()
      );
      setTagInput('');
      setTitleError('');
    }
  }, [isOpen, editing]);

  // Counsellor-assigned entries: only status + completion month are the student's to edit.
  const locked = editing?.source === 'counsellor';

  const addTag = () => {
    const t = tagInput.trim().replace(/,$/, '');
    if (t && !draft.tags.includes(t) && draft.tags.length < 6) {
      setDraft(d => ({ ...d, tags: [...d.tags, t] }));
    }
    setTagInput('');
  };

  const handleSave = () => {
    if (!draft.title.trim()) {
      setTitleError(`${category.singular} name is required.`);
      return;
    }
    onSave({ ...draft, title: draft.title.trim(), description: draft.description.trim() });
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
          label={`${category.singular} Name`}
          placeholder={category.titlePlaceholder}
          value={draft.title}
          maxLength={80}
          disabled={locked}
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
            disabled={locked}
            onChange={e => setDraft(d => ({ ...d, description: e.target.value }))}
          />
        </div>

        {!category.compact && !locked && (
          <div>
            <Input
              label="Tags"
              placeholder="Type a tag and press Enter (e.g. Robotics)"
              value={tagInput}
              onChange={e => setTagInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault();
                  addTag();
                }
              }}
              onBlur={addTag}
            />
            {draft.tags.length > 0 && (
              <TagBox>
                {draft.tags.map(t => (
                  <TagChip key={t}>
                    {t}
                    <button
                      type="button"
                      aria-label={`Remove ${t}`}
                      onClick={() => setDraft(d => ({ ...d, tags: d.tags.filter(x => x !== t) }))}
                    >
                      <RiCloseLine size={12} />
                    </button>
                  </TagChip>
                ))}
              </TagBox>
            )}
          </div>
        )}

        {locked && (
          <div>
            <Label htmlFor="pf-status">Status</Label>
            <DateInput
              id="pf-status"
              value={draft.status ?? 'not_started'}
              onChange={e => setDraft(d => ({ ...d, status: e.target.value as PortfolioStatus }))}
            >
              {PORTFOLIO_STATUSES.map(st => (
                <option key={st.id} value={st.id}>{st.label}</option>
              ))}
            </DateInput>
          </div>
        )}

        <div>
          <Label htmlFor="pf-date">{locked ? 'Date of Completion' : 'Month'}</Label>
          <DateRow>
            <DateInput
              id="pf-date"
              aria-label="Month"
              value={draft.date.slice(5, 7)}
              onChange={e =>
                setDraft(d => ({
                  ...d,
                  date: e.target.value
                    ? `${d.date.slice(0, 4) || String(new Date().getFullYear())}-${e.target.value}`
                    : '',
                }))
              }
            >
              {locked && <option value="">Month</option>}
              {MONTHS.map((m, i) => (
                <option key={m} value={String(i + 1).padStart(2, '0')}>{m}</option>
              ))}
            </DateInput>
            <DateInput
              aria-label="Year"
              style={{ width: 100 }}
              value={draft.date.slice(0, 4)}
              onChange={e =>
                setDraft(d => ({
                  ...d,
                  date: e.target.value ? `${e.target.value}-${d.date.slice(5, 7) || '01'}` : '',
                }))
              }
            >
              {locked && <option value="">Year</option>}
              {Array.from({ length: 31 }, (_, i) => new Date().getFullYear() + 1 - i).map(y => (
                <option key={y} value={String(y)}>{y}</option>
              ))}
            </DateInput>
          </DateRow>
        </div>
      </Body>
    </Modal>
  );
};

export default PortfolioItemModal;
