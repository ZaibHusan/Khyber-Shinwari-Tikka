import mongoose from 'mongoose';
import {
  getActiveCategoriesService,
  getAllCategoriesAdminService,
  createCategoryService,
  updateCategoryService,
  reorderCategoriesService,
  deleteCategoryService,
} from '../services/category.services.js';

// GET /api/categories (Public)
export const getCategories = async (req, res) => {
  try {
    const categories = await getActiveCategoriesService();
    return res.status(200).json({
      success: true,
      count: categories.length,
      data: categories,
    });
  } catch (error) {
    console.error('Get Categories Error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching categories' });
  }
};

// GET /api/categories/admin (Protected)
export const getAdminCategories = async (req, res) => {
  try {
    const categories = await getAllCategoriesAdminService();
    return res.status(200).json({
      success: true,
      count: categories.length,
      data: categories,
    });
  } catch (error) {
    console.error('Get Admin Categories Error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching categories' });
  }
};

// POST /api/categories (Protected)
export const createCategory = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Category image is required',
      });
    }

    const category = await createCategoryService(req.body, req.file);
    return res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: category,
    });
  } catch (error) {
    console.error('Create Category Error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error creating category',
    });
  }
};

// PUT /api/categories/:id (Protected)
export const updateCategory = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid category ID format' });
    }

    const category = await updateCategoryService(req.params.id, req.body, req.file);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      data: category,
    });
  } catch (error) {
    console.error('Update Category Error:', error);
    return res.status(500).json({ success: false, message: 'Server error updating category' });
  }
};

// PATCH /api/categories/reorder (Protected)
export const reorderCategories = async (req, res) => {
  try {
    const allValidIds = req.body.orderedIds.every((id) => mongoose.Types.ObjectId.isValid(id));
    if (!allValidIds) {
      return res.status(400).json({ success: false, message: 'One or more category IDs are invalid' });
    }

    const updatedList = await reorderCategoriesService(req.body.orderedIds);
    return res.status(200).json({
      success: true,
      message: 'Category order updated successfully',
      data: updatedList,
    });
  } catch (error) {
    console.error('Reorder Categories Error:', error);
    return res.status(500).json({ success: false, message: 'Server error reordering categories' });
  }
};

// DELETE /api/categories/:id (Protected)
export const deleteCategory = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid category ID format' });
    }

    const category = await deleteCategoryService(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Category and associated image deleted successfully',
    });
  } catch (error) {
    console.error('Delete Category Error:', error);
    return res.status(500).json({ success: false, message: 'Server error deleting category' });
  }
};