import { apiClient } from './api';

export type PortfolioCategory =
  'certifications' | 'projects' | 'competitions' | 'skills' | 'activities' | 'achievements';

export type PortfolioStatus = 'not_started' | 'in_progress' | 'completed' | 'discontinued';

export interface PortfolioItem {
  id: string;
  category: PortfolioCategory;
  title: string;
  description: string;
  tags: string[];
  date: string; // YYYY-MM (for counsellor-assigned items: completion month, '' until set)
  // 'counsellor' = synced from the counsellor chart; the student only edits status + date.
  source: 'student' | 'counsellor';
  status: PortfolioStatus | null;
}

export type PortfolioItemInput = Omit<PortfolioItem, 'id' | 'source' | 'status'>;
export type PortfolioItemPatch = Partial<Pick<PortfolioItem, 'title' | 'description' | 'tags' | 'date' | 'status'>>;

export type WishList = [string, string]; // career card `cardKey`s ('' = empty slot)

export interface Portfolio {
  items: PortfolioItem[];
  wishList: WishList;
}

// Student-only, always "me" (no student id in the path).
export const portfolioService = {
  // GET /students/me/portfolio — items newest first.
  get: async (): Promise<Portfolio> => {
    const { data } = await apiClient.get<Portfolio>('/students/me/portfolio');
    return { items: data.items ?? [], wishList: [data.wishList?.[0] ?? '', data.wishList?.[1] ?? ''] };
  },

  addItem: async (input: PortfolioItemInput): Promise<PortfolioItem> => {
    const { data } = await apiClient.post<PortfolioItem>('/students/me/portfolio/items', input);
    return data;
  },

  // Category can't change after creation.
  updateItem: async (id: string, patch: PortfolioItemPatch): Promise<PortfolioItem> => {
    const { data } = await apiClient.patch<PortfolioItem>(`/students/me/portfolio/items/${id}`, patch);
    return data;
  },

  removeItem: async (id: string): Promise<void> => {
    await apiClient.delete(`/students/me/portfolio/items/${id}`);
  },

  // PUT replaces both slots; the same non-empty key can't fill both.
  setWishList: async (wishList: WishList): Promise<WishList> => {
    const { data } = await apiClient.put<{ wishList: WishList }>('/students/me/portfolio/wish-list', { wishList });
    return data.wishList;
  },
};
