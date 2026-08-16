import { apiClient } from './client';

export interface RouterTariff {
  id: number;
  name: string;
  description: string | null;
  price_kopeks: number;
  display_order: number;
  is_active: boolean;
}

export interface RouterProductListItem {
  id: number;
  name: string;
  description: string | null;
  image_url: string | null;
  display_order: number;
  is_active: boolean;
  tariffs_count: number;
  min_price_kopeks: number | null;
}

export interface RouterProductDetail {
  id: number;
  name: string;
  description: string | null;
  image_url: string | null;
  display_order: number;
  is_active: boolean;
  tariffs: RouterTariff[];
  created_at?: string;
  updated_at?: string;
}

export interface RouterTariffInput {
  id?: number;
  name: string;
  description?: string | null;
  price_kopeks: number;
  display_order?: number;
  is_active?: boolean;
}

export interface RouterProductCreateRequest {
  name: string;
  description?: string | null;
  image_url?: string | null;
  display_order?: number;
  is_active?: boolean;
  tariffs?: RouterTariffInput[];
}

export interface RouterProductUpdateRequest {
  name?: string;
  description?: string | null;
  image_url?: string | null;
  display_order?: number;
  is_active?: boolean;
  tariffs?: RouterTariffInput[];
}

export const routersApi = {
  getRouters: async (
    includeInactive = true,
  ): Promise<{ items: RouterProductListItem[]; total: number }> => {
    const response = await apiClient.get('/cabinet/admin/routers', {
      params: { include_inactive: includeInactive },
    });
    return response.data;
  },

  getRouter: async (id: number): Promise<RouterProductDetail> => {
    const response = await apiClient.get(`/cabinet/admin/routers/${id}`);
    return response.data;
  },

  createRouter: async (data: RouterProductCreateRequest): Promise<RouterProductDetail> => {
    const response = await apiClient.post('/cabinet/admin/routers', data);
    return response.data;
  },

  updateRouter: async (
    id: number,
    data: RouterProductUpdateRequest,
  ): Promise<RouterProductDetail> => {
    const response = await apiClient.put(`/cabinet/admin/routers/${id}`, data);
    return response.data;
  },

  deleteRouter: async (id: number): Promise<void> => {
    await apiClient.delete(`/cabinet/admin/routers/${id}`);
  },

  toggleRouter: async (id: number): Promise<{ id: number; is_active: boolean }> => {
    const response = await apiClient.post(`/cabinet/admin/routers/${id}/toggle`);
    return response.data;
  },

  updateOrder: async (order: number[]): Promise<void> => {
    await apiClient.put('/cabinet/admin/routers/order', { order });
  },
};
