import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { RiCloseLine, RiSave3Line } from 'react-icons/ri';
import { Modal } from '@/components/Modal';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { PortfolioItem } from '@/store/careerPortfolio.store';
import { CategoryConfig } from './portfolioConfig';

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

const DateInput = styled.input`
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

type Draft = Omit<PortfolioItem, 'id' | 'category'>;

const emptyDraft = (): Draft => ({
  title: '',
  description: '',
  tags: [],
  date: new Date().toISOString().slice(0, 7),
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
            }
          : emptyDraft()
      );
      setTagInput('');
      setTitleError('');
    }
  }, [isOpen, editing]);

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

        {!category.compact && (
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

        <div>
          <Label htmlFor="pf-date">Month</Label>
          <DateInput
            id="pf-date"
            type="month"
            value={draft.date}
            onChange={e => setDraft(d => ({ ...d, date: e.target.value }))}
          />
        </div>
      </Body>
    </Modal>
  );
};

export default PortfolioItemModal;
