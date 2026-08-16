import apiClient from './client';

export interface BalanceUser {
  user_id: number;
  telegram_id: number | null;
  username: string | null;
  full_name: string;
  email: string | null;
  status: string;
  balance_kopeks: number;
  balance_rubles: number;
}

export interface BalancesListResponse {
  items: BalanceUser[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
}

export interface BalancesStats {
  users_with_balance: number;
  total_balance_kopeks: number;
  total_balance_rubles: number;
  avg_balance_kopeks: number;
  avg_balance_rubles: number;
}

export interface BalancesParams {
  page?: number;
  per_page?: number;
  search?: string;
}

export const adminBalancesApi = {
  getStats: async (params?: Omit<BalancesParams, 'page' | 'per_page'>): Promise<BalancesStats> => {
    const response = await apiClient.get<BalancesStats>('/cabinet/admin/balances/stats', {
      params,
    });
    return response.data;
  },

  listUsers: async (params?: BalancesParams): Promise<BalancesListResponse> => {
    const response = await apiClient.get<BalancesListResponse>('/cabinet/admin/balances', {
      params,
    });
    return response.data;
  },
};
