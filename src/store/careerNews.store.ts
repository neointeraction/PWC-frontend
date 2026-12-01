import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CAREER_NEWS_MOCK, CareerNewsItem } from '@/mocks/careerNews.mock';

// UI mockup store — keeps admin-added news in localStorage so it survives a role switch.

interface CareerNewsStore {
  news: CareerNewsItem[];
  addNews: (item: Omit<CareerNewsItem, 'id' | 'postedAt'>) => void;
  removeNews: (id: string) => void;
}

export const useCareerNewsStore = create<CareerNewsStore>()(
  persist(
    set => ({
      news: CAREER_NEWS_MOCK,
      addNews: item =>
        set(state => ({
          news: [
            {
              ...item,
              id: `news-${Date.now()}`,
              postedAt: new Date().toISOString().slice(0, 10),
            },
            ...state.news,
          ],
        })),
      removeNews: id => set(state => ({ news: state.news.filter(n => n.id !== id) })),
    }),
    { name: 'pwc-career-news' }
  )
);
