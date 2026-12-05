import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { RiLink, RiAddLine, RiCloseLine } from 'react-icons/ri';
import { Modal } from '@/components/Modal';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { FileUpload } from '@/components/FileUpload';
import { RichTextEditor } from '@/components/RichTextEditor';
import { htmlToText } from '@/utils/richText';
import { CareerNewsItem } from '@/mocks/careerNews.mock';
import { getLinkKind, LINK_META } from './newsLink';

const Body = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const FieldLabel = styled.label`
  display: block;
  margin-bottom: 6px;
  font-size: ${({ theme }) => theme.fontSize.sm};
  font-weight: 600;
  color: ${({ theme }) => theme.colors.text};
`;

const ErrorText = styled.span`
  display: block;
  margin-top: 4px;
  font-size: ${({ theme }) => theme.fontSize.xs};
  color: ${({ theme }) => theme.colors.danger};
`;

const ImagePreview = styled.div`
  position: relative;
  height: 160px;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid ${({ theme }) => theme.colors.border};

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const RemoveImageButton = styled.button`
  position: absolute;
  top: 8px;
  right: 8px;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  background: rgba(17, 12, 40, 0.7);
  cursor: pointer;
`;

const LinkHint = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 6px;
  font-size: ${({ theme }) => theme.fontSize.xs};
  color: ${({ theme }) => theme.colors.primary};
  font-weight: 600;
`;

type NewsDraft = Omit<CareerNewsItem, 'id' | 'postedAt'>;

const EMPTY: NewsDraft = { heading: '', description: '', link: '', imageUrl: '' };

const isValidUrl = (v: string) => {
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

interface AddNewsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (item: NewsDraft) => void;
}

export const AddNewsModal: React.FC<AddNewsModalProps> = ({ isOpen, onClose, onSave }) => {
  const [draft, setDraft] = useState<NewsDraft>(EMPTY);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof NewsDraft, string>>>({});

  useEffect(() => {
    if (!isOpen) {
      setDraft(EMPTY);
      setImageFile(null);
      setErrors({});
    }
  }, [isOpen]);

  const set = (key: keyof NewsDraft, value: string) => {
    setDraft(prev => ({ ...prev, [key]: value }));
    setErrors(prev => ({ ...prev, [key]: undefined }));
  };

  // Read uploaded images as data URLs so they persist with the mock store.
  const handleImageSelect = (file: File) => {
    // Upload only (no pasted image URLs): PNG/JPEG/WebP/GIF, 5 MB max.
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) {
      setErrors(prev => ({ ...prev, imageUrl: 'Use a PNG, JPG, WEBP or GIF image.' }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors(prev => ({ ...prev, imageUrl: 'Image is too large — resize it to under 5 MB.' }));
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => set('imageUrl', String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImageFile(null);
    set('imageUrl', '');
  };

  const handleSave = () => {
    const next: typeof errors = {};
    if (!draft.heading.trim()) next.heading = 'Heading is required.';
    if (!htmlToText(draft.description)) next.description = 'Description is required.';
    if (draft.link.trim() && !isValidUrl(draft.link.trim())) next.link = 'Enter a valid link starting with http(s)://';
    if (!draft.imageUrl) next.imageUrl = 'Add an image.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    onSave({
      heading: draft.heading.trim(),
      description: draft.description.trim(),
      link: draft.link.trim(),
      imageUrl: draft.imageUrl,
    });
  };

  const linkKind = isValidUrl(draft.link) ? getLinkKind(draft.link) : null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add News"
      subtitle="Publish a career update to the Career Library dashboard"
      size="lg"
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', width: '100%' }}>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button leftIcon={<RiAddLine size={16} />} onClick={handleSave}>
            Publish News
          </Button>
        </div>
      }
    >
      <Body>
        <Input
          label="Heading"
          placeholder="e.g. India's semiconductor industry: New opportunities for young professionals"
          value={draft.heading}
          onChange={e => set('heading', e.target.value)}
          error={errors.heading}
          maxLength={140}
        />

        <div>
          <FieldLabel htmlFor="news-description">Description</FieldLabel>
          <RichTextEditor
            id="news-description"
            placeholder="A short summary of the news and why it matters for students…"
            value={draft.description}
            onChange={html => set('description', html)}
            error={Boolean(errors.description)}
          />
          {errors.description && <ErrorText>{errors.description}</ErrorText>}
        </div>

        <div>
          <Input
            label="Link Address (optional)"
            placeholder="https://youtube.com/…  or  https://linkedin.com/…"
            leftIcon={<RiLink size={16} />}
            value={draft.link}
            onChange={e => set('link', e.target.value)}
            error={errors.link}
          />
          {linkKind && (
            <LinkHint>
              {LINK_META[linkKind].icon} Shown as “{LINK_META[linkKind].cta}”
            </LinkHint>
          )}
        </div>

        <div>
          <FieldLabel>Image</FieldLabel>
          {draft.imageUrl ? (
            <ImagePreview>
              <img src={draft.imageUrl} alt="News preview" />
              <RemoveImageButton type="button" onClick={clearImage} aria-label="Remove image">
                <RiCloseLine size={16} />
              </RemoveImageButton>
            </ImagePreview>
          ) : (
            <>
              <FileUpload
                accept="image/*"
                hint="PNG, JPG or WEBP, up to 5 MB — landscape works best"
                onFileSelect={handleImageSelect}
                onFileRemove={clearImage}
                selectedFile={imageFile}
              />
            </>
          )}
          {errors.imageUrl && <ErrorText>{errors.imageUrl}</ErrorText>}
        </div>
      </Body>
    </Modal>
  );
};

export default AddNewsModal;
