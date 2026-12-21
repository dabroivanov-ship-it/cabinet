import apiClient from './client';

export interface AutopaymentSavedCard {
  id: number;
  method_type: string;
  card_last4: string | null;
  card_type: string | null;
  card_expiry_month: string | null;
  card_expiry_year: string | null;
  title: string | null;
  created_at: string;
}

export interface AutopaymentUser {
  user_id: number;
  telegram_id: number | null;
  username: string | null;
  full_name: string;
  email: string | null;
  balance_kopeks: number;
  autopay_enabled: boolean;
  cards_count: number;
  cards: AutopaymentSavedCard[];
  last_linked_at: string | null;
  subscription_active: boolean;
  subscription_status: string | null;
  subscription_end_date: string | null;
}

export interface AutopaymentsListResponse {
  items: AutopaymentUser[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
}

export interface AutopaymentsStats {
  users_with_cards: number;
  total_active_cards: number;
  users_with_autopay: number;
  by_method_type: Record<string, number>;
}

export interface AutopaymentsParams {
  page?: number;
  per_page?: number;
  search?: string;
  method_type?: string;
  autopay_only?: boolean;
}

export interface ChargeSavedCardResponse {
  success: boolean;
  message: string;
  yookassa_payment_id: string | null;
  local_payment_id: number | null;
  status: string | null;
  paid: boolean;
  amount_kopeks: number | null;
}

export interface UnlinkSavedCardResponse {
  success: boolean;
  message: string;
}

export const adminAutopaymentsApi = {
  getStats: async (params?: Omit<AutopaymentsParams, 'page' | 'per_page'>): Promise<AutopaymentsStats> => {
    const response = await apiClient.get<AutopaymentsStats>('/cabinet/admin/autopayments/stats', {
      params,
    });
    return response.data;
  },

  listUsers: async (params?: AutopaymentsParams): Promise<AutopaymentsListResponse> => {
    const response = await apiClient.get<AutopaymentsListResponse>('/cabinet/admin/autopayments', {
      params,
    });
    return response.data;
  },

  chargeCard: async (cardId: number, amountKopeks: number): Promise<ChargeSavedCardResponse> => {
    const response = await apiClient.post<ChargeSavedCardResponse>(
      `/cabinet/admin/autopayments/cards/${cardId}/charge`,
      { amount_kopeks: amountKopeks },
    );
    return response.data;
  },

  unlinkCard: async (cardId: number): Promise<UnlinkSavedCardResponse> => {
    const response = await apiClient.delete<UnlinkSavedCardResponse>(
      `/cabinet/admin/autopayments/cards/${cardId}`,
    );
    return response.data;
  },
};
