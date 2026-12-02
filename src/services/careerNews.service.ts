import { apiClient } from './api';
import type { CareerNewsItem } from '@/mocks/careerNews.mock';

export type CareerNewsDraft = Omit<CareerNewsItem, 'id' | 'postedAt'>;

export const careerNewsService = {
  // GET /career-news — any logged-in user, newest first.
  list: async (): Promise<CareerNewsItem[]> => {
    const { data } = await apiClient.get<CareerNewsItem[] | { data: CareerNewsItem[] }>('/career-news');
    return Array.isArray(data) ? data : data.data ?? [];
  },

  // POST /career-news — super_admin only. postedAt is set by the server.
  create: async (draft: CareerNewsDraft): Promise<CareerNewsItem> => {
    const { data } = await apiClient.post<CareerNewsItem>('/career-news', draft);
    return data;
  },

  // DELETE /career-news/{id} — super_admin only, 204.
  remove: async (id: string): Promise<void> => {
    await apiClient.delete(`/career-news/${id}`);
  },
};
