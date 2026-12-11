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
    return res.status(error.statusCode || 500).json({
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
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : 'Server error updating category',
    });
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
// Supports query or body: { action: 'transfer' | 'delete_products', targetCategoryId?: string }
export const deleteCategory = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid category ID format' });
    }

    const action = req.query.action || req.body?.action;
    const targetCategoryId =
      req.query.targetCategoryId || req.body?.targetCategoryId;

    const result = await deleteCategoryService(req.params.id, {
      action,
      targetCategoryId,
    });

    if (!result) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    let message = 'Category deleted successfully.';
    if (result.action === 'transfer') {
      message = `Transferred ${result.handledProductCount} item(s) and deleted category.`;
    } else if (result.action === 'delete_products') {
      message = `Deleted category along with ${result.handledProductCount} item(s).`;
    }

    return res.status(200).json({
      success: true,
      message,
      data: {
        handledProductCount: result.handledProductCount,
        action: result.action,
      },
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        code: error.code,
        productCount: error.productCount,
        sampleNames: error.sampleNames,
        message: error.message,
      });
    }
    console.error('Delete Category Error:', error);
    return res.status(500).json({ success: false, message: 'Server error deleting category' });
  }
};