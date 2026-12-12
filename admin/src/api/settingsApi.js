import api from './api';

export const getAdminSettingsApi = () => {
  return api.get('/settings/admin');
};

export const updateSettingsApi = (payload) => {
  return api.put('/settings', payload);
};

export const addBannerApi = (formData) => {
  return api.post('/settings/banners', formData);
};

export const deleteBannerApi = (bannerId) => {
  return api.delete(`/settings/banners/${bannerId}`);
};

export const testKpraConnectionApi = (payload = {}) => {
  return api.post('/settings/kpra/test', payload);
};

export const testEmailNotificationApi = (payload = {}) => {
  return api.post('/settings/email/test', payload);
};
