import React, { useState, useRef, useEffect } from 'react';
import { X, ChevronDown, MapPin, Check } from 'lucide-react';
import { useLocationPicker } from '../../hooks/useLocationPicker';
import './LocationModal.css';

export default function LocationModal() {
  const {
    isOpen,
    hasSelectedLocation,
    deliveryZones,
    tabType,
    setTabType,
    selectedArea,
    setSelectedArea,
    matchedZone,
    handleConfirm,
    handleClose,
  } = useLocationPicker();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close custom dropdown when clicking outside or switching tabs
  useEffect(() => {
    setDropdownOpen(false);
  }, [tabType, isOpen]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  if (!isOpen) return null;

  const handleSelectOption = (areaName) => {
    setSelectedArea(areaName);
    setDropdownOpen(false);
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
            alt="Khyber Shinwari Tikka"
            className="loc-logo"
          />
        </div>

        <form className="loc-body" onSubmit={handleConfirm}>
          <h2 className="loc-title">Select Your Order Type</h2>

          {/* Delivery | Pick-Up Pill Toggle */}
          <div className="loc-type-switch">
            <button
              type="button"
              className={`loc-type-btn ${tabType === 'delivery' ? 'active' : ''}`}
              onClick={() => setTabType('delivery')}
            >
              Delivery
            </button>
            <button
              type="button"
              className={`loc-type-btn ${tabType === 'takeaway' ? 'active' : ''}`}
              onClick={() => setTabType('takeaway')}
            >
              Pick-Up
            </button>
          </div>

          {tabType === 'delivery' ? (
            <div className="loc-field" ref={dropdownRef}>
              <label>Please select your location</label>

              {/* Custom Styled Dropdown Trigger */}
              <button
                type="button"
                className={`loc-dropdown-trigger ${dropdownOpen ? 'open' : ''}`}
                onClick={() => setDropdownOpen((prev) => !prev)}
                aria-expanded={dropdownOpen}
              >
                <span className="loc-trigger-left">
                  <MapPin size={16} className="loc-trigger-pin" />
                  <span className={selectedArea ? 'loc-val' : 'loc-placeholder'}>
                    {selectedArea || 'Please select your location'}
                  </span>
                </span>
                <ChevronDown
                  size={18}
                  className={`loc-chevron ${dropdownOpen ? 'rotated' : ''}`}
                />
              </button>

              {/* Custom Styled Dropdown Menu */}
              {dropdownOpen && (
                <div className="loc-dropdown-menu" role="listbox">
                  {deliveryZones.length === 0 ? (
                    <div className="loc-dropdown-empty">
                      No delivery areas available right now. Try Pick-Up!
                    </div>
                  ) : (
                    deliveryZones.map((zone) => {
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
                    })
                  )}
                </div>
              )}

              <p className="loc-area-hint">
                Select your exact area, or choose the nearest area to you if yours isn&apos;t listed.
              </p>
            </div>
          ) : (
            <p className="loc-pickup-note">
              Self Pick-Up at <b>Khyber Shinwari Tikka, Peshawar</b>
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
