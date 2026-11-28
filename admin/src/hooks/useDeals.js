import { useState, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  getAdminDealsApi,
  createDealApi,
  updateDealApi,
  deleteDealApi,
} from '../api/dealApi';
import { getAdminProductsApi } from '../api/productApi';
import { getAdminDrinksApi } from '../api/drinkApi';
import {
  setLoading,
  setSubmitting,
  setError,
  setDeals,
  addDealToStore,
  updateDealInStore,
  removeDealFromStore,
} from '../redux/dealSlice';
import { setProducts } from '../redux/productSlice';
import { setDrinks } from '../redux/drinkSlice';

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/heic',
];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

export default function useDeals() {
  const dispatch = useDispatch();
  const { items: deals, loading, submitting, error, hasFetched } = useSelector(
    (state) => state.deal
  );
  const { items: products, hasFetched: productsFetched } = useSelector(
    (state) => state.product
  );
  const { items: drinks, hasFetched: drinksFetched } = useSelector(
    (state) => state.drink
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [modalMode, setModalMode] = useState(null); // 'add' | 'edit' | null
  const [editingDeal, setEditingDeal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Form State
  const [formName, setFormName] = useState('');
  const [formBadge, setFormBadge] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formOrigVal, setFormOrigVal] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formIsActive, setFormIsActive] = useState(true);
  const [formIsFeatured, setFormIsFeatured] = useState(false);
  const [formStart, setFormStart] = useState('Always Active');
  const [formEnd, setFormEnd] = useState('Ongoing');
  const [formChoices, setFormChoices] = useState('');
  const [formItems, setFormItems] = useState([
    { itemType: 'custom', product: null, drink: null, name: '', qty: '', unitPrice: 0 },
  ]);

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [formError, setFormError] = useState('');

  // Fetch Deals + Store Products/Drinks for the Picker
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        if (!hasFetched) {
          dispatch(setLoading(true));
          const res = await getAdminDealsApi();
          dispatch(setDeals(res.data?.data || []));
        }
        if (!productsFetched) {
          const prodRes = await getAdminProductsApi();
          dispatch(setProducts(prodRes.data?.data || []));
        }
        if (!drinksFetched) {
          const drinkRes = await getAdminDrinksApi();
          dispatch(setDrinks(drinkRes.data?.data || []));
        }
      } catch (err) {
        dispatch(
          setError(err.response?.data?.message || 'Failed to load deals.')
        );
        dispatch(setLoading(false));
      }
    };

    fetchInitialData();
  }, [dispatch, hasFetched, productsFetched, drinksFetched]);

  const filteredDeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return deals;
    return deals.filter(
      (d) =>
        d.name?.toLowerCase().includes(q) ||
        d.description?.toLowerCase().includes(q) ||
        d.badge?.toLowerCase().includes(q)
    );
  }, [deals, searchQuery]);

  const handleOpenAdd = () => {
    setModalMode('add');
    setEditingDeal(null);
    setFormName('');
    setFormBadge('Special Combo');
    setFormPrice('');
    setFormOrigVal('');
    setFormDesc('');
    setFormIsActive(true);
    setFormIsFeatured(false);
    setFormStart('Always Active');
    setFormEnd('Ongoing');
    setFormChoices('');
    setFormItems([
      { itemType: 'custom', product: null, drink: null, name: '', qty: '', unitPrice: 0 },
    ]);
    setImageFile(null);
    setImagePreview('');
    setFormError('');
  };

  const handleOpenEdit = (deal) => {
    setModalMode('edit');
    setEditingDeal(deal);
    setFormName(deal.name || '');
    setFormBadge(deal.badge || '');
    setFormPrice(String(deal.price ?? ''));
    setFormOrigVal(String(deal.originalValue ?? ''));
    setFormDesc(deal.description || '');
    setFormIsActive(Boolean(deal.isActive));
    setFormIsFeatured(Boolean(deal.isFeatured));
    setFormStart(deal.startDate || 'Always Active');
    setFormEnd(deal.endDate || 'Ongoing');
    setFormChoices(deal.optionalChoices || '');
    setFormItems(
      deal.includedItems?.length > 0
        ? deal.includedItems.map((item) => ({
            _id: item._id,
            itemType: item.itemType || 'custom',
            product: item.product?._id || item.product || null,
            drink: item.drink?._id || item.drink || null,
            name: item.name || '',
            qty: item.qty || '',
            unitPrice: Number(item.unitPrice || 0),
          }))
        : [{ itemType: 'custom', product: null, drink: null, name: '', qty: '', unitPrice: 0 }]
    );
    setImageFile(null);
    setImagePreview(deal.image?.url || '');
    setFormError('');
  };

  const handleCloseModal = () => {
    if (submitting) return;
    setModalMode(null);
    setEditingDeal(null);
    setFormError('');
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setFormError('Please select a valid image (JPG, PNG, WEBP, AVIF, or HEIC).');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setFormError('Image is too large. Maximum allowed size is 5MB.');
      return;
    }

    setFormError('');
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  // Add Store Item (Dish or Drink) + auto-sum Original Value
  const handleAddStoreItem = ({ itemType, id, name, qty, unitPrice }) => {
    setFormItems((prev) => {
      const cleaned = prev.filter((i) => i.name.trim() !== '' || i.qty.trim() !== '');
      const updated = [
        ...cleaned,
        {
          itemType,
          product: itemType === 'product' ? id : null,
          drink: itemType === 'drink' ? id : null,
          name,
          qty,
          unitPrice: Number(unitPrice || 0),
        },
      ];
      const summed = updated.reduce((sum, item) => sum + Number(item.unitPrice || 0), 0);
      if (summed > 0) setFormOrigVal(String(summed));
      return updated;
    });
  };

  const handleAddCustomItem = () => {
    setFormItems((prev) => [
      ...prev,
      { itemType: 'custom', product: null, drink: null, name: '', qty: '', unitPrice: 0 },
    ]);
  };

  const handleUpdateItem = (index, field, value) => {
    setFormItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const handleRemoveItem = (index) => {
    if (formItems.length === 1) {
      setFormError('A deal must include at least one item.');
      return;
    }
    setFormItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const validItems = formItems.filter((i) => i.name.trim() && i.qty.trim());
    if (validItems.length === 0) {
      setFormError('Please add at least one item with a name and quantity.');
      return;
    }

    const formData = new FormData();
    formData.append('name', formName.trim());
    formData.append('badge', formBadge.trim());
    formData.append('price', Number(formPrice || 0));
    formData.append('originalValue', Number(formOrigVal || 0));
    formData.append('description', formDesc.trim());
    formData.append('optionalChoices', formChoices.trim());
    formData.append('startDate', formStart.trim() || 'Always Active');
    formData.append('endDate', formEnd.trim() || 'Ongoing');
    formData.append('isActive', String(formIsActive));
    formData.append('isFeatured', String(formIsFeatured));
    formData.append('includedItems', JSON.stringify(validItems));
    if (imageFile) {
      formData.append('image', imageFile);
    }

    try {
      dispatch(setSubmitting(true));
      if (modalMode === 'edit' && editingDeal) {
        const res = await updateDealApi(editingDeal._id, formData);
        dispatch(updateDealInStore(res.data.data));
      } else {
        const res = await createDealApi(formData);
        dispatch(addDealToStore(res.data.data));
      }
      setModalMode(null);
      setEditingDeal(null);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save deal.');
    } finally {
      dispatch(setSubmitting(false));
    }
  };

  const handleToggleStatus = async (deal) => {
    try {
      const formData = new FormData();
      formData.append('isActive', String(!deal.isActive));
      const res = await updateDealApi(deal._id, formData);
      dispatch(updateDealInStore(res.data.data));
    } catch (err) {
      dispatch(setError(err.response?.data?.message || 'Failed to toggle status.'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      dispatch(setSubmitting(true));
      await deleteDealApi(deleteTarget._id);
      dispatch(removeDealFromStore(deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      dispatch(setError(err.response?.data?.message || 'Failed to delete deal.'));
    } finally {
      dispatch(setSubmitting(false));
    }
  };

  return {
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
  };
}