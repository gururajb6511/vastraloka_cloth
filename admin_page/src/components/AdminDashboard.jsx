import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, Truck, Package, MapPin, Phone, MessageSquare, 
  ExternalLink, CheckCircle2, Clock, Calendar, DollarSign, Plus, Trash2, 
  RefreshCw, LogOut, X, AlertCircle, Save, Settings, Edit3, Upload, Image as ImageIcon,
  KeyRound, Lock, Eye, EyeOff, Star, Building2, Mail, Navigation,
  QrCode, Smartphone, CreditCard, Copy, Check, RotateCcw, Award, Search, Heart, ShoppingBag, User
} from 'lucide-react';
import { 
  adminLogin, fetchAdminBookings, updateBookingStatus, 
  fetchAdminMetrics, fetchProducts, createProduct, updateProduct, deleteProduct,
  adjustProductStock, uploadImage, fetchSettings, updateSettings, changeAdminCredentials,
  fetchAdminReviews, toggleReviewVisibility, deleteReview, resolveImageUrl, setAdminToken, getAdminToken
} from '../api';

function formatDateTime(dateStr) {
  if (!dateStr) return 'N/A';
  try {
    const d = new Date(dateStr);
    return d.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  } catch (e) {
    return dateStr;
  }
}

export default function AdminDashboard({ isOpen = true, onClose, onSettingsUpdated, isStandalone = false }) {
  if (!isOpen && !isStandalone) return null;

  // Restore valid 24-hour signed session token across refreshes; clear on logout or 401 expiry
  const [token, setToken] = useState(() => getAdminToken());
  const [username, setUsername] = useState(() => {
    const savedTok = getAdminToken();
    const parts = savedTok ? savedTok.split(':') : [];
    return parts.length === 6 ? parts[2] : '';
  });
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);

  // Settings State (Contact, Location, Timings, Payment & Scanner)
  const [storeSettings, setStoreSettings] = useState({
    business_name: 'VASTRALOKA',
    owner_phone: '919876543210',
    contact_email: 'contact@vastraloka.in',
    store_address: 'Main Bazaar Road, Near City Bus Stand',
    store_landmark: 'Koppal District, Karnataka 583231',
    store_timings: 'Mon - Sun: 9:00 AM - 9:30 PM',
    maps_url: 'https://maps.google.com/?q=Koppal+Karnataka',
    delivery_areas: 'Koppal, Gangavathi, Kushtagi, Yelburga & surrounding taluks',
    upi_id: '9019673990@ybl',
    upi_number: '9019673990',
    upi_name: 'VASTRALOKA LUXURY',
    qr_image_url: ''
  });
  const [ownerPhoneInput, setOwnerPhoneInput] = useState('');
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');
  const [settingsLoading, setSettingsLoading] = useState(false);

  // PhonePe / UPI Scanner Settings State
  const [paymentSavedMsg, setPaymentSavedMsg] = useState('');
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [uploadingQr, setUploadingQr] = useState(false);

  // Admin Credentials Change State
  const [showSecurityCard, setShowSecurityCard] = useState(false);
  const [currPassword, setCurrPassword] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [credSavedMsg, setCredSavedMsg] = useState('');
  const [credErrorMsg, setCredErrorMsg] = useState('');
  const [credLoading, setCredLoading] = useState(false);

  // Dashboard Tabs: 'pending' | 'delivered' | 'products' | 'reviews' | 'route'
  const [activeTab, setActiveTab] = useState('pending');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Data
  const [bookings, setBookings] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [products, setProducts] = useState([]);
  const [adminReviews, setAdminReviews] = useState([]);
  const [reviewFilter, setReviewFilter] = useState('ALL'); // 'ALL' | 'VISIBLE' | 'HIDDEN'
  const [reviewSearch, setReviewSearch] = useState('');
  const [reviewActionMsg, setReviewActionMsg] = useState('');
  const [orderActionMsg, setOrderActionMsg] = useState('');

  // Upload state
  const [uploadingImage, setUploadingImage] = useState(false);

  // Add / Edit Product Form State
  const initialProductState = {
    name: '',
    category: 'T-shirts',
    description: '',
    price: '',
    original_price: '',
    image_url: '',
    additional_images: [],
    fabric: '',
    fit: '',
    sizes: [
      { size: 'S', stock_quantity: 5 },
      { size: 'M', stock_quantity: 10 },
      { size: 'L', stock_quantity: 10 },
      { size: 'XL', stock_quantity: 5 }
    ]
  };

  const [productForm, setProductForm] = useState(initialProductState);
  const [editingProductId, setEditingProductId] = useState(null); // null if adding new, or id if editing
  const [formMsg, setFormMsg] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setLoading(true);
    try {
      const res = await adminLogin(username.trim(), password);
      setToken(res.token);
      setPassword(''); // clear password from memory for security
      loadAllData();
    } catch (err) {
      setAuthError(err.message || 'Invalid admin username or password');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setAdminToken('');
    setToken('');
    setUsername('');
    setPassword('');
    setAuthError('');
  };

  const handleClose = () => {
    handleLogout();
    onClose();
  };

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [bookingsData, metricsData, productsData, settingsData, reviewsData] = await Promise.all([
        fetchAdminBookings('ALL'),
        fetchAdminMetrics(),
        fetchProducts(),
        fetchSettings(),
        fetchAdminReviews()
      ]);
      setBookings(bookingsData);
      setMetrics(metricsData);
      setProducts(productsData);
      setAdminReviews(reviewsData || []);
      if (settingsData) {
        setStoreSettings(prev => ({
          ...prev,
          ...settingsData
        }));
        if (settingsData.owner_phone) {
          setOwnerPhoneInput(settingsData.owner_phone);
        }
      }
    } catch (err) {
      console.error(err);
      if (err?.status === 401) {
        setAdminToken('');
        setToken('');
        setAuthError(err.message || 'Session expired. Please sign in again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleToggleHideReview = async (reviewId) => {
    try {
      const updated = await toggleReviewVisibility(reviewId);
      setAdminReviews(prev => prev.map(r => r.id === reviewId ? updated : r));
      setReviewActionMsg(updated.is_approved ? 'Review is now visible to customers.' : 'Review hidden from storefront for privacy/conflict protection.');
      setTimeout(() => setReviewActionMsg(''), 4000);
    } catch (err) {
      alert(err.message || 'Failed to update review visibility');
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Are you sure you want to permanently delete this customer review? This cannot be undone.')) {
      return;
    }
    try {
      await deleteReview(reviewId);
      setAdminReviews(prev => prev.filter(r => r.id !== reviewId));
      setReviewActionMsg('Review deleted permanently.');
      setTimeout(() => setReviewActionMsg(''), 4000);
    } catch (err) {
      alert(err.message || 'Failed to delete review');
    }
  };

  useEffect(() => {
    if (token) {
      loadAllData();
    }
  }, [token]);

  // Separate Pending & Delivered lists with case-insensitive check
  const pendingOrders = bookings.filter(b => (b.status || '').toUpperCase() !== 'DELIVERED' && (b.status || '').toUpperCase() !== 'CANCELLED');
  const deliveredOrders = bookings.filter(b => (b.status || '').toUpperCase() === 'DELIVERED');

  // Comprehensive Contact, Location & Store Settings Save
  const handleSaveSettings = async (e) => {
    if (e) e.preventDefault();
    const clean = (storeSettings.owner_phone || ownerPhoneInput).replace(/\D/g, '');
    if (clean.length < 10) {
      alert('Please enter a valid 10-digit mobile number for Store Contact / WhatsApp');
      return;
    }
    setSettingsLoading(true);
    setSettingsSavedMsg('');
    try {
      const payload = {
        ...storeSettings,
        owner_phone: clean
      };
      const updated = await updateSettings(payload);
      setStoreSettings(updated);
      setOwnerPhoneInput(updated.owner_phone);
      setSettingsSavedMsg('Store contact, location, and timings saved successfully! Live page & footer updated.');
      if (onSettingsUpdated) onSettingsUpdated(updated);
      setTimeout(() => setSettingsSavedMsg(''), 5000);
    } catch (err) {
      alert(err.message || 'Failed to update store settings');
    } finally {
      setSettingsLoading(false);
    }
  };

  const handleSavePhone = handleSaveSettings;

  // PhonePe / QR Scanner Upload & Payment Save
  const handleQrFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingQr(true);
    try {
      const res = await uploadImage(file);
      setStoreSettings((prev) => ({
        ...prev,
        qr_image_url: res.url
      }));
    } catch (err) {
      alert('Error uploading PhonePe Scanner image: ' + (err.message || 'Upload failed'));
    } finally {
      setUploadingQr(false);
    }
  };

  const handleSavePaymentSettings = async (e) => {
    if (e) e.preventDefault();
    setPaymentLoading(true);
    setPaymentSavedMsg('');
    try {
      const payload = {
        ...storeSettings
      };
      const updated = await updateSettings(payload);
      setStoreSettings(updated);
      setPaymentSavedMsg('PhonePe / UPI settings and QR code saved successfully! Customer checkout updated.');
      if (onSettingsUpdated) onSettingsUpdated(updated);
      setTimeout(() => setPaymentSavedMsg(''), 5000);
    } catch (err) {
      alert(err.message || 'Failed to update payment settings');
    } finally {
      setPaymentLoading(false);
    }
  };

  // Change Admin Credentials
  const handleChangeCredentials = async (e) => {
    e.preventDefault();
    setCredErrorMsg('');
    setCredSavedMsg('');

    if (newPassword !== confirmPassword) {
      setCredErrorMsg('New password and confirm password do not match');
      return;
    }
    if (newPassword.length < 10) {
      setCredErrorMsg('New password must be at least 10 characters long with uppercase, lowercase, number, and symbol');
      return;
    }

    setCredLoading(true);
    try {
      const res = await changeAdminCredentials({
        current_username: username || 'Ningu',
        current_password: currPassword,
        new_username: newUsername.trim() || username || 'Ningu',
        new_password: newPassword
      });
      if (res.token) {
        setAdminToken(res.token);
        setToken(res.token);
      }
      setCredSavedMsg(`Success! Admin username is now "${res.username}". Previous sessions invalidated.`);
      setUsername(res.username);
      setCurrPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setCredSavedMsg(''), 7000);
    } catch (err) {
      setCredErrorMsg(err.message || 'Failed to update admin credentials');
    } finally {
      setCredLoading(false);
    }
  };

  // Status Change with Optimistic State Update and Tab Auto-Switch
  const handleStatusChange = async (bookingId, newStatus) => {
    const upper = (newStatus || '').toUpperCase();
    
    // 1. Optimistic local update so UI reflects change instantly!
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: upper } : b))
    );

    // 2. Clear previous toast and set new action toast
    if (upper === 'DELIVERED') {
      setActiveTab('delivered');
      setOrderActionMsg(`✓ Order #${bookingId} marked as DELIVERED! Successfully moved to Delivered Orders section.`);
      setTimeout(() => setOrderActionMsg(''), 6000);
    } else {
      setOrderActionMsg(`Order #${bookingId} status updated to ${upper}.`);
      setTimeout(() => setOrderActionMsg(''), 4000);
    }

    try {
      await updateBookingStatus(bookingId, upper);
      const metricsData = await fetchAdminMetrics().catch(() => null);
      if (metricsData) setMetrics(metricsData);
    } catch (err) {
      alert(err.message || 'Failed to update status on server');
      loadAllData();
    }
  };

  // Quick Stock Adjustment (+ and - buttons)
  const handleQuickStock = async (productId, sizeId, delta) => {
    try {
      await adjustProductStock(productId, sizeId, delta);
      // Update local product state seamlessly
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id === productId) {
            const updatedSizes = p.sizes.map((s) =>
              s.id === sizeId ? { ...s, stock_quantity: Math.max(0, s.stock_quantity + delta) } : s
            );
            const totalStock = updatedSizes.reduce((sum, s) => sum + s.stock_quantity, 0);
            return { ...p, sizes: updatedSizes, in_stock: totalStock > 0 };
          }
          return p;
        })
      );
    } catch (err) {
      alert(err.message || 'Failed to update stock');
    }
  };

  // Image Upload Handler (Multiple Photos support)
  const handleImageFilesUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (!files || files.length === 0) return;

    setUploadingImage(true);
    try {
      const uploadPromises = files.map((file) => uploadImage(file));
      const results = await Promise.all(uploadPromises);
      const newUrls = results.map((r) => r.url);

      setProductForm((prev) => {
        const combined = [...prev.additional_images, ...newUrls];
        return {
          ...prev,
          image_url: prev.image_url || newUrls[0],
          additional_images: combined
        };
      });
    } catch (err) {
      alert('Error uploading images: ' + err.message);
    } finally {
      setUploadingImage(false);
    }
  };

  const removeUploadedImage = (indexToRemove) => {
    setProductForm((prev) => {
      const filtered = prev.additional_images.filter((_, idx) => idx !== indexToRemove);
      return {
        ...prev,
        image_url: filtered[0] || '',
        additional_images: filtered
      };
    });
  };

  // Start Editing an existing Product
  const startEditProduct = (p) => {
    setEditingProductId(p.id);
    let extraImgs = [];
    if (p.additional_images) {
      try {
        extraImgs = typeof p.additional_images === 'string' ? JSON.parse(p.additional_images) : p.additional_images;
      } catch (e) {}
    }
    // Include primary image in list if not present
    if (p.image_url && !extraImgs.includes(p.image_url)) {
      extraImgs = [p.image_url, ...extraImgs];
    }

    setProductForm({
      name: p.name || '',
      category: p.category || 'T-shirts',
      description: p.description || '',
      price: p.price !== undefined ? p.price : '',
      original_price: p.original_price || '',
      image_url: p.image_url || '',
      additional_images: extraImgs,
      fabric: p.fabric || '',
      fit: p.fit || '',
      sizes: p.sizes && p.sizes.length > 0 
        ? p.sizes.map(s => ({ size: s.size, stock_quantity: s.stock_quantity })) 
        : [
            { size: 'S', stock_quantity: 5 },
            { size: 'M', stock_quantity: 10 },
            { size: 'L', stock_quantity: 10 },
            { size: 'XL', stock_quantity: 5 }
          ]
    });
    // Scroll form into view
    window.scrollTo({ top: 300, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingProductId(null);
    setProductForm(initialProductState);
    setFormMsg('');
  };

  // Save (Create or Update) Product
  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setFormMsg('');
    try {
      const payload = {
        name: productForm.name || 'Men\'s Clothing',
        category: productForm.category || 'T-shirts',
        description: productForm.description || '',
        price: productForm.price ? parseFloat(productForm.price) : 0,
        original_price: productForm.original_price ? parseFloat(productForm.original_price) : null,
        image_url: productForm.image_url || (productForm.additional_images[0] || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800'),
        additional_images: productForm.additional_images,
        fabric: productForm.fabric || 'Cotton',
        fit: productForm.fit || 'Regular Fit',
        sizes: productForm.sizes.map((s) => ({
          size: s.size,
          stock_quantity: parseInt(s.stock_quantity, 10) || 0
        }))
      };

      if (editingProductId) {
        await updateProduct(editingProductId, payload);
        alert('Product details updated successfully!');
      } else {
        await createProduct(payload);
        alert('New clothing item added successfully!');
      }

      setProductForm(initialProductState);
      setEditingProductId(null);
      loadAllData();
    } catch (err) {
      alert(err.message || 'Failed to save product');
    }
  };

  // Adjust size quantity in Form
  const adjustFormSizeQty = (index, delta) => {
    setProductForm((prev) => {
      const updated = [...prev.sizes];
      updated[index].stock_quantity = Math.max(0, (parseInt(updated[index].stock_quantity, 10) || 0) + delta);
      return { ...prev, sizes: updated };
    });
  };

  const addSizeRow = () => {
    const newSizeName = prompt('Enter size label (e.g. XXL, 32, 34, Free Size):');
    if (newSizeName && newSizeName.trim()) {
      setProductForm((prev) => ({
        ...prev,
        sizes: [...prev.sizes, { size: newSizeName.trim().toUpperCase(), stock_quantity: 5 }]
      }));
    }
  };

  const removeSizeRow = (index) => {
    setProductForm((prev) => ({
      ...prev,
      sizes: prev.sizes.filter((_, idx) => idx !== index)
    }));
  };

  const handleDeleteProduct = async (id) => {
    if (!confirm('Are you sure you want to remove this clothing item from store?')) return;
    try {
      await deleteProduct(id);
      loadAllData();
    } catch (err) {
      alert(err.message || 'Failed to delete');
    }
  };

  // Clean, elegant Admin Login Screen matching Vastraloka luxury clothing storefront
  if (!token) {
    return (
      <div className="min-h-screen w-full bg-[#FAF8F5] text-[#18181B] flex flex-col justify-between items-center p-4 sm:p-6 lg:p-8 relative overflow-hidden select-none">
        {/* Subtle Ambient Warm Luxury Glows matching Storefront */}
        <div className="absolute top-1/4 left-1/4 w-[450px] h-[450px] bg-[#B89058]/10 blur-[130px] rounded-full pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-[450px] h-[450px] bg-[#DFCAA7]/15 blur-[130px] rounded-full pointer-events-none" />

        {/* Top: Vastraloka Store Name & Logo matching website */}
        <div className="relative z-10 pt-4 sm:pt-6 text-center flex flex-col items-center">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="VASTRALOKA"
              className="h-10 sm:h-12 w-auto object-contain rounded"
            />
            <div className="text-left">
              <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-wider text-[#18181B]">
                VASTRALOKA
              </h1>
              <p className="text-[9px] sm:text-[10px] font-semibold tracking-[0.25em] text-[#936D33] uppercase">
                Koppal &bull; Menswear Atelier
              </p>
            </div>
          </div>
        </div>

        {/* Login Frame in the Middle */}
        <div className="relative z-10 w-full max-w-md my-auto px-4">
          <div className="bg-white border border-[#E8E2D8] rounded-3xl shadow-xl shadow-stone-900/5 p-7 sm:p-9 space-y-6 relative overflow-hidden">
            {/* Elegant Warm Gold Accent Line */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#DFCAA7] to-transparent" />

            {/* Card Header */}
            <div className="text-center space-y-1.5">
              <div className="w-12 h-12 rounded-2xl bg-[#18181B] text-[#DFCAA7] flex items-center justify-center mx-auto shadow-sm mb-3">
                <Lock className="w-6 h-6 text-[#DFCAA7]" />
              </div>
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#18181B] tracking-tight">
                Owner Admin Login
              </h2>
              <p className="text-xs text-[#71717A]">
                Enter your credentials to access store controls
              </p>
            </div>

            {/* Auth Error Banner */}
            {authError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span className="font-medium">{authError}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleLogin} className="space-y-4 text-left">
              <div>
                <label className="block text-xs font-semibold text-[#27272A] mb-1.5">
                  Admin Username
                </label>
                <input
                  type="text"
                  placeholder="Enter the name of admin"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] px-4 py-3 text-xs sm:text-sm text-[#18181B] font-medium focus:outline-none focus:border-[#B89058] focus:bg-white focus:ring-1 focus:ring-[#B89058] placeholder:text-neutral-400 transition-all"
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#27272A] mb-1.5">
                  Admin Password
                </label>
                <input
                  type="password"
                  placeholder="Enter admin password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] px-4 py-3 text-xs sm:text-sm text-[#18181B] font-medium focus:outline-none focus:border-[#B89058] focus:bg-white focus:ring-1 focus:ring-[#B89058] placeholder:text-neutral-400 transition-all"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-4 rounded-xl bg-[#18181B] hover:bg-[#27272A] text-white font-semibold text-xs sm:text-sm tracking-wide transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-70 mt-2"
              >
                <ShieldCheck className="w-4 h-4 text-[#DFCAA7]" />
                <span>{loading ? 'Signing in...' : 'Sign In To Dashboard'}</span>
              </button>
            </form>

            {/* Back Link */}
            <div className="pt-2 text-center border-t border-[#F0ECE4]">
              <button
                type="button"
                onClick={handleClose}
                className="text-xs font-semibold text-[#71717A] hover:text-[#18181B] transition-colors cursor-pointer"
              >
                &larr; Back to Customer Storefront
              </button>
            </div>
          </div>
        </div>

        {/* Bottom subtle brand ribbon */}
        <div className="relative z-10 pb-4 text-center">
          <p className="text-[11px] font-medium text-[#A1A1AA] tracking-wider uppercase">
            VASTRALOKA &bull; Isolated Administrative Portal
          </p>
        </div>
      </div>
    );
  }

  // Logged-in Dashboard Layout
  const containerClasses = isStandalone
    ? "min-h-screen w-full bg-[#FAF8F5] text-[#18181B] p-2 sm:p-6 flex flex-col justify-center items-center font-sans"
    : "fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md overflow-y-auto";

  const cardClasses = isStandalone
    ? "relative w-full max-w-6xl mx-auto bg-white border border-[#D4D4D8] shadow-2xl overflow-hidden flex flex-col flex-1 my-2 sm:my-4"
    : "relative w-full max-w-5xl bg-white border border-[#D4D4D8] shadow-2xl overflow-hidden my-4 flex flex-col max-h-[92vh]";

  return (
    <div className={containerClasses}>
      <div 
        className={cardClasses}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar for Logged-In Admin */}
        <div className="p-4 sm:p-5 border-b border-neutral-300 flex items-center justify-between bg-[#111111] text-white gap-3 shadow-md">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 bg-white text-[#111111] flex items-center justify-center font-black text-lg tracking-tighter shrink-0">
              N
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white uppercase font-sans">
                  NINGU
                </h2>
                <span className="px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-widest bg-white/10 text-neutral-300 border border-white/20 hidden sm:inline-block">
                  OWNER ADMIN SUITE
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={loadAllData}
              className="p-2 text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
              title="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={handleLogout}
              className="px-3.5 py-1.5 text-xs font-bold text-rose-300 bg-rose-950/40 hover:bg-rose-900/50 border border-rose-800/50 transition-colors flex items-center gap-1.5 shadow-sm"
              title="Log out and lock dashboard"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-400" />
              <span className="hidden sm:inline">Log Out</span>
            </button>
            <button
              onClick={handleClose}
              className="px-3.5 py-1.5 text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-white/20 transition-colors flex items-center gap-1.5 shadow-sm"
              title="Go back to customer storefront"
            >
              <span>&larr; Store</span>
            </button>
          </div>
        </div>

        {/* Logged In Dashboard View */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-[#FAF8F5]">
            
            {/* PhonePe & UPI Scanner Settings Quick Card */}
            <div className="p-5 rounded-2xl bg-gradient-to-r from-[#1B1128] via-[#241738] to-[#14121A] border border-purple-500/30 text-white shadow-md space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-600/30 border border-purple-400/40 text-purple-200 flex items-center justify-center shrink-0 shadow-inner">
                    <QrCode className="w-5 h-5 text-purple-300" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-white tracking-wide">PhonePe &amp; UPI Payment Configuration</h4>
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                        100% Free • ₹0 Gateway Fees
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-300 mt-0.5">
                      Configure your PhonePe number, UPI ID, or upload your physical PhonePe scanner QR so customer payments land directly in your bank account without deductions.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('payment')}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-md transition-all shrink-0 flex items-center gap-1.5 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5 text-purple-200" />
                  <span>{activeTab === 'payment' ? 'Editing Payment' : 'Configure Payment & QR'}</span>
                </button>
              </div>
            </div>

            {/* Admin Login Credentials & Security Card */}
            <div className="p-5 rounded-2xl bg-white border border-[#DFCAA7]/60 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#18181B] text-[#DFCAA7] flex items-center justify-center border border-[#DFCAA7]/30 shadow-xs">
                    <KeyRound className="w-4 h-4 text-[#DFCAA7]" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[#18181B]">Admin Login &amp; Security</h4>
                    <p className="text-[11px] text-[#71717A]">
                      Logged in as <strong className="font-mono text-[#18181B]">{username || 'admin'}</strong>. You can change your username and password anytime.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowSecurityCard(!showSecurityCard)}
                  className="px-3.5 py-1.5 rounded-xl border border-[#DFCAA7]/60 bg-[#FAF8F5] text-xs font-bold text-[#18181B] hover:bg-[#F3EDE2] transition-colors shadow-2xs"
                >
                  {showSecurityCard ? 'Hide' : 'Change Password'}
                </button>
              </div>

              {showSecurityCard && (
                <form onSubmit={handleChangeCredentials} className="pt-3 border-t border-[#E8E2D8] space-y-3">
                  {credSavedMsg && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                      <span>{credSavedMsg}</span>
                    </div>
                  )}

                  {credErrorMsg && (
                    <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                      <span>{credErrorMsg}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-[#71717A] mb-1">Current Password *</label>
                      <input
                        type="password"
                        required
                        placeholder="Current password"
                        value={currPassword}
                        onChange={(e) => setCurrPassword(e.target.value)}
                        className="w-full rounded-xl border border-[#DFCAA7]/60 bg-[#FAF8F5] px-3.5 py-2 text-xs text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#DFCAA7] focus:border-[#B89058]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#71717A] mb-1">New Username</label>
                      <input
                        type="text"
                        placeholder={username || 'admin'}
                        value={newUsername}
                        onChange={(e) => setNewUsername(e.target.value)}
                        className="w-full rounded-xl border border-[#DFCAA7]/60 bg-[#FAF8F5] px-3.5 py-2 text-xs text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#DFCAA7] focus:border-[#B89058]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#71717A] mb-1">New Password * (min 10 chars, A-z, 0-9, !@#)</label>
                      <input
                        type="password"
                        required
                        placeholder="New strong password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full rounded-xl border border-[#DFCAA7]/60 bg-[#FAF8F5] px-3.5 py-2 text-xs text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#DFCAA7] focus:border-[#B89058]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#71717A] mb-1">Confirm New Password *</label>
                      <input
                        type="password"
                        required
                        placeholder="Confirm new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full rounded-xl border border-[#DFCAA7]/60 bg-[#FAF8F5] px-3.5 py-2 text-xs text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#DFCAA7] focus:border-[#B89058]"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={credLoading}
                      className="px-5 py-2.5 rounded-xl font-bold text-xs bg-[#18181B] hover:bg-[#27272A] text-[#DFCAA7] border border-[#DFCAA7]/40 transition-colors flex items-center gap-1.5 shadow-sm"
                    >
                      <Lock className="w-3.5 h-3.5 text-[#DFCAA7]" />
                      <span>{credLoading ? 'Updating...' : 'Update Admin Credentials'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Metrics Row */}
            {metrics && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                <div className="p-4 rounded-2xl bg-white border border-[#DFCAA7]/50 shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-amber-400 group-hover:h-1.5 transition-all" />
                  <div className="flex items-center justify-between text-neutral-500 text-xs mb-1">
                    <span className="font-semibold text-neutral-600">New Orders</span>
                    <Clock className="w-4 h-4 text-amber-500" />
                  </div>
                  <span className="text-2xl font-bold text-[#18181B]">{metrics.new_bookings}</span>
                  <span className="block text-[10px] text-amber-700 font-medium mt-1">Pending Confirmation</span>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-[#DFCAA7]/50 shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-500 group-hover:h-1.5 transition-all" />
                  <div className="flex items-center justify-between text-neutral-500 text-xs mb-1">
                    <span className="font-semibold text-neutral-600">Active Deliveries</span>
                    <Truck className="w-4 h-4 text-emerald-600" />
                  </div>
                  <span className="text-2xl font-bold text-[#18181B]">{metrics.confirmed_bookings}</span>
                  <span className="block text-[10px] text-emerald-700 font-medium mt-1">Confirmed / In Transit</span>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-[#DFCAA7]/50 shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-[#B89058] group-hover:h-1.5 transition-all" />
                  <div className="flex items-center justify-between text-neutral-500 text-xs mb-1">
                    <span className="font-semibold text-neutral-600">Pipeline Value</span>
                    <DollarSign className="w-4 h-4 text-[#B89058]" />
                  </div>
                  <span className="text-2xl font-bold text-[#18181B]">₹{metrics.total_pipeline_value.toFixed(0)}</span>
                  <span className="block text-[10px] text-[#B89058] font-medium mt-1">Pay on Delivery</span>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-[#DFCAA7]/50 shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-purple-500 group-hover:h-1.5 transition-all" />
                  <div className="flex items-center justify-between text-neutral-500 text-xs mb-1">
                    <span className="font-semibold text-neutral-600">Catalog Products</span>
                    <Package className="w-4 h-4 text-purple-600" />
                  </div>
                  <span className="text-2xl font-bold text-[#18181B]">{metrics.total_products}</span>
                  <span className="block text-[10px] text-purple-700 font-medium mt-1">Active Clothes</span>
                </div>
              </div>
            )}

            {/* Navigation Tabs - Structured 2-Line Layout */}
            <div className="p-3.5 sm:p-4 rounded-2xl bg-white border border-[#DFCAA7]/60 space-y-2.5 shadow-sm">
              {/* Line 1: Orders & Clothes Management */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 min-w-16 hidden sm:inline-block">
                  Orders:
                </span>
                
                <button
                  type="button"
                  onClick={() => setActiveTab('pending')}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                    activeTab === 'pending'
                      ? 'bg-[#18181B] text-white shadow-sm ring-1 ring-[#18181B]'
                      : 'bg-white text-neutral-600 hover:bg-neutral-100 border border-[#E8E2D8]'
                  }`}
                >
                  <Clock className={`w-3.5 h-3.5 ${activeTab === 'pending' ? 'text-[#DFCAA7]' : 'text-amber-600'}`} />
                  <span>Pending Orders</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    pendingOrders.length > 0
                      ? (activeTab === 'pending' ? 'bg-[#DFCAA7]/20 text-[#DFCAA7]' : 'bg-amber-100 text-amber-800')
                      : 'bg-neutral-100 text-neutral-500'
                  }`}>
                    {pendingOrders.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('delivered')}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                    activeTab === 'delivered'
                      ? 'bg-emerald-700 text-white shadow-sm ring-1 ring-emerald-700'
                      : 'bg-white text-emerald-800 hover:bg-emerald-50 border border-emerald-200'
                  }`}
                >
                  <CheckCircle2 className={`w-3.5 h-3.5 ${activeTab === 'delivered' ? 'text-white' : 'text-emerald-600'}`} />
                  <span>Delivered</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    deliveredOrders.length > 0
                      ? (activeTab === 'delivered' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800')
                      : 'bg-neutral-100 text-neutral-500'
                  }`}>
                    {deliveredOrders.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('products')}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                    activeTab === 'products'
                      ? 'bg-[#18181B] text-white shadow-sm ring-1 ring-[#18181B]'
                      : 'bg-white text-neutral-600 hover:bg-neutral-100 border border-[#E8E2D8]'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>Manage Clothes &amp; Stock</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    activeTab === 'products' ? 'bg-white/20 text-white' : 'bg-neutral-100 text-neutral-600'
                  }`}>
                    {products.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('reviews')}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                    activeTab === 'reviews'
                      ? 'bg-[#18181B] text-white shadow-sm ring-1 ring-[#18181B]'
                      : 'bg-white text-neutral-600 hover:bg-neutral-100 border border-[#E8E2D8]'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${activeTab === 'reviews' ? 'text-amber-400 fill-amber-400' : 'text-amber-500 fill-amber-500'}`} />
                  <span>Manage Reviews</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    activeTab === 'reviews' ? 'bg-white/20 text-white' : 'bg-neutral-100 text-neutral-600'
                  }`}>
                    {adminReviews.length}
                  </span>
                  {adminReviews.filter(r => !r.is_approved).length > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-rose-100 text-rose-700 font-bold">
                      {adminReviews.filter(r => !r.is_approved).length} hidden
                    </span>
                  )}
                </button>
              </div>

              {/* Line 2: Settings & Delivery Configuration */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 pt-2 border-t border-[#E8E2D8]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 min-w-16 hidden sm:inline-block">
                  Settings:
                </span>

                <button
                  type="button"
                  onClick={() => setActiveTab('payment')}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                    activeTab === 'payment'
                      ? 'bg-purple-700 text-white shadow-sm ring-1 ring-purple-700'
                      : 'bg-purple-50 text-purple-900 hover:bg-purple-100 border border-purple-200'
                  }`}
                >
                  <QrCode className={`w-3.5 h-3.5 ${activeTab === 'payment' ? 'text-white' : 'text-purple-600'}`} />
                  <span>PhonePe &amp; Scanner Settings</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('contact')}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                    activeTab === 'contact'
                      ? 'bg-[#18181B] text-white shadow-sm ring-1 ring-[#18181B]'
                      : 'bg-white text-neutral-600 hover:bg-neutral-100 border border-[#E8E2D8]'
                  }`}
                >
                  <MapPin className={`w-3.5 h-3.5 ${activeTab === 'contact' ? 'text-[#DFCAA7]' : 'text-[#B89058]'}`} />
                  <span>Store Contact &amp; Location</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('route')}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                    activeTab === 'route'
                      ? 'bg-[#18181B] text-white shadow-sm ring-1 ring-[#18181B]'
                      : 'bg-white text-neutral-600 hover:bg-neutral-100 border border-[#E8E2D8]'
                  }`}
                >
                  <Navigation className={`w-3.5 h-3.5 ${activeTab === 'route' ? 'text-[#DFCAA7]' : 'text-blue-600'}`} />
                  <span>Delivery Locations by Area</span>
                </button>
              </div>
            </div>

            {/* Order Status Action Feedback Alert Toast */}
            {orderActionMsg && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between gap-3 animate-in fade-in shadow-xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-semibold">{orderActionMsg}</span>
                </div>
                {activeTab !== 'delivered' && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('delivered')}
                    className="text-xs font-bold text-emerald-700 underline hover:text-emerald-900 cursor-pointer shrink-0"
                  >
                    View in Delivered Tab →
                  </button>
                )}
              </div>
            )}

            {/* TAB 1: PENDING ORDERS (Orders waiting to be delivered) */}
            {activeTab === 'pending' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-amber-50/60 p-3.5 rounded-xl border border-amber-200/70">
                  <div className="flex items-center gap-2 text-xs text-amber-900 font-medium">
                    <Clock className="w-4 h-4 text-amber-700 shrink-0" />
                    <span><strong>Pending Orders ({pendingOrders.length}):</strong> Orders awaiting doorstep delivery. Click <strong>"Mark as Delivered ✓"</strong> once handed over to the customer.</span>
                  </div>
                  <span className="text-[11px] font-mono text-amber-800 shrink-0 font-bold">
                    Pay on Delivery
                  </span>
                </div>

                {pendingOrders.length === 0 ? (
                  <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-[#E8E2D8] p-8">
                    <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-2" />
                    <h4 className="text-sm font-bold text-[#18181B]">No Pending Orders!</h4>
                    <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
                      All customer bookings have been delivered or completed. Check the <strong>Delivered</strong> tab to view completed orders.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {pendingOrders.map((b) => (
                      <div
                        key={b.id}
                        className="p-5 rounded-2xl bg-white border border-[#E8E2D8] space-y-3.5 shadow-sm hover:border-[#B89058] transition-colors"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#F4EFEA] pb-3">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-mono text-xs font-bold text-[#936D33] px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200">
                              {b.booking_code}
                            </span>
                            <span className="text-[#18181B] font-bold text-sm">{b.customer_name}</span>
                            <span className="text-xs text-neutral-600 font-mono">({b.customer_phone})</span>
                            
                            {/* Order Date and Time Badge */}
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#936D33] bg-[#FAF8F5] px-2.5 py-1 rounded-xl border border-[#E8E2D8]">
                              <Calendar className="w-3.5 h-3.5 text-[#B89058]" />
                              <Clock className="w-3.5 h-3.5 text-[#B89058]" />
                              <span>Order Placed: {formatDateTime(b.created_at)}</span>
                            </div>
                          </div>

                          {/* Quick Actions & Status */}
                          <div className="flex flex-wrap items-center gap-2.5">
                            {/* Mark as Delivered One-Click Button */}
                            <button
                              type="button"
                              onClick={() => handleStatusChange(b.id, 'DELIVERED')}
                              className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm flex items-center gap-1.5 transition-all hover:scale-105 active:scale-95"
                              title="Click to mark this order as delivered"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Mark as Delivered ✓</span>
                            </button>

                            {/* Status Select */}
                            <select
                              value={b.status}
                              onChange={(e) => handleStatusChange(b.id, e.target.value)}
                              className="bg-[#FAF8F5] border border-[#E8E2D8] text-[#18181B] font-semibold text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-[#B89058]"
                            >
                              <option value="NEW">NEW (Order Received)</option>
                              <option value="CONTACTED">CONTACTED (Spoke with customer)</option>
                              <option value="CONFIRMED">CONFIRMED (In Transit)</option>
                              <option value="DELIVERED">DELIVERED (Completed)</option>
                              <option value="CANCELLED">CANCELLED</option>
                            </select>
                          </div>
                        </div>

                        {/* Items Booked */}
                        <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8] space-y-1.5">
                          <span className="text-[11px] text-[#71717A] font-bold uppercase tracking-wider block">Clothes Booked:</span>
                          {b.items.map((it, idx) => (
                            <div key={idx} className="flex items-center justify-between text-xs">
                              <span className="text-[#18181B] font-medium">
                                &bull; {it.product_name} <strong className="text-[#936D33] bg-amber-50 px-1.5 py-0.5 rounded border border-amber-100">[{it.size} x{it.quantity}]</strong>
                              </span>
                              <span className="font-mono font-bold text-neutral-700">
                                ₹{(it.unit_price * it.quantity).toFixed(0)}
                              </span>
                            </div>
                          ))}
                          <div className="text-right pt-2 border-t border-[#E8E2D8] font-bold text-xs text-[#18181B]">
                            Total Amount to Collect on Delivery: <span className="text-sm font-mono text-emerald-800">₹{b.total_amount.toFixed(0)}</span>
                          </div>
                        </div>

                        {/* Location & Contact Actions */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 text-[#27272A] font-medium">
                              <MapPin className="w-3.5 h-3.5 text-[#B89058] shrink-0" />
                              <span>{b.location?.address || 'Address provided'}</span>
                            </div>
                            {b.location?.landmark && (
                              <span className="text-[11px] text-neutral-500 pl-5 block">
                                Landmark: {b.location.landmark}
                              </span>
                            )}
                            {b.delivery_notes && (
                              <span className="text-[11px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-100 inline-block mt-1">
                                Note: "{b.delivery_notes}"
                              </span>
                            )}
                          </div>

                          {/* Action buttons */}
                          <div className="flex items-center gap-2 shrink-0">
                            {b.location?.maps_url && (
                              <a
                                href={b.location.maps_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-3 py-2 rounded-xl bg-white hover:bg-neutral-50 text-[#18181B] text-xs font-semibold flex items-center gap-1.5 border border-[#E8E2D8] shadow-sm"
                              >
                                <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
                                <span>Google Maps</span>
                              </a>
                            )}

                            {b.whatsapp_url && (
                              <a
                                href={b.whatsapp_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-3.5 py-2 rounded-xl bg-[#25D366] hover:bg-[#20ba5a] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span>WhatsApp Customer</span>
                              </a>
                            )}
                          </div>
                        </div>

                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: DELIVERED ORDERS (Saved in separate bar) */}
            {activeTab === 'delivered' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-emerald-50/70 p-3.5 rounded-xl border border-emerald-200">
                  <div className="flex items-center gap-2 text-xs text-emerald-900 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span><strong>Delivered Orders ({deliveredOrders.length}):</strong> All successfully completed doorstep orders. Payments received.</span>
                  </div>
                  <span className="text-[11px] font-mono text-emerald-800 shrink-0 font-bold">
                    Completed Deliveries
                  </span>
                </div>

                {deliveredOrders.length === 0 ? (
                  <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-[#E8E2D8] p-8">
                    <Clock className="w-12 h-12 text-neutral-300 mx-auto mb-2" />
                    <h4 className="text-sm font-bold text-[#18181B]">No Delivered Orders Yet</h4>
                    <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
                      Once you send an order and click <strong>"Mark as Delivered ✓"</strong> in the Pending Orders tab, it will be saved here in this separate bar.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {deliveredOrders.map((b) => (
                      <div
                        key={b.id}
                        className="p-5 rounded-2xl bg-white border border-emerald-200 space-y-3.5 shadow-sm"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#F4EFEA] pb-3">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-mono text-xs font-bold text-emerald-800 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>{b.booking_code}</span>
                            </span>
                            <span className="text-[#18181B] font-bold text-sm">{b.customer_name}</span>
                            <span className="text-xs text-neutral-600 font-mono">({b.customer_phone})</span>

                            {/* Order Date and Time Badge */}
                            <div className="flex items-center gap-1.5 text-xs text-[#52525B] font-medium bg-[#FAF8F5] px-2.5 py-1 rounded-xl border border-[#E8E2D8]">
                              <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                              <Clock className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Order Placed: {formatDateTime(b.created_at)}</span>
                            </div>

                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              ✓ Delivered
                            </span>
                          </div>

                          {/* Reopen Status if needed */}
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-neutral-500">Status:</span>
                            <select
                              value={b.status}
                              onChange={(e) => handleStatusChange(b.id, e.target.value)}
                              className="bg-[#FAF8F5] border border-emerald-300 text-emerald-900 font-bold text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:border-emerald-500"
                            >
                              <option value="DELIVERED">✓ DELIVERED</option>
                              <option value="CONFIRMED">Re-open as CONFIRMED</option>
                              <option value="NEW">Re-open as NEW</option>
                              <option value="CANCELLED">CANCELLED</option>
                            </select>
                          </div>
                        </div>

                        {/* Delivered Clothes Items */}
                        <div className="p-3.5 rounded-xl bg-emerald-50/40 border border-emerald-100 space-y-1.5">
                          <span className="text-[11px] text-emerald-800 font-bold uppercase tracking-wider block">Delivered Clothes:</span>
                          {b.items.map((it, idx) => (
                            <div key={idx} className="flex items-center justify-between text-xs">
                              <span className="text-[#18181B] font-medium">
                                &bull; {it.product_name} <strong className="text-[#936D33]">[{it.size} x{it.quantity}]</strong>
                              </span>
                              <span className="font-mono font-bold text-neutral-700">
                                ₹{(it.unit_price * it.quantity).toFixed(0)}
                              </span>
                            </div>
                          ))}
                          <div className="text-right pt-2 border-t border-emerald-200/60 font-bold text-xs text-[#18181B]">
                            Payment Collected: <span className="text-sm font-mono text-emerald-800">₹{b.total_amount.toFixed(0)}</span>
                          </div>
                        </div>

                        {/* Location */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs">
                          <div className="flex items-center gap-1.5 text-[#27272A] font-medium">
                            <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>Delivered to: {b.location?.address || 'Koppal District Address'}</span>
                          </div>

                          {b.whatsapp_url && (
                            <a
                              href={b.whatsapp_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#20ba5a] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm self-start sm:self-auto"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>WhatsApp Customer</span>
                            </a>
                          )}
                        </div>

                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: INVENTORY & PRODUCT MANAGEMENT */}
            {activeTab === 'products' && (
              <div className="space-y-8">
                
                {/* Form to Add or Edit Clothing Item */}
                <form onSubmit={handleSaveProduct} className="p-6 rounded-2xl bg-[#FAF8F5] border border-[#E8E2D8] space-y-5 shadow-sm">
                  <div className="flex items-center justify-between border-b border-[#E8E2D8] pb-3">
                    <h3 className="text-sm font-bold text-[#18181B] flex items-center gap-2">
                      {editingProductId ? (
                        <>
                          <Edit3 className="w-4 h-4 text-[#B89058]" />
                          <span>Edit Clothing Item (ID: {editingProductId})</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4 text-[#B89058]" />
                          <span>Add New Clothing Item to Store</span>
                        </>
                      )}
                    </h3>

                    {editingProductId && (
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="px-3 py-1 rounded-lg text-xs font-semibold bg-neutral-200 hover:bg-neutral-300 text-neutral-800"
                      >
                        Cancel Editing
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-neutral-500">
                    Fill in whatever details you have — <strong>none of the fields are compulsory!</strong> You can upload multiple photos so customers can view different colors and styles.
                  </p>

                  {/* Basic Inputs */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] text-[#71717A] mb-1 font-medium">Product Name (Optional)</label>
                      <input
                        type="text"
                        placeholder="e.g. Classic Oversized Heavy Tee - Sage Green"
                        value={productForm.name}
                        onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                        className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3.5 py-2.5 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-[#71717A] mb-1 font-medium">Category</label>
                      <select
                        value={productForm.category}
                        onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                        className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3.5 py-2.5 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                      >
                        <option value="T-shirts">T-shirts</option>
                        <option value="Shirts">Shirts</option>
                        <option value="Jeans">Jeans</option>
                        <option value="Cargo & Trousers">Cargo & Trousers</option>
                        <option value="Jackets">Jackets</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[11px] text-[#71717A] mb-1 font-medium">Price (₹)</label>
                      <input
                        type="number"
                        placeholder="599"
                        value={productForm.price}
                        onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                        className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3.5 py-2.5 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#71717A] mb-1 font-medium">Original MRP / Strike-through Price (₹)</label>
                      <input
                        type="number"
                        placeholder="999"
                        value={productForm.original_price}
                        onChange={(e) => setProductForm({ ...productForm, original_price: e.target.value })}
                        className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3.5 py-2.5 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                      />
                    </div>
                  </div>

                  {/* Photo Uploads Box (Direct Photo Upload from Phone/Computer - No URL needed) */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E8E2D8] space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <label className="text-xs font-bold text-[#18181B] flex items-center gap-2">
                          <ImageIcon className="w-4 h-4 text-[#B89058]" />
                          <span>Clothes Photos</span>
                          {productForm.additional_images && productForm.additional_images.length > 0 && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                              {productForm.additional_images.length} photo{productForm.additional_images.length > 1 ? 's' : ''} added
                            </span>
                          )}
                        </label>
                        <p className="text-[11px] text-[#71717A]">
                          Add photos of this cloth from your phone gallery or computer. You can upload multiple photos for different colors/angles.
                        </p>
                      </div>

                      <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-semibold shadow-sm transition-all hover:scale-105 active:scale-95 shrink-0 self-start sm:self-auto">
                        <Upload className="w-4 h-4 text-[#DFCAA7]" />
                        <span>{uploadingImage ? 'Uploading Photos...' : '+ Choose Photos from Device'}</span>
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={handleImageFilesUpload}
                          className="hidden"
                          disabled={uploadingImage}
                        />
                      </label>
                    </div>

                    {/* Previews or Empty Dropzone */}
                    {productForm.additional_images && productForm.additional_images.length > 0 ? (
                      <div className="pt-2 border-t border-[#F4EFEA]">
                        <p className="text-[11px] text-neutral-400 mb-2">
                          The first photo is the <strong>Main Cover Photo</strong> shown in the store. Tap the ✕ to remove any photo.
                        </p>
                        <div className="flex flex-wrap gap-3">
                          {productForm.additional_images.map((imgUrl, idx) => (
                            <div key={idx} className="relative group w-24 h-28 rounded-2xl overflow-hidden border border-[#E8E2D8] bg-[#FAF8F5] shadow-sm">
                              <img src={resolveImageUrl(imgUrl)} alt={`Photo ${idx + 1}`} className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={() => removeUploadedImage(idx)}
                                className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/75 text-white hover:bg-red-600 transition-colors shadow"
                                title="Remove photo"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                              {idx === 0 ? (
                                <span className="absolute bottom-0 inset-x-0 bg-[#18181B]/85 text-[10px] font-bold text-center text-[#DFCAA7] py-0.5">
                                  Main Cover
                                </span>
                              ) : (
                                <span className="absolute bottom-0 inset-x-0 bg-black/60 text-[9px] text-center text-white py-0.5">
                                  Photo #{idx + 1}
                                </span>
                              )}
                            </div>
                          ))}

                          {/* Quick "+ Add More" Tile */}
                          <label className="cursor-pointer w-24 h-28 rounded-2xl border-2 border-dashed border-[#E8E2D8] hover:border-[#B89058] bg-[#FAF8F5] hover:bg-white flex flex-col items-center justify-center gap-1.5 text-neutral-400 hover:text-[#18181B] transition-all">
                            <Plus className="w-5 h-5 text-[#B89058]" />
                            <span className="text-[10px] font-semibold">Add More</span>
                            <input
                              type="file"
                              multiple
                              accept="image/*"
                              onChange={handleImageFilesUpload}
                              className="hidden"
                              disabled={uploadingImage}
                            />
                          </label>
                        </div>
                      </div>
                    ) : (
                      /* Big Friendly Upload Box if no photos added yet */
                      <label className="cursor-pointer block border-2 border-dashed border-[#E8E2D8] hover:border-[#B89058] rounded-2xl p-6 sm:p-8 bg-[#FAF8F5] hover:bg-white text-center transition-all group">
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={handleImageFilesUpload}
                          className="hidden"
                          disabled={uploadingImage}
                        />
                        <div className="w-12 h-12 rounded-2xl bg-white border border-[#E8E2D8] flex items-center justify-center mx-auto mb-3 text-[#B89058] group-hover:scale-110 transition-transform shadow-sm">
                          <Upload className="w-5 h-5" />
                        </div>
                        <p className="text-xs font-bold text-[#18181B]">
                          {uploadingImage ? 'Uploading Photos...' : 'Tap or Click here to Choose Photos from Phone / Computer'}
                        </p>
                        <p className="text-[11px] text-[#71717A] mt-1 max-w-sm mx-auto">
                          Select one or multiple photos from your gallery. No image URLs needed!
                        </p>
                      </label>
                    )}
                  </div>

                  {/* Size & Stock Available Section (With + and - Controls) */}
                  <div className="p-4 rounded-xl bg-white border border-[#E8E2D8] space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-[#18181B]">Available Stock per Size</h4>
                        <p className="text-[11px] text-[#71717A]">
                          Set how many shirts/pants are available. Customers cannot order more than this quantity!
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={addSizeRow}
                        className="px-3 py-1.5 rounded-lg bg-[#FAF8F5] border border-[#E8E2D8] text-xs font-semibold text-[#18181B] hover:bg-neutral-100 flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3 text-[#B89058]" />
                        <span>Add Size</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                      {productForm.sizes.map((s, idx) => (
                        <div key={idx} className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8] flex flex-col justify-between">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold text-[#18181B] font-mono">{s.size}</span>
                            <button
                              type="button"
                              onClick={() => removeSizeRow(idx)}
                              className="text-neutral-400 hover:text-red-500"
                              title="Remove size"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Plus and Minus Buttons for setting stock quantity */}
                          <div className="flex items-center justify-between border border-[#E8E2D8] rounded-lg bg-white overflow-hidden">
                            <button
                              type="button"
                              onClick={() => adjustFormSizeQty(idx, -1)}
                              className="px-2.5 py-1 text-xs font-bold text-neutral-600 hover:bg-neutral-100"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min={0}
                              value={s.stock_quantity}
                              onChange={(e) => {
                                const val = parseInt(e.target.value, 10);
                                const updated = [...productForm.sizes];
                                updated[idx].stock_quantity = isNaN(val) ? 0 : Math.max(0, val);
                                setProductForm({ ...productForm, sizes: updated });
                              }}
                              className="w-12 text-center text-xs font-bold text-[#18181B] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => adjustFormSizeQty(idx, 1)}
                              className="px-2.5 py-1 text-xs font-bold text-neutral-600 hover:bg-neutral-100"
                            >
                              +
                            </button>
                          </div>
                          <span className="text-[10px] text-center text-neutral-400 mt-1">Available Qty</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Optional Fabric / Fit / Description */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[11px] text-[#71717A] mb-1 font-medium">Fabric Type (Optional)</label>
                      <input
                        type="text"
                        placeholder="e.g. 100% Cotton / Linen"
                        value={productForm.fabric}
                        onChange={(e) => setProductForm({ ...productForm, fabric: e.target.value })}
                        className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3.5 py-2.5 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#71717A] mb-1 font-medium">Fit Type (Optional)</label>
                      <input
                        type="text"
                        placeholder="e.g. Oversized / Regular"
                        value={productForm.fit}
                        onChange={(e) => setProductForm({ ...productForm, fit: e.target.value })}
                        className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3.5 py-2.5 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#71717A] mb-1 font-medium">Description (Optional)</label>
                    <textarea
                      rows={2}
                      placeholder="e.g. Breathable cotton fabric suitable for all-day casual wear"
                      value={productForm.description}
                      onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                      className="w-full rounded-xl border border-[#E8E2D8] bg-white p-3 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="submit"
                      className="px-6 py-3 rounded-xl text-xs font-bold bg-[#18181B] hover:bg-[#27272A] text-white shadow-sm transition-all"
                    >
                      {editingProductId ? 'Update Clothing Item' : 'Add to Store Stock'}
                    </button>
                    {editingProductId && (
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="px-5 py-3 rounded-xl text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 text-[#18181B] transition-colors"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                {/* Existing Catalog List with Instant Quick (+) and (-) buttons */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-[#E8E2D8] pb-2">
                    <h4 className="text-xs font-bold text-neutral-600 uppercase tracking-wider">
                      Current Clothes in Store ({products.length})
                    </h4>
                    <span className="text-[11px] text-neutral-500">
                      Use <strong>[ - ]</strong> and <strong>[ + ]</strong> buttons below to update stock instantly!
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {products.map((p) => {
                      const totalPStock = p.sizes ? p.sizes.reduce((sum, s) => sum + s.stock_quantity, 0) : 0;
                      const isItemOutOfStock = !p.in_stock || totalPStock <= 0;

                      return (
                        <div key={p.id} className="p-4 rounded-2xl bg-white border border-[#E8E2D8] shadow-sm flex flex-col justify-between space-y-3">
                          <div className="flex items-start gap-3">
                            <img src={resolveImageUrl(p.image_url)} alt={p.name} className="w-16 h-20 object-cover rounded-xl bg-neutral-100 border border-[#E8E2D8] shrink-0" />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <h5 className="text-xs font-bold text-[#18181B] truncate">{p.name}</h5>
                                {isItemOutOfStock ? (
                                  <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
                                    Out of Stock
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                                    {totalPStock} in stock
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-[#936D33] font-semibold block mt-0.5">
                                ₹{p.price.toFixed(0)} &bull; {p.category}
                              </span>
                              <span className="text-[10px] text-neutral-500 block">
                                {p.fabric || 'Cotton'} &bull; {p.fit || 'Regular Fit'}
                              </span>
                            </div>
                          </div>

                          {/* Sizes with Instant + and - Quick Adjust buttons */}
                          <div className="p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8] space-y-1.5">
                            <span className="text-[10px] text-[#71717A] font-semibold uppercase tracking-wider block">
                              Stock by Size (Tap + / - to adjust):
                            </span>
                            <div className="flex flex-wrap gap-2">
                              {p.sizes?.map((s) => (
                                <div
                                  key={s.id}
                                  className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-xs ${
                                    s.stock_quantity > 0
                                      ? 'bg-white border-[#E8E2D8] text-[#18181B]'
                                      : 'bg-rose-50 border-rose-200 text-rose-700'
                                  }`}
                                >
                                  <span className="font-bold font-mono mr-0.5">{s.size}:</span>
                                  
                                  {/* Quick Minus */}
                                  <button
                                    onClick={() => handleQuickStock(p.id, s.id, -1)}
                                    className="w-5 h-5 rounded flex items-center justify-center bg-neutral-100 hover:bg-neutral-200 text-[#18181B] font-bold text-xs"
                                    title="Decrease stock"
                                  >
                                    -
                                  </button>
                                  
                                  <span className="font-mono font-bold px-1">{s.stock_quantity}</span>
                                  
                                  {/* Quick Plus */}
                                  <button
                                    onClick={() => handleQuickStock(p.id, s.id, 1)}
                                    className="w-5 h-5 rounded flex items-center justify-center bg-neutral-100 hover:bg-neutral-200 text-[#18181B] font-bold text-xs"
                                    title="Increase stock"
                                  >
                                    +
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Edit and Delete Actions */}
                          <div className="flex items-center justify-end gap-2 pt-1 border-t border-[#F4EFEA]">
                            <button
                              onClick={() => startEditProduct(p)}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#FAF8F5] hover:bg-neutral-100 text-[#18181B] border border-[#E8E2D8] flex items-center gap-1.5 transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-[#B89058]" />
                              <span>Edit Details</span>
                            </button>

                            <button
                              onClick={() => handleDeleteProduct(p.id)}
                              className="p-1.5 text-neutral-400 hover:text-red-600 transition-colors"
                              title="Delete Product"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>
            )}

            {/* TAB: MANAGE CUSTOMER REVIEWS (Privacy, Moderation & Conflict Prevention) */}
            {activeTab === 'reviews' && (
              <div className="space-y-6">
                
                {/* Privacy & Moderation Notice */}
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#18181B] to-[#27272A] text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#B89058]/30 text-[#DFCAA7] text-[10px] font-bold border border-[#B89058]/40">
                      <ShieldCheck className="w-3 h-3 text-[#C5A880]" />
                      <span>PRIVACY &amp; CONFLICT PREVENTION</span>
                    </div>
                    <h3 className="font-cinzel text-base sm:text-lg font-bold text-white">
                      Customer Reviews Management
                    </h3>
                    <p className="text-xs text-[#DFCAA7]/90 leading-relaxed max-w-2xl">
                      Protect customer privacy and resolve conflicts smoothly. You can <strong>hide</strong> sensitive or contentious reviews immediately from the public storefront, or <strong>delete</strong> spam.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={loadAllData}
                    className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 transition-colors flex items-center gap-1.5 shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Refresh Reviews</span>
                  </button>
                </div>

                {reviewActionMsg && (
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2 animate-in fade-in">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{reviewActionMsg}</span>
                  </div>
                )}

                {/* Stats Summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-2xl bg-white border border-[#E8E2D8] shadow-sm">
                    <span className="text-[10px] text-neutral-400 font-semibold block uppercase">Total Reviews</span>
                    <span className="text-xl sm:text-2xl font-bold text-[#18181B]">{adminReviews.length}</span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white border border-[#E8E2D8] shadow-sm">
                    <span className="text-[10px] text-emerald-600 font-semibold block uppercase">Visible to Public</span>
                    <span className="text-xl sm:text-2xl font-bold text-emerald-700">
                      {adminReviews.filter(r => r.is_approved).length}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white border border-[#E8E2D8] shadow-sm">
                    <span className="text-[10px] text-rose-600 font-semibold block uppercase">Hidden / Private</span>
                    <span className="text-xl sm:text-2xl font-bold text-rose-700">
                      {adminReviews.filter(r => !r.is_approved).length}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white border border-[#E8E2D8] shadow-sm">
                    <span className="text-[10px] text-[#936D33] font-semibold block uppercase">Avg Star Rating</span>
                    <span className="text-xl sm:text-2xl font-bold text-[#18181B]">
                      {adminReviews.length > 0 
                        ? (adminReviews.reduce((sum, r) => sum + r.rating, 0) / adminReviews.length).toFixed(1)
                        : '5.0'} ★
                    </span>
                  </div>
                </div>

                {/* Filter and Search Bar */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-[#E8E2D8] shadow-sm">
                  {/* Filter Pills */}
                  <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none text-xs">
                    <button
                      type="button"
                      onClick={() => setReviewFilter('ALL')}
                      className={`px-3 py-1.5 rounded-xl font-semibold transition-colors shrink-0 ${
                        reviewFilter === 'ALL'
                          ? 'bg-[#18181B] text-[#DFCAA7]'
                          : 'bg-[#FAF8F5] text-[#27272A] hover:bg-neutral-100 border border-[#E8E2D8]'
                      }`}
                    >
                      All ({adminReviews.length})
                    </button>

                    <button
                      type="button"
                      onClick={() => setReviewFilter('VISIBLE')}
                      className={`px-3 py-1.5 rounded-xl font-semibold transition-colors shrink-0 ${
                        reviewFilter === 'VISIBLE'
                          ? 'bg-emerald-800 text-white'
                          : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                      }`}
                    >
                      Visible ({adminReviews.filter(r => r.is_approved).length})
                    </button>

                    <button
                      type="button"
                      onClick={() => setReviewFilter('HIDDEN')}
                      className={`px-3 py-1.5 rounded-xl font-semibold transition-colors shrink-0 ${
                        reviewFilter === 'HIDDEN'
                          ? 'bg-rose-800 text-white'
                          : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200'
                      }`}
                    >
                      Hidden ({adminReviews.filter(r => !r.is_approved).length})
                    </button>
                  </div>

                  {/* Search Input */}
                  <div className="relative w-full sm:w-64">
                    <input
                      type="text"
                      placeholder="Search name, phone, review..."
                      value={reviewSearch}
                      onChange={(e) => setReviewSearch(e.target.value)}
                      className="w-full rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] px-3 py-2 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                    />
                  </div>
                </div>

                {/* Reviews List */}
                <div className="space-y-3.5">
                  {adminReviews
                    .filter((r) => {
                      if (reviewFilter === 'VISIBLE') return r.is_approved;
                      if (reviewFilter === 'HIDDEN') return !r.is_approved;
                      return true;
                    })
                    .filter((r) => {
                      if (!reviewSearch.trim()) return true;
                      const q = reviewSearch.toLowerCase();
                      return (
                        (r.customer_name && r.customer_name.toLowerCase().includes(q)) ||
                        (r.mobile_number && r.mobile_number.includes(q)) ||
                        (r.review_text && r.review_text.toLowerCase().includes(q)) ||
                        (r.location_area && r.location_area.toLowerCase().includes(q))
                      );
                    })
                    .map((r) => {
                      const cleanPhone = r.mobile_number ? r.mobile_number.replace(/\D/g, '') : '';
                      const waPhone = cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone;
                      const waUrl = cleanPhone 
                        ? `https://wa.me/${waPhone}?text=${encodeURIComponent(`Hello ${r.customer_name}, thank you for your review on VASTRALOKA!`)}`
                        : null;

                      return (
                        <div
                          key={r.id}
                          className={`p-4 sm:p-5 rounded-2xl border transition-all shadow-sm ${
                            r.is_approved
                              ? 'bg-white border-[#E8E2D8]'
                              : 'bg-rose-50/40 border-rose-200/80'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[#F0EBE3]">
                            
                            {/* Reviewer Details */}
                            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                              <span className="font-bold text-sm text-[#18181B]">
                                {r.customer_name}
                              </span>

                              {r.location_area && (
                                <span className="flex items-center gap-1 text-[11px] text-[#936D33] font-medium bg-[#FAF8F5] px-2 py-0.5 rounded border border-[#E8E2D8]">
                                  <MapPin className="w-3 h-3 text-[#B89058]" />
                                  <span>{r.location_area}</span>
                                </span>
                              )}

                              {r.mobile_number && (
                                <span className="text-[11px] text-neutral-500 font-mono">
                                  +91 {r.mobile_number}
                                </span>
                              )}

                              {/* Star Rating Badge */}
                              <div className="flex items-center gap-0.5 px-2 py-0.5 rounded bg-amber-50 border border-amber-200">
                                {[1, 2, 3, 4, 5].map((s) => (
                                  <Star
                                    key={s}
                                    className={`w-3 h-3 ${
                                      s <= r.rating ? 'text-[#B89058] fill-[#B89058]' : 'text-neutral-200'
                                    }`}
                                  />
                                ))}
                                <span className="text-[10px] font-bold text-amber-900 ml-1">{r.rating}.0</span>
                              </div>
                            </div>

                            {/* Status & Date */}
                            <div className="flex items-center gap-2 self-start sm:self-auto">
                              <span className="text-[10px] text-neutral-400">
                                {formatDateTime(r.created_at)}
                              </span>

                              {r.is_approved ? (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                                  <Eye className="w-3 h-3" />
                                  <span>Visible on Storefront</span>
                                </span>
                              ) : (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200 flex items-center gap-1">
                                  <EyeOff className="w-3 h-3" />
                                  <span>Hidden (Private)</span>
                                </span>
                              )}
                            </div>

                          </div>

                          {/* Review Content & Attachment */}
                          <div className="py-3 flex flex-col md:flex-row gap-3 items-start justify-between">
                            <p className="text-xs sm:text-sm text-[#27272A] leading-relaxed italic flex-1">
                              "{r.review_text}"
                            </p>

                            {r.photo_url && (
                              <div className="shrink-0">
                                <a
                                  href={resolveImageUrl(r.photo_url)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="block group"
                                  title="Click to view full photo"
                                >
                                  <img
                                    src={resolveImageUrl(r.photo_url)}
                                    alt="Review attached photo"
                                    className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-xl border border-[#E8E2D8] group-hover:scale-105 transition-transform"
                                  />
                                  <span className="text-[9px] text-[#B89058] group-hover:underline block text-center mt-0.5 font-medium">
                                    View Photo &rarr;
                                  </span>
                                </a>
                              </div>
                            )}
                          </div>

                          {/* Action Buttons for Admin (Hide/Show & Delete) */}
                          <div className="pt-2.5 border-t border-[#F0EBE3] flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2">
                              {waUrl && (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1 rounded-lg bg-[#25D366]/10 text-[#128C7E] hover:bg-[#25D366]/20 font-medium text-[11px] flex items-center gap-1 transition-colors"
                                >
                                  <MessageSquare className="w-3 h-3" />
                                  <span>WhatsApp Customer</span>
                                </a>
                              )}
                            </div>

                            <div className="flex items-center gap-2 ml-auto">
                              {/* Hide / Unhide Toggle */}
                              <button
                                type="button"
                                onClick={() => handleToggleHideReview(r.id)}
                                className={`px-3 py-1.5 rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                                  r.is_approved
                                    ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200'
                                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
                                }`}
                                title={r.is_approved ? 'Hide from customers' : 'Make visible to customers'}
                              >
                                {r.is_approved ? (
                                  <>
                                    <EyeOff className="w-3.5 h-3.5 text-amber-700" />
                                    <span>Hide from Store</span>
                                  </>
                                ) : (
                                  <>
                                    <Eye className="w-3.5 h-3.5 text-emerald-700" />
                                    <span>Unhide (Make Public)</span>
                                  </>
                                )}
                              </button>

                              {/* Delete Button */}
                              <button
                                type="button"
                                onClick={() => handleDeleteReview(r.id)}
                                className="px-3 py-1.5 rounded-xl font-semibold text-xs bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 transition-colors flex items-center gap-1.5 cursor-pointer"
                                title="Delete this review permanently"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                                <span>Delete</span>
                              </button>
                            </div>

                          </div>

                        </div>
                      );
                    })}

                  {adminReviews.length === 0 && (
                    <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-[#E8E2D8]">
                      <Star className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
                      <p className="text-xs text-neutral-500 font-medium">No customer reviews submitted yet.</p>
                    </div>
                  )}
                </div>

              </div>
            )}

            {/* TAB 3: DELIVERY LOCATIONS */}
            {activeTab === 'route' && (
              <div className="space-y-6">
                <div className="p-5 rounded-2xl bg-[#FAF8F5] border border-[#E8E2D8]">
                  <h3 className="text-sm font-bold text-[#18181B] flex items-center gap-2 mb-2">
                    <MapPin className="w-4 h-4 text-[#B89058]" />
                    <span>Customer Delivery Locations by Neighborhood</span>
                  </h3>
                  <p className="text-xs text-[#52525B]">
                    Active pending bookings grouped by neighborhood. Plan your delivery schedule to serve clustered customer locations!
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {metrics && Object.entries(metrics.area_clusters || {}).map(([area, count]) => (
                    <div key={area} className="p-4 rounded-2xl bg-white border border-[#E8E2D8] flex items-center justify-between shadow-sm">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#FAF8F5] text-[#936D33] flex items-center justify-center font-bold border border-[#E8E2D8]">
                          <MapPin className="w-5 h-5 text-[#B89058]" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-[#18181B]">{area}</h4>
                          <span className="text-[11px] text-neutral-500">Neighborhood</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xl font-extrabold text-[#18181B]">{count}</span>
                        <span className="text-[10px] text-emerald-700 block font-semibold">Orders</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: STORE CONTACT & LOCATION SETTINGS */}
            {activeTab === 'contact' && (
              <div className="space-y-6">
                
                {/* Header Banner */}
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#18181B] to-[#27272A] text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-5 h-5 text-[#DFCAA7]" />
                      <h3 className="text-base font-bold font-cinzel">Store Contact &amp; Location Settings</h3>
                    </div>
                    <p className="text-xs text-neutral-300 max-w-xl">
                      Update your store address, phone number, working hours, and Google Maps location. Changes instantly update the <strong>Store Location &amp; Contact Section</strong> on the main page and the <strong>Footer</strong>!
                    </p>
                  </div>
                </div>

                {settingsSavedMsg && (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5 shadow-sm">
                    <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
                    <span className="font-medium">{settingsSavedMsg}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Form */}
                  <form onSubmit={handleSaveSettings} className="lg:col-span-7 p-6 rounded-2xl bg-[#FAF8F5] border border-[#E8E2D8] space-y-4 shadow-sm">
                    <h4 className="text-sm font-bold text-[#18181B] border-b border-[#E8E2D8] pb-2 flex items-center gap-2">
                      <Edit3 className="w-4 h-4 text-[#B89058]" />
                      <span>Edit Public Store Information</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                          Store / Brand Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={storeSettings.business_name}
                          onChange={(e) => setStoreSettings({ ...storeSettings, business_name: e.target.value })}
                          className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3.5 py-2 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                          placeholder="e.g. VASTRALOKA"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                          WhatsApp &amp; Contact Number *
                        </label>
                        <input
                          type="tel"
                          required
                          value={storeSettings.owner_phone}
                          onChange={(e) => {
                            setStoreSettings({ ...storeSettings, owner_phone: e.target.value });
                            setOwnerPhoneInput(e.target.value);
                          }}
                          className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3.5 py-2 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058] font-mono"
                          placeholder="e.g. 9876543210"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                          Customer Support Email
                        </label>
                        <input
                          type="email"
                          value={storeSettings.contact_email}
                          onChange={(e) => setStoreSettings({ ...storeSettings, contact_email: e.target.value })}
                          className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3.5 py-2 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                          placeholder="e.g. contact@vastraloka.in"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                          Store Timings / Opening Hours *
                        </label>
                        <input
                          type="text"
                          required
                          value={storeSettings.store_timings}
                          onChange={(e) => setStoreSettings({ ...storeSettings, store_timings: e.target.value })}
                          className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3.5 py-2 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                          placeholder="e.g. Mon - Sun: 9:00 AM - 9:30 PM"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                        Physical Store Address *
                      </label>
                      <input
                        type="text"
                        required
                        value={storeSettings.store_address}
                        onChange={(e) => setStoreSettings({ ...storeSettings, store_address: e.target.value })}
                        className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3.5 py-2 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                        placeholder="e.g. Shop No. 4, Main Bazaar Road, Near Bus Stand"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                          Landmark &amp; District / Pincode *
                        </label>
                        <input
                          type="text"
                          required
                          value={storeSettings.store_landmark}
                          onChange={(e) => setStoreSettings({ ...storeSettings, store_landmark: e.target.value })}
                          className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3.5 py-2 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                          placeholder="e.g. Koppal District, Karnataka - 583231"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                          Google Maps URL
                        </label>
                        <input
                          type="url"
                          value={storeSettings.maps_url}
                          onChange={(e) => setStoreSettings({ ...storeSettings, maps_url: e.target.value })}
                          className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3.5 py-2 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                          placeholder="https://maps.google.com/?q=..."
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                        Delivery Coverage Taluks / Regions
                      </label>
                      <input
                        type="text"
                        value={storeSettings.delivery_areas}
                        onChange={(e) => setStoreSettings({ ...storeSettings, delivery_areas: e.target.value })}
                        className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3.5 py-2 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                        placeholder="e.g. Koppal, Gangavathi, Kushtagi, Yelburga & nearby taluks"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                        Fast2SMS API Key (Optional — enables SMS OTP login)
                      </label>
                      <input
                        type="password"
                        value={storeSettings.fast2sms_api_key || ''}
                        onChange={(e) => setStoreSettings({ ...storeSettings, fast2sms_api_key: e.target.value })}
                        className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3.5 py-2 text-xs font-mono text-[#18181B] focus:outline-none focus:border-[#B89058]"
                        placeholder="Paste Fast2SMS API Key to enable SMS OTP (Password login already works free)"
                      />
                    </div>

                    <div className="pt-3 border-t border-[#E8E2D8] flex items-center justify-between">
                      <p className="text-[11px] text-neutral-500">
                        Changes immediately update customer storefront.
                      </p>
                      <button
                        type="submit"
                        disabled={settingsLoading}
                        className="px-6 py-2.5 rounded-xl font-semibold text-xs bg-[#18181B] hover:bg-[#27272A] text-white transition-colors flex items-center gap-2 shadow-sm cursor-pointer"
                      >
                        <Save className="w-4 h-4 text-[#DFCAA7]" />
                        <span>{settingsLoading ? 'Saving...' : 'Save All Details'}</span>
                      </button>
                    </div>
                  </form>

                  {/* Live Preview Column */}
                  <div className="lg:col-span-5 space-y-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-[#B89058]" />
                      <span>Live Customer Page Preview</span>
                    </h4>

                    <div className="p-5 rounded-2xl bg-[#18181B] text-white border border-[#27272A] shadow-md space-y-4">
                      <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
                        <span className="font-cinzel text-sm font-bold text-white">{storeSettings.business_name || 'VASTRALOKA'}</span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          Live Preview
                        </span>
                      </div>

                      <div className="space-y-3 text-xs">
                        <div className="flex items-start gap-2.5">
                          <MapPin className="w-4 h-4 text-[#DFCAA7] shrink-0 mt-0.5" />
                          <div>
                            <p className="font-semibold text-neutral-200">{storeSettings.store_address || 'Store Address'}</p>
                            <p className="text-neutral-400 text-[11px]">{storeSettings.store_landmark || 'Landmark, District'}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <Clock className="w-4 h-4 text-blue-400 shrink-0" />
                          <p className="text-neutral-300 text-[11px]">{storeSettings.store_timings || 'Daily Timings'}</p>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <MessageSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                          <p className="text-neutral-300 text-[11px] font-mono">+{storeSettings.owner_phone ? storeSettings.owner_phone.replace(/\D/g, '') : '919876543210'}</p>
                        </div>

                        {storeSettings.contact_email && (
                          <div className="flex items-center gap-2.5">
                            <Mail className="w-4 h-4 text-purple-400 shrink-0" />
                            <p className="text-neutral-300 text-[11px] truncate">{storeSettings.contact_email}</p>
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-neutral-800 text-[10px] text-neutral-400">
                        <span className="text-[#DFCAA7] font-semibold block mb-0.5">Delivery Coverage:</span>
                        <span>{storeSettings.delivery_areas || 'Koppal District & surrounding taluks'}</span>
                      </div>

                      {storeSettings.maps_url && (
                        <div className="pt-2">
                          <a
                            href={storeSettings.maps_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs text-[#DFCAA7] hover:underline"
                          >
                            <span>Open in Google Maps</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

              </div>
            )}

            {/* TAB: PHONEPE, SCANNER & UPI SETTINGS */}
            {activeTab === 'payment' && (
              <div className="space-y-6">
                
                {/* Free Transaction Reassurance Banner */}
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-white border border-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
                  <div className="flex items-start sm:items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5 sm:mt-0">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-emerald-950 flex flex-wrap items-center gap-2">
                        <span>Direct UPI &amp; PhonePe Payments: 100% Free • ₹0 Gateway Fees</span>
                        <span className="text-[10px] bg-emerald-200/90 text-emerald-900 font-bold px-2 py-0.5 rounded-full">
                          Zero Deductions
                        </span>
                      </h4>
                      <p className="text-xs text-emerald-800/90 mt-1 leading-relaxed">
                        Unlike commercial payment gateways (such as Razorpay or CCavenue) that charge a 2% cut + 18% GST on every sale, direct UPI / PhonePe transfers are completely free. When your customers scan your PhonePe QR code or pay to your UPI ID/number, 100% of the money is deposited directly into your bank account with ₹0 fees and zero monthly subscription costs!
                      </p>
                    </div>
                  </div>
                </div>

                {paymentSavedMsg && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                    <span>{paymentSavedMsg}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Settings Form Column */}
                  <form onSubmit={handleSavePaymentSettings} className="lg:col-span-7 p-5 rounded-2xl bg-[#FAF8F5] border border-[#E8E2D8] shadow-sm space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[#E8E2D8]">
                      <div>
                        <h4 className="text-sm font-bold text-[#18181B] flex items-center gap-2">
                          <QrCode className="w-4 h-4 text-purple-600" />
                          <span>PhonePe Scanner &amp; UPI Account Details</span>
                        </h4>
                        <p className="text-[11px] text-[#71717A]">
                          Configure the scanner QR and UPI ID that customers will see when paying for their clothing orders.
                        </p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {/* Merchant Display Name */}
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                          Account / Merchant Display Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={storeSettings.upi_name || ''}
                          onChange={(e) => setStoreSettings({ ...storeSettings, upi_name: e.target.value })}
                          className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3.5 py-2 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                          placeholder="e.g. VASTRALOKA LUXURY"
                        />
                        <span className="text-[10px] text-neutral-400 mt-0.5 block">
                          This name appears on the customer's payment screen (e.g., Pay to: VASTRALOKA)
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* PhonePe Registered Mobile Number */}
                        <div>
                          <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                            PhonePe / UPI Registered Mobile *
                          </label>
                          <input
                            type="tel"
                            required
                            value={storeSettings.upi_number || ''}
                            onChange={(e) => setStoreSettings({ ...storeSettings, upi_number: e.target.value })}
                            className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3.5 py-2 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058] font-mono"
                            placeholder="e.g. 9019673990"
                          />
                          <span className="text-[10px] text-neutral-400 mt-0.5 block">
                            Customers can send money directly to this PhonePe number.
                          </span>
                        </div>

                        {/* UPI ID / VPA */}
                        <div>
                          <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                            UPI ID / VPA (Virtual Payment Address) *
                          </label>
                          <input
                            type="text"
                            required
                            value={storeSettings.upi_id || ''}
                            onChange={(e) => setStoreSettings({ ...storeSettings, upi_id: e.target.value })}
                            className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3.5 py-2 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058] font-mono"
                            placeholder="e.g. 9019673990@ybl or vastraloka@upi"
                          />
                          <span className="text-[10px] text-neutral-400 mt-0.5 block">
                            Your PhonePe UPI ID (usually mobile@ybl or mobile@ibl)
                          </span>
                        </div>
                      </div>

                      {/* Custom PhonePe Scanner QR Image Upload */}
                      <div className="pt-2 border-t border-[#E8E2D8]">
                        <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                          Store PhonePe / GPay QR Scanner Photo (Optional)
                        </label>
                        <p className="text-[11px] text-[#71717A] mb-3">
                          Upload a photo of your shop's physical PhonePe QR standee or scanner card. Customers will see your actual shop scanner on their checkout screen! If you haven't uploaded one, the system automatically creates a live dynamic QR code with your UPI ID.
                        </p>

                        {storeSettings.qr_image_url ? (
                          <div className="flex items-center gap-4 p-3 rounded-xl bg-white border border-[#E8E2D8]">
                            <div className="w-24 h-24 rounded-lg border border-[#E8E2D8] overflow-hidden bg-white p-1 shrink-0">
                              <img
                                src={resolveImageUrl(storeSettings.qr_image_url)}
                                alt="Store PhonePe Scanner"
                                className="w-full h-full object-contain"
                              />
                            </div>
                            <div className="space-y-1.5 flex-1">
                              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                <span>PhonePe Scanner Active</span>
                              </div>
                              <p className="text-[11px] text-neutral-500">
                                This QR code will be displayed directly to customers during online payment.
                              </p>
                              <div className="flex items-center gap-2 pt-1">
                                <label className="cursor-pointer px-3 py-1.5 rounded-lg border border-[#E8E2D8] text-xs font-semibold text-[#18181B] hover:bg-neutral-50 flex items-center gap-1">
                                  <Upload className="w-3.5 h-3.5 text-[#B89058]" />
                                  <span>{uploadingQr ? 'Uploading...' : 'Replace Photo'}</span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleQrFileUpload}
                                    className="hidden"
                                    disabled={uploadingQr}
                                  />
                                </label>
                                <button
                                  type="button"
                                  onClick={() => setStoreSettings({ ...storeSettings, qr_image_url: '' })}
                                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Remove (Use Dynamic QR)</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <label className="cursor-pointer block border-2 border-dashed border-[#E8E2D8] hover:border-purple-600 rounded-2xl p-6 bg-white hover:bg-purple-50/20 text-center transition-all group">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleQrFileUpload}
                              className="hidden"
                              disabled={uploadingQr}
                            />
                            <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-200 flex items-center justify-center mx-auto mb-2 text-purple-700 group-hover:scale-110 transition-transform shadow-xs">
                              <QrCode className="w-6 h-6" />
                            </div>
                            <p className="text-xs font-bold text-[#18181B]">
                              {uploadingQr ? 'Uploading Scanner Image...' : 'Click to Upload Store PhonePe / GPay Scanner Photo'}
                            </p>
                            <p className="text-[11px] text-[#71717A] mt-0.5">
                              Take a photo of your shop's QR code standee or select image from gallery. (PNG, JPG)
                            </p>
                          </label>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#E8E2D8] flex items-center justify-between">
                      <p className="text-[11px] text-neutral-500">
                        Changes immediately update customer online payment screen.
                      </p>
                      <button
                        type="submit"
                        disabled={paymentLoading}
                        className="px-6 py-2.5 rounded-xl font-semibold text-xs bg-[#18181B] hover:bg-[#27272A] text-white transition-colors flex items-center gap-2 shadow-sm cursor-pointer"
                      >
                        <Save className="w-4 h-4 text-[#DFCAA7]" />
                        <span>{paymentLoading ? 'Saving...' : 'Save Payment & Scanner Settings'}</span>
                      </button>
                    </div>
                  </form>

                  {/* Customer Checkout Preview Column */}
                  <div className="lg:col-span-5 space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-[#B89058]" />
                      <span>Live Customer Checkout Preview</span>
                    </h4>

                    <div className="p-4 rounded-2xl bg-[#18181B] text-white border border-[#27272A] shadow-md space-y-4">
                      <div className="flex items-center justify-between pb-2.5 border-b border-neutral-800">
                        <span className="font-cinzel text-xs font-bold text-[#DFCAA7]">Payment Gateway Preview</span>
                        <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          Active Mode
                        </span>
                      </div>

                      <div className="flex items-center gap-3 p-3 rounded-xl bg-neutral-900 border border-neutral-800">
                        <div className="w-20 h-20 rounded-lg bg-white p-1 shrink-0 flex items-center justify-center">
                          {storeSettings.qr_image_url ? (
                            <img src={resolveImageUrl(storeSettings.qr_image_url)} alt="QR Preview" className="w-full h-full object-contain" />
                          ) : (
                            <QrCode className="w-12 h-12 text-[#18181B]" />
                          )}
                        </div>
                        <div className="space-y-1 text-xs">
                          <span className="text-[10px] text-neutral-400 uppercase tracking-wider block">Payable To</span>
                          <p className="font-bold text-white text-xs">{storeSettings.upi_name || 'VASTRALOKA LUXURY'}</p>
                          <p className="text-[11px] text-[#DFCAA7] font-mono">{storeSettings.upi_id || '9019673990@ybl'}</p>
                          <p className="text-[10px] text-neutral-400 font-mono">PhonePe: +91 {storeSettings.upi_number || '9019673990'}</p>
                        </div>
                      </div>

                      <div className="text-[11px] text-neutral-400 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>1-Click Launchers: GPay, PhonePe, Paytm, BHIM</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-neutral-300">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                          <span>Direct UPI transfers with ₹0 gateway deduction</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            )}

          </div>

      </div>
    </div>
  );
}
