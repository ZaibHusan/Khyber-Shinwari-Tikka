import api from './axiosInstance';

// Fetch public restaurant settings (delivery zones, open status, banners, payments)
export const getPublicSettingsApi = () => {
  return api.get('/settings');
};
