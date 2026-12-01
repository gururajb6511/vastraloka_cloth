import React, { useState, useEffect } from 'react';
import { 
  X, Check, ShoppingBag, PhoneCall, Sparkles, AlertCircle, 
  ChevronLeft, ChevronRight, RotateCcw, CreditCard, Truck, ShieldCheck 
} from 'lucide-react';
import { resolveImageUrl } from '../api';

export default function ProductModal({ product, onClose, onAddToBooking, cartCount = 0, onOpenCart, ownerPhone = "919876543210", onOpenPolicies }) {
  if (!product) return null;

  // Extract all images (primary image + additional images)
  const allImages = React.useMemo(() => {
    const list = [];
    if (product.image_url) list.push(product.image_url);
    if (product.additional_images) {
      try {
        const extra = typeof product.additional_images === 'string'
          ? JSON.parse(product.additional_images)
          : product.additional_images;
        if (Array.isArray(extra)) {
          extra.forEach((url) => {
            if (url && !list.includes(url)) list.push(url);
          });
        }
      } catch (e) {
        // Ignore parse error
      }
    }
    return list.length > 0 ? list : ['https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800'];
  }, [product]);

  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Available sizes
  const sizesList = product.sizes || [];
  const firstInStockSize = sizesList.find(s => s.stock_quantity > 0)?.size || (sizesList[0]?.size || 'M');
  const [selectedSize, setSelectedSize] = useState(firstInStockSize);
  const [quantity, setQuantity] = useState(1);
  const [addedToCart, setAddedToCart] = useState(false);

  const selectedSizeObj = sizesList.find(s => s.size === selectedSize);
  const availableStock = selectedSizeObj ? selectedSizeObj.stock_quantity : 0;
  const isSelectedSizeOutOfStock = availableStock <= 0;

  // Reset size/quantity when product changes
  useEffect(() => {
    setSelectedSize(firstInStockSize);
    setQuantity(1);
    setAddedToCart(false);
    setActiveImageIndex(0);
  }, [product?.id]);

  // Reset quantity when size changes
  useEffect(() => {
    if (availableStock > 0 && quantity > availableStock) {
      setQuantity(availableStock);
    } else if (availableStock > 0 && quantity === 0) {
      setQuantity(1);
    }
  }, [selectedSize, availableStock]);

  const handleAddToCartOnly = () => {
    if (isSelectedSizeOutOfStock || availableStock <= 0) return;
    onAddToBooking(
      {
        product,
        size: selectedSize,
        quantity: Math.min(quantity, availableStock)
      },
      false
    );
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2500);
  };

  const handleBookNow = () => {
    if (isSelectedSizeOutOfStock || availableStock <= 0) return;
    onAddToBooking(
      {
        product,
        size: selectedSize,
        quantity: Math.min(quantity, availableStock)
      },
      true
    );
    onClose();
  };

  const cleanPhone = ownerPhone.replace(/\D/g, '');
  const targetPhone = cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone;
  const whatsappInquiryUrl = `https://wa.me/${targetPhone}?text=${encodeURIComponent(
    `Hello VASTRALOKA! I am interested in booking *${product.name}* (Size: ${selectedSize}, Price: ₹${product.price}). Do you have this available in stock?`
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div 
        className="relative w-full max-w-4xl bg-white border border-[#E8E2D8] rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[94vh] flex flex-col md:block overflow-y-auto animate-in fade-in duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20 p-1.5 sm:p-2 rounded-full bg-white/90 text-[#18181B] hover:bg-neutral-100 border border-[#E8E2D8] shadow-sm transition-colors"
          aria-label="Close"
        >
          <X className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          
          {/* Product Image & Thumbnail Gallery */}
          <div className="flex flex-col bg-[#FAF8F5] border-r border-[#E8E2D8] p-3 sm:p-6 justify-between">
            {/* Main Featured Photo */}
            <div className="relative h-56 sm:h-96 w-full rounded-2xl overflow-hidden bg-white shadow-sm border border-[#E8E2D8]">
              <img
                src={resolveImageUrl(allImages[activeImageIndex])}
                alt={product.name}
                className="w-full h-full object-cover object-top"
              />

              {allImages.length > 1 && (
                <>
                  <button
                    onClick={() => setActiveImageIndex((prev) => (prev > 0 ? prev - 1 : allImages.length - 1))}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 text-[#18181B] hover:bg-white shadow-md border border-[#E8E2D8]"
                    aria-label="Previous photo"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setActiveImageIndex((prev) => (prev < allImages.length - 1 ? prev + 1 : 0))}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 text-[#18181B] hover:bg-white shadow-md border border-[#E8E2D8]"
                    aria-label="Next photo"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}

              <div className="absolute top-3 left-3">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/95 text-[#18181B] backdrop-blur-sm border border-[#E8E2D8] shadow-sm">
                  {product.category}
                </span>
              </div>
            </div>

            {/* Thumbnail Row if Multiple Photos */}
            {allImages.length > 1 && (
              <div className="mt-3 sm:mt-4 flex items-center gap-2 sm:gap-2.5 overflow-x-auto pb-1 scrollbar-none">
                {allImages.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative w-12 h-14 sm:w-14 sm:h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                      activeImageIndex === idx
                        ? 'border-[#B89058] shadow-sm scale-105'
                        : 'border-[#E8E2D8] hover:border-neutral-400 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={resolveImageUrl(img)} alt={`Angle ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details Column */}
          <div className="p-4 sm:p-8 flex flex-col justify-between space-y-4 sm:space-y-6">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs text-[#936D33] font-semibold mb-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#B89058]" />
                <span className="font-cinzel tracking-wider">VASTRALOKA PREMIER</span>
              </div>
              <h2 className="text-lg sm:text-2xl font-cinzel font-bold text-[#18181B] leading-snug">
                {product.name}
              </h2>

              {/* Price Row */}
              <div className="mt-2.5 sm:mt-3 flex items-baseline gap-2.5 sm:gap-3">
                <span className="text-xl sm:text-2xl font-extrabold text-[#18181B]">
                  ₹{product.price.toFixed(0)}
                </span>
                {product.original_price && (
                  <span className="text-xs sm:text-sm text-neutral-400 line-through">
                    ₹{product.original_price.toFixed(0)}
                  </span>
                )}
                <span className="text-[11px] sm:text-xs px-2 py-0.5 rounded bg-purple-50 text-purple-800 font-semibold border border-purple-200">
                  100% UPI Only
                </span>
              </div>

              {/* Description */}
              {product.description && (
                <p className="mt-3 sm:mt-4 text-xs sm:text-sm text-[#52525B] leading-relaxed">
                  {product.description}
                </p>
              )}

              {/* Fabric & Fit Specs */}
              <div className="mt-3.5 sm:mt-4 grid grid-cols-2 gap-2 text-xs">
                <div className="p-2 sm:p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8]">
                  <span className="text-[#71717A] block text-[10px]">Fabric Quality</span>
                  <span className="text-[#18181B] font-semibold">{product.fabric || 'Premium Cotton'}</span>
                </div>
                <div className="p-2 sm:p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8]">
                  <span className="text-[#71717A] block text-[10px]">Fit Style</span>
                  <span className="text-[#18181B] font-semibold">{product.fit || 'Regular Fit'}</span>
                </div>
              </div>

              {/* Size Selection & Available Stock */}
              <div className="mt-4 sm:mt-6">
                <div className="flex justify-between items-center mb-2">
                  <label className="text-xs font-semibold text-[#18181B] uppercase tracking-wider">
                    Select Size: <span className="text-[#B89058]">{selectedSize}</span>
                  </label>
                  
                  {/* Stock Availability Indicator */}
                  {isSelectedSizeOutOfStock ? (
                    <span className="text-xs font-bold text-rose-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> Out of Stock
                    </span>
                  ) : availableStock <= 3 ? (
                    <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      Only {availableStock} left in stock!
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-emerald-700">
                      {availableStock} available in stock
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  {sizesList.map((s, idx) => {
                    const isAvailable = s.stock_quantity > 0;
                    const isSelected = selectedSize === s.size;
                    return (
                      <button
                        key={idx}
                        onClick={() => setSelectedSize(s.size)}
                        className={`px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs font-bold border transition-all flex flex-col items-center min-w-[48px] sm:min-w-[54px] ${
                          isSelected
                            ? 'bg-[#18181B] text-[#DFCAA7] border-[#18181B] shadow-sm'
                            : isAvailable
                            ? 'bg-[#FAF8F5] text-[#27272A] border-[#E8E2D8] hover:border-[#B89058]'
                            : 'bg-neutral-100 text-neutral-400 border-neutral-200 line-through'
                        }`}
                      >
                        <span>{s.size}</span>
                        <span className="text-[9px] font-normal opacity-80">
                          {isAvailable ? `${s.stock_quantity} left` : 'Out'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity Selector with Strict Max Stock Cap */}
              <div className="mt-4 sm:mt-5 flex items-center justify-between p-2.5 sm:p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8]">
                <div>
                  <span className="text-xs font-semibold text-[#27272A] block">Quantity:</span>
                  <span className="text-[10px] text-neutral-500">
                    Max: {availableStock} items allowed
                  </span>
                </div>

                <div className="inline-flex items-center rounded-xl border border-[#E8E2D8] bg-white">
                  <button
                    disabled={quantity <= 1 || isSelectedSizeOutOfStock}
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="px-3 sm:px-3.5 py-1 sm:py-1.5 text-sm text-[#27272A] hover:text-black font-semibold disabled:text-neutral-300 disabled:cursor-not-allowed"
                  >
                    -
                  </button>
                  <span className="px-3 sm:px-4 py-1 sm:py-1.5 text-xs font-bold text-[#18181B] min-w-[28px] text-center">
                    {isSelectedSizeOutOfStock ? 0 : quantity}
                  </span>
                  <button
                    disabled={quantity >= availableStock || isSelectedSizeOutOfStock}
                    onClick={() => setQuantity(Math.min(availableStock, quantity + 1))}
                    className="px-3 sm:px-3.5 py-1 sm:py-1.5 text-sm text-[#27272A] hover:text-black font-semibold disabled:text-neutral-300 disabled:cursor-not-allowed"
                    title={quantity >= availableStock ? `Cannot exceed ${availableStock} in stock` : ''}
                  >
                    +
                  </button>
                </div>
              </div>
              {/* Store Policy Quick Notice */}
              <div className="mt-3.5 sm:mt-4 p-2.5 sm:p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8] space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#18181B] flex items-center gap-1.5">
                    <RotateCcw className="w-3.5 h-3.5 text-[#B89058]" />
                    <span>3-Day Return &amp; Replacement Policy</span>
                  </span>
                  {onOpenPolicies && (
                    <button
                      type="button"
                      onClick={() => onOpenPolicies('return')}
                      className="text-[#936D33] hover:underline font-semibold text-[10px]"
                    >
                      Read Terms &rarr;
                    </button>
                  )}
                </div>
                <p className="text-[#52525B] leading-relaxed">
                  Applicable if you receive a damaged, defective, or wrong product. Must notify on delivery day with original tags &amp; packing cover.
                </p>
                <div className="pt-1 border-t border-[#E8E2D8]/80 flex flex-wrap items-center gap-2 sm:gap-3 text-[10px] text-[#71717A]">
                  <span className="font-semibold text-purple-800 flex items-center gap-1">
                    <CreditCard className="w-3 h-3 text-purple-600" /> 100% UPI Only (No COD)
                  </span>
                  <span className="text-[#B89058]">&bull;</span>
                  <span className="font-semibold text-neutral-700 flex items-center gap-1">
                    <Truck className="w-3 h-3 text-neutral-500" /> Delivery Extra
                  </span>
                </div>
              </div>

            </div>

            {/* Actions */}
            <div className="space-y-2 pt-3 sm:pt-4 border-t border-[#F4EFEA]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isSelectedSizeOutOfStock || availableStock <= 0}
                  onClick={handleAddToCartOnly}
                  className={`w-full py-3 px-4 rounded-xl font-semibold text-xs sm:text-sm border-2 transition-all flex items-center justify-center gap-2 disabled:bg-neutral-100 disabled:text-neutral-400 disabled:border-neutral-200 disabled:cursor-not-allowed cursor-pointer ${
                    addedToCart
                      ? 'bg-emerald-50 border-emerald-600 text-emerald-800'
                      : 'bg-[#FAF8F5] hover:bg-[#F4EFEA] text-[#18181B] border-[#18181B]'
                  }`}
                >
                  {addedToCart ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>Added to Cart!</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4 text-[#B89058]" />
                      <span>
                        {isSelectedSizeOutOfStock ? 'Out of Stock' : `Add to Cart (${quantity})`}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isSelectedSizeOutOfStock || availableStock <= 0}
                  onClick={handleBookNow}
                  className="w-full py-3 px-4 rounded-xl font-semibold text-xs sm:text-sm bg-[#18181B] hover:bg-[#27272A] text-white shadow-md transition-all flex items-center justify-center gap-2 disabled:bg-neutral-200 disabled:text-neutral-400 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span>
                    {isSelectedSizeOutOfStock
                      ? 'Out of Stock'
                      : `Book Now • ₹${(product.price * quantity).toFixed(0)}`}
                  </span>
                </button>
              </div>

              {cartCount > 0 && onOpenCart && (
                <button
                  type="button"
                  onClick={onOpenCart}
                  className="w-full py-2.5 px-4 rounded-xl font-semibold text-xs bg-amber-50 hover:bg-amber-100 text-[#936D33] border border-[#DFCAA7] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>View Cart ({cartCount} item{cartCount > 1 ? 's' : ''}) &amp; Checkout &rarr;</span>
                </button>
              )}

              <a
                href={whatsappInquiryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 rounded-xl font-medium text-xs bg-[#25D366]/10 hover:bg-[#25D366]/20 text-[#128C7E] border border-[#25D366]/30 transition-colors flex items-center justify-center gap-2"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Ask Owner on WhatsApp</span>
              </a>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
}
