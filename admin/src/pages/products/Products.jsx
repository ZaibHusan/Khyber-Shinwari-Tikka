import React, { useState, useEffect, useMemo } from "react";
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  UploadCloud,
  RefreshCw,
  UtensilsCrossed,
  Flame,
  Loader2,
} from "lucide-react";
import { useProducts } from "../../hooks/useProducts";
import { useCategories } from "../../hooks/useCategories";
import { useDrinks } from "../../hooks/useDrinks";
import PageHeader from "../../components/PageHeader/PageHeader";
import Loader from "../../components/Loader/Loader";
import Toast from "../../components/Toast/Toast";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import "./Products.css";

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/heic",
  "image/heif",
];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

const MEAT_TYPES = [
  { value: "none", label: "None / Not Applicable" },
  { value: "mutton", label: "Mutton / Lamb" },
  { value: "chicken", label: "Chicken" },
  { value: "beef", label: "Beef / Veal" },
  { value: "desi_chicken", label: "Desi Chicken" },
  { value: "vegetarian", label: "Vegetarian" },
];

const MEAT_LABEL_MAP = Object.fromEntries(
  MEAT_TYPES.map((m) => [m.value, m.label])
);

const SPICE_PRESETS = ["Mild", "Medium", "Spicy", "Extra Spicy"];

const createEmptyVariant = () => ({
  name: "",
  portion: "",
  price: "",
  isAvailable: true,
});

const createEmptyExtra = () => ({
  name: "",
  price: "",
  isAvailable: true,
});

export default function Products() {
  const {
    products,
    loading,
    submitting,
    error,
    fetchProducts,
    createProduct,
    updateProduct,
    toggleProductAvailability,
    deleteProduct,
  } = useProducts();

  const { categories, fetchCategories } = useCategories();
  const { drinks, fetchDrinks } = useDrinks();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedMeat, setSelectedMeat] = useState("all");
  const [toast, setToast] = useState(null);

  // Modal State
  const [modalMode, setModalMode] = useState(null); // 'add' | 'edit' | null
  const [editingProduct, setEditingProduct] = useState(null);
  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("");
  const [formMeatType, setFormMeatType] = useState("none");
  const [formDesc, setFormDesc] = useState("");
  const [formIsPopular, setFormIsPopular] = useState(false);
  const [formAvailable, setFormAvailable] = useState(true);
  const [formVariants, setFormVariants] = useState([createEmptyVariant()]);
  const [formSpiceOptions, setFormSpiceOptions] = useState([]);
  const [formExtras, setFormExtras] = useState([]);
  const [formDrinks, setFormDrinks] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [formError, setFormError] = useState("");

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Load products, categories, and drinks on mount
  useEffect(() => {
    fetchProducts();
    fetchCategories();
    fetchDrinks();
  }, [fetchProducts, fetchCategories, fetchDrinks]);

  // Clean up blob preview URLs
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

  // Filtered products
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const catId = p.category?._id || p.category;
      const matchesCat =
        selectedCategory === "all" || catId === selectedCategory;
      const matchesMeat =
        selectedMeat === "all" || p.meatType === selectedMeat;
      const matchesSearch =
        !q ||
        p.name?.toLowerCase().includes(q) ||
        p.category?.name?.toLowerCase().includes(q);

      return matchesCat && matchesMeat && matchesSearch;
    });
  }, [products, searchQuery, selectedCategory, selectedMeat]);

  // Open Add Modal
  const handleOpenAdd = () => {
    setModalMode("add");
    setEditingProduct(null);
    setFormName("");
    setFormCategory(categories[0]?._id || "");
    setFormMeatType("none");
    setFormDesc("");
    setFormIsPopular(false);
    setFormAvailable(true);
    setFormVariants([
      { name: "Half KG", portion: "500g", price: "", isAvailable: true },
    ]);
    setFormSpiceOptions([]);
    setFormExtras([]);
    setFormDrinks([]);
    setImageFile(null);
    setImagePreview("");
    setFormError("");
  };

  // Open Edit Modal (preserves existing _ids on variants & extras)
  const handleOpenEdit = (product) => {
    setModalMode("edit");
    setEditingProduct(product);
    setFormName(product.name || "");
    setFormCategory(product.category?._id || product.category || "");
    setFormMeatType(product.meatType || "none");
    setFormDesc(product.description || "");
    setFormIsPopular(Boolean(product.isPopular));
    setFormAvailable(Boolean(product.isAvailable));

    setFormVariants(
      product.variants?.length > 0
        ? product.variants.map((v) => ({
            _id: v._id,
            name: v.name,
            portion: v.portion || "",
            price: String(v.price),
            isAvailable: v.isAvailable !== false,
          }))
        : [createEmptyVariant()]
    );

    setFormSpiceOptions(product.spiceOptions ? [...product.spiceOptions] : []);

    setFormExtras(
      product.extras?.length > 0
        ? product.extras.map((ex) => ({
            _id: ex._id,
            name: ex.name,
            price: String(ex.price),
            isAvailable: ex.isAvailable !== false,
          }))
        : []
    );

    setFormDrinks(
      product.suggestedDrinks?.map((d) => d._id || d) || []
    );

    setImageFile(null);
    setImagePreview(product.image?.url || "");
    setFormError("");
  };

  const handleCloseModal = () => {
    if (submitting) return;
    setModalMode(null);
    setEditingProduct(null);
    setFormError("");
  };

  // File Selection & Validation
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setFormError("Please select a valid image (JPG, PNG, WEBP, AVIF, or HEIC).");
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

  // Variant Handlers
  const handleAddVariant = () => {
    setFormVariants((prev) => [...prev, createEmptyVariant()]);
  };

  const handleVariantChange = (index, field, value) => {
    setFormVariants((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const handleRemoveVariant = (index) => {
    if (formVariants.length === 1) return;
    setFormVariants((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Spice Chips Toggle
  const handleToggleSpice = (level) => {
    setFormSpiceOptions((prev) =>
      prev.includes(level) ? prev.filter((s) => s !== level) : [...prev, level]
    );
  };

  // Extra Handlers
  const handleAddExtra = () => {
    setFormExtras((prev) => [...prev, createEmptyExtra()]);
  };

  const handleExtraChange = (index, field, value) => {
    setFormExtras((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const handleRemoveExtra = (index) => {
    setFormExtras((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Drink Toggle
  const handleToggleDrink = (drinkId) => {
    setFormDrinks((prev) =>
      prev.includes(drinkId)
        ? prev.filter((id) => id !== drinkId)
        : [...prev, drinkId]
    );
  };

  // Submit Create or Update
  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const trimmedName = formName.trim();
    if (trimmedName.length < 2) {
      setFormError("Dish name must be at least 2 characters.");
      return;
    }

    if (!formCategory) {
      setFormError("Please select a category.");
      return;
    }

    if (modalMode === "add" && !imageFile) {
      setFormError("Please upload a dish image.");
      return;
    }

    // Validate Variants
    const cleanedVariants = [];
    const seenVariantNames = new Set();
    for (const v of formVariants) {
      const vName = v.name.trim();
      const rawPrice = String(v.price).trim();
      const numPrice = Number(rawPrice);

      if (!vName || rawPrice === "" || Number.isNaN(numPrice) || numPrice < 0) {
        setFormError("Every portion/variant needs a valid name and price.");
        return;
      }

      const key = vName.toLowerCase();
      if (seenVariantNames.has(key)) {
        setFormError(`Duplicate variant name "${vName}" is not allowed.`);
        return;
      }
      seenVariantNames.add(key);

      const item = {
        name: vName,
        portion: v.portion.trim(),
        price: numPrice,
        isAvailable: v.isAvailable,
      };
      if (v._id) item._id = v._id;
      cleanedVariants.push(item);
    }

    // Validate Extras
    const cleanedExtras = [];
    const seenExtraNames = new Set();
    for (const ex of formExtras) {
      const exName = ex.name.trim();
      const rawPrice = String(ex.price).trim();
      const numPrice = Number(rawPrice);

      if (!exName || rawPrice === "" || Number.isNaN(numPrice) || numPrice < 0) {
        setFormError("Every extra item needs a valid name and price.");
        return;
      }

      const key = exName.toLowerCase();
      if (seenExtraNames.has(key)) {
        setFormError(`Duplicate extra name "${exName}" is not allowed.`);
        return;
      }
      seenExtraNames.add(key);

      const item = {
        name: exName,
        price: numPrice,
        isAvailable: ex.isAvailable,
      };
      if (ex._id) item._id = ex._id;
      cleanedExtras.push(item);
    }

    const formData = new FormData();
    formData.append("name", trimmedName);
    formData.append("category", formCategory);
    formData.append("meatType", formMeatType);
    formData.append("description", formDesc.trim());
    formData.append("isPopular", String(formIsPopular));
    formData.append("isAvailable", String(formAvailable));
    formData.append("variants", JSON.stringify(cleanedVariants));
    formData.append("spiceOptions", JSON.stringify(formSpiceOptions));
    formData.append("extras", JSON.stringify(cleanedExtras));
    formData.append("suggestedDrinks", JSON.stringify(formDrinks));

    if (imageFile) {
      formData.append("image", imageFile);
    }

    const res =
      modalMode === "add"
        ? await createProduct(formData)
        : await updateProduct(editingProduct._id, formData);

    if (res.success) {
      setModalMode(null);
      showToast(res.message, "success");
    } else {
      setFormError(res.message);
    }
  };

  // Toggle Availability
  const handleToggleAvailable = async (product) => {
    if (submitting) return;
    const res = await toggleProductAvailability(product);
    if (res.success) {
      showToast(
        `"${product.name}" is now ${!product.isAvailable ? "In Stock" : "Out of Stock"}.`,
        "success"
      );
    } else {
      showToast(res.message, "error");
    }
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await deleteProduct(deleteTarget._id);
    if (res.success) {
      setDeleteTarget(null);
      showToast(res.message, "success");
    } else {
      showToast(res.message, "error");
    }
  };

  return (
    <div className="prod-container">
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Reusable TikTok-style Header */}
      <PageHeader
        tag="Catalogue Management"
        title="Menu Items & Dishes"
        subtitle="Manage dishes, portion sizes, spice choices, extras, and drink pairings."
        actions={
          <div className="prod-header-actions">
            <button
              type="button"
              className="prod-refresh-btn"
              onClick={() => fetchProducts(true)}
              disabled={loading}
              title="Refresh menu items"
            >
              <RefreshCw size={16} className={loading ? "prod-spin" : ""} />
            </button>

            <button
              type="button"
              className="prod-add-btn"
              onClick={handleOpenAdd}
            >
              <Plus size={18} />
              <span>Add Dish</span>
            </button>
          </div>
        }
      />

      {/* Search & Filters */}
      <section className="prod-toolbar">
        <div className="prod-search-wrap">
          <Search size={18} className="prod-search-icon" />
          <input
            type="text"
            className="prod-search-input"
            placeholder="Search dishes by name or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="prod-clear-search"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="prod-filters">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="prod-select"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={selectedMeat}
            onChange={(e) => setSelectedMeat(e.target.value)}
            className="prod-select"
          >
            <option value="all">All Meat Types</option>
            {MEAT_TYPES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Loading / Error / Empty / Content */}
      {loading && products.length === 0 ? (
        <div className="prod-state-box">
          <Loader fullScreen={false} label="Loading menu items..." />
        </div>
      ) : error && products.length === 0 ? (
        <div className="prod-state-box">
          <p className="prod-error-text">{error}</p>
          <button
            type="button"
            className="prod-add-btn"
            onClick={() => fetchProducts(true)}
          >
            <RefreshCw size={16} />
            <span>Try Again</span>
          </button>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="prod-state-box">
          <div className="prod-empty-icon">
            <UtensilsCrossed size={32} />
          </div>
          <h3>
            {products.length === 0 ? "No dishes added yet" : "No matching dishes"}
          </h3>
          <p>
            {products.length === 0
              ? "Add your first dish like Peshawar Shinwari Mutton or Charcoal Tikka."
              : "Try clearing your search or changing filters."}
          </p>
          {products.length === 0 && (
            <button
              type="button"
              className="prod-add-btn"
              onClick={handleOpenAdd}
            >
              <Plus size={18} />
              <span>Add First Dish</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* DESKTOP TABLE VIEW */}
          <section className="prod-table-card">
            <div className="prod-table-wrap">
              <table className="prod-table">
                <thead>
                  <tr>
                    <th>Dish</th>
                    <th>Category</th>
                    <th>Meat</th>
                    <th>Starting Price</th>
                    <th>Portions</th>
                    <th>Stock</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((product) => (
                    <tr key={product._id}>
                      <td>
                        <div className="prod-dish-cell">
                          {product.image?.url ? (
                            <img
                              src={product.image.url}
                              alt={product.name}
                              className="prod-thumb"
                              loading="lazy"
                            />
                          ) : (
                            <div className="prod-thumb-empty">No Img</div>
                          )}
                          <div>
                            <div className="prod-dish-title-row">
                              <strong className="prod-dish-name">
                                {product.name}
                              </strong>
                              {product.isPopular && (
                                <span className="prod-popular-badge">
                                  <Flame size={11} /> Top
                                </span>
                              )}
                            </div>
                            {product.description && (
                              <p className="prod-dish-desc">
                                {product.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="prod-cat-pill">
                          {product.category?.name || "Uncategorized"}
                        </span>
                      </td>
                      <td>
                        <span className="prod-meat-badge">
                          {MEAT_LABEL_MAP[product.meatType] || product.meatType}
                        </span>
                      </td>
                      <td>
                        {product.startingPrice !== null &&
                        product.startingPrice !== undefined ? (
                          <strong className="prod-price-text">
                            From Rs. {Number(product.startingPrice).toLocaleString()}
                          </strong>
                        ) : (
                          <span className="prod-price-unavailable">
                            All sizes off
                          </span>
                        )}
                      </td>
                      <td>
                        <span className="prod-variants-summary">
                          {product.variants?.map((v) => v.name).join(" · ")}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`prod-toggle-btn ${
                            product.isAvailable ? "in-stock" : "out-of-stock"
                          }`}
                          onClick={() => handleToggleAvailable(product)}
                          disabled={submitting}
                        >
                          <span className="prod-toggle-dot" />
                          <span>
                            {product.isAvailable ? "In Stock" : "Out of Stock"}
                          </span>
                        </button>
                      </td>
                      <td>
                        <div className="prod-actions-row">
                          <button
                            type="button"
                            className="prod-act-btn edit"
                            onClick={() => handleOpenEdit(product)}
                            disabled={submitting}
                          >
                            <Edit2 size={14} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            className="prod-act-btn delete"
                            onClick={() => setDeleteTarget(product)}
                            disabled={submitting}
                            aria-label={`Delete ${product.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* MOBILE CARD VIEW (Shown on phones <= 768px) */}
          <section className="prod-mobile-list">
            {filteredProducts.map((product) => (
              <div
                key={product._id}
                className={`prod-mobile-card ${
                  !product.isAvailable ? "out-of-stock" : ""
                }`}
              >
                <div className="prod-mobile-top">
                  {product.image?.url ? (
                    <img
                      src={product.image.url}
                      alt={product.name}
                      className="prod-mobile-thumb"
                      loading="lazy"
                    />
                  ) : (
                    <div className="prod-thumb-empty">No Img</div>
                  )}

                  <div className="prod-mobile-info">
                    <div className="prod-dish-title-row">
                      <strong className="prod-dish-name">{product.name}</strong>
                      {product.isPopular && (
                        <span className="prod-popular-badge">
                          <Flame size={11} /> Top
                        </span>
                      )}
                    </div>

                    <div className="prod-mobile-meta">
                      <span className="prod-cat-pill">
                        {product.category?.name || "Uncategorized"}
                      </span>
                      {product.meatType !== "none" && (
                        <span className="prod-meat-badge">
                          {product.meatType}
                        </span>
                      )}
                    </div>

                    {product.startingPrice !== null &&
                    product.startingPrice !== undefined ? (
                      <strong className="prod-price-text">
                        From Rs. {Number(product.startingPrice).toLocaleString()}
                      </strong>
                    ) : (
                      <span className="prod-price-unavailable">
                        All sizes unavailable
                      </span>
                    )}
                  </div>
                </div>

                <div className="prod-mobile-variants">
                  {product.variants?.map((v, idx) => (
                    <span
                      key={v._id || idx}
                      className={`prod-mobile-variant-chip ${
                        v.isAvailable === false ? "unavailable" : ""
                      }`}
                    >
                      {v.name} · Rs. {Number(v.price).toLocaleString()}
                    </span>
                  ))}
                </div>

                <div className="prod-mobile-foot">
                  <button
                    type="button"
                    className={`prod-toggle-btn ${
                      product.isAvailable ? "in-stock" : "out-of-stock"
                    }`}
                    onClick={() => handleToggleAvailable(product)}
                    disabled={submitting}
                  >
                    <span className="prod-toggle-dot" />
                    <span>
                      {product.isAvailable ? "In Stock" : "Out of Stock"}
                    </span>
                  </button>

                  <div className="prod-actions-row">
                    <button
                      type="button"
                      className="prod-act-btn edit"
                      onClick={() => handleOpenEdit(product)}
                      disabled={submitting}
                    >
                      <Edit2 size={14} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      className="prod-act-btn delete"
                      onClick={() => setDeleteTarget(product)}
                      disabled={submitting}
                      aria-label={`Delete ${product.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </section>
        </>
      )}

      {/* 4-Section Add / Edit Product Modal */}
      {modalMode && (
        <div className="prod-modal-backdrop" onClick={handleCloseModal}>
          <div
            className="prod-modal-window"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="prod-modal-head">
              <div>
                <span className="prod-modal-tag">Menu Item Configuration</span>
                <h2>{modalMode === "add" ? "Add New Dish" : "Edit Dish"}</h2>
              </div>
              <button
                type="button"
                className="prod-modal-close"
                onClick={handleCloseModal}
                disabled={submitting}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="prod-modal-form">
              <div className="prod-modal-scroll">
                {formError && (
                  <div className="prod-form-error" role="alert">
                    {formError}
                  </div>
                )}

                {/* SECTION 01: BASIC INFORMATION */}
                <div className="prod-form-section">
                  <div className="prod-section-header">
                    <span className="prod-section-num">01</span>
                    <div>
                      <h3>Basic Information</h3>
                      <p className="prod-section-sub">
                        Dish name, category, photo, and visibility.
                      </p>
                    </div>
                  </div>

                  <div className="prod-form-grid">
                    <div className="prod-field col-full">
                      <label htmlFor="prod-name-input">Dish Name *</label>
                      <input
                        id="prod-name-input"
                        type="text"
                        required
                        disabled={submitting}
                        placeholder="e.g. Peshawar Shinwari Mutton Karahi"
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                      />
                    </div>

                    <div className="prod-field col-half">
                      <label htmlFor="prod-cat-select">Category *</label>
                      <select
                        id="prod-cat-select"
                        required
                        value={formCategory}
                        onChange={(e) => setFormCategory(e.target.value)}
                        disabled={submitting}
                      >
                        <option value="">Select category...</option>
                        {categories.map((cat) => (
                          <option key={cat._id} value={cat._id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="prod-field col-half">
                      <label htmlFor="prod-meat-select">Meat Type</label>
                      <select
                        id="prod-meat-select"
                        value={formMeatType}
                        onChange={(e) => setFormMeatType(e.target.value)}
                        disabled={submitting}
                      >
                        {MEAT_TYPES.map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="prod-field col-full">
                      <label htmlFor="prod-desc-input">Description</label>
                      <textarea
                        id="prod-desc-input"
                        rows="2"
                        disabled={submitting}
                        placeholder="Ingredients or cooking style (e.g. cooked in pure lamb fat with fresh tomatoes)..."
                        value={formDesc}
                        onChange={(e) => setFormDesc(e.target.value)}
                      />
                    </div>

                    <div className="prod-field col-full">
                      <label>
                        Dish Photo{" "}
                        {modalMode === "add" ? "*" : "(Optional to replace)"}
                      </label>
                      <label className="prod-upload-box">
                        <input
                          type="file"
                          accept="image/jpeg,image/jpg,image/png,image/webp,image/avif,image/heic,image/heif"
                          onChange={handleFileChange}
                          disabled={submitting}
                          className="prod-file-hidden"
                        />
                        {imagePreview ? (
                          <div className="prod-preview-wrap">
                            <img src={imagePreview} alt="Dish preview" />
                            <span className="prod-preview-hint">
                              Tap to change photo
                            </span>
                          </div>
                        ) : (
                          <div className="prod-upload-placeholder">
                            <UploadCloud size={24} color="#C83D2D" />
                            <strong>Tap to upload dish photo</strong>
                            <span>JPG, PNG, WEBP, AVIF or HEIC (Max 5MB)</span>
                          </div>
                        )}
                      </label>
                    </div>

                    <div className="prod-field col-full">
                      <div className="prod-toggles-row">
                        <label className="prod-toggle-card">
                          <input
                            type="checkbox"
                            checked={formAvailable}
                            onChange={(e) => setFormAvailable(e.target.checked)}
                            disabled={submitting}
                          />
                          <div>
                            <strong>Available in Menu</strong>
                            <span>Customers can order this dish</span>
                          </div>
                        </label>

                        <label className="prod-toggle-card">
                          <input
                            type="checkbox"
                            checked={formIsPopular}
                            onChange={(e) => setFormIsPopular(e.target.checked)}
                            disabled={submitting}
                          />
                          <div>
                            <strong>Pin as Popular</strong>
                            <span>Feature at top of website</span>
                          </div>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION 02: PORTIONS & VARIANTS */}
                <div className="prod-form-section">
                  <div className="prod-section-header">
                    <span className="prod-section-num">02</span>
                    <div>
                      <h3>Portions & Variants *</h3>
                      <p className="prod-section-sub">
                        Add sizes/weights with separate prices (e.g., Half KG, 1 KG).
                      </p>
                    </div>
                  </div>

                  <div className="prod-variants-list">
                    {formVariants.map((variant, vIdx) => (
                      <div key={variant._id || vIdx} className="prod-variant-row">
                        <div className="prod-field">
                          <label>Variant Name *</label>
                          <input
                            type="text"
                            required
                            disabled={submitting}
                            placeholder="e.g. Half KG, 1 KG"
                            value={variant.name}
                            onChange={(e) =>
                              handleVariantChange(vIdx, "name", e.target.value)
                            }
                          />
                        </div>
                        <div className="prod-field">
                          <label>Serving Info</label>
                          <input
                            type="text"
                            disabled={submitting}
                            placeholder="e.g. 500g (Serves 2)"
                            value={variant.portion}
                            onChange={(e) =>
                              handleVariantChange(vIdx, "portion", e.target.value)
                            }
                          />
                        </div>
                        <div className="prod-field">
                          <label>Price (Rs.) *</label>
                          <input
                            type="number"
                            required
                            min="0"
                            step="0.01"
                            disabled={submitting}
                            placeholder="1850"
                            value={variant.price}
                            onChange={(e) =>
                              handleVariantChange(vIdx, "price", e.target.value)
                            }
                          />
                        </div>

                        <label className="prod-mini-avail">
                          <input
                            type="checkbox"
                            checked={variant.isAvailable}
                            onChange={(e) =>
                              handleVariantChange(
                                vIdx,
                                "isAvailable",
                                e.target.checked
                              )
                            }
                            disabled={submitting}
                          />
                          <span>Active</span>
                        </label>

                        <button
                          type="button"
                          className="prod-remove-row"
                          onClick={() => handleRemoveVariant(vIdx)}
                          disabled={formVariants.length === 1 || submitting}
                          title="Remove variant"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}

                    <button
                      type="button"
                      className="prod-add-row-btn"
                      onClick={handleAddVariant}
                      disabled={submitting}
                    >
                      <Plus size={15} />
                      <span>Add Another Variant</span>
                    </button>
                  </div>
                </div>

                {/* SECTION 03: SPICE CHOICES & EXTRAS */}
                <div className="prod-form-section">
                  <div className="prod-section-header">
                    <span className="prod-section-num">03</span>
                    <div>
                      <h3>Spice Choices & Paid Extras</h3>
                      <p className="prod-section-sub">
                        Optional spice levels and paid dish add-ons.
                      </p>
                    </div>
                  </div>

                  <div className="prod-spice-group">
                    <span className="prod-sub-label">
                      Spice Level Options (Optional — tap to include)
                    </span>
                    <div className="prod-chips-wrap">
                      {SPICE_PRESETS.map((level) => {
                        const isSelected = formSpiceOptions.includes(level);
                        return (
                          <button
                            key={level}
                            type="button"
                            className={`prod-chip-btn ${
                              isSelected ? "selected" : ""
                            }`}
                            onClick={() => handleToggleSpice(level)}
                            disabled={submitting}
                          >
                            {level}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="prod-extras-list">
                    <span className="prod-sub-label">
                      Paid Dish Extras (Optional)
                    </span>
                    {formExtras.map((extra, eIdx) => (
                      <div key={extra._id || eIdx} className="prod-extra-row">
                        <div className="prod-field">
                          <label>Extra Name *</label>
                          <input
                            type="text"
                            required
                            disabled={submitting}
                            placeholder="e.g. Extra Bone Marrow"
                            value={extra.name}
                            onChange={(e) =>
                              handleExtraChange(eIdx, "name", e.target.value)
                            }
                          />
                        </div>
                        <div className="prod-field">
                          <label>Price (Rs.) *</label>
                          <input
                            type="number"
                            required
                            min="0"
                            step="0.01"
                            disabled={submitting}
                            placeholder="350"
                            value={extra.price}
                            onChange={(e) =>
                              handleExtraChange(eIdx, "price", e.target.value)
                            }
                          />
                        </div>

                        <label className="prod-mini-avail">
                          <input
                            type="checkbox"
                            checked={extra.isAvailable}
                            onChange={(e) =>
                              handleExtraChange(
                                eIdx,
                                "isAvailable",
                                e.target.checked
                              )
                            }
                            disabled={submitting}
                          />
                          <span>Active</span>
                        </label>

                        <button
                          type="button"
                          className="prod-remove-row"
                          onClick={() => handleRemoveExtra(eIdx)}
                          disabled={submitting}
                          title="Remove extra"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}

                    <button
                      type="button"
                      className="prod-add-row-btn"
                      onClick={handleAddExtra}
                      disabled={submitting}
                    >
                      <Plus size={15} />
                      <span>Add Dish Extra</span>
                    </button>
                  </div>
                </div>

                {/* SECTION 04: SUGGESTED DRINKS */}
                <div className="prod-form-section">
                  <div className="prod-section-header">
                    <span className="prod-section-num">04</span>
                    <div>
                      <h3>Suggested Drink Pairings</h3>
                      <p className="prod-section-sub">
                        Tap drinks to recommend inside this dish's customer popup.
                      </p>
                    </div>
                  </div>

                  {drinks.length === 0 ? (
                    <p className="prod-no-drinks">
                      No drinks added yet. Add drinks in the Drinks page first.
                    </p>
                  ) : (
                    <div className="prod-chips-wrap">
                      {drinks.map((drink) => {
                        const isChecked = formDrinks.includes(drink._id);
                        return (
                          <label
                            key={drink._id}
                            className={`prod-drink-pill ${
                              isChecked ? "selected" : ""
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleToggleDrink(drink._id)}
                              disabled={submitting}
                            />
                            <span className="prod-drink-name">{drink.name}</span>
                            <span className="prod-drink-price">
                              From Rs. {Number(drink.startingPrice || 0).toLocaleString()}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Sticky Footer Actions */}
              <div className="prod-modal-actions">
                <button
                  type="button"
                  className="prod-btn cancel"
                  onClick={handleCloseModal}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="prod-btn submit"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={15} className="prod-spin" />
                      <span>Saving...</span>
                    </>
                  ) : modalMode === "add" ? (
                    "Create Dish"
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
        title="Delete Dish"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? Its photo will also be removed.`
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