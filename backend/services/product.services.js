import Product from '../models/Product.model.js';
import Category from '../models/Category.model.js';
import Drink from '../models/Drink.model.js';
import { createSlug } from '../utils/category.util.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../utils/cloudinary.util.js';

const PRODUCT_FOLDER = 'khyber-shinwari/products';

// Helper: Calculate lowest price from AVAILABLE variants only (null if none available)
const calculateStartingPrice = (variants = []) => {
  const availablePrices = variants
    .filter((v) => v.isAvailable !== false)
    .map((v) => Number(v.price));

  if (availablePrices.length === 0) return null;
  return Math.min(...availablePrices);
};

// Helper: Verify Category and Drink references exist in MongoDB
const validateCatalogReferences = async (categoryId, drinkIds) => {
  if (categoryId) {
    const categoryExists = await Category.exists({ _id: categoryId });
    if (!categoryExists) {
      const err = new Error('Selected category does not exist.');
      err.statusCode = 404;
      throw err;
    }
  }

  if (drinkIds && drinkIds.length > 0) {
    const foundCount = await Drink.countDocuments({ _id: { $in: drinkIds } });
    if (foundCount !== drinkIds.length) {
      const err = new Error('One or more suggested drinks do not exist.');
      err.statusCode = 404;
      throw err;
    }
  }
};

// Helper: Generate unique slug
const generateUniqueSlug = async (name, excludeId = null) => {
  const baseSlug = createSlug(name);
  const query = excludeId ? { slug: baseSlug, _id: { $ne: excludeId } } : { slug: baseSlug };
  const existing = await Product.exists(query);
  return existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
};

// 1. Public: Get available menu (respects Category isActive + available variants)
export const getPublicProductsService = async (filters = {}) => {
  const activeCategories = await Category.find({ isActive: true }).select('_id').lean();
  const activeCategoryIds = activeCategories.map((c) => c._id);

  const query = {
    isAvailable: true,
    startingPrice: { $ne: null },
    category: { $in: activeCategoryIds },
  };

  if (filters.category) {
    query.category = filters.category;
    // Ensure requested category is active
    const isCatActive = activeCategoryIds.some((id) => id.toString() === filters.category);
    if (!isCatActive) return [];
  }

  if (filters.meatType) {
    query.meatType = filters.meatType;
  }

  if (filters.search) {
    const escaped = String(filters.search.trim()).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.name = { $regex: escaped, $options: 'i' };
  }

  return await Product.find(query)
    .populate('category', 'name slug displayOrder')
    .populate('suggestedDrinks', 'name type image variants startingPrice isAvailable')
    .sort({ isPopular: -1, createdAt: -1 })
    .lean();
};

// 2. Public: Get single product details (only if active & orderable)
export const getPublicProductByIdService = async (id) => {
  const product = await Product.findOne({
    _id: id,
    isAvailable: true,
    startingPrice: { $ne: null },
  })
    .populate('category', 'name slug isActive')
    .populate('suggestedDrinks', 'name type image variants startingPrice isAvailable')
    .lean();

  if (!product || !product.category?.isActive) return null;
  return product;
};

// 3. Admin: Get all products (includes unavailable items & inactive categories)
export const getAdminProductsService = async (filters = {}) => {
  const query = {};
  if (filters.category) query.category = filters.category;
  if (filters.meatType) query.meatType = filters.meatType;
  if (filters.search) {
    const escaped = String(filters.search.trim()).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.name = { $regex: escaped, $options: 'i' };
  }

  return await Product.find(query)
    .populate('category', 'name slug isActive')
    .populate('suggestedDrinks', 'name type image startingPrice isAvailable')
    .sort({ createdAt: -1 })
    .lean();
};

// 4. Create Product
export const createProductService = async (data, file) => {
  await validateCatalogReferences(data.category, data.suggestedDrinks);

  const slug = await generateUniqueSlug(data.name);
  const startingPrice = calculateStartingPrice(data.variants);

  let imageObj = { url: '', publicId: '' };
  if (file) {
    imageObj = await uploadToCloudinary(file.buffer, PRODUCT_FOLDER);
  }

  try {
    const product = new Product({
      ...data,
      slug,
      startingPrice,
      image: imageObj,
    });
    const saved = await product.save();
    return await saved.populate([
      { path: 'category', select: 'name slug isActive' },
      { path: 'suggestedDrinks', select: 'name type image startingPrice isAvailable' },
    ]);
  } catch (dbError) {
    if (imageObj.publicId) {
      await deleteFromCloudinary(imageObj.publicId);
    }
    throw dbError;
  }
};

// 5. Update Product (preserves variant/extra _ids & safely replaces image)
export const updateProductService = async (id, data, file) => {
  const existingProduct = await Product.findById(id);
  if (!existingProduct) return null;

  await validateCatalogReferences(data.category, data.suggestedDrinks);

  const updatePayload = { ...data };

  if (data.name && data.name !== existingProduct.name) {
    updatePayload.slug = await generateUniqueSlug(data.name, id);
  }

  if (data.variants) {
    updatePayload.startingPrice = calculateStartingPrice(data.variants);
  }

  let newlyUploadedImage = null;
  if (file) {
    newlyUploadedImage = await uploadToCloudinary(file.buffer, PRODUCT_FOLDER);
    updatePayload.image = newlyUploadedImage;
  }

  try {
    const updatedProduct = await Product.findByIdAndUpdate(id, updatePayload, {
      new: true,
      runValidators: true,
    })
      .populate('category', 'name slug isActive')
      .populate('suggestedDrinks', 'name type image startingPrice isAvailable');

    if (newlyUploadedImage && existingProduct.image?.publicId) {
      await deleteFromCloudinary(existingProduct.image.publicId);
    }

    return updatedProduct;
  } catch (dbError) {
    if (newlyUploadedImage?.publicId) {
      await deleteFromCloudinary(newlyUploadedImage.publicId);
    }
    throw dbError;
  }
};

// 6. Delete Product + Remove Image from Cloudinary
export const deleteProductService = async (id) => {
  const product = await Product.findByIdAndDelete(id);
  if (!product) return null;

  if (product.image?.publicId) {
    await deleteFromCloudinary(product.image.publicId);
  }

  return product;
};