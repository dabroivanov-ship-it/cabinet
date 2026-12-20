import apiClient from './client';

export interface AndroidAppInfo {
  available: boolean;
  version: string;
  file_name: string;
  size_bytes: number;
  sha256: string;
  uploaded_at: string | null;
  download_path: string;
}

export const androidAppApi = {
  getPublicInfo: async (): Promise<AndroidAppInfo> => {
    const response = await apiClient.get<AndroidAppInfo>('/cabinet/android-app');
    return response.data;
  },
};

export const adminAndroidAppApi = {
  getInfo: async (): Promise<AndroidAppInfo> => {
    const response = await apiClient.get<AndroidAppInfo>('/cabinet/admin/android-app');
    return response.data;
  },

  uploadApk: async (file: File, version: string): Promise<AndroidAppInfo> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('version', version);
    const response = await apiClient.post<AndroidAppInfo>(
      '/cabinet/admin/android-app/upload',
      formData,
      { timeout: 10 * 60 * 1000 },
    );
    return response.data;
  },

  deleteApk: async (): Promise<AndroidAppInfo> => {
    const response = await apiClient.delete<AndroidAppInfo>('/cabinet/admin/android-app');
    return response.data;
  },
};
