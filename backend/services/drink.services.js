import Drink from '../models/Drink.model.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../utils/cloudinary.util.js';

const DRINK_FOLDER = 'khyber-shinwari/drinks';

const getLowestPrice = (variants) => {
  return Math.min(...variants.map((v) => Number(v.price)));
};

// 1. Public: Available drinks (optional ?type= filter)
export const getAvailableDrinksService = async (typeFilter) => {
  const query = { isAvailable: true };
  if (typeFilter) {
    query.type = typeFilter;
  }
  return await Drink.find(query).sort({ createdAt: -1 }).lean();
};

// 2. Admin: All drinks (including out-of-stock)
export const getAllDrinksAdminService = async (typeFilter) => {
  const query = {};
  if (typeFilter) {
    query.type = typeFilter;
  }
  return await Drink.find(query).sort({ createdAt: -1 }).lean();
};

// 3. Create Drink + Upload Image to Cloudinary
export const createDrinkService = async (data, file) => {
  const startingPrice = getLowestPrice(data.variants);

  let imageObj = { url: '', publicId: '' };
  if (file) {
    imageObj = await uploadToCloudinary(file.buffer, DRINK_FOLDER);
  }

  try {
    const drink = new Drink({
      ...data,
      startingPrice,
      image: imageObj,
    });
    return await drink.save();
  } catch (dbError) {
    if (imageObj.publicId) {
      await deleteFromCloudinary(imageObj.publicId);
    }
    throw dbError;
  }
};

// 4. Update Drink + Safe Image Replacement
export const updateDrinkService = async (id, data, file) => {
  const existingDrink = await Drink.findById(id);
  if (!existingDrink) return null;

  const updatePayload = { ...data };

  if (data.variants && data.variants.length > 0) {
    updatePayload.startingPrice = getLowestPrice(data.variants);
  }

  let newlyUploadedImage = null;
  if (file) {
    newlyUploadedImage = await uploadToCloudinary(file.buffer, DRINK_FOLDER);
    updatePayload.image = newlyUploadedImage;
  }

  try {
    const updatedDrink = await Drink.findByIdAndUpdate(id, updatePayload, {
      new: true,
      runValidators: true,
    });

    if (newlyUploadedImage && existingDrink.image?.publicId) {
      await deleteFromCloudinary(existingDrink.image.publicId);
    }

    return updatedDrink;
  } catch (dbError) {
    if (newlyUploadedImage?.publicId) {
      await deleteFromCloudinary(newlyUploadedImage.publicId);
    }
    throw dbError;
  }
};

// 5. Delete Drink + Clean up Cloudinary Image
export const deleteDrinkService = async (id) => {
  const drink = await Drink.findByIdAndDelete(id);
  if (!drink) return null;

  if (drink.image?.publicId) {
    await deleteFromCloudinary(drink.image.publicId);
  }

  return drink;
};