import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// UI mockup store for the student's Career Portfolio (text-only entries — no images).

export type PortfolioCategory =
  'certifications' | 'projects' | 'competitions' | 'skills' | 'activities' | 'achievements';

export interface PortfolioItem {
  id: string;
  category: PortfolioCategory;
  title: string;
  description: string;
  tags: string[];
  date: string; // YYYY-MM
}

interface CareerPortfolioStore {
  items: PortfolioItem[];
  wishList: [string, string]; // career-compass card ids ('' = empty slot)
  addItem: (item: Omit<PortfolioItem, 'id'>) => void;
  updateItem: (item: PortfolioItem) => void;
  removeItem: (id: string) => void;
  setWish: (slot: 0 | 1, careerId: string) => void;
}

const SEED: PortfolioItem[] = [
  {
    id: 'pf-1',
    category: 'projects',
    title: 'School Website (Prototype)',
    description: 'Designed and developed a basic school website using HTML, CSS and JavaScript.',
    tags: ['Web Development', 'HTML', 'CSS', 'JavaScript'],
    date: '2026-08',
  },
  {
    id: 'pf-2',
    category: 'projects',
    title: 'UI/UX Redesign – School App',
    description:
      'Created wireframes and a redesign concept to make the school app more student-friendly.',
    tags: ['UI/UX Design', 'Figma', 'User Research'],
    date: '2026-06',
  },
  {
    id: 'pf-3',
    category: 'projects',
    title: 'Basic Robotics Car',
    description:
      'Built a simple obstacle-avoiding car using a microcontroller (Arduino) as part of a school innovation project.',
    tags: ['Robotics', 'Arduino', 'Sensors'],
    date: '2026-01',
  },
  {
    id: 'pf-4',
    category: 'certifications',
    title: 'Python for Beginners',
    description: 'Completed a 6-week online course covering Python basics, loops and functions.',
    tags: ['Programming', 'Python'],
    date: '2026-05',
  },
  {
    id: 'pf-5',
    category: 'certifications',
    title: 'Introduction to Design Thinking',
    description: 'Short certificate course on empathy mapping, ideation and prototyping.',
    tags: ['Design', 'Problem Solving'],
    date: '2026-03',
  },
  {
    id: 'pf-6',
    category: 'competitions',
    title: 'Inter-school Science Fair',
    description: 'Presented a solar-powered water purifier model; reached the district finals.',
    tags: ['Science', 'Innovation'],
    date: '2026-02',
  },
  ...['Logical Reasoning', 'Python Basics', 'Public Speaking', 'Sketching', 'Team Work'].map(
    (s, i) => ({
      id: `pf-sk-${i}`,
      category: 'skills' as const,
      title: s,
      description: '',
      tags: [],
      date: '2026-07',
    })
  ),
  {
    id: 'pf-7',
    category: 'activities',
    title: 'Student Council Member',
    description: 'Helped organise school events and represented my class in council meetings.',
    tags: ['Leadership'],
    date: '2026-04',
  },
  {
    id: 'pf-8',
    category: 'activities',
    title: 'School Robotics Club',
    description: 'Weekly sessions building and programming small robots with juniors.',
    tags: ['Robotics', 'Mentoring'],
    date: '2025-11',
  },
  {
    id: 'pf-9',
    category: 'activities',
    title: 'Community Clean-up Drive',
    description: 'Volunteered with a neighbourhood group for monthly clean-up drives.',
    tags: ['Volunteering'],
    date: '2025-09',
  },
  {
    id: 'pf-10',
    category: 'achievements',
    title: 'Math Olympiad – Silver Medal',
    description: 'Awarded silver at the regional Mathematics Olympiad.',
    tags: ['Mathematics'],
    date: '2026-01',
  },
  {
    id: 'pf-11',
    category: 'achievements',
    title: 'Best Project Award',
    description: 'Robotics car project won "Best Project" at the school innovation day.',
    tags: ['Robotics'],
    date: '2026-01',
  },
];

export const useCareerPortfolioStore = create<CareerPortfolioStore>()(
  persist(
    set => ({
      items: SEED,
      wishList: ['cc-3', ''],
      addItem: item =>
        set(state => ({ items: [{ ...item, id: `pf-${Date.now()}` }, ...state.items] })),
      updateItem: item =>
        set(state => ({ items: state.items.map(i => (i.id === item.id ? item : i)) })),
      removeItem: id => set(state => ({ items: state.items.filter(i => i.id !== id) })),
      setWish: (slot, careerId) =>
        set(state => {
          const next = [...state.wishList] as [string, string];
          next[slot] = careerId;
          return { wishList: next };
        }),
    }),
    { name: 'pwc-career-portfolio' }
  )
);
