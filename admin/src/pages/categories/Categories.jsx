import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  ArrowUp,
  ArrowDown,
  UploadCloud,
  RefreshCw,
  Layers,
  Loader2,
  AlertTriangle,
  ArrowRightLeft,
} from "lucide-react";
import { useCategories } from "../../hooks/useCategories";
import Loader from "../../components/Loader/Loader";
import Toast from "../../components/Toast/Toast";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import PageHeader from "../../components/PageHeader/PageHeader";
import "./Categories.css";

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export default function Categories() {
  const {
    categories,
    loading,
    submitting,
    error,
    fetchCategories,
    createCategory,
    updateCategory,
    toggleCategoryStatus,
    moveCategory,
    deleteCategory,
  } = useCategories();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // 'all' | 'active' | 'inactive'
  const [toast, setToast] = useState(null);

  // Add/Edit Modal State
  const [modalMode, setModalMode] = useState(null); // 'add' | 'edit' | null
  const [editingCategory, setEditingCategory] = useState(null);
  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formIsActive, setFormIsActive] = useState(true);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [formError, setFormError] = useState("");

  // Delete Confirmation / Safeguard Modal State
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [forcedChoiceCount, setForcedChoiceCount] = useState(0);
  const [deleteAction, setDeleteAction] = useState("transfer"); // 'transfer' | 'delete_products'
  const [transferTargetId, setTransferTargetId] = useState("");
  const [deleteModalError, setDeleteModalError] = useState("");

  // Fetch categories from backend on mount
  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // Clean up object URLs to avoid memory leaks
  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const handleCloseModal = useCallback(() => {
    if (submitting) return;
    setModalMode(null);
    setEditingCategory(null);
    setFormError("");
  }, [submitting]);

  // Close modal on ESC
  useEffect(() => {
    if (!modalMode || submitting) return;
    const handleKey = (e) => {
      if (e.key === "Escape") handleCloseModal();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [modalMode, submitting, handleCloseModal]);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
  };

  // Filter categories
  const isFiltering = searchQuery.trim() !== "" || statusFilter !== "all";

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categories.filter((cat) => {
      const matchesStatus =
        statusFilter === "all"
          ? true
          : statusFilter === "active"
          ? cat.isActive
          : !cat.isActive;

      const matchesSearch =
        !q ||
        cat.name?.toLowerCase().includes(q) ||
        cat.description?.toLowerCase().includes(q);

      return matchesStatus && matchesSearch;
    });
  }, [categories, searchQuery, statusFilter]);

  const activeCount = useMemo(
    () => categories.filter((c) => c.isActive).length,
    [categories]
  );

  // Modal Open/Close Handlers
  const handleOpenAdd = () => {
    setModalMode("add");
    setEditingCategory(null);
    setFormName("");
    setFormDesc("");
    setFormIsActive(true);
    setImageFile(null);
    setImagePreview("");
    setFormError("");
  };

  const handleOpenEdit = (cat) => {
    setModalMode("edit");
    setEditingCategory(cat);
    setFormName(cat.name || "");
    setFormDesc(cat.description || "");
    setFormIsActive(Boolean(cat.isActive));
    setImageFile(null);
    setImagePreview(cat.image?.url || "");
    setFormError("");
  };

  // Handle File Pick & Validation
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

  // Save Category (Create or Update)
  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const trimmedName = formName.trim();
    if (trimmedName.length < 2) {
      setFormError("Category name must be at least 2 characters.");
      return;
    }

    if (modalMode === "add" && !imageFile) {
      setFormError("Please upload a category image.");
      return;
    }

    const formData = new FormData();
    formData.append("name", trimmedName);
    formData.append("description", formDesc.trim());
    formData.append("isActive", String(formIsActive));
    if (imageFile) {
      formData.append("image", imageFile);
    }

    const res =
      modalMode === "add"
        ? await createCategory(formData)
        : await updateCategory(editingCategory._id, formData);

    if (res.success) {
      setModalMode(null);
      showToast(res.message, "success");
    } else {
      setFormError(res.message);
    }
  };

  // Toggle Active/Inactive
  const handleToggleStatus = async (cat) => {
    if (submitting) return;
    const res = await toggleCategoryStatus(cat);
    if (res.success) {
      showToast(
        `"${cat.name}" is now ${!cat.isActive ? "Active" : "Inactive"}.`,
        "success"
      );
    } else {
      showToast(res.message, "error");
    }
  };

  // Move Up / Down
  const handleMove = async (catId, direction) => {
    const res = await moveCategory(catId, direction);
    if (res.success) {
      showToast("Menu order updated.", "success");
    } else if (res.message) {
      showToast(res.message, "error");
    }
  };

  const otherCategories = useMemo(
    () =>
      deleteTarget
        ? categories.filter((c) => c._id !== deleteTarget._id)
        : [],
    [categories, deleteTarget]
  );

  const handleOpenDelete = (cat) => {
    const others = categories.filter((c) => c._id !== cat._id);
    setDeleteTarget(cat);
    setForcedChoiceCount(0);
    setDeleteModalError("");
    setDeleteAction(others.length > 0 ? "transfer" : "delete_products");
    setTransferTargetId(others[0]?._id || "");
  };

  const handleCloseDelete = () => {
    if (submitting) return;
    setDeleteTarget(null);
    setForcedChoiceCount(0);
    setDeleteModalError("");
  };

  // Confirm Delete (Empty category OR Safeguard choice)
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteModalError("");

    const linkedCount = Math.max(
      Number(deleteTarget.productCount || 0),
      forcedChoiceCount
    );

    const options = {};
    if (linkedCount > 0) {
      options.action = deleteAction;
      if (deleteAction === "transfer") {
        if (!transferTargetId) {
          setDeleteModalError("Please select a category to transfer items into.");
          return;
        }
        options.targetCategoryId = transferTargetId;
      }
    }

    const res = await deleteCategory(deleteTarget._id, options);
    if (res.success) {
      setDeleteTarget(null);
      setForcedChoiceCount(0);
      showToast(res.message, "success");
    } else if (res.requiresChoice) {
      setForcedChoiceCount(res.productCount || 1);
      setDeleteAction(
        otherCategories.length > 0 ? "transfer" : "delete_products"
      );
      setTransferTargetId(otherCategories[0]?._id || "");
    } else if (linkedCount > 0) {
      setDeleteModalError(res.message);
    } else {
      showToast(res.message, "error");
    }
  };

  return (
    <div className="cat-container">
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Reusable TikTok-style Header */}
      <PageHeader
        tag="Menu Organization"
        title="Menu Categories"
        subtitle="Create categories, upload images, and arrange the order customers see first."
        actions={
          <>
            <button
              type="button"
              className="cat-refresh-btn"
              onClick={() => fetchCategories(true)}
              disabled={loading}
              title="Refresh categories"
            >
              <RefreshCw size={16} className={loading ? "cat-spin" : ""} />
            </button>

            <button type="button" className="cat-add-btn" onClick={handleOpenAdd}>
              <Plus size={18} />
              <span>Add Category</span>
            </button>
          </>
        }
      />

      {/* Search & Filter Toolbar */}
      <section className="cat-toolbar">
        <div className="cat-search-wrap">
          <Search size={18} className="cat-search-icon" />
          <input
            type="text"
            className="cat-search-input"
            placeholder="Search categories by name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="cat-clear-search"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="cat-filter-pills">
          {["all", "active", "inactive"].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`cat-filter-pill ${statusFilter === tab ? "active" : ""}`}
              onClick={() => setStatusFilter(tab)}
            >
              {tab === "all"
                ? `All (${categories.length})`
                : tab === "active"
                ? `Active (${activeCount})`
                : `Hidden (${categories.length - activeCount})`}
            </button>
          ))}
        </div>
      </section>

      {/* Loading / Error / Empty / Grid States */}
      {loading && categories.length === 0 ? (
        <div className="cat-state-box">
          <Loader fullScreen={false} label="Loading categories..." />
        </div>
      ) : error && categories.length === 0 ? (
        <div className="cat-state-box">
          <p className="cat-error-text">{error}</p>
          <button
            type="button"
            className="cat-add-btn"
            onClick={() => fetchCategories(true)}
          >
            <RefreshCw size={16} />
            <span>Try Again</span>
          </button>
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="cat-state-box">
          <div className="cat-empty-icon">
            <Layers size={32} />
          </div>
          <h3>
            {categories.length === 0
              ? "No categories yet"
              : "No matching categories"}
          </h3>
          <p>
            {categories.length === 0
              ? "Add your first menu category like Peshawar Shinwari or Charcoal BBQ."
              : "Try clearing your search or changing the filter."}
          </p>
          {categories.length === 0 && (
            <button type="button" className="cat-add-btn" onClick={handleOpenAdd}>
              <Plus size={18} />
              <span>Add First Category</span>
            </button>
          )}
        </div>
      ) : (
        <section className="cat-grid">
          {filteredCategories.map((category, idx) => {
            const isFirst = idx === 0;
            const isLast = idx === filteredCategories.length - 1;

            return (
              <div
                key={category._id}
                className={`cat-card ${!category.isActive ? "inactive" : ""}`}
              >
                <div className="cat-card-cover">
                  {category.image?.url ? (
                    <img
                      src={category.image.url}
                      alt={category.name}
                      className="cat-card-img"
                      loading="lazy"
                    />
                  ) : (
                    <div className="cat-card-no-img">No Image</div>
                  )}

                  <span className="cat-order-badge">
                    #{category.displayOrder || idx + 1}
                  </span>

                  <button
                    type="button"
                    className={`cat-status-chip ${
                      category.isActive ? "active" : "inactive"
                    }`}
                    onClick={() => handleToggleStatus(category)}
                    disabled={submitting}
                    title="Click to show or hide from customers"
                  >
                    {category.isActive ? "Active" : "Hidden"}
                  </button>
                </div>

                <div className="cat-card-body">
                  <div className="cat-card-header">
                    <h3 className="cat-card-name">{category.name}</h3>
                    <span className="cat-item-count-pill">
                      {category.productCount || 0}{" "}
                      {(category.productCount || 0) === 1 ? "item" : "items"}
                    </span>
                  </div>

                  <p className="cat-card-desc">
                    {category.description || "No description provided."}
                  </p>

                  <div className="cat-card-foot">
                    {/* Reorder Controls (only enabled when viewing full unfiltered list) */}
                    {!isFiltering && (
                      <div className="cat-reorder-group">
                        <button
                          type="button"
                          className="cat-move-btn"
                          onClick={() => handleMove(category._id, "up")}
                          disabled={isFirst || submitting}
                          title="Move earlier in menu"
                          aria-label={`Move ${category.name} up`}
                        >
                          <ArrowUp size={15} />
                        </button>
                        <button
                          type="button"
                          className="cat-move-btn"
                          onClick={() => handleMove(category._id, "down")}
                          disabled={isLast || submitting}
                          title="Move later in menu"
                          aria-label={`Move ${category.name} down`}
                        >
                          <ArrowDown size={15} />
                        </button>
                      </div>
                    )}

                    <div className="cat-actions-group">
                      <button
                        type="button"
                        className="cat-action-btn edit"
                        onClick={() => handleOpenEdit(category)}
                        disabled={submitting}
                      >
                        <Edit2 size={14} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        className="cat-action-btn delete"
                        onClick={() => handleOpenDelete(category)}
                        disabled={submitting}
                        aria-label={`Delete ${category.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Add / Edit Category Modal */}
      {modalMode && (
        <div className="cat-modal-backdrop" onClick={handleCloseModal}>
          <div
            className="cat-modal-dialog"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="cat-modal-head">
              <h3>
                {modalMode === "add" ? "Add New Category" : "Edit Category"}
              </h3>
              <button
                type="button"
                className="cat-modal-close"
                onClick={handleCloseModal}
                disabled={submitting}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="cat-modal-form">
              {formError && (
                <div className="cat-form-error" role="alert">
                  {formError}
                </div>
              )}

              <div className="cat-form-field">
                <label htmlFor="cat-name-input">Category Name *</label>
                <input
                  id="cat-name-input"
                  type="text"
                  required
                  disabled={submitting}
                  placeholder="e.g. Peshawar Shinwari, Charcoal BBQ"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                />
              </div>

              <div className="cat-form-field">
                <label htmlFor="cat-desc-input">Short Description</label>
                <textarea
                  id="cat-desc-input"
                  rows="3"
                  disabled={submitting}
                  placeholder="Briefly describe what dishes belong in this section..."
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                />
              </div>

              <div className="cat-form-field">
                <label>
                  Category Image {modalMode === "add" ? "*" : "(Optional to replace)"}
                </label>

                <label className="cat-upload-box">
                  <input
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    onChange={handleFileChange}
                    disabled={submitting}
                    className="cat-file-hidden"
                  />
                  {imagePreview ? (
                    <div className="cat-preview-wrap">
                      <img src={imagePreview} alt="Category preview" />
                      <span className="cat-preview-hint">Click to change photo</span>
                    </div>
                  ) : (
                    <div className="cat-upload-placeholder">
                      <UploadCloud size={26} color="#C83D2D" />
                      <strong>Click to upload image</strong>
                      <span>JPG, PNG or WEBP (Max 5MB)</span>
                    </div>
                  )}
                </label>
              </div>

              <label className="cat-active-toggle">
                <input
                  type="checkbox"
                  checked={formIsActive}
                  onChange={(e) => setFormIsActive(e.target.checked)}
                  disabled={submitting}
                />
                <div>
                  <strong>Visible to customers</strong>
                  <span>Uncheck to hide this category from the live menu</span>
                </div>
              </label>

              <div className="cat-modal-actions">
                <button
                  type="button"
                  className="cat-modal-btn cancel"
                  onClick={handleCloseModal}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="cat-modal-btn submit"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={15} className="cat-spin" />
                      <span>Saving...</span>
                    </>
                  ) : modalMode === "add" ? (
                    "Create Category"
                  ) : (
                    "Save Changes"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Empty Category Modal */}
      <ConfirmModal
        isOpen={
          Boolean(deleteTarget) &&
          Math.max(Number(deleteTarget?.productCount || 0), forcedChoiceCount) ===
            0
        }
        title="Delete Category"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? Its image will also be permanently removed.`
            : ""
        }
        confirmLabel="Yes, Delete"
        loading={submitting}
        onConfirm={handleConfirmDelete}
        onCancel={handleCloseDelete}
      />

      {/* Safeguard Modal when Category Contains Menu Items */}
      {deleteTarget &&
        Math.max(Number(deleteTarget.productCount || 0), forcedChoiceCount) >
          0 && (
          <div className="cat-modal-backdrop" onClick={handleCloseDelete}>
            <div
              className="cat-modal-dialog cat-safeguard-dialog"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
            >
              <div className="cat-modal-head">
                <div className="cat-safeguard-title">
                  <span className="cat-safeguard-icon">
                    <AlertTriangle size={18} />
                  </span>
                  <h3>Category Contains Menu Items</h3>
                </div>
                <button
                  type="button"
                  className="cat-modal-close"
                  onClick={handleCloseDelete}
                  disabled={submitting}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="cat-safeguard-body">
                {(() => {
                  const itemCount = Math.max(
                    Number(deleteTarget.productCount || 0),
                    forcedChoiceCount
                  );
                  return (
                    <>
                      <p className="cat-safeguard-lead">
                        <strong>&ldquo;{deleteTarget.name}&rdquo;</strong> has{" "}
                        <strong>
                          {itemCount} menu {itemCount === 1 ? "item" : "items"}
                        </strong>
                        . To prevent uncategorized products, choose what to do
                        before deleting this category:
                      </p>

                      {deleteModalError && (
                        <div className="cat-form-error">{deleteModalError}</div>
                      )}

                      <div className="cat-safeguard-options">
                        <label
                          className={`cat-choice-card ${
                            deleteAction === "transfer" ? "is-selected" : ""
                          } ${otherCategories.length === 0 ? "is-disabled" : ""}`}
                        >
                          <input
                            type="radio"
                            name="catDeleteAction"
                            value="transfer"
                            checked={deleteAction === "transfer"}
                            disabled={
                              otherCategories.length === 0 || submitting
                            }
                            onChange={() => setDeleteAction("transfer")}
                          />
                          <div className="cat-choice-content">
                            <div className="cat-choice-top">
                              <ArrowRightLeft size={15} />
                              <strong>
                                Transfer {itemCount}{" "}
                                {itemCount === 1 ? "item" : "items"} to another
                                category
                              </strong>
                            </div>
                            <span>
                              Moves all products safely, then deletes &ldquo;
                              {deleteTarget.name}&rdquo;.
                            </span>

                            {otherCategories.length > 0 ? (
                              <select
                                className="cat-transfer-select"
                                value={transferTargetId}
                                disabled={
                                  deleteAction !== "transfer" || submitting
                                }
                                onChange={(e) =>
                                  setTransferTargetId(e.target.value)
                                }
                              >
                                {otherCategories.map((c) => (
                                  <option key={c._id} value={c._id}>
                                    {c.name} ({c.productCount || 0} items)
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span className="cat-no-target-note">
                                Create another category first if you want to
                                transfer these items.
                              </span>
                            )}
                          </div>
                        </label>

                        <label
                          className={`cat-choice-card is-danger ${
                            deleteAction === "delete_products"
                              ? "is-selected"
                              : ""
                          }`}
                        >
                          <input
                            type="radio"
                            name="catDeleteAction"
                            value="delete_products"
                            checked={deleteAction === "delete_products"}
                            disabled={submitting}
                            onChange={() => setDeleteAction("delete_products")}
                          />
                          <div className="cat-choice-content">
                            <div className="cat-choice-top">
                              <Trash2 size={15} />
                              <strong>
                                Delete all {itemCount}{" "}
                                {itemCount === 1 ? "item" : "items"} &amp; this
                                category
                              </strong>
                            </div>
                            <span>
                              Permanently deletes every product in &ldquo;
                              {deleteTarget.name}&rdquo; along with its photos.
                            </span>
                          </div>
                        </label>
                      </div>

                      <div className="cat-modal-actions">
                        <button
                          type="button"
                          className="cat-modal-btn cancel"
                          onClick={handleCloseDelete}
                          disabled={submitting}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="cat-modal-btn submit"
                          disabled={
                            submitting ||
                            (deleteAction === "transfer" &&
                              otherCategories.length === 0)
                          }
                          onClick={handleConfirmDelete}
                        >
                          {submitting ? (
                            <>
                              <Loader2 size={15} className="cat-spin" />
                              <span>Processing...</span>
                            </>
                          ) : deleteAction === "transfer" ? (
                            "Transfer & Delete Category"
                          ) : (
                            `Delete Category & ${itemCount} ${
                              itemCount === 1 ? "Item" : "Items"
                            }`
                          )}
                        </button>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        )}
    </div>
  );
}
