import React from 'react';
import { Eye, Plus, AlertCircle } from 'lucide-react';
import { resolveImageUrl } from '../api';

export default function ProductCard({ product, onSelectProduct, onQuickBook }) {
  const discountPercent = product.original_price && product.original_price > product.price
    ? Math.round(((product.original_price - product.price) / product.original_price) * 100)
    : null;

  // Calculate total stock across all sizes
  const totalStock = product.sizes ? product.sizes.reduce((acc, s) => acc + s.stock_quantity, 0) : 0;
  const isOutOfStock = !product.in_stock || totalStock <= 0;

  return (
    <div className={`group bg-white border rounded-2xl overflow-hidden transition-all duration-300 flex flex-col hover:shadow-lg ${
      isOutOfStock ? 'border-neutral-200 opacity-90' : 'border-[#E8E2D8] hover:border-[#B89058]'
    }`}>
      
      {/* Product Image & Badges */}
      <div 
        className="relative h-52 sm:h-72 w-full overflow-hidden bg-[#FAF8F5] cursor-pointer"
        onClick={() => onSelectProduct(product)}
      >
        <img
          src={resolveImageUrl(product.image_url)}
          alt={product.name}
          className={`w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105 ${
            isOutOfStock ? 'grayscale contrast-75' : ''
          }`}
          loading="lazy"
        />

        {/* Overlay gradient on hover */}
        <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-[#18181B] text-xs font-medium shadow-md border border-[#E8E2D8]">
            <Eye className="w-3.5 h-3.5 text-[#B89058]" />
            <span>{isOutOfStock ? 'View Info' : 'View Details'}</span>
          </span>
        </div>

        {/* Out of Stock Banner or New Arrival Badge */}
        <div className="absolute top-2 left-2 sm:top-3 sm:left-3 flex flex-col gap-1">
          {isOutOfStock ? (
            <span className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider bg-rose-700 text-white shadow-md">
              Out of Stock
            </span>
          ) : (
            <>
              {product.is_new_arrival && (
                <span className="px-2 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold uppercase tracking-wider bg-[#18181B] text-[#DFCAA7]">
                  New
                </span>
              )}
              {discountPercent && (
                <span className="px-2 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold uppercase tracking-wider bg-[#B89058] text-white">
                  {discountPercent}% OFF
                </span>
              )}
            </>
          )}
        </div>

        {/* Category tag */}
        <div className="absolute bottom-2 left-2 sm:bottom-3 sm:left-3">
          <span className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md text-[10px] sm:text-[11px] font-medium bg-white/95 text-[#18181B] backdrop-blur-sm border border-[#E8E2D8] shadow-sm">
            {product.category}
          </span>
        </div>
      </div>

      {/* Product Info */}
      <div className="p-3 sm:p-5 flex-1 flex flex-col justify-between space-y-2 sm:space-y-3">
        <div>
          <h3 
            onClick={() => onSelectProduct(product)}
            className="text-xs sm:text-sm font-semibold text-[#18181B] group-hover:text-[#B89058] transition-colors line-clamp-1 cursor-pointer"
          >
            {product.name}
          </h3>

          <p className="text-[10px] sm:text-[11px] text-[#71717A] mt-0.5 sm:mt-1 line-clamp-1">
            {product.fabric || 'Cotton'} &bull; {product.fit || 'Standard Fit'}
          </p>
        </div>

        {/* Size Pills */}
        <div className="flex flex-wrap gap-1 pt-0.5">
          {product.sizes && product.sizes.map((s, idx) => (
            <span
              key={idx}
              className={`text-[9px] sm:text-[10px] font-semibold px-1.5 sm:px-2 py-0.5 rounded border ${
                s.stock_quantity > 0
                  ? 'bg-[#FAF8F5] text-[#27272A] border-[#E8E2D8]'
                  : 'bg-neutral-100 text-neutral-400 border-neutral-200 line-through'
              }`}
              title={s.stock_quantity > 0 ? `${s.stock_quantity} available` : 'Out of stock in this size'}
            >
              {s.size} {s.stock_quantity > 0 ? `(${s.stock_quantity})` : ''}
            </span>
          ))}
        </div>

        {/* Price and Book Action */}
        <div className="pt-2 sm:pt-3 border-t border-[#F4EFEA] flex items-center justify-between gap-1">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm sm:text-base font-bold text-[#18181B]">
                ₹{product.price.toFixed(0)}
              </span>
              {product.original_price && (
                <span className="text-[10px] sm:text-xs text-neutral-400 line-through">
                  ₹{product.original_price.toFixed(0)}
                </span>
              )}
            </div>
            <span className={`text-[9px] sm:text-[10px] font-semibold ${isOutOfStock ? 'text-rose-600 font-bold' : 'text-purple-700'}`}>
              {isOutOfStock ? 'Sold Out' : '100% UPI Only'}
            </span>
          </div>

          <button
            disabled={isOutOfStock}
            onClick={() => onSelectProduct(product)}
            className={`px-2.5 sm:px-3.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold transition-all flex items-center gap-1 shadow-sm active:scale-95 ${
              isOutOfStock
                ? 'bg-neutral-100 text-neutral-400 border border-neutral-200 cursor-not-allowed'
                : 'bg-[#18181B] hover:bg-[#B89058] text-white'
            }`}
          >
            <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#DFCAA7]" />
            <span>{isOutOfStock ? 'Sold Out' : 'Add to Cart'}</span>
          </button>
        </div>

      </div>
    </div>
  );
}
