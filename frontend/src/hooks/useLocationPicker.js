import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSettings } from './useSettings';
import {
  closeLocationModal,
  setFulfillment,
  setTableFromQR,
} from '../redux/fulfillmentSlice';

export function useLocationPicker() {
  const dispatch = useDispatch();

  // 1. Ensure settings (and delivery zones) are loaded once
  const { loading, error, refetchSettings } = useSettings();

  // 2. Redux fulfillment state
  const {
    orderType,
    area,
    hasSelectedLocation,
    locationModalOpen,
    deliveryZones,
  } = useSelector((state) => state.fulfillment);

  // 3. Local form state
  const [tabType, setTabType] = useState(
    orderType === 'takeaway' ? 'takeaway' : 'delivery'
  );
  const [selectedArea, setSelectedArea] = useState(area || '');
  const [searchText, setSearchText] = useState('');

  // 4. Detect Table QR scan (e.g. /?table=4)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tableParam = params.get('table');
    if (tableParam && tableParam.trim()) {
      const label = tableParam.toLowerCase().includes('table')
        ? tableParam.trim()
        : `Table ${tableParam.trim()}`;
      dispatch(setTableFromQR(label));
    }
  }, [dispatch]);

  // 5. Filter zones by search input
  const filteredZones = deliveryZones.filter((z) =>
    z.areaName.toLowerCase().includes(searchText.trim().toLowerCase())
  );

  // Find currently selected zone object
  const matchedZone =
    deliveryZones.find(
      (z) => z.areaName.trim().toLowerCase() === selectedArea.trim().toLowerCase()
    ) || null;

  // 6. Confirm selected Delivery area or Pick-Up
  const handleConfirm = (e) => {
    if (e) e.preventDefault();

    if (tabType === 'takeaway') {
      dispatch(
        setFulfillment({
          orderType: 'takeaway',
          area: '',
          deliveryFee: 0,
        })
      );
      return;
    }

    if (!matchedZone) return;

    dispatch(
      setFulfillment({
        orderType: 'delivery',
        area: matchedZone.areaName,
        deliveryFee: Number(matchedZone.deliveryFee || 0),
      })
    );
  };

  const handleClose = () => {
    setSearchText('');
    dispatch(closeLocationModal());
  };

  const switchTab = (nextTab) => {
    setTabType(nextTab);
    setSearchText('');
  };

  return {
    isOpen: locationModalOpen,
    hasSelectedLocation,
    deliveryZones,
    filteredZones,
    loading,
    error,
    retryFetch: refetchSettings,
    tabType,
    switchTab,
    selectedArea,
    setSelectedArea,
    searchText,
    setSearchText,
    matchedZone,
    handleConfirm,
    handleClose,
  };
}
