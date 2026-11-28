import mongoose from 'mongoose';
import {
  getPublicProductsService,
  getPublicProductByIdService,
  getAdminProductsService,
  createProductService,
  updateProductService,
  deleteProductService,
} from '../services/product.services.js';

// GET /api/products (Public)
export const getProducts = async (req, res) => {
  try {
    if (req.query.category && !mongoose.Types.ObjectId.isValid(req.query.category)) {
      return res.status(400).json({ success: false, message: 'Invalid category ID filter' });
    }

    const products = await getPublicProductsService(req.query);
    return res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (error) {
    console.error('Get Products Error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching products' });
  }
};

// GET /api/products/admin (Protected)
export const getAdminProducts = async (req, res) => {
  try {
    const products = await getAdminProductsService(req.query);
    return res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (error) {
    console.error('Get Admin Products Error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching products' });
  }
};

// GET /api/products/:id (Public)
export const getProductById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID format' });
    }

    const product = await getPublicProductByIdService(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found or unavailable' });
    }

    return res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    console.error('Get Product By ID Error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching product' });
  }
};

// POST /api/products (Protected)
export const createProduct = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Product image is required',
      });
    }

    const product = await createProductService(req.body, req.file);
    return res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: product,
    });
  } catch (error) {
    console.error('Create Product Error:', error);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.message || 'Server error creating product',
    });
  }
};

// PUT /api/products/:id (Protected)
export const updateProduct = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID format' });
    }

    const product = await updateProductService(req.params.id, req.body, req.file);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: product,
    });
  } catch (error) {
    console.error('Update Product Error:', error);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.message || 'Server error updating product',
    });
  }
};

// DELETE /api/products/:id (Protected)
export const deleteProduct = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID format' });
    }

    const product = await deleteProductService(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Product and associated image deleted successfully',
    });
  } catch (error) {
    console.error('Delete Product Error:', error);
    return res.status(500).json({ success: false, message: 'Server error deleting product' });
  }
};