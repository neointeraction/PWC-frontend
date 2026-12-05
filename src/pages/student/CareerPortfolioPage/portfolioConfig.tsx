import React from 'react';
import {
  RiAwardLine,
  RiMacbookLine,
  RiTrophyLine,
  RiSettings3Line,
  RiTeamLine,
  RiMedalLine,
} from 'react-icons/ri';
import { PortfolioCategory, PortfolioStatus } from '@/services/portfolio.service';

export interface CategoryConfig {
  id: PortfolioCategory;
  label: string;
  singular: string;
  icon: (size?: number) => React.ReactNode;
  titlePlaceholder: string;
  descriptionPlaceholder: string;
  /** Skills are short tags — no description/date needed. */
  compact?: boolean;
}

export const PORTFOLIO_CATEGORIES: CategoryConfig[] = [
  {
    id: 'certifications',
    label: 'Certifications',
    singular: 'Certification',
    icon: (s = 20) => <RiAwardLine size={s} />,
    titlePlaceholder: 'e.g. Python for Beginners',
    descriptionPlaceholder: 'Who issued it and what did you learn?',
  },
  {
    id: 'projects',
    label: 'Projects',
    singular: 'Project',
    icon: (s = 20) => <RiMacbookLine size={s} />,
    titlePlaceholder: 'e.g. School Website (Prototype)',
    descriptionPlaceholder: 'What did you build and how?',
  },
  {
    id: 'competitions',
    label: 'Competitions',
    singular: 'Competition',
    icon: (s = 20) => <RiTrophyLine size={s} />,
    titlePlaceholder: 'e.g. Inter-school Science Fair',
    descriptionPlaceholder: 'What did you present and how far did you get?',
  },
  {
    id: 'skills',
    label: 'Skills',
    singular: 'Skill',
    icon: (s = 20) => <RiSettings3Line size={s} />,
    titlePlaceholder: 'e.g. Public Speaking',
    descriptionPlaceholder: 'How did you build this skill? (optional)',
    compact: true,
  },
  {
    id: 'activities',
    label: 'Activities',
    singular: 'Activity',
    icon: (s = 20) => <RiTeamLine size={s} />,
    titlePlaceholder: 'e.g. Student Council Member',
    descriptionPlaceholder: 'What was your role?',
  },
  {
    id: 'achievements',
    label: 'Habits',
    singular: 'Habit',
    icon: (s = 20) => <RiMedalLine size={s} />,
    titlePlaceholder: 'e.g. Read for 30 minutes daily',
    descriptionPlaceholder: 'What is the habit and how often do you do it?',
  },
];

export const getCategory = (id: PortfolioCategory) =>
  PORTFOLIO_CATEGORIES.find(c => c.id === id) || PORTFOLIO_CATEGORIES[0];

export const PORTFOLIO_STATUSES: { id: PortfolioStatus; label: string }[] = [
  { id: 'not_started', label: 'Not Started' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'completed', label: 'Completed' },
  { id: 'discontinued', label: 'Discontinued' },
];
