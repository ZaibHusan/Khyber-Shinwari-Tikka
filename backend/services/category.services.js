import Category from '../models/Category.model.js';
import { createSlug } from '../utils/category.util.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../utils/cloudinary.util.js';

const CATEGORY_FOLDER = 'khyber-shinwari/categories';

// 1. Public: Active categories sorted by displayOrder
export const getActiveCategoriesService = async () => {
  return await Category.find({ isActive: true })
    .sort({ displayOrder: 1, createdAt: -1 })
    .lean();
};

// 2. Admin: All categories sorted by displayOrder
export const getAllCategoriesAdminService = async () => {
  return await Category.find()
    .sort({ displayOrder: 1, createdAt: -1 })
    .lean();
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

// 6. Delete Category + Remove Image from Cloudinary
export const deleteCategoryService = async (id) => {
  const category = await Category.findByIdAndDelete(id);
  if (!category) return null;

  if (category.image?.publicId) {
    await deleteFromCloudinary(category.image.publicId);
  }

  return category;
};