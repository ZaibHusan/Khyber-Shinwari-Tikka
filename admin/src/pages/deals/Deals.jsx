import React, { useState } from 'react';
import {
  Tag,
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  Check,
  Calendar,
  Gift,
  Upload,
  Loader2,
  AlertCircle,
  UtensilsCrossed,
  CupSoda,
} from 'lucide-react';
import PageHeader from '../../components/PageHeader/PageHeader';
import ConfirmModal from '../../components/ConfirmModal/ConfirmModal';
import useDeals from '../../hooks/useDeals';
import './Deals.css';

export default function Deals() {
  const {
    deals,
    filteredDeals,
    products,
    drinks,
    loading,
    submitting,
    error,
    searchQuery,
    setSearchQuery,
    modalMode,
    editingDeal,
    formName,
    setFormName,
    formBadge,
    setFormBadge,
    formPrice,
    setFormPrice,
    formOrigVal,
    setFormOrigVal,
    formDesc,
    setFormDesc,
    formIsActive,
    setFormIsActive,
    formIsFeatured,
    setFormIsFeatured,
    formStart,
    setFormStart,
    formEnd,
    setFormEnd,
    formChoices,
    setFormChoices,
    formItems,
    imagePreview,
    formError,
    handleOpenAdd,
    handleOpenEdit,
    handleCloseModal,
    handleFileChange,
    handleAddStoreItem,
    handleAddCustomItem,
    handleUpdateItem,
    handleRemoveItem,
    handleSubmit,
    handleToggleStatus,
    deleteTarget,
    setDeleteTarget,
    handleConfirmDelete,
  } = useDeals();

  // Store picker inline state ('product' | 'drink' | null)
  const [pickerType, setPickerType] = useState(null);
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);

  const openPicker = (type) => {
    setPickerType(type);
    setSelectedVariantIdx(0);
    if (type === 'product') {
      setSelectedStoreId(products[0]?._id || '');
    } else {
      setSelectedStoreId(drinks[0]?._id || '');
    }
  };

  const selectedStoreObj =
    pickerType === 'product'
      ? products.find((p) => p._id === selectedStoreId)
      : drinks.find((d) => d._id === selectedStoreId);

  const confirmStorePick = () => {
    if (!selectedStoreObj) return;
    const variant = selectedStoreObj.variants?.[selectedVariantIdx];
    const qtyLabel = variant
      ? variant.portion
        ? `${variant.name} (${variant.portion})`
        : variant.name
      : '1x Regular';
    const unitPrice = variant ? Number(variant.price || 0) : Number(selectedStoreObj.startingPrice || 0);

    handleAddStoreItem({
      itemType: pickerType,
      id: selectedStoreObj._id,
      name: selectedStoreObj.name,
      qty: qtyLabel,
      unitPrice,
    });
    setPickerType(null);
  };

  return (
    <div className="deals-container">
      <PageHeader
        tag="Promotions & Bundles"
        title="Deals & Family Offers"
        subtitle="Curate meal combos, family feasts, and promotional pricing bundles."
        actions={
          <button type="button" className="deals-header-add-btn" onClick={handleOpenAdd}>
            <Plus size={18} />
            <span>Create New Deal</span>
          </button>
        }
      />

      {/* Search & Stats Toolbar */}
      <section className="deals-toolbar">
        <div className="deals-search-wrap">
          <Search size={18} className="deals-search-icon" />
          <input
            type="text"
            className="deals-search-input"
            placeholder="Search deals by bundle name or keyword..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="deals-clear-search"
              onClick={() => setSearchQuery('')}
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="deals-stats-pill">
          <span>Active Deals:</span>
          <strong>{deals.filter((d) => d.isActive).length}</strong>
        </div>
      </section>

      {/* Loading / Error / Empty / Grid */}
      {loading && deals.length === 0 ? (
        <div className="deals-state-box">
          <Loader2 size={28} className="deals-spin" />
          <h3>Loading deals...</h3>
        </div>
      ) : error ? (
        <div className="deals-state-box">
          <AlertCircle size={28} color="#C83D2D" />
          <h3>Could not load deals</h3>
          <p className="deals-error-text">{error}</p>
        </div>
      ) : filteredDeals.length === 0 ? (
        <div className="deals-state-box">
          <Tag size={28} color="#77716A" />
          <h3>No deals found</h3>
          <p>Create your first Shinwari combo or family feast to boost orders.</p>
        </div>
      ) : (
        <section className="deals-grid">
          {filteredDeals.map((deal) => {
            const discountAmt = (deal.originalValue || 0) - (deal.price || 0);
            return (
              <div
                key={deal._id}
                className={`deals-card ${!deal.isActive ? 'inactive' : ''}`}
              >
                <div className="deals-cover">
                  {deal.image?.url ? (
                    <img src={deal.image.url} alt={deal.name} className="deals-cover-img" />
                  ) : (
                    <div className="deals-cover-empty">
                      <Tag size={26} />
                      <span>No Cover Photo</span>
                    </div>
                  )}

                  {deal.badge && <span className="deals-badge-tag">{deal.badge}</span>}

                  <button
                    type="button"
                    className={`deals-status-chip ${deal.isActive ? 'active' : 'inactive'}`}
                    onClick={() => handleToggleStatus(deal)}
                    title="Tap to toggle status"
                  >
                    {deal.isActive ? 'Active' : 'Inactive'}
                  </button>
                </div>

                <div className="deals-body">
                  <div className="deals-title-row">
                    <h3 className="deals-name">{deal.name}</h3>
                    <div className="deals-pricing">
                      <strong className="deals-price">
                        Rs. {Number(deal.price || 0).toLocaleString()}
                      </strong>
                      {deal.originalValue > deal.price && (
                        <span className="deals-orig-price">
                          Rs. {Number(deal.originalValue).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {deal.description && <p className="deals-desc">{deal.description}</p>}

                  <div className="deals-included-box">
                    <span className="deals-included-title">Included in this deal:</span>
                    <ul className="deals-included-list">
                      {deal.includedItems?.map((item, idx) => (
                        <li key={item._id || idx}>
                          <Check size={14} className="deals-check-icon" />
                          <span className={`deals-item-type-tag ${item.itemType || 'custom'}`}>
                            {item.itemType === 'product'
                              ? 'Dish'
                              : item.itemType === 'drink'
                              ? 'Drink'
                              : 'Extra'}
                          </span>
                          <span>{item.name}</span>
                          <span className="deals-item-qty">{item.qty}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {deal.optionalChoices && (
                    <div className="deals-choices-note">
                      <Gift size={14} />
                      <span>{deal.optionalChoices}</span>
                    </div>
                  )}

                  <div className="deals-meta-row">
                    <div className="deals-dates">
                      <Calendar size={14} />
                      <span>
                        {deal.startDate || 'Always Active'} · {deal.endDate || 'Ongoing'}
                      </span>
                    </div>

                    {discountAmt > 0 && (
                      <span className="deals-saving-badge">
                        Save Rs. {discountAmt.toLocaleString()}
                      </span>
                    )}
                  </div>

                  <div className="deals-card-actions">
                    <button
                      type="button"
                      className="deals-act-btn edit"
                      onClick={() => handleOpenEdit(deal)}
                    >
                      <Edit2 size={14} />
                      <span>Edit Deal</span>
                    </button>
                    <button
                      type="button"
                      className="deals-act-btn delete"
                      onClick={() => setDeleteTarget(deal)}
                    >
                      <Trash2 size={14} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Create / Edit Bottom Sheet Modal */}
      {modalMode && (
        <div className="deals-modal-backdrop" onClick={handleCloseModal}>
          <div className="deals-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="deals-modal-head">
              <div>
                <span className="deals-modal-tag">Deal Configuration</span>
                <h2>{editingDeal ? 'Edit Deal Bundle' : 'Create New Deal'}</h2>
              </div>
              <button
                type="button"
                className="deals-modal-close"
                onClick={handleCloseModal}
              >
                <X size={18} />
              </button>
            </div>

            <form className="deals-modal-form" onSubmit={handleSubmit}>
              <div className="deals-modal-scroll">
                {formError && (
                  <div className="deals-form-error">
                    <AlertCircle size={16} />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="deals-form-row">
                  <div className="deals-form-field">
                    <label>Deal Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Shinwari Family Feast"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                    />
                  </div>
                  <div className="deals-form-field">
                    <label>Promo Badge</label>
                    <input
                      type="text"
                      placeholder="e.g. Best Value Bundle"
                      value={formBadge}
                      onChange={(e) => setFormBadge(e.target.value)}
                    />
                  </div>
                </div>

                <div className="deals-form-row">
                  <div className="deals-form-field">
                    <label>Deal Price (Rs.) *</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value)}
                    />
                  </div>
                  <div className="deals-form-field">
                    <label>Original Value (Rs.)</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="Auto-summed from items"
                      value={formOrigVal}
                      onChange={(e) => setFormOrigVal(e.target.value)}
                    />
                  </div>
                </div>

                <div className="deals-form-field">
                  <label>Description</label>
                  <textarea
                    rows="2"
                    placeholder="Short appetizing description for customers..."
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                  />
                </div>

                {/* Image Upload */}
                <div className="deals-form-field">
                  <label>Deal Cover Photo</label>
                  <label className="deals-upload-box">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif,image/heic"
                      className="deals-upload-input"
                      onChange={handleFileChange}
                    />
                    {imagePreview ? (
                      <>
                        <img src={imagePreview} alt="Preview" className="deals-upload-preview" />
                        <span className="deals-upload-overlay">Tap to change photo</span>
                      </>
                    ) : (
                      <div className="deals-upload-placeholder">
                        <Upload size={22} color="#C83D2D" />
                        <strong>Tap to upload deal photo</strong>
                        <span>JPG, PNG, WEBP, AVIF or HEIC (Max 5MB)</span>
                      </div>
                    )}
                  </label>
                </div>

                {/* Flexible Included Items Builder */}
                <div className="deals-items-field">
                  <div className="deals-items-head">
                    <label>Included Items & Extras *</label>
                    <div className="deals-picker-actions">
                      <button
                        type="button"
                        className={`deals-item-add ${pickerType === 'product' ? 'active' : ''}`}
                        onClick={() =>
                          pickerType === 'product' ? setPickerType(null) : openPicker('product')
                        }
                      >
                        <UtensilsCrossed size={14} />
                        <span>Add Dish</span>
                      </button>
                      <button
                        type="button"
                        className={`deals-item-add ${pickerType === 'drink' ? 'active' : ''}`}
                        onClick={() =>
                          pickerType === 'drink' ? setPickerType(null) : openPicker('drink')
                        }
                      >
                        <CupSoda size={14} />
                        <span>Add Drink</span>
                      </button>
                      <button
                        type="button"
                        className="deals-item-add secondary"
                        onClick={() => {
                          setPickerType(null);
                          handleAddCustomItem();
                        }}
                      >
                        <Plus size={14} />
                        <span>Custom Extra</span>
                      </button>
                    </div>
                  </div>

                  {/* Inline Store Item Picker */}
                  {pickerType && (
                    <div className="deals-store-picker-box">
                      <div className="deals-store-picker-head">
                        <span>
                          {pickerType === 'product'
                            ? 'Pick a Dish from Store'
                            : 'Pick a Drink / Add-on from Store'}
                        </span>
                        <button
                          type="button"
                          className="deals-picker-close"
                          onClick={() => setPickerType(null)}
                        >
                          <X size={14} />
                        </button>
                      </div>

                      {(pickerType === 'product' ? products : drinks).length === 0 ? (
                        <p className="deals-picker-empty">
                          No {pickerType === 'product' ? 'dishes' : 'drinks'} found in store yet.
                        </p>
                      ) : (
                        <div className="deals-store-picker-row">
                          <select
                            value={selectedStoreId}
                            onChange={(e) => {
                              setSelectedStoreId(e.target.value);
                              setSelectedVariantIdx(0);
                            }}
                          >
                            {(pickerType === 'product' ? products : drinks).map((entry) => (
                              <option key={entry._id} value={entry._id}>
                                {entry.name}
                              </option>
                            ))}
                          </select>

                          {selectedStoreObj?.variants?.length > 0 && (
                            <select
                              value={selectedVariantIdx}
                              onChange={(e) => setSelectedVariantIdx(Number(e.target.value))}
                            >
                              {selectedStoreObj.variants.map((v, idx) => (
                                <option key={v._id || idx} value={idx}>
                                  {v.name} — Rs. {v.price}
                                </option>
                              ))}
                            </select>
                          )}

                          <button
                            type="button"
                            className="deals-picker-confirm-btn"
                            onClick={confirmStorePick}
                          >
                            Add to Deal
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="deals-items-editor">
                    {formItems.map((item, idx) => (
                      <div key={idx} className="deals-item-card">
                        <div className="deals-item-card-top">
                          <div className="deals-item-card-meta">
                            <span className="deals-item-num">#{idx + 1}</span>
                            <span className={`deals-item-type-tag ${item.itemType || 'custom'}`}>
                              {item.itemType === 'product'
                                ? 'Store Dish'
                                : item.itemType === 'drink'
                                ? 'Store Drink'
                                : 'Custom Extra'}
                            </span>
                            {item.unitPrice > 0 && (
                              <span className="deals-item-unit-price">
                                Rs. {Number(item.unitPrice).toLocaleString()}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            className="deals-item-del"
                            onClick={() => handleRemoveItem(idx)}
                            title="Remove item"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        <div className="deals-item-card-inputs">
                          <input
                            type="text"
                            className="deals-item-name-input"
                            placeholder="Item name (e.g. Roghani Naan)"
                            value={item.name}
                            onChange={(e) => handleUpdateItem(idx, 'name', e.target.value)}
                            required
                          />
                          <input
                            type="text"
                            className="deals-item-qty-input"
                            placeholder="Qty / Portion (e.g. 4 Pieces)"
                            value={item.qty}
                            onChange={(e) => handleUpdateItem(idx, 'qty', e.target.value)}
                            required
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="deals-form-field">
                  <label>Customer Choice / Notes (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Choose Sprite, Coke, or Fresh Sweet Lassi"
                    value={formChoices}
                    onChange={(e) => setFormChoices(e.target.value)}
                  />
                </div>

                <div className="deals-form-row">
                  <div className="deals-form-field">
                    <label>Availability Start</label>
                    <input
                      type="text"
                      placeholder="Always Active"
                      value={formStart}
                      onChange={(e) => setFormStart(e.target.value)}
                    />
                  </div>
                  <div className="deals-form-field">
                    <label>Availability End</label>
                    <input
                      type="text"
                      placeholder="Ongoing"
                      value={formEnd}
                      onChange={(e) => setFormEnd(e.target.value)}
                    />
                  </div>
                </div>

                <label className="deals-checkbox-row">
                  <input
                    type="checkbox"
                    checked={formIsActive}
                    onChange={(e) => setFormIsActive(e.target.checked)}
                  />
                  <div>
                    <strong>Active Deal</strong>
                    <span>Visible to customers on the menu</span>
                  </div>
                </label>

                <label className="deals-checkbox-row">
                  <input
                    type="checkbox"
                    checked={formIsFeatured}
                    onChange={(e) => setFormIsFeatured(e.target.checked)}
                  />
                  <div>
                    <strong>Pin as Featured Offer</strong>
                    <span>Highlight this deal at the top of the Deals section</span>
                  </div>
                </label>
              </div>

              <div className="deals-modal-actions">
                <button
                  type="button"
                  className="deals-btn cancel"
                  onClick={handleCloseModal}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button type="submit" className="deals-btn submit" disabled={submitting}>
                  {submitting
                    ? 'Saving...'
                    : editingDeal
                    ? 'Save Changes'
                    : 'Create Deal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Deal"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete Deal"
        loading={submitting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
