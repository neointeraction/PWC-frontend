import React from 'react';
import { RiPlayCircleLine, RiLinkedinBoxFill, RiArrowRightLine } from 'react-icons/ri';

export type NewsLinkKind = 'video' | 'linkedin' | 'article';

export const getLinkKind = (link: string): NewsLinkKind => {
  const l = link.toLowerCase();
  if (l.includes('youtube.com') || l.includes('youtu.be') || l.includes('vimeo.com'))
    return 'video';
  if (l.includes('linkedin.com')) return 'linkedin';
  return 'article';
};

export const getLinkHost = (link: string): string => {
  try {
    return new URL(link).hostname.replace(/^www\./, '');
  } catch {
    return link;
  }
};

export const LINK_META: Record<
  NewsLinkKind,
  { cta: string; badge: string; icon: React.ReactNode }
> = {
  video: { cta: 'Watch video', badge: 'Video', icon: <RiPlayCircleLine size={16} /> },
  linkedin: { cta: 'Read on LinkedIn', badge: 'LinkedIn', icon: <RiLinkedinBoxFill size={16} /> },
  article: { cta: 'Read more', badge: 'Article', icon: <RiArrowRightLine size={16} /> },
};
