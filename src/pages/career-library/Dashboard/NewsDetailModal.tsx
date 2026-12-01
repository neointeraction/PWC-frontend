import React from 'react';
import dayjs from 'dayjs';
import styled from 'styled-components';
import { RiCalendarLine, RiExternalLinkLine } from 'react-icons/ri';
import { Modal } from '@/components/Modal';
import { Button } from '@/components/Button';
import { CareerNewsItem } from '@/mocks/careerNews.mock';
import { getLinkHost, getLinkKind, LINK_META } from './newsLink';

const Banner = styled.div`
  position: relative;
  height: 240px;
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

const Description = styled.p`
  margin: 0;
  font-size: 15px;
  line-height: 1.75;
  white-space: pre-line;
  color: ${({ theme }) => theme.colors.textSecondary};
`;

const SourceCard = styled.a`
  margin-top: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border: 1px dashed ${({ theme }) => theme.colors.primary};
  border-radius: 6px;
  background: ${({ theme }) => theme.colors.primaryLight};
  color: ${({ theme }) => theme.colors.primary};
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  word-break: break-all;
`;

interface NewsDetailModalProps {
  item: CareerNewsItem | null;
  onClose: () => void;
}

export const NewsDetailModal: React.FC<NewsDetailModalProps> = ({ item, onClose }) => {
  if (!item) return null;
  const kind = getLinkKind(item.link);
  const meta = LINK_META[kind];
  const open = () => window.open(item.link, '_blank', 'noopener,noreferrer');

  return (
    <Modal
      isOpen={Boolean(item)}
      onClose={onClose}
      size="lg"
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', width: '100%' }}>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button leftIcon={meta.icon} onClick={open}>
            {meta.cta}
          </Button>
        </div>
      }
    >
      <Banner>
        <img src={item.imageUrl} alt="" />
      </Banner>
      <Meta>
        <RiCalendarLine size={14} /> {dayjs(item.postedAt).format('DD MMMM YYYY')}
      </Meta>
      <Heading>{item.heading}</Heading>
      <Description>{item.description}</Description>
      <SourceCard href={item.link} target="_blank" rel="noopener noreferrer">
        <span>
          {meta.badge} · {getLinkHost(item.link)}
        </span>
        <RiExternalLinkLine size={16} />
      </SourceCard>
    </Modal>
  );
};

export default NewsDetailModal;
