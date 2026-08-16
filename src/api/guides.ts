import apiClient from './client';

export type GuideIcon = 'routers' | 'vpn' | 'openwrt';

export interface GuideHubSettings {
  kicker: Record<string, string>;
  title: Record<string, string>;
  title_highlight: Record<string, string>;
  description: Record<string, string>;
  meta_title: Record<string, string>;
  meta_description: Record<string, string>;
  updated_at?: string | null;
}

export interface GuidePageLink {
  slug: string;
  link_label: Record<string, string>;
  is_featured?: boolean;
}

export interface GuideCategoryPublic {
  id: number;
  slug: string;
  title: Record<string, string>;
  description: Record<string, string>;
  icon: GuideIcon | string;
  footer_html?: Record<string, string> | null;
  featured_page?: GuidePageLink | null;
  pages: GuidePageLink[];
}

export interface GuideHubPublic {
  kicker: Record<string, string>;
  title: Record<string, string>;
  title_highlight: Record<string, string>;
  description: Record<string, string>;
  meta_title: Record<string, string>;
  meta_description: Record<string, string>;
  categories: GuideCategoryPublic[];
}

export interface GuidePagePublic {
  id: number;
  slug: string;
  title: Record<string, string>;
  content: Record<string, string>;
  meta_title: Record<string, string>;
  meta_description: Record<string, string>;
  category_slug?: string | null;
}

export interface GuideCategory {
  id: number;
  slug: string;
  title: Record<string, string>;
  description: Record<string, string>;
  icon: string;
  footer_html?: Record<string, string> | null;
  sort_order: number;
  is_active: boolean;
  updated_at?: string | null;
}

export interface GuidePageListItem {
  id: number;
  slug: string;
  category_id: number | null;
  title: Record<string, string>;
  link_label: Record<string, string>;
  is_featured: boolean;
  sort_order: number;
  is_active: boolean;
  updated_at?: string | null;
}

export interface GuidePage extends GuidePageListItem {
  content: Record<string, string>;
  meta_title: Record<string, string>;
  meta_description: Record<string, string>;
  created_at: string;
}

export interface GuidePageCreateRequest {
  slug: string;
  category_id: number | null;
  title: Record<string, string>;
  link_label: Record<string, string>;
  content: Record<string, string>;
  meta_title: Record<string, string>;
  meta_description: Record<string, string>;
  is_featured: boolean;
  sort_order: number;
  is_active: boolean;
}

export type GuidePageUpdateRequest = Partial<GuidePageCreateRequest>;

export interface GuideCategoryCreateRequest {
  slug: string;
  title: Record<string, string>;
  description: Record<string, string>;
  icon: string;
  footer_html?: Record<string, string> | null;
  sort_order: number;
  is_active: boolean;
}

export type GuideCategoryUpdateRequest = Partial<GuideCategoryCreateRequest>;

export type GuideHubSettingsUpdateRequest = Partial<
  Omit<GuideHubSettings, 'updated_at'>
>;

export const guidesApi = {
  getHub: async (): Promise<GuideHubPublic> => {
    const response = await apiClient.get<GuideHubPublic>('/cabinet/guides/hub');
    return response.data;
  },

  getPageBySlug: async (slug: string): Promise<GuidePagePublic> => {
    const response = await apiClient.get<GuidePagePublic>(
      `/cabinet/guides/pages/${encodeURIComponent(slug)}`,
    );
    return response.data;
  },

  getHubSettings: async (): Promise<GuideHubSettings> => {
    const response = await apiClient.get<GuideHubSettings>('/cabinet/admin/guides/hub-settings');
    return response.data;
  },

  updateHubSettings: async (data: GuideHubSettingsUpdateRequest): Promise<GuideHubSettings> => {
    const response = await apiClient.put<GuideHubSettings>(
      '/cabinet/admin/guides/hub-settings',
      data,
    );
    return response.data;
  },

  getCategories: async (): Promise<GuideCategory[]> => {
    const response = await apiClient.get<GuideCategory[]>('/cabinet/admin/guides/categories');
    return response.data;
  },

  createCategory: async (data: GuideCategoryCreateRequest): Promise<GuideCategory> => {
    const response = await apiClient.post<GuideCategory>('/cabinet/admin/guides/categories', data);
    return response.data;
  },

  updateCategory: async (id: number, data: GuideCategoryUpdateRequest): Promise<GuideCategory> => {
    const response = await apiClient.put<GuideCategory>(
      `/cabinet/admin/guides/categories/${id}`,
      data,
    );
    return response.data;
  },

  deleteCategory: async (id: number): Promise<void> => {
    await apiClient.delete(`/cabinet/admin/guides/categories/${id}`);
  },

  getPages: async (): Promise<GuidePageListItem[]> => {
    const response = await apiClient.get<GuidePageListItem[]>('/cabinet/admin/guides/pages');
    return response.data;
  },

  getPage: async (id: number): Promise<GuidePage> => {
    const response = await apiClient.get<GuidePage>(`/cabinet/admin/guides/pages/${id}`);
    return response.data;
  },

  createPage: async (data: GuidePageCreateRequest): Promise<GuidePage> => {
    const response = await apiClient.post<GuidePage>('/cabinet/admin/guides/pages', data);
    return response.data;
  },

  updatePage: async (id: number, data: GuidePageUpdateRequest): Promise<GuidePage> => {
    const response = await apiClient.put<GuidePage>(`/cabinet/admin/guides/pages/${id}`, data);
    return response.data;
  },

  deletePage: async (id: number): Promise<void> => {
    await apiClient.delete(`/cabinet/admin/guides/pages/${id}`);
  },
};
