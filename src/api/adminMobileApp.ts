import apiClient from './client';

export interface AppUpdateSettings {
  enabled: boolean;
  latest_version: string;
  min_version: string;
  download_url: string;
  title: string;
  message: string;
  updated_at: string | null;
}

export interface AppUpdateSettingsPayload {
  enabled: boolean;
  latest_version: string;
  min_version: string;
  download_url: string;
  title: string;
  message: string;
}

export const adminMobileAppApi = {
  getSettings: async (): Promise<AppUpdateSettings> => {
    const response = await apiClient.get<AppUpdateSettings>('/cabinet/admin/app-update');
    return response.data;
  },

  updateSettings: async (payload: AppUpdateSettingsPayload): Promise<AppUpdateSettings> => {
    const response = await apiClient.put<AppUpdateSettings>('/cabinet/admin/app-update', payload);
    return response.data;
  },
};
