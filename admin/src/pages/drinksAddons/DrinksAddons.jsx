import React, { useState, useEffect, useMemo } from "react";
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  UploadCloud,
  RefreshCw,
  Coffee,
  Loader2,
} from "lucide-react";
import { useDrinks } from "../../hooks/useDrinks";
import Loader from "../../components/Loader/Loader";
import Toast from "../../components/Toast/Toast";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import PageHeader from "../../components/PageHeader/PageHeader";
import "./DrinksAddons.css";

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

const DRINK_TYPES = [
  { value: "soft_drink", label: "Soft Drink" },
  { value: "mineral_water", label: "Mineral Water" },
  { value: "traditional_beverage", label: "Traditional Lassi" },
  { value: "mocktail_juice", label: "Juice & Mocktail" },
  { value: "hot_beverage", label: "Hot Tea / Qahwa" },
];

const TYPE_LABEL_MAP = Object.fromEntries(
  DRINK_TYPES.map((t) => [t.value, t.label])
);

const createEmptyVariant = () => ({ size: "", price: "" });

export default function DrinksAddons() {
  const {
    drinks,
    loading,
    submitting,
    error,
    fetchDrinks,
    createDrink,
    updateDrink,
    toggleDrinkAvailability,
    deleteDrink,
  } = useDrinks();

  const [activeType, setActiveType] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [toast, setToast] = useState(null);

  // Add / Edit Modal State
  const [modalMode, setModalMode] = useState(null); // 'add' | 'edit' | null
  const [editingDrink, setEditingDrink] = useState(null);
  const [formName, setFormName] = useState("");
  const [formType, setFormType] = useState("soft_drink");
  const [formDesc, setFormDesc] = useState("");
  const [formAvailable, setFormAvailable] = useState(true);
  const [formVariants, setFormVariants] = useState([
    { size: "500ml", price: "150" },
    { size: "1.5 Ltr", price: "260" },
  ]);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [formError, setFormError] = useState("");

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    fetchDrinks();
  }, [fetchDrinks]);

  // Clean up object URLs
  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  // Close modal on ESC
  useEffect(() => {
    if (!modalMode || submitting) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") handleCloseModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalMode, submitting]);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
  };

  // Filtered list
  const filteredDrinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return drinks.filter((drink) => {
      const matchesType = activeType === "all" || drink.type === activeType;
      const matchesSearch =
        !q ||
        drink.name?.toLowerCase().includes(q) ||
        drink.variants?.some((v) => v.size?.toLowerCase().includes(q));
      return matchesType && matchesSearch;
    });
  }, [drinks, activeType, searchQuery]);

  // Open Add Modal
  const handleOpenAdd = () => {
    setModalMode("add");
    setEditingDrink(null);
    setFormName("");
    setFormType("soft_drink");
    setFormDesc("");
    setFormAvailable(true);
    setFormVariants([{ size: "500ml", price: "" }]);
    setImageFile(null);
    setImagePreview("");
    setFormError("");
  };

  // Open Edit Modal
  const handleOpenEdit = (drink) => {
    setModalMode("edit");
    setEditingDrink(drink);
    setFormName(drink.name || "");
    setFormType(drink.type || "soft_drink");
    setFormDesc(drink.description || "");
    setFormAvailable(Boolean(drink.isAvailable));
    setFormVariants(
      drink.variants?.length > 0
        ? drink.variants.map((v) => ({ size: v.size, price: String(v.price) }))
        : [createEmptyVariant()]
    );
    setImageFile(null);
    setImagePreview(drink.image?.url || "");
    setFormError("");
  };

  const handleCloseModal = () => {
    if (submitting) return;
    setModalMode(null);
    setEditingDrink(null);
    setFormError("");
  };

  // Image picker validation
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setFormError("Only JPG, PNG, or WEBP images are allowed.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setFormError("Image is too large. Maximum allowed size is 5MB.");
      return;
    }

    setFormError("");
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  // Variant row helpers
  const handleAddVariantRow = () => {
    setFormVariants((prev) => [...prev, createEmptyVariant()]);
  };

  const handleVariantChange = (index, field, value) => {
    setFormVariants((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const handleRemoveVariantRow = (index) => {
    if (formVariants.length === 1) return;
    setFormVariants((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Submit Create or Update
  const handleSave = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const trimmedName = formName.trim();
    if (trimmedName.length < 2) {
      setFormError("Drink name must be at least 2 characters.");
      return;
    }

    if (modalMode === "add" && !imageFile) {
      setFormError("Please upload a drink image.");
      return;
    }

    const cleanedVariants = formVariants.map((v) => ({
      size: v.size.trim(),
      price: Number(v.price),
    }));

    const hasInvalidVariant = cleanedVariants.some(
      (v) => !v.size || Number.isNaN(v.price) || v.price < 0 || formVariants[cleanedVariants.indexOf(v)]?.price === ""
    );

    if (cleanedVariants.length === 0 || hasInvalidVariant) {
      setFormError("Please enter a valid size name and price for every row.");
      return;
    }

    const formData = new FormData();
    formData.append("name", trimmedName);
    formData.append("type", formType);
    formData.append("description", formDesc.trim());
    formData.append("isAvailable", String(formAvailable));
    formData.append("variants", JSON.stringify(cleanedVariants));
    if (imageFile) {
      formData.append("image", imageFile);
    }

    const res =
      modalMode === "add"
        ? await createDrink(formData)
        : await updateDrink(editingDrink._id, formData);

    if (res.success) {
      setModalMode(null);
      showToast(res.message, "success");
    } else {
      setFormError(res.message);
    }
  };

  // Toggle Availability
  const handleToggleAvailable = async (drink) => {
    if (submitting) return;
    const res = await toggleDrinkAvailability(drink);
    if (res.success) {
      showToast(
        `"${drink.name}" is now ${!drink.isAvailable ? "Available" : "Out of Stock"}.`,
        "success"
      );
    } else {
      showToast(res.message, "error");
    }
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await deleteDrink(deleteTarget._id);
    if (res.success) {
      setDeleteTarget(null);
      showToast(res.message, "success");
    } else {
      showToast(res.message, "error");
    }
  };

  return (
    <div className="drinks-container">
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Reusable TikTok-style Header */}
      <PageHeader
        tag="Beverages Menu"
        title="Drinks & Beverages"
        subtitle="Manage drinks, bottle sizes, and individual prices for your menu and dish pairings."
        actions={
          <>
            <button
              type="button"
              className="drinks-refresh-btn"
              onClick={() => fetchDrinks(true)}
              disabled={loading}
              title="Refresh drinks"
            >
              <RefreshCw size={16} className={loading ? "drinks-spin" : ""} />
            </button>

            <button
              type="button"
              className="drinks-add-btn"
              onClick={handleOpenAdd}
            >
              <Plus size={18} />
              <span>Add Drink</span>
            </button>
          </>
        }
      />

      {/* Filter Tabs */}
      <section className="drinks-tabs-scroll">
        <div className="drinks-tabs">
          <button
            type="button"
            className={`drinks-tab-btn ${activeType === "all" ? "active" : ""}`}
            onClick={() => setActiveType("all")}
          >
            <span>All</span>
            <span className="drinks-tab-count">{drinks.length}</span>
          </button>

          {DRINK_TYPES.map((typeObj) => {
            const count = drinks.filter((d) => d.type === typeObj.value).length;
            return (
              <button
                key={typeObj.value}
                type="button"
                className={`drinks-tab-btn ${
                  activeType === typeObj.value ? "active" : ""
                }`}
                onClick={() => setActiveType(typeObj.value)}
              >
                <span>{typeObj.label}</span>
                <span className="drinks-tab-count">{count}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Search Bar */}
      <section className="drinks-toolbar">
        <div className="drinks-search-wrap">
          <Search size={18} className="drinks-search-icon" />
          <input
            type="text"
            className="drinks-search-input"
            placeholder="Search by drink name or size (e.g. Coca-Cola, 1.5 Ltr)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="drinks-clear-search"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="drinks-count-text">
          Showing <strong>{filteredDrinks.length}</strong> drinks
        </div>
      </section>

      {/* Loading / Error / Empty / Cards Grid */}
      {loading && drinks.length === 0 ? (
        <div className="drinks-state-box">
          <Loader fullScreen={false} label="Loading drinks..." />
        </div>
      ) : error && drinks.length === 0 ? (
        <div className="drinks-state-box">
          <p className="drinks-error-text">{error}</p>
          <button
            type="button"
            className="drinks-add-btn"
            onClick={() => fetchDrinks(true)}
          >
            <RefreshCw size={16} />
            <span>Try Again</span>
          </button>
        </div>
      ) : filteredDrinks.length === 0 ? (
        <div className="drinks-state-box">
          <div className="drinks-empty-icon">
            <Coffee size={32} />
          </div>
          <h3>
            {drinks.length === 0 ? "No drinks added yet" : "No matching drinks"}
          </h3>
          <p>
            {drinks.length === 0
              ? "Add drinks like Coca-Cola, Sprite, Mineral Water, or Traditional Sweet Lassi."
              : "Try clearing your search or switching category tabs."}
          </p>
          {drinks.length === 0 && (
            <button
              type="button"
              className="drinks-add-btn"
              onClick={handleOpenAdd}
            >
              <Plus size={18} />
              <span>Add First Drink</span>
            </button>
          )}
        </div>
      ) : (
        <section className="drinks-grid">
          {filteredDrinks.map((drink) => (
            <div
              key={drink._id}
              className={`drinks-card ${!drink.isAvailable ? "out-of-stock" : ""}`}
            >
              <div className="drinks-card-top">
                {drink.image?.url ? (
                  <img
                    src={drink.image.url}
                    alt={drink.name}
                    className="drinks-thumb"
                    loading="lazy"
                  />
                ) : (
                  <div className="drinks-thumb-empty">No Image</div>
                )}

                <div className="drinks-top-info">
                  <span className="drinks-type-chip">
                    {TYPE_LABEL_MAP[drink.type] || drink.type}
                  </span>
                  <h3 className="drinks-item-name">{drink.name}</h3>
                  <span className="drinks-starting-price">
                    From Rs. {Number(drink.startingPrice || 0).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Size Variants Pills */}
              <div className="drinks-variants-wrap">
                {drink.variants?.map((v, idx) => (
                  <span key={v._id || idx} className="drinks-variant-pill">
                    <span>{v.size}</span>
                    <strong>Rs. {Number(v.price).toLocaleString()}</strong>
                  </span>
                ))}
              </div>

              {drink.description && (
                <p className="drinks-item-desc">{drink.description}</p>
              )}

              <div className="drinks-card-foot">
                <button
                  type="button"
                  className={`drinks-avail-chip ${
                    drink.isAvailable ? "available" : "unavailable"
                  }`}
                  onClick={() => handleToggleAvailable(drink)}
                  disabled={submitting}
                  title="Click to toggle stock availability"
                >
                  {drink.isAvailable ? "Available" : "Out of Stock"}
                </button>

                <div className="drinks-action-btns">
                  <button
                    type="button"
                    className="drinks-act-btn edit"
                    onClick={() => handleOpenEdit(drink)}
                    disabled={submitting}
                  >
                    <Edit2 size={14} />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    className="drinks-act-btn delete"
                    onClick={() => setDeleteTarget(drink)}
                    disabled={submitting}
                    aria-label={`Delete ${drink.name}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Add / Edit Drink Modal */}
      {modalMode && (
        <div className="drinks-modal-backdrop" onClick={handleCloseModal}>
          <div
            className="drinks-modal-dialog"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="drinks-modal-head">
              <h3>{modalMode === "add" ? "Add New Drink" : "Edit Drink"}</h3>
              <button
                type="button"
                className="drinks-modal-close"
                onClick={handleCloseModal}
                disabled={submitting}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="drinks-modal-form">
              {formError && (
                <div className="drinks-form-error" role="alert">
                  {formError}
                </div>
              )}

              <div className="drinks-form-row">
                <div className="drinks-form-field">
                  <label htmlFor="drink-name-input">Drink Name *</label>
                  <input
                    id="drink-name-input"
                    type="text"
                    required
                    disabled={submitting}
                    placeholder="e.g. Coca-Cola, Sweet Lassi"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                  />
                </div>

                <div className="drinks-form-field">
                  <label htmlFor="drink-type-select">Drink Type *</label>
                  <select
                    id="drink-type-select"
                    value={formType}
                    onChange={(e) => setFormType(e.target.value)}
                    disabled={submitting}
                  >
                    {DRINK_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Sizes & Prices */}
              <div className="drinks-variants-section">
                <div className="drinks-variants-head">
                  <label>Sizes & Prices *</label>
                  <span>Each size can have its own price</span>
                </div>

                <div className="drinks-variants-editor">
                  {formVariants.map((variant, idx) => (
                    <div key={idx} className="drinks-variant-row">
                      <input
                        type="text"
                        required
                        disabled={submitting}
                        placeholder="Size (e.g. 500ml, 1.5 Ltr)"
                        value={variant.size}
                        onChange={(e) =>
                          handleVariantChange(idx, "size", e.target.value)
                        }
                      />
                      <input
                        type="number"
                        required
                        min="0"
                        disabled={submitting}
                        placeholder="Price (Rs.)"
                        value={variant.price}
                        onChange={(e) =>
                          handleVariantChange(idx, "price", e.target.value)
                        }
                      />
                      <button
                        type="button"
                        className="drinks-variant-remove"
                        onClick={() => handleRemoveVariantRow(idx)}
                        disabled={formVariants.length === 1 || submitting}
                        aria-label="Remove size"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    className="drinks-add-size-btn"
                    onClick={handleAddVariantRow}
                    disabled={submitting}
                  >
                    <Plus size={14} />
                    <span>Add Another Size</span>
                  </button>
                </div>
              </div>

              {/* Photo Upload */}
              <div className="drinks-form-field">
                <label>
                  Drink Photo {modalMode === "add" ? "*" : "(Optional to replace)"}
                </label>

                <label className="drinks-upload-box">
                  <input
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    onChange={handleFileChange}
                    disabled={submitting}
                    className="drinks-file-hidden"
                  />
                  {imagePreview ? (
                    <div className="drinks-preview-wrap">
                      <img src={imagePreview} alt="Drink preview" />
                      <span className="drinks-preview-hint">Click to change photo</span>
                    </div>
                  ) : (
                    <div className="drinks-upload-placeholder">
                      <UploadCloud size={24} color="#C83D2D" />
                      <strong>Tap to upload photo</strong>
                      <span>JPG, PNG or WEBP (Max 5MB)</span>
                    </div>
                  )}
                </label>
              </div>

              <div className="drinks-form-field">
                <label htmlFor="drink-desc-input">Short Note (Optional)</label>
                <textarea
                  id="drink-desc-input"
                  rows="2"
                  disabled={submitting}
                  placeholder="e.g. Served chilled with mint leaves..."
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                />
              </div>

              <label className="drinks-avail-toggle">
                <input
                  type="checkbox"
                  checked={formAvailable}
                  onChange={(e) => setFormAvailable(e.target.checked)}
                  disabled={submitting}
                />
                <div>
                  <strong>Available for customers</strong>
                  <span>Uncheck if temporarily out of stock</span>
                </div>
              </label>

              <div className="drinks-modal-actions">
                <button
                  type="button"
                  className="drinks-btn cancel"
                  onClick={handleCloseModal}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="drinks-btn submit"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={15} className="drinks-spin" />
                      <span>Saving...</span>
                    </>
                  ) : modalMode === "add" ? (
                    "Add Drink"
                  ) : (
                    "Save Changes"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Drink"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? Its image will also be removed.`
            : ""
        }
        confirmLabel="Yes, Delete"
        loading={submitting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
