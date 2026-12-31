import { isAxiosError } from 'axios';
import apiClient from './client';

export type InfoPageType = 'page' | 'faq';

export type ReplacesTab = 'faq' | 'rules' | 'privacy' | 'offer';

export interface InfoPage {
  id: number;
  slug: string;
  title: Record<string, string>;
  content: Record<string, string>;
  page_type: InfoPageType;
  is_active: boolean;
  sort_order: number;
  icon: string | null;
  replaces_tab: ReplacesTab | null;
  created_at: string;
  updated_at: string | null;
}

export interface InfoPageListItem {
  id: number;
  slug: string;
  title: Record<string, string>;
  page_type: InfoPageType;
  is_active: boolean;
  sort_order: number;
  icon: string | null;
  replaces_tab: ReplacesTab | null;
  updated_at: string | null;
}

export interface InfoPageCreateRequest {
  slug: string;
  title: Record<string, string>;
  content: Record<string, string>;
  page_type: InfoPageType;
  is_active: boolean;
  sort_order: number;
  icon: string | null;
  replaces_tab: ReplacesTab | null;
}

export interface InfoPageUpdateRequest {
  slug?: string;
  title?: Record<string, string>;
  content?: Record<string, string>;
  page_type?: InfoPageType;
  is_active?: boolean;
  sort_order?: number;
  icon?: string | null;
  replaces_tab?: ReplacesTab | null;
}

export type TabReplacements = Record<ReplacesTab, string | null>;

/** Single FAQ Q&A item stored in content JSONB. */
export interface FaqItem {
  q: string;
  a: string;
}

export interface InfoPageReorderRequest {
  items: Array<{ id: number; sort_order: number }>;
}

export interface LegacyFaqPage {
  id: number;
  title: string;
  content: string;
  display_order: number;
  is_active: boolean;
  updated_at: string | null;
}

export interface LegacyFaqList {
  language: string;
  enabled: boolean;
  pages: LegacyFaqPage[];
}

export interface LegacyRules {
  language: string;
  content: string;
  updated_at: string | null;
}

export const infoPagesApi = {
  // Public endpoints
  getTabReplacements: async (): Promise<TabReplacements> => {
    const response = await apiClient.get<TabReplacements>('/cabinet/info-pages/tab-replacements');
    return response.data;
  },

  getPages: async (pageType?: InfoPageType): Promise<InfoPageListItem[]> => {
    const params = pageType ? { page_type: pageType } : undefined;
    const response = await apiClient.get<InfoPageListItem[]>('/cabinet/info-pages', { params });
    return response.data;
  },

  getPageBySlug: async (slug: string): Promise<InfoPage> => {
    const response = await apiClient.get<InfoPage>(
      `/cabinet/info-pages/${encodeURIComponent(slug)}`,
    );
    return response.data;
  },

  getForTab: async (tab: ReplacesTab): Promise<InfoPage | null> => {
    try {
      const response = await apiClient.get<InfoPage>(
        `/cabinet/info-pages/for-tab/${encodeURIComponent(tab)}`,
      );
      return response.data;
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 404) {
        return null;
      }
      throw err;
    }
  },

  // Admin endpoints
  getAdminPages: async (pageType?: InfoPageType): Promise<InfoPageListItem[]> => {
    const params = pageType ? { page_type: pageType } : undefined;
    const response = await apiClient.get<InfoPageListItem[]>('/cabinet/admin/info-pages', {
      params,
    });
    return response.data;
  },

  getAdminPage: async (id: number): Promise<InfoPage> => {
    const response = await apiClient.get<InfoPage>(`/cabinet/admin/info-pages/${id}`);
    return response.data;
  },

  createPage: async (data: InfoPageCreateRequest): Promise<InfoPage> => {
    const response = await apiClient.post<InfoPage>('/cabinet/admin/info-pages', data);
    return response.data;
  },

  updatePage: async (id: number, data: InfoPageUpdateRequest): Promise<InfoPage> => {
    const response = await apiClient.put<InfoPage>(`/cabinet/admin/info-pages/${id}`, data);
    return response.data;
  },

  deletePage: async (id: number): Promise<void> => {
    await apiClient.delete(`/cabinet/admin/info-pages/${id}`);
  },

  toggleActive: async (id: number): Promise<InfoPage> => {
    const response = await apiClient.post<InfoPage>(
      `/cabinet/admin/info-pages/${id}/toggle-active`,
    );
    return response.data;
  },

  reorder: async (data: InfoPageReorderRequest): Promise<void> => {
    await apiClient.post('/cabinet/admin/info-pages/reorder', data);
  },

  // Legacy bot-managed FAQ and Rules (cabinet Info tabs)
  getLegacyFaq: async (language: string): Promise<LegacyFaqList> => {
    const response = await apiClient.get<LegacyFaqList>('/cabinet/admin/info-pages/legacy/faq', {
      params: { language },
    });
    return response.data;
  },

  updateLegacyFaqSettings: async (language: string, enabled: boolean): Promise<LegacyFaqList> => {
    const response = await apiClient.put<LegacyFaqList>(
      '/cabinet/admin/info-pages/legacy/faq/settings',
      { language, enabled },
    );
    return response.data;
  },

  createLegacyFaqPage: async (data: {
    language: string;
    title: string;
    content: string;
    display_order?: number;
    is_active?: boolean;
  }): Promise<LegacyFaqPage> => {
    const response = await apiClient.post<LegacyFaqPage>(
      '/cabinet/admin/info-pages/legacy/faq',
      data,
    );
    return response.data;
  },

  updateLegacyFaqPage: async (
    id: number,
    data: {
      title?: string;
      content?: string;
      display_order?: number;
      is_active?: boolean;
    },
  ): Promise<LegacyFaqPage> => {
    const response = await apiClient.put<LegacyFaqPage>(
      `/cabinet/admin/info-pages/legacy/faq/${id}`,
      data,
    );
    return response.data;
  },

  deleteLegacyFaqPage: async (id: number): Promise<void> => {
    await apiClient.delete(`/cabinet/admin/info-pages/legacy/faq/${id}`);
  },

  getLegacyRules: async (language: string): Promise<LegacyRules> => {
    const response = await apiClient.get<LegacyRules>('/cabinet/admin/info-pages/legacy/rules', {
      params: { language },
    });
    return response.data;
  },

  updateLegacyRules: async (language: string, content: string): Promise<LegacyRules> => {
    const response = await apiClient.put<LegacyRules>('/cabinet/admin/info-pages/legacy/rules', {
      language,
      content,
    });
    return response.data;
  },
};
