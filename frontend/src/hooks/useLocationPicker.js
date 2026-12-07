import { useState, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  closeLocationModal,
  setFulfillment,
} from '../redux/fulfillmentSlice';

export function useLocationPicker() {
  const dispatch = useDispatch();
  const { settings } = useSelector((state) => state.storeData);
  const {
    orderType,
    area,
    hasSelectedLocation,
    locationModalOpen,
  } = useSelector((state) => state.fulfillment);

  const deliveryZones = useMemo(
    () => (settings?.deliveryZones || []).filter((z) => z.isActive !== false),
    [settings]
  );

  const [tabType, setTabType] = useState(
    orderType === 'takeaway' ? 'takeaway' : 'delivery'
  );
  const [selectedArea, setSelectedArea] = useState(area || '');

  useEffect(() => {
    if (locationModalOpen) {
      setTabType(orderType === 'takeaway' ? 'takeaway' : 'delivery');
      setSelectedArea(area || '');
    }
  }, [locationModalOpen, orderType, area]);

  const matchedZone = useMemo(
    () =>
      deliveryZones.find(
        (z) => z.areaName.trim().toLowerCase() === selectedArea.trim().toLowerCase()
      ) || null,
    [deliveryZones, selectedArea]
  );

  const handleConfirm = (e) => {
    if (e) e.preventDefault();

    if (tabType === 'takeaway') {
      dispatch(
        setFulfillment({
          orderType: 'takeaway',
          area: '',
          deliveryFee: 0,
          tableNumber: '',
          detectedAddress: '',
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
        tableNumber: '',
        detectedAddress: '',
      })
    );
  };

  const handleClose = () => {
    dispatch(closeLocationModal());
  };

  return {
    isOpen: locationModalOpen,
    hasSelectedLocation,
    deliveryZones,
    tabType,
    setTabType,
    selectedArea,
    setSelectedArea,
    matchedZone,
    handleConfirm,
    handleClose,
  };
}
