import { useState, useRef, useEffect } from 'react';
import { X, ChevronDown, MapPin, Check, Search, RotateCw } from 'lucide-react';
import { useLocationPicker } from '../../hooks/useLocationPicker';
import { LocationListSkeleton } from '../Skeleton/Skeleton';
import './LocationModal.css';

export default function LocationModal() {
  const {
    isOpen,
    hasSelectedLocation,
    deliveryZones,
    filteredZones,
    loading,
    error,
    retryFetch,
    tabType,
    switchTab,
    selectedArea,
    setSelectedArea,
    searchText,
    setSearchText,
    matchedZone,
    handleConfirm,
    handleClose,
  } = useLocationPicker();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Lock page scroll & handle Escape key
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (dropdownOpen) setDropdownOpen(false);
        else if (hasSelectedLocation) handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, dropdownOpen, hasSelectedLocation, handleClose]);

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [dropdownOpen]);

  if (!isOpen) return null;

  const handleSelectOption = (areaName) => {
    setSelectedArea(areaName);
    setDropdownOpen(false);
    setSearchText('');
  };

  return (
    <div
      className="loc-backdrop"
      onClick={hasSelectedLocation ? handleClose : undefined}
    >
      <div
        className="loc-dialog"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Select Your Order Type"
      >
        {hasSelectedLocation && (
          <button
            type="button"
            className="loc-close-btn"
            onClick={handleClose}
            aria-label="Close modal"
          >
            <X size={17} />
          </button>
        )}

        {/* Top Logo Header */}
        <div className="loc-header">
          <img
            src="/images/logo.png"
            alt="Raees Khan Khyber Shinwari Tikka"
            className="loc-logo"
          />
        </div>

        <form
          className="loc-body"
          onSubmit={(e) => {
            setDropdownOpen(false);
            handleConfirm(e);
          }}
        >
          <h2 className="loc-title">Select Your Order Type</h2>

          {/* Delivery | Pick-Up Pill Toggle */}
          <div className="loc-type-switch">
            <button
              type="button"
              className={`loc-type-btn ${tabType === 'delivery' ? 'active' : ''}`}
              onClick={() => {
                setDropdownOpen(false);
                switchTab('delivery');
              }}
            >
              Delivery
            </button>
            <button
              type="button"
              className={`loc-type-btn ${tabType === 'takeaway' ? 'active' : ''}`}
              onClick={() => {
                setDropdownOpen(false);
                switchTab('takeaway');
              }}
            >
              Pick-Up
            </button>
          </div>

          {tabType === 'delivery' ? (
            <div className="loc-field" ref={dropdownRef}>
              <label>Please select your location</label>

              <button
                type="button"
                className={`loc-dropdown-trigger ${dropdownOpen ? 'open' : ''}`}
                onClick={() => setDropdownOpen((prev) => !prev)}
                aria-expanded={dropdownOpen}
              >
                <span className="loc-trigger-left">
                  <MapPin size={16} className="loc-trigger-pin" />
                  <span className={selectedArea ? 'loc-val' : 'loc-placeholder'}>
                    {selectedArea ||
                      (loading
                        ? 'Loading Peshawar areas...'
                        : 'Please select your location')}
                  </span>
                </span>
                <ChevronDown
                  size={18}
                  className={`loc-chevron ${dropdownOpen ? 'rotated' : ''}`}
                />
              </button>

              {dropdownOpen && (
                <div className="loc-dropdown-menu" role="listbox">
                  {deliveryZones.length > 5 && (
                    <div className="loc-dropdown-search">
                      <Search size={14} />
                      <input
                        type="text"
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        placeholder="Search area..."
                        aria-label="Search delivery area"
                      />
                    </div>
                  )}

                  {loading ? (
                    <LocationListSkeleton />
                  ) : error ? (
                    <div className="loc-dropdown-error">
                      <span>{error}</span>
                      <button
                        type="button"
                        className="loc-retry-btn"
                        onClick={retryFetch}
                      >
                        <RotateCw size={13} /> Retry
                      </button>
                    </div>
                  ) : filteredZones.length === 0 ? (
                    <div className="loc-dropdown-empty">
                      {deliveryZones.length === 0
                        ? 'No delivery areas available right now. Try Pick-Up!'
                        : 'No matching area found.'}
                    </div>
                  ) : (
                    <div className="loc-dropdown-scroll">
                      {filteredZones.map((zone) => {
                        const isSelected =
                          zone.areaName.trim().toLowerCase() ===
                          selectedArea.trim().toLowerCase();
                        return (
                          <button
                            key={zone._id || zone.areaName}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            className={`loc-dropdown-item ${
                              isSelected ? 'selected' : ''
                            }`}
                            onClick={() => handleSelectOption(zone.areaName)}
                          >
                            <span>{zone.areaName}</span>
                            {isSelected && <Check size={16} className="loc-check" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <p className="loc-area-hint">
                Select your exact area, or choose the nearest area to you if yours isn&apos;t listed.
              </p>
            </div>
          ) : (
            <p className="loc-pickup-note">
              Self Pick-Up at <b>Raees Khan Khyber Shinwari Tikka, Peshawar</b>
            </p>
          )}

          <button
            type="submit"
            className="loc-submit-btn"
            disabled={tabType === 'delivery' && !matchedZone}
          >
            Select
          </button>
        </form>
      </div>
    </div>
  );
}
