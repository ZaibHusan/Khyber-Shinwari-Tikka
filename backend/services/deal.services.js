import Deal from '../models/Deal.model.js';
import Product from '../models/Product.model.js';
import Drink from '../models/Drink.model.js';
import { createSlug } from '../utils/category.util.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../utils/cloudinary.util.js';

const DEAL_FOLDER = 'khyber-shinwari/deals';

// Helper: Generate unique slug
const generateUniqueSlug = async (name, excludeId = null) => {
  const baseSlug = createSlug(name);
  const query = excludeId ? { slug: baseSlug, _id: { $ne: excludeId } } : { slug: baseSlug };
  const existing = await Deal.exists(query);
  return existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
};

// Helper: Verify any linked Product or Drink IDs exist in MongoDB
const validateDealItemReferences = async (includedItems = []) => {
  const productIds = includedItems
    .filter((item) => item.itemType === 'product' && item.product)
    .map((item) => item.product);

  const drinkIds = includedItems
    .filter((item) => item.itemType === 'drink' && item.drink)
    .map((item) => item.drink);

  if (productIds.length > 0) {
    const uniqueProductIds = [...new Set(productIds.map(String))];
    const foundProducts = await Product.countDocuments({ _id: { $in: uniqueProductIds } });
    if (foundProducts !== uniqueProductIds.length) {
      const err = new Error('One or more selected menu dishes do not exist.');
      err.statusCode = 404;
      throw err;
    }
  }

  if (drinkIds.length > 0) {
    const uniqueDrinkIds = [...new Set(drinkIds.map(String))];
    const foundDrinks = await Drink.countDocuments({ _id: { $in: uniqueDrinkIds } });
    if (foundDrinks !== uniqueDrinkIds.length) {
      const err = new Error('One or more selected drinks/add-ons do not exist.');
      err.statusCode = 404;
      throw err;
    }
  }
};

const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// 1. Public: Get active deals
export const getPublicDealsService = async (filters = {}) => {
  const query = { isActive: true };

  if (filters.search) {
    query.name = { $regex: escapeRegex(filters.search.trim()), $options: 'i' };
  }

  return await Deal.find(query)
    .populate('includedItems.product', 'name image isAvailable')
    .populate('includedItems.drink', 'name type image isAvailable')
    .sort({ isFeatured: -1, sortOrder: 1, createdAt: -1 })
    .lean();
};

// 2. Public: Get single active deal by ID
export const getPublicDealByIdService = async (id) => {
  return await Deal.findOne({ _id: id, isActive: true })
    .populate('includedItems.product', 'name image isAvailable')
    .populate('includedItems.drink', 'name type image isAvailable')
    .lean();
};

// 3. Admin: Get all deals (active + inactive)
export const getAdminDealsService = async (filters = {}) => {
  const query = {};

  if (filters.isActive === 'true') query.isActive = true;
  if (filters.isActive === 'false') query.isActive = false;

  if (filters.search) {
    query.name = { $regex: escapeRegex(filters.search.trim()), $options: 'i' };
  }

  return await Deal.find(query)
    .populate('includedItems.product', 'name image isAvailable')
    .populate('includedItems.drink', 'name type image isAvailable')
    .sort({ sortOrder: 1, createdAt: -1 })
    .lean();
};

// 4. Admin: Create deal
export const createDealService = async (data, file) => {
  await validateDealItemReferences(data.includedItems);

  const slug = await generateUniqueSlug(data.name);

  let image = { url: '', publicId: '' };
  if (file) {
    const uploaded = await uploadToCloudinary(file.buffer, DEAL_FOLDER);
    image = { url: uploaded.url, publicId: uploaded.publicId };
  }

  return await Deal.create({
    ...data,
    slug,
    image,
  });
};

// 5. Admin: Update deal
export const updateDealService = async (id, data, file) => {
  const deal = await Deal.findById(id);
  if (!deal) {
    const err = new Error('Deal not found');
    err.statusCode = 404;
    throw err;
  }

  if (data.includedItems) {
    await validateDealItemReferences(data.includedItems);
  }

  if (data.name && data.name !== deal.name) {
    deal.slug = await generateUniqueSlug(data.name, deal._id);
  }

  if (file) {
    const uploaded = await uploadToCloudinary(file.buffer, DEAL_FOLDER);
    if (deal.image?.publicId) {
      await deleteFromCloudinary(deal.image.publicId).catch((e) =>
        console.error('Old deal image cleanup failed:', e.message)
      );
    }
    deal.image = { url: uploaded.url, publicId: uploaded.publicId };
  }

  Object.assign(deal, data);
  await deal.save();
  return deal;
};

// 6. Admin: Delete deal
export const deleteDealService = async (id) => {
  const deal = await Deal.findById(id);
  if (!deal) {
    const err = new Error('Deal not found');
    err.statusCode = 404;
    throw err;
  }

  if (deal.image?.publicId) {
    await deleteFromCloudinary(deal.image.publicId).catch((e) =>
      console.error('Deal image delete failed:', e.message)
    );
  }

  await deal.deleteOne();
  return deal;
};