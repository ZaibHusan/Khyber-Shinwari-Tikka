import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { getPublicSettingsApi } from '../api/settingsApi';
import { setLoading, setError, setSettings } from '../redux/settingsSlice';
import { setDeliveryZones } from '../redux/fulfillmentSlice';

// Format 24h "12:00" -> "12:00 PM" for clean display
const formatTime12h = (time24 = '') => {
  const [hStr, mStr] = String(time24).split(':');
  const hour = Number(hStr);
  const minute = Number(mStr || 0);
  if (!Number.isFinite(hour)) return time24;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${suffix}`;
};

export function formatBusinessHours(businessHours) {
  if (!businessHours?.openTime || !businessHours?.closeTime) {
    return 'Daily · 12:00 PM – 02:00 AM';
  }
  const days = businessHours.openDays?.length === 7
    ? 'Daily'
    : (businessHours.openDays || []).join(', ') || 'Daily';
  return `${days} · ${formatTime12h(businessHours.openTime)} – ${formatTime12h(businessHours.closeTime)}`;
}

export function useSettings() {
  const dispatch = useDispatch();

  // 1. Redux state
  const { data, loading, error, hasFetched } = useSelector(
    (state) => state.settings
  );

  // 2. Fetch public settings from backend (/api/settings)
  const fetchSettings = async () => {
    try {
      dispatch(setLoading(true));
      dispatch(setError(null));
      const res = await getPublicSettingsApi();
      const fetched = res.data?.data || null;
      dispatch(setSettings(fetched));
      dispatch(setDeliveryZones(fetched?.deliveryZones || []));
    } catch (err) {
      dispatch(
        setError(
          err.response?.data?.message || 'Unable to load store settings right now.'
        )
      );
    }
  };

  // 3. Load once on initial mount
  useEffect(() => {
    if (!hasFetched && !loading) {
      fetchSettings();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasFetched]);

  return {
    settings: data,
    loading,
    error,
    hasFetched,
    refetchSettings: fetchSettings,
  };
}
