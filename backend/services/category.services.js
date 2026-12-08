import mongoose from 'mongoose';
import Category from '../models/Category.model.js';
import Product from '../models/Product.model.js';
import { createSlug } from '../utils/category.util.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../utils/cloudinary.util.js';

const CATEGORY_FOLDER = 'khyber-shinwari/categories';

// 1. Public: Active categories sorted by displayOrder
export const getActiveCategoriesService = async () => {
  return await Category.find({ isActive: true })
    .sort({ displayOrder: 1, createdAt: -1 })
    .lean();
};

// 2. Admin: All categories sorted by displayOrder + product counts
export const getAllCategoriesAdminService = async () => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ displayOrder: 1, createdAt: -1 }).lean(),
    Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(
    counts
      .filter((row) => row._id)
      .map((row) => [String(row._id), row.count])
  );

  return categories.map((cat) => ({
    ...cat,
    productCount: countMap.get(String(cat._id)) || 0,
  }));
};

// 3. Create Category (Auto-assigns next displayOrder + uploads image to Cloudinary)
export const createCategoryService = async (data, file) => {
  const baseSlug = createSlug(data.name);
  let slug = baseSlug;

  const existing = await Category.findOne({ slug });
  if (existing) {
    slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
  }

  // Auto-calculate next displayOrder if admin didn't specify one
  let displayOrder = data.displayOrder;
  if (!displayOrder) {
    const lastCategory = await Category.findOne().sort({ displayOrder: -1 }).select('displayOrder').lean();
    displayOrder = lastCategory ? lastCategory.displayOrder + 1 : 1;
  }

  let imageObj = { url: '', publicId: '' };
  if (file) {
    imageObj = await uploadToCloudinary(file.buffer, CATEGORY_FOLDER);
  }

  try {
    const category = new Category({
      ...data,
      slug,
      displayOrder,
      image: imageObj,
    });
    return await category.save();
  } catch (dbError) {
    // Rollback: If DB save fails, delete the uploaded image so no orphan remains
    if (imageObj.publicId) {
      await deleteFromCloudinary(imageObj.publicId);
    }
    throw dbError;
  }
};

// 4. Update Category (Replaces image cleanly if a new file is uploaded)
export const updateCategoryService = async (id, data, file) => {
  const existingCategory = await Category.findById(id);
  if (!existingCategory) return null;

  const updatePayload = { ...data };

  if (data.name && data.name !== existingCategory.name) {
    const baseSlug = createSlug(data.name);
    const slugCollision = await Category.findOne({ slug: baseSlug, _id: { $ne: id } });
    updatePayload.slug = slugCollision ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
  }

  let newlyUploadedImage = null;
  if (file) {
    newlyUploadedImage = await uploadToCloudinary(file.buffer, CATEGORY_FOLDER);
    updatePayload.image = newlyUploadedImage;
  }

  try {
    const updatedCategory = await Category.findByIdAndUpdate(id, updatePayload, {
      new: true,
      runValidators: true,
    });

    // Only delete the old Cloudinary image AFTER DB update succeeds
    if (newlyUploadedImage && existingCategory.image?.publicId) {
      await deleteFromCloudinary(existingCategory.image.publicId);
    }

    return updatedCategory;
  } catch (dbError) {
    if (newlyUploadedImage?.publicId) {
      await deleteFromCloudinary(newlyUploadedImage.publicId);
    }
    throw dbError;
  }
};

// 5. Smooth Bulk Reorder (For Admin Drag & Drop or Up/Down buttons)
export const reorderCategoriesService = async (orderedIds) => {
  const bulkOperations = orderedIds.map((id, index) => ({
    updateOne: {
      filter: { _id: id },
      update: { $set: { displayOrder: index + 1 } },
    },
  }));

  await Category.bulkWrite(bulkOperations);
  return await getAllCategoriesAdminService();
};

// 6. Delete Category Safely (Transfer products or Delete products + Cloudinary cleanup)
export const deleteCategoryService = async (id, options = {}) => {
  const category = await Category.findById(id);
  if (!category) return null;

  const { action, targetCategoryId } = options;
  const linkedProducts = await Product.find({ category: id })
    .select('_id name image')
    .lean();

  if (linkedProducts.length > 0) {
    if (action !== 'transfer' && action !== 'delete_products') {
      const err = new Error(
        `"${category.name}" has ${linkedProducts.length} menu item(s). Choose whether to transfer them to another category or delete them together.`
      );
      err.statusCode = 409;
      err.code = 'CATEGORY_HAS_PRODUCTS';
      err.productCount = linkedProducts.length;
      err.sampleNames = linkedProducts.slice(0, 5).map((p) => p.name);
      throw err;
    }

    if (action === 'transfer') {
      if (
        !targetCategoryId ||
        !mongoose.Types.ObjectId.isValid(targetCategoryId)
      ) {
        const err = new Error(
          'Please select a valid destination category to transfer the products.'
        );
        err.statusCode = 400;
        throw err;
      }
      if (String(targetCategoryId) === String(id)) {
        const err = new Error(
          'Destination category must be different from the category being deleted.'
        );
        err.statusCode = 400;
        throw err;
      }

      const targetCategory = await Category.findById(targetCategoryId)
        .select('_id name')
        .lean();
      if (!targetCategory) {
        const err = new Error('Selected destination category no longer exists.');
        err.statusCode = 404;
        throw err;
      }

      await Product.updateMany(
        { category: id },
        { $set: { category: targetCategory._id } }
      );
    } else if (action === 'delete_products') {
      const publicIds = linkedProducts
        .map((p) => p.image?.publicId)
        .filter(Boolean);

      if (publicIds.length > 0) {
        await Promise.allSettled(
          publicIds.map((pubId) => deleteFromCloudinary(pubId))
        );
      }

      await Product.deleteMany({ category: id });
    }
  }

  await Category.findByIdAndDelete(id);

  if (category.image?.publicId) {
    await deleteFromCloudinary(category.image.publicId);
  }

  return {
    category,
    handledProductCount: linkedProducts.length,
    action: linkedProducts.length > 0 ? action : 'none',
  };
};