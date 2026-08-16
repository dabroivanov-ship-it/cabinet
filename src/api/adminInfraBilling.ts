import apiClient from './client';

export interface InfraProvider {
  id: number;
  name: string;
  website: string | null;
  login_url: string | null;
  notes: string | null;
  currency: string;
  servers_count: number;
  created_at: string | null;
  updated_at: string | null;
}

export interface InfraServer {
  id: number;
  provider_id: number | null;
  provider_name: string | null;
  remnawave_node_uuid: string | null;
  name: string;
  address: string | null;
  country_code: string | null;
  billing_amount_kopeks: number | null;
  billing_cycle_days: number;
  next_due_date: string | null;
  last_paid_at: string | null;
  payment_status: string;
  is_active: boolean;
  notes: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface InfraPayment {
  id: number;
  server_id: number;
  server_name: string | null;
  provider_id: number | null;
  provider_name: string | null;
  amount_kopeks: number;
  paid_at: string;
  due_date: string | null;
  source: string;
  source_event: string | null;
  notes: string | null;
  created_by_user_id: number | null;
  created_at: string | null;
}

export interface InfraDashboard {
  total_monthly_kopeks: number;
  monthly_is_estimated?: boolean;
  paid_this_month_kopeks?: number;
  active_servers_count: number;
  providers_count: number;
  by_status: Record<string, number>;
  overdue_count?: number;
  overdue_amount_kopeks?: number;
  overdue?: Array<{
    id: number;
    name: string;
    provider_name: string | null;
    next_due_date: string | null;
    payment_status: string;
    billing_amount_kopeks: number | null;
  }>;
  upcoming_count: number;
  upcoming_amount_kopeks?: number;
  upcoming: Array<{
    id: number;
    name: string;
    provider_name: string | null;
    next_due_date: string | null;
    payment_status: string;
    billing_amount_kopeks: number | null;
  }>;
}

export interface InfraProviderPayload {
  name: string;
  website?: string | null;
  login_url?: string | null;
  notes?: string | null;
  currency?: string;
}

export interface InfraServerPayload {
  name: string;
  provider_id?: number | null;
  remnawave_node_uuid?: string | null;
  address?: string | null;
  country_code?: string | null;
  billing_amount_kopeks?: number | null;
  billing_cycle_days?: number;
  next_due_date?: string | null;
  notes?: string | null;
  is_active?: boolean;
}

export interface InfraMarkPaidPayload {
  amount_kopeks: number;
  notes?: string | null;
  extend_due_date?: string | null;
}

export interface InfraSyncResult {
  synced: number;
  created: number;
  updated: number;
  payments_imported?: number;
  message: string;
}

export const adminInfraBillingApi = {
  getDashboard: async (): Promise<InfraDashboard> => {
    const response = await apiClient.get<InfraDashboard>('/cabinet/admin/infra-billing/dashboard');
    return response.data;
  },

  listProviders: async (): Promise<{ items: InfraProvider[]; total: number }> => {
    const response = await apiClient.get<{ items: InfraProvider[]; total: number }>(
      '/cabinet/admin/infra-billing/providers',
    );
    return response.data;
  },

  createProvider: async (payload: InfraProviderPayload): Promise<InfraProvider> => {
    const response = await apiClient.post<InfraProvider>(
      '/cabinet/admin/infra-billing/providers',
      payload,
    );
    return response.data;
  },

  updateProvider: async (id: number, payload: Partial<InfraProviderPayload>): Promise<InfraProvider> => {
    const response = await apiClient.patch<InfraProvider>(
      `/cabinet/admin/infra-billing/providers/${id}`,
      payload,
    );
    return response.data;
  },

  deleteProvider: async (id: number): Promise<void> => {
    await apiClient.delete(`/cabinet/admin/infra-billing/providers/${id}`);
  },

  listServers: async (params?: {
    include_inactive?: boolean;
    provider_id?: number;
    payment_status?: string;
  }): Promise<{ items: InfraServer[]; total: number }> => {
    const response = await apiClient.get<{ items: InfraServer[]; total: number }>(
      '/cabinet/admin/infra-billing/servers',
      { params },
    );
    return response.data;
  },

  createServer: async (payload: InfraServerPayload): Promise<InfraServer> => {
    const response = await apiClient.post<InfraServer>('/cabinet/admin/infra-billing/servers', payload);
    return response.data;
  },

  updateServer: async (id: number, payload: Partial<InfraServerPayload>): Promise<InfraServer> => {
    const response = await apiClient.patch<InfraServer>(
      `/cabinet/admin/infra-billing/servers/${id}`,
      payload,
    );
    return response.data;
  },

  deleteServer: async (id: number): Promise<void> => {
    await apiClient.delete(`/cabinet/admin/infra-billing/servers/${id}`);
  },

  markPaid: async (serverId: number, payload: InfraMarkPaidPayload): Promise<InfraPayment> => {
    const response = await apiClient.post<InfraPayment>(
      `/cabinet/admin/infra-billing/servers/${serverId}/mark-paid`,
      payload,
    );
    return response.data;
  },

  syncNodes: async (): Promise<InfraSyncResult> => {
    const response = await apiClient.post<InfraSyncResult>('/cabinet/admin/infra-billing/sync/nodes');
    return response.data;
  },

  listPayments: async (serverId?: number): Promise<{ items: InfraPayment[]; total: number }> => {
    const response = await apiClient.get<{ items: InfraPayment[]; total: number }>(
      '/cabinet/admin/infra-billing/payments',
      { params: serverId ? { server_id: serverId } : undefined },
    );
    return response.data;
  },
};
