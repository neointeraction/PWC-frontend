import React, { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import styled from 'styled-components';
import { RiCalendarLine, RiFullscreenLine, RiFullscreenExitLine } from 'react-icons/ri';
import { Modal } from '@/components/Modal';
import { Button } from '@/components/Button';
import { CareerNewsItem } from '@/mocks/careerNews.mock';
import { getLinkKind, LINK_META } from './newsLink';
import { sanitizeHtml } from '@/utils/richText';
import { richTextContentStyles } from '@/components/RichTextEditor';

const Banner = styled.div<{ $expanded?: boolean }>`
  position: relative;
  height: ${({ $expanded }) => ($expanded ? '360px' : '240px')};
  margin: -4px 0 18px;
  border-radius: 6px;
  overflow: hidden;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const Meta = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.textMuted};
`;

const Heading = styled.h2`
  margin: 8px 0 14px;
  font-size: 22px;
  line-height: 1.35;
  color: ${({ theme }) => theme.colors.text};
`;

// Line breaks only mean something in old plain-text posts. In HTML they are just the source's
// wrapping (Word wraps mid-sentence); the tags carry the layout.
const hasMarkup = (content: string) => /<[a-z][^>]*>/i.test(content);

const Description = styled.div<{ $plainText: boolean }>`
  margin: 0;
  font-size: 15px;
  line-height: 1.75;
  white-space: ${({ $plainText }) => ($plainText ? 'pre-line' : 'normal')};

  ul, ol { margin: 6px 0; padding-left: 22px; white-space: normal; }
  a { color: ${({ theme }) => theme.colors.primary}; }
  color: ${({ theme }) => theme.colors.textSecondary};
  overflow-x: auto;
  ${richTextContentStyles}
`;

interface NewsDetailModalProps {
  item: CareerNewsItem | null;
  onClose: () => void;
}

export const NewsDetailModal: React.FC<NewsDetailModalProps> = ({ item, onClose }) => {
  const [expanded, setExpanded] = useState(false);

  // Each item opens in the default size.
  useEffect(() => {
    setExpanded(false);
  }, [item]);

  if (!item) return null;
  const kind = getLinkKind(item.link);
  const meta = LINK_META[kind];
  const hasLink = Boolean(item.link?.trim());
  const open = () => window.open(item.link, '_blank', 'noopener,noreferrer');

  return (
    <Modal
      isOpen={Boolean(item)}
      onClose={onClose}
      size="lg"
      fullscreen={expanded}
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', width: '100%' }}>
          <Button
            variant="secondary"
            leftIcon={expanded ? <RiFullscreenExitLine size={16} /> : <RiFullscreenLine size={16} />}
            onClick={() => setExpanded(v => !v)}
            style={{ marginRight: 'auto' }}
          >
            {expanded ? 'Collapse' : 'Expand'}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {hasLink && (
            <Button leftIcon={meta.icon} onClick={open}>
              {meta.cta}
            </Button>
          )}
        </div>
      }
    >
      <Banner $expanded={expanded}>
        <img src={item.imageUrl} alt="" />
      </Banner>
      <Meta>
        <RiCalendarLine size={14} /> {dayjs(item.postedAt).format('DD MMMM YYYY')}
      </Meta>
      <Heading>{item.heading}</Heading>
      <Description
        $plainText={!hasMarkup(item.description)}
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.description) }}
      />
    </Modal>
  );
};

export default NewsDetailModal;
