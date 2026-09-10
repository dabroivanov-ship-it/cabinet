import apiClient from './client';

export interface IpControlOffender {
  panel_user_id: number;
  unique_ip_count: number;
  address_count?: number;
  device_count: number;
  ips: string[];
  telegram_id: number | null;
  username: string | null;
  full_name: string | null;
  email: string | null;
  local_user_id: number | null;
  device_limit: number | null;
}

export interface IpControlStatus {
  enabled: boolean;
  threshold: number;
  window_hours: number;
  interval_minutes: number;
  cooldown_hours: number;
  scheduler_running: boolean;
  remnawave_configured: boolean;
  chat_id: string | null;
  topic_id: number | null;
  default_chat_id?: string | null;
  default_topic_id?: number | null;
  effective_chat_id?: string | null;
  effective_topic_id?: number | null;
  scanned_at: string | null;
  users_checked: number;
  offender_count: number;
  alerts_sent: number;
  offenders: IpControlOffender[];
}

export interface IpControlSettingsUpdate {
  enabled?: boolean;
  threshold?: number;
  window_hours?: number;
  interval_minutes?: number;
  cooldown_hours?: number;
  chat_id?: string | null;
  topic_id?: number | null;
}

export const adminIpControlApi = {
  getStatus: async (): Promise<IpControlStatus> => {
    const response = await apiClient.get<IpControlStatus>('/cabinet/admin/ip-control/status');
    return response.data;
  },
  scanNow: async (): Promise<IpControlStatus> => {
    const response = await apiClient.post<IpControlStatus>('/cabinet/admin/ip-control/scan');
    return response.data;
  },
  updateSettings: async (payload: IpControlSettingsUpdate): Promise<IpControlStatus> => {
    const response = await apiClient.patch<IpControlStatus>(
      '/cabinet/admin/ip-control/settings',
      payload,
    );
    return response.data;
  },
};
