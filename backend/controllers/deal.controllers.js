import mongoose from 'mongoose';
import {
  getPublicDealsService,
  getPublicDealByIdService,
  getAdminDealsService,
  createDealService,
  updateDealService,
  deleteDealService,
} from '../services/deal.services.js';

// GET /api/deals (Public)
export const getDeals = async (req, res) => {
  try {
    const deals = await getPublicDealsService(req.query);
    return res.status(200).json({
      success: true,
      count: deals.length,
      data: deals,
    });
  } catch (error) {
    console.error('Get Deals Error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching deals' });
  }
};

// GET /api/deals/admin (Protected)
export const getAdminDeals = async (req, res) => {
  try {
    const deals = await getAdminDealsService(req.query);
    return res.status(200).json({
      success: true,
      count: deals.length,
      data: deals,
    });
  } catch (error) {
    console.error('Get Admin Deals Error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching deals' });
  }
};

// GET /api/deals/:id (Public)
export const getDealById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid deal ID format' });
    }

    const deal = await getPublicDealByIdService(req.params.id);
    if (!deal) {
      return res.status(404).json({ success: false, message: 'Deal not found or inactive' });
    }

    return res.status(200).json({
      success: true,
      data: deal,
    });
  } catch (error) {
    console.error('Get Deal By ID Error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching deal' });
  }
};

// POST /api/deals (Protected)
export const createDeal = async (req, res) => {
  try {
    const deal = await createDealService(req.body, req.file);
    return res.status(201).json({
      success: true,
      message: 'Deal created successfully',
      data: deal,
    });
  } catch (error) {
    console.error('Create Deal Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Server error creating deal',
    });
  }
};

// PUT /api/deals/:id (Protected)
export const updateDeal = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid deal ID format' });
    }

    const deal = await updateDealService(req.params.id, req.body, req.file);
    return res.status(200).json({
      success: true,
      message: 'Deal updated successfully',
      data: deal,
    });
  } catch (error) {
    console.error('Update Deal Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Server error updating deal',
    });
  }
};

// DELETE /api/deals/:id (Protected)
export const deleteDeal = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid deal ID format' });
    }

    await deleteDealService(req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Deal deleted successfully',
    });
  } catch (error) {
    console.error('Delete Deal Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Server error deleting deal',
    });
  }
};