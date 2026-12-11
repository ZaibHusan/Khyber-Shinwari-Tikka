import mongoose from 'mongoose';
import {
  getAvailableDrinksService,
  getAllDrinksAdminService,
  createDrinkService,
  updateDrinkService,
  deleteDrinkService,
} from '../services/drink.services.js';

// GET /api/drinks (Public)
export const getDrinks = async (req, res) => {
  try {
    const drinks = await getAvailableDrinksService(req.query.type);
    return res.status(200).json({
      success: true,
      count: drinks.length,
      data: drinks,
    });
  } catch (error) {
    console.error('Get Drinks Error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching drinks' });
  }
};

// GET /api/drinks/admin (Protected)
export const getAdminDrinks = async (req, res) => {
  try {
    const drinks = await getAllDrinksAdminService(req.query.type);
    return res.status(200).json({
      success: true,
      count: drinks.length,
      data: drinks,
    });
  } catch (error) {
    console.error('Get Admin Drinks Error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching drinks' });
  }
};

// POST /api/drinks (Protected)
export const createDrink = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Drink image is required',
      });
    }

    const drink = await createDrinkService(req.body, req.file);
    return res.status(201).json({
      success: true,
      message: 'Drink created successfully',
      data: drink,
    });
  } catch (error) {
    console.error('Create Drink Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Server error creating drink',
    });
  }
};

// PUT /api/drinks/:id (Protected)
export const updateDrink = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid drink ID format' });
    }

    const drink = await updateDrinkService(req.params.id, req.body, req.file);
    if (!drink) {
      return res.status(404).json({ success: false, message: 'Drink not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Drink updated successfully',
      data: drink,
    });
  } catch (error) {
    console.error('Update Drink Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : 'Server error updating drink',
    });
  }
};

// DELETE /api/drinks/:id (Protected)
export const deleteDrink = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid drink ID format' });
    }

    const drink = await deleteDrinkService(req.params.id);
    if (!drink) {
      return res.status(404).json({ success: false, message: 'Drink not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Drink and associated image deleted successfully',
    });
  } catch (error) {
    console.error('Delete Drink Error:', error);
    return res.status(500).json({ success: false, message: 'Server error deleting drink' });
  }
};