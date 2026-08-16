import apiClient from './client';

export interface ServerStatusItem {
  id: string;
  name: string;
  country_code: string | null;
  flag: string | null;
  is_online: boolean;
  ping_ms: number | null;
}

export interface ServerStatusResponse {
  enabled: boolean;
  updated_at: string | null;
  total: number;
  online: number;
  servers: ServerStatusItem[];
}

export const serverStatusApi = {
  getStatus: async (): Promise<ServerStatusResponse> => {
    const response = await apiClient.get<ServerStatusResponse>('/cabinet/server-status');
    return response.data;
  },

  getPublicStatus: async (): Promise<ServerStatusResponse> => {
    const response = await apiClient.get<ServerStatusResponse>('/cabinet/server-status/public');
    return response.data;
  },
};
