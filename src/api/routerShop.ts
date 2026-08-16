import { apiClient } from './client';

export type DeliveryProvider = 'cdek' | 'yandex_delivery';

export interface RouterShopTariff {
  id: number;
  name: string;
  description: string | null;
  price_kopeks: number;
}

export interface RouterShopProduct {
  id: number;
  name: string;
  description: string | null;
  image_url: string | null;
  tariffs: RouterShopTariff[];
}

export interface RouterOrderCreateRequest {
  router_product_id: number;
  router_product_tariff_id: number;
  delivery_provider: DeliveryProvider;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  recipient_comment?: string | null;
}

export interface RouterOrder {
  id: number;
  product_name: string;
  tariff_name: string;
  amount_kopeks: number;
  status: string;
  delivery_provider: DeliveryProvider;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  recipient_comment: string | null;
  created_at?: string;
}

export interface InsufficientFundsError {
  code: 'insufficient_funds';
  message: string;
  missing_amount: number;
  required_amount: number;
  current_balance: number;
}

export const routerShopApi = {
  getCatalog: async (): Promise<RouterShopProduct[]> => {
    const response = await apiClient.get('/cabinet/routers');
    return response.data.items;
  },

  getProduct: async (id: number): Promise<RouterShopProduct> => {
    const response = await apiClient.get(`/cabinet/routers/${id}`);
    return response.data;
  },

  createOrder: async (data: RouterOrderCreateRequest): Promise<RouterOrder> => {
    const response = await apiClient.post('/cabinet/routers/orders', data);
    return response.data;
  },

  getOrderHistory: async (): Promise<RouterOrder[]> => {
    const response = await apiClient.get('/cabinet/routers/orders/history');
    return response.data;
  },
};
