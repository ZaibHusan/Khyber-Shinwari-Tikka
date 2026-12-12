import {
  getPublicSettingsService,
  getAdminSettingsService,
  updateSettingsService,
  addBannerService,
  deleteBannerService,
} from '../services/settings.services.js';
import { testKpraConnectionService } from '../services/kpra.services.js';
import { sendTestOrderEmail } from '../services/email.services.js';
import { getOrCreateSettings } from '../services/settings.services.js';

// GET /api/settings (Public)
export const getPublicSettings = async (req, res) => {
  try {
    const data = await getPublicSettingsService();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Get Public Settings Error:', error);
    return res.status(500).json({ success: false, message: 'Server error loading store settings' });
  }
};

// GET /api/settings/admin (Protected)
export const getAdminSettings = async (req, res) => {
  try {
    const data = await getAdminSettingsService();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Get Admin Settings Error:', error);
    return res.status(500).json({ success: false, message: 'Server error loading store settings' });
  }
};

// PUT /api/settings (Protected)
export const updateSettings = async (req, res) => {
  try {
    const data = await updateSettingsService(req.body);
    return res.status(200).json({
      success: true,
      message: 'Store settings updated successfully',
      data,
    });
  } catch (error) {
    console.error('Update Settings Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Server error updating store settings',
    });
  }
};

// POST /api/settings/banners (Protected)
export const addBanner = async (req, res) => {
  try {
    const banners = await addBannerService(req.file, req.body.title);
    return res.status(201).json({
      success: true,
      message: 'Banner uploaded successfully',
      data: banners,
    });
  } catch (error) {
    console.error('Add Banner Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Server error uploading banner',
    });
  }
};

// DELETE /api/settings/banners/:bannerId (Protected)
export const deleteBanner = async (req, res) => {
  try {
    const banners = await deleteBannerService(req.params.bannerId);
    return res.status(200).json({
      success: true,
      message: 'Banner deleted successfully',
      data: banners,
    });
  } catch (error) {
    console.error('Delete Banner Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Server error deleting banner',
    });
  }
};

// POST /api/settings/kpra/test (Protected)
export const testKpraConnection = async (req, res) => {
  try {
    const result = await testKpraConnectionService(req.body || {});
    return res.status(result.ok ? 200 : 400).json({
      success: result.ok,
      message: result.message,
      data: result,
    });
  } catch (error) {
    console.error('Test KPRA Connection Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to test KPRA connection' });
  }
};

// POST /api/settings/email/test (Protected)
export const testEmailNotification = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const targetEmail = String(req.body?.emailNotifyTo || settings.emailNotifyTo || '').trim();
    const result = await sendTestOrderEmail(targetEmail);
    return res.status(200).json({
      success: true,
      message: `Test email sent to ${result.to}`,
      data: result,
    });
  } catch (error) {
    console.error('Test Email Notification Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Failed to send test email. Check SMTP settings.',
    });
  }
};