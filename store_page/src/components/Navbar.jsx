import React from 'react';
import { ShoppingBag, PhoneCall, User, ShieldCheck, MapPin, LogOut, Sparkles, RotateCcw } from 'lucide-react';

export default function Navbar({
  cartCount,
  onOpenCart,
  currentUser,
  onOpenAuth,
  onLogout,
  onOpenMyBookings,
  ownerPhone = "919876543210",
  onOpenHowItWorks,
  onOpenPolicies
}) {
  const cleanPhone = ownerPhone.replace(/\D/g, '');
  const targetPhone = cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone;
  const OWNER_WHATSAPP = `https://wa.me/${targetPhone}?text=Hello%20VASTRALOKA!%20I%20have%20an%20inquiry%20about%20your%20men's%20clothing%20collection.`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E8E2D8] text-[#18181B] shadow-sm">
      {/* Top Luxury Announcement Ribbon - Lighter Clean Aesthetic */}
      <div className="bg-[#FAF8F5] text-[11px] sm:text-xs py-1.5 sm:py-2 px-3 sm:px-4 text-[#52525B] flex items-center justify-between sm:justify-center gap-2 border-b border-[#E8E2D8]">
        <div className="flex items-center gap-1.5 truncate">
          <MapPin className="w-3.5 h-3.5 text-[#B89058] shrink-0" />
          <span className="font-medium tracking-wide truncate">
            <strong className="text-[#18181B] font-semibold">📍 Koppal District:</strong> 100% UPI &bull; 3-Day Return
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenHowItWorks}
            className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 rounded-full bg-white hover:bg-[#F4EFEA] text-[#18181B] border border-[#E8E2D8] text-[10px] sm:text-[11px] font-semibold transition-all shadow-2xs cursor-pointer"
            title="See How Booking on VASTRALOKA Works"
          >
            <Sparkles className="w-3 h-3 text-[#B89058]" />
            <span className="hidden xs:inline">How It Works</span>
            <span className="xs:hidden">Guide</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenPolicies && onOpenPolicies('return')}
            className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 rounded-full bg-white hover:bg-[#F4EFEA] text-[#18181B] border border-[#E8E2D8] text-[10px] sm:text-[11px] font-semibold transition-all shadow-2xs cursor-pointer"
            title="View 3-Day Return & Refund Policy"
          >
            <RotateCcw className="w-3 h-3 text-[#B89058]" />
            <span>Returns</span>
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-2 sm:gap-4">
          
          {/* Logo & Brand Identity (Top of page) */}
          <div className="flex items-center shrink-0 mr-1 sm:mr-6">
            <a href="#" className="flex items-center gap-2 sm:gap-3 group">
              <img
                src="/logo.png"
                alt="VASTRALOKA"
                className="h-8 sm:h-11 w-auto object-contain rounded shrink-0 transition-transform group-hover:scale-105"
              />
              <div className="flex flex-col shrink-0">
                <span className="font-serif text-lg sm:text-2xl font-bold tracking-wider sm:tracking-widest text-[#18181B] group-hover:text-[#B89058] transition-colors whitespace-nowrap">
                  VASTRALOKA
                </span>
                <span className="text-[8px] sm:text-[9px] font-semibold tracking-[0.25em] text-[#936D33] uppercase whitespace-nowrap">
                  Koppal &bull; Menswear
                </span>
              </div>
            </a>
          </div>

          {/* Center Navigation Links (Clean Ivory Aesthetic) */}
          <nav className="hidden lg:flex items-center justify-center gap-6 xl:gap-8 text-xs uppercase tracking-[0.16em] font-semibold text-[#27272A] shrink-0">
            <a href="#" className="text-[#18181B] border-b-2 border-[#B89058] pb-1 transition-colors whitespace-nowrap">Home</a>
            <a href="#collection" className="hover:text-[#B89058] transition-colors whitespace-nowrap">Shop</a>
            <button
              type="button"
              onClick={onOpenHowItWorks}
              className="hover:text-[#B89058] transition-colors whitespace-nowrap uppercase cursor-pointer"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => onOpenPolicies && onOpenPolicies('return')}
              className="hover:text-[#B89058] transition-colors whitespace-nowrap uppercase cursor-pointer"
            >
              Return &amp; Replacement Policy
            </button>
            <a href="#reviews" className="hover:text-[#B89058] transition-colors whitespace-nowrap">Reviews</a>
          </nav>

          {/* Right Action Icons */}
          <div className="flex items-center shrink-0 space-x-2 sm:space-x-3 ml-auto">
            
            {/* WhatsApp Direct Chat */}
            <a
              href={OWNER_WHATSAPP}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-semibold bg-[#25D366]/10 text-[#128C7E] hover:bg-[#25D366]/20 border border-[#25D366]/30 transition-all shadow-sm shrink-0"
              title="Chat with owner on WhatsApp"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span className="hidden md:inline">WhatsApp</span>
            </a>

            {/* My Bookings Button */}
            <button
              onClick={onOpenMyBookings}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium bg-[#FAF8F5] text-[#27272A] hover:bg-[#F4EFEA] border border-[#E8E2D8] transition-colors shadow-sm shrink-0 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-[#B89058]" />
              <span className="hidden sm:inline">Orders</span>
            </button>

            {/* User Auth or Profile */}
            {currentUser ? (
              <div className="flex items-center gap-2 bg-[#FAF8F5] border border-[#E8E2D8] rounded-full px-2.5 py-1 shrink-0">
                <div className="w-6 h-6 rounded-full bg-[#B89058] flex items-center justify-center text-xs font-bold text-white">
                  {currentUser.name ? currentUser.name[0].toUpperCase() : 'U'}
                </div>
                <span className="text-xs text-[#27272A] max-w-[80px] truncate hidden md:inline font-medium">
                  {currentUser.name || currentUser.mobile_number}
                </span>
                <button
                  onClick={onLogout}
                  title="Log out"
                  className="text-neutral-400 hover:text-red-500 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#FAF8F5] hover:bg-[#F4EFEA] text-[#18181B] border border-[#E8E2D8] transition-all shadow-sm shrink-0 cursor-pointer"
              >
                <User className="w-3.5 h-3.5 text-[#B89058]" />
                <span className="hidden xs:inline">Sign In</span>
              </button>
            )}

            {/* Shopping Cart Bag */}
            <button
              onClick={onOpenCart}
              className="relative p-2 sm:p-2.5 rounded-full bg-[#18181B] text-white hover:bg-[#27272A] transition-all shadow-md active:scale-95 shrink-0 cursor-pointer"
              title="View your booking cart"
            >
              <ShoppingBag className="w-4 h-4 text-white" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#B89058] text-white text-[11px] font-bold flex items-center justify-center border-2 border-white shadow-sm animate-pulse">
                  {cartCount}
                </span>
              )}
            </button>

          </div>

        </div>
      </div>
    </header>
  );
}
