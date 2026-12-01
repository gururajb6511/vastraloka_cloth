import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, Search, Filter, PhoneCall, Sparkles, 
  CheckCircle, ArrowRight, MessageSquare, Truck 
} from 'lucide-react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import HowItWorksModal from './components/HowItWorksModal';
import ProductCard from './components/ProductCard';
import ProductModal from './components/ProductModal';
import KoppalReviews from './components/KoppalReviews';
import AuthModal from './components/AuthModal';
import BookingModal from './components/BookingModal';
import MyBookingsModal from './components/MyBookingsModal';
import AdminDashboard from './components/AdminDashboard';
import StorePoliciesModal from './components/StorePoliciesModal';
import Footer from './components/Footer';
import { fetchProducts, fetchPublicStoreInfo } from './api';

export default function App() {
  // Global User State
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('vasthralok_user');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  // Store WhatsApp & Public Location Details (Configurable by Owner)
  const [ownerPhone, setOwnerPhone] = useState('919876543210');
  const [storeInfo, setStoreInfo] = useState({
    business_name: 'VASTRALOKA',
    owner_phone: '919876543210',
    contact_email: 'contact@vastraloka.in',
    store_address: 'Main Bazaar Road, Near City Bus Stand',
    store_landmark: 'Koppal District, Karnataka 583231',
    store_timings: 'Mon - Sun: 9:00 AM - 9:30 PM',
    maps_url: 'https://maps.google.com/?q=Koppal+Karnataka',
    delivery_areas: 'Koppal, Gangavathi, Kushtagi, Yelburga & surrounding taluks'
  });

  useEffect(() => {
    async function loadStoreSettings() {
      try {
        const info = await fetchPublicStoreInfo();
        if (info) {
          setStoreInfo(info);
          if (info.owner_phone) {
            setOwnerPhone(info.owner_phone);
          }
        }
      } catch (e) {
        console.error('Settings load error:', e);
      }
    }
    loadStoreSettings();
  }, []);

  const handleSettingsUpdated = (updated) => {
    if (typeof updated === 'object' && updated !== null) {
      setStoreInfo(updated);
      if (updated.owner_phone) setOwnerPhone(updated.owner_phone);
    } else if (typeof updated === 'string') {
      setOwnerPhone(updated);
      setStoreInfo(prev => ({ ...prev, owner_phone: updated }));
    }
  };

  // Isolated Admin Page Route Detection (e.g. /#admin, /admin, /admin.html, /owner-portal)
  // Ensures customers on public storefront never see admin icons or access points
  const [isAdminRoute, setIsAdminRoute] = useState(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname.toLowerCase();
      const h = window.location.hash.toLowerCase();
      return p.includes('admin') || p.includes('owner-portal') || h.includes('admin') || h.includes('owner-portal');
    }
    return false;
  });

  useEffect(() => {
    const handleUrlChange = () => {
      const p = window.location.pathname.toLowerCase();
      const h = window.location.hash.toLowerCase();
      setIsAdminRoute(p.includes('admin') || p.includes('owner-portal') || h.includes('admin') || h.includes('owner-portal'));
    };
    window.addEventListener('popstate', handleUrlChange);
    window.addEventListener('hashchange', handleUrlChange);
    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      window.removeEventListener('hashchange', handleUrlChange);
    };
  }, []);

  // Booking Cart State
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('vasthralok_cart');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('vasthralok_cart', JSON.stringify(cart));
  }, [cart]);

  // Product Catalogue State
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  // Modals
  const [activeProductModal, setActiveProductModal] = useState(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [isMyBookingsOpen, setIsMyBookingsOpen] = useState(false);
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(false);
  const [isPoliciesOpen, setIsPoliciesOpen] = useState(false);

  const handleOpenPolicies = () => {
    setIsPoliciesOpen(true);
  };

  // Load Products
  const loadProducts = async () => {
    setLoadingProducts(true);
    try {
      const data = await fetchProducts({
        category: selectedCategory,
        q: searchQuery,
        sort_by: sortBy
      });
      setProducts(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingProducts(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, [selectedCategory, sortBy]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadProducts();
  };

  // Cart Notification Toast
  const [cartToast, setCartToast] = useState(null);

  // Cart operations
  const handleAddToCart = (item, openCheckout = false) => {
    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (p) => p.product.id === item.product.id && p.size === item.size
      );
      const sizeObj = item.product.sizes?.find((s) => s.size === item.size);
      const maxStock = sizeObj ? sizeObj.stock_quantity : 99;
      if (existingIdx > -1) {
        const updated = [...prev];
        const nextQty = Math.min(maxStock, updated[existingIdx].quantity + item.quantity);
        updated[existingIdx] = { ...updated[existingIdx], quantity: nextQty };
        return updated;
      }
      return [...prev, { ...item, quantity: Math.min(maxStock, item.quantity) }];
    });
    if (openCheckout) {
      setIsBookingOpen(true);
    } else {
      setCartToast(`${item.product.name} (${item.size}) added to cart`);
      setTimeout(() => {
        setCartToast((curr) => (curr && curr.startsWith(item.product.name) ? null : curr));
      }, 3500);
    }
  };

  const handleUpdateCartQuantity = (index, newQty) => {
    setCart((prev) => {
      const item = prev[index];
      if (!item) return prev;
      if (newQty <= 0) {
        return prev.filter((_, idx) => idx !== index);
      }
      const sizeObj = item.product.sizes?.find((s) => s.size === item.size);
      const maxStock = sizeObj ? sizeObj.stock_quantity : 99;
      const clampedQty = Math.min(maxStock, newQty);
      return prev.map((it, idx) => (idx === index ? { ...it, quantity: clampedQty } : it));
    });
  };

  const handleRemoveFromCart = (index) => {
    setCart((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const totalCartCount = cart.reduce((acc, it) => acc + it.quantity, 0);
  const totalCartValue = cart.reduce((acc, it) => acc + it.product.price * it.quantity, 0);

  const categories = ['All', 'T-shirts', 'Shirts', 'Jeans', 'Cargo & Trousers'];

  const cleanPhone = ownerPhone.replace(/\D/g, '');
  const targetPhone = cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone;
  const floatingWhatsAppUrl = `https://wa.me/${targetPhone}?text=Hello%20VASTRALOKA!%20I%20want%20to%20know%20more%20about%20your%20available%20men's%20clothing%20collection.`;

  // IF ADMIN ROUTE ACCESSED VIA SEPARATE LINK (e.g. /#admin or /admin)
  // Renders the dedicated full-page Owner Admin Portal completely isolated from customer view
  if (isAdminRoute) {
    return (
      <AdminDashboard
        isOpen={true}
        isStandalone={true}
        onClose={() => {
          if (window.location.hash) {
            window.location.hash = '';
          }
          if (window.location.pathname !== '/') {
            window.history.pushState(null, '', '/');
          }
          setIsAdminRoute(false);
        }}
        onSettingsUpdated={handleSettingsUpdated}
      />
    );
  }

  // PUBLIC CUSTOMER STOREFRONT (Zero admin icons or traces visible to customers)
  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#18181B] flex flex-col selection:bg-[#B89058] selection:text-white">
      
      {/* Customer Navbar (Strictly No Admin Icons) */}
      <Navbar
        cartCount={totalCartCount}
        onOpenCart={() => setIsBookingOpen(true)}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={() => {
          localStorage.removeItem('vasthralok_user');
          setCurrentUser(null);
        }}
        onOpenMyBookings={() => setIsMyBookingsOpen(true)}
        ownerPhone={ownerPhone}
        onOpenHowItWorks={() => setIsHowItWorksOpen(true)}
        onOpenPolicies={handleOpenPolicies}
      />

      {/* Hero Section */}
      <Hero
        onExploreClick={() => {
          const el = document.getElementById('collection');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }}
        onOpenHowItWorks={() => setIsHowItWorksOpen(true)}
      />

      {/* Collection & Catalogue Section */}
      <section id="collection" className="py-6 sm:py-10 max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 w-full flex-1">
        
        {/* Filter Tabs, Search Bar & Sort Dropdown */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 mb-6 sm:mb-8">
          
          {/* Category Tabs */}
          <div className="flex items-center overflow-x-auto w-full sm:w-auto pb-1.5 sm:pb-0 gap-1.5 sm:gap-2 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all shadow-sm cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#18181B] text-[#DFCAA7]'
                    : 'bg-white text-[#27272A] hover:bg-neutral-50 border border-[#E8E2D8]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search Box & Sort Controls */}
          <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
            {/* Search Box */}
            <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:w-64">
              <input
                type="text"
                placeholder="Search fabric, style, color..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-[#E8E2D8] bg-white pl-9 pr-4 py-2 sm:py-2.5 text-xs text-[#18181B] placeholder-neutral-400 focus:outline-none focus:border-[#B89058] shadow-sm"
              />
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
            </form>

            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-white border border-[#E8E2D8] text-[#18181B] text-xs rounded-xl px-2.5 sm:px-3 py-2 sm:py-2.5 focus:outline-none focus:border-[#B89058] shadow-sm font-medium shrink-0 cursor-pointer"
            >
              <option value="newest">Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>

        </div>

        {/* Product Grid - 2 Columns on Mobile */}
        {loadingProducts ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 animate-pulse">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div key={n} className="h-64 sm:h-80 rounded-2xl bg-white border border-[#E8E2D8]"></div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-12 sm:py-16 bg-white rounded-2xl border border-dashed border-[#E8E2D8] p-6 sm:p-8 shadow-sm">
            <ShoppingBag className="w-10 h-10 sm:w-12 sm:h-12 text-neutral-300 mx-auto mb-3" />
            <h3 className="text-sm sm:text-base font-bold text-[#18181B]">No clothes found</h3>
            <p className="text-xs text-[#71717A] mt-1 max-w-sm mx-auto">
              Try switching categories or clearing your search keywords.
            </p>
            <button
              onClick={() => { setSelectedCategory('All'); setSearchQuery(''); }}
              className="mt-3 px-4 py-2 rounded-xl bg-[#18181B] text-xs font-semibold text-white hover:bg-[#27272A] shadow-sm"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {products.map((prod) => (
              <ProductCard
                key={prod.id}
                product={prod}
                onSelectProduct={(p) => setActiveProductModal(p)}
                onQuickBook={(p) => setActiveProductModal(p)}
              />
            ))}
          </div>
        )}

      </section>

      {/* Koppal District Customer Reviews & Trust Showcase */}
      <KoppalReviews currentUser={currentUser} onOpenAuth={() => setIsAuthOpen(true)} />

      {/* Floating Cart Bar when items are in Cart */}
      {totalCartCount > 0 && !isBookingOpen && (
        <button
          type="button"
          onClick={() => setIsBookingOpen(true)}
          className="fixed bottom-6 left-4 sm:left-6 z-40 bg-[#18181B] hover:bg-[#27272A] text-white px-4 py-3 rounded-full shadow-xl border border-[#B89058]/50 flex items-center gap-2.5 text-xs font-bold transition-all hover:scale-105 active:scale-95 cursor-pointer"
          title="Open Cart & Checkout"
        >
          <ShoppingBag className="w-4 h-4 text-[#DFCAA7]" />
          <span>Cart ({totalCartCount}) &bull; ₹{totalCartValue.toFixed(0)}</span>
          <span className="px-2 py-0.5 rounded-full bg-[#B89058] text-white text-[10px]">Checkout &rarr;</span>
        </button>
      )}

      {/* Cart Added Toast */}
      {cartToast && !isBookingOpen && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-[#18181B] text-white px-4 py-2.5 rounded-full shadow-xl border border-[#B89058]/40 flex items-center gap-3 text-xs font-medium animate-in fade-in duration-200">
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="truncate max-w-[220px] sm:max-w-xs">{cartToast}</span>
          <button
            type="button"
            onClick={() => { setCartToast(null); setIsBookingOpen(true); }}
            className="text-[#DFCAA7] font-bold hover:underline shrink-0 cursor-pointer"
          >
            View Cart
          </button>
        </div>
      )}

      {/* Floating WhatsApp Quick Action Button */}
      <a
        href={floatingWhatsAppUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-40 bg-[#25D366] hover:bg-[#20ba5a] text-white p-3.5 sm:px-4 sm:py-3.5 rounded-full shadow-xl flex items-center gap-2 font-bold text-xs transition-all hover:scale-105 active:scale-95"
        title="Chat with owner on WhatsApp"
      >
        <MessageSquare className="w-5 h-5" />
        <span className="hidden sm:inline">WhatsApp Us</span>
      </a>

      {/* Modals */}
      <ProductModal
        product={activeProductModal}
        onClose={() => setActiveProductModal(null)}
        onAddToBooking={handleAddToCart}
        cartCount={totalCartCount}
        onOpenCart={() => {
          setActiveProductModal(null);
          setIsBookingOpen(true);
        }}
        ownerPhone={ownerPhone}
        onOpenPolicies={handleOpenPolicies}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
        }}
      />

      <BookingModal
        isOpen={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
        cartItems={cart}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveFromCart}
        onClearCart={handleClearCart}
        currentUser={currentUser}
        onRequireLogin={() => setIsAuthOpen(true)}
        onOpenMyBookings={() => setIsMyBookingsOpen(true)}
        ownerPhone={ownerPhone}
        storeInfo={storeInfo}
        onOpenPolicies={handleOpenPolicies}
      />

      <MyBookingsModal
        isOpen={isMyBookingsOpen}
        onClose={() => setIsMyBookingsOpen(false)}
        currentUser={currentUser}
        onRequireLogin={() => setIsAuthOpen(true)}
      />

      <HowItWorksModal
        isOpen={isHowItWorksOpen}
        onClose={() => setIsHowItWorksOpen(false)}
        ownerPhone={ownerPhone}
        onOpenPolicies={handleOpenPolicies}
      />

      <StorePoliciesModal
        isOpen={isPoliciesOpen}
        onClose={() => setIsPoliciesOpen(false)}
        ownerPhone={ownerPhone}
      />

      {/* Customer Footer (Strictly No Admin Link) */}
      <Footer 
        ownerPhone={ownerPhone}
        storeInfo={storeInfo}
        onOpenHowItWorks={() => setIsHowItWorksOpen(true)}
        onOpenPolicies={handleOpenPolicies}
      />

    </div>
  );
}
