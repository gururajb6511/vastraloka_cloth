import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight, Sparkles, Star, ShoppingBag, ArrowRight } from 'lucide-react';

export default function TopCollectionsCarousel({ products = [], onSelectProduct }) {
  const scrollRef = useRef(null);

  // Filter top collections marked by admin (is_featured), or fallback to first 8 items
  const featured = products.filter((p) => p.is_featured);
  const displayItems = featured.length >= 3 ? featured : products.slice(0, 8);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = 320;
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  if (!displayItems || displayItems.length === 0) {
    return null;
  }

  return (
    <section id="featured-collections" className="py-10 sm:py-16 bg-[#FAF8F5] border-b border-[#E8E2D8] overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header with Left/Right Controls & Swipe Notice */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-6 h-[1px] bg-[#B89058]"></span>
              <span className="text-[10px] sm:text-xs tracking-[0.25em] uppercase font-bold text-[#936D33]">
                CURATED BY ADMIN
              </span>
            </div>
            <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#18181B] tracking-tight">
              Top Collections
            </h2>
            <p className="text-xs sm:text-sm text-[#71717A] mt-1">
              Handpicked premium menswear &bull; <span className="font-medium text-[#B89058]">Swipe with hand to explore</span>
            </p>
          </div>

          {/* Desktop Navigation Arrows */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              onClick={() => scroll('left')}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white hover:bg-[#F4EFEA] border border-[#E8E2D8] flex items-center justify-center text-[#18181B] transition-all shadow-sm active:scale-95 cursor-pointer"
              title="Scroll left"
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            <button
              onClick={() => scroll('right')}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white hover:bg-[#F4EFEA] border border-[#E8E2D8] flex items-center justify-center text-[#18181B] transition-all shadow-sm active:scale-95 cursor-pointer"
              title="Scroll right"
            >
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Horizontal Hand-Scrollable Carousel (Touch Swipe Enabled) */}
        <div
          ref={scrollRef}
          className="flex gap-4 sm:gap-6 overflow-x-auto pb-4 pt-1 px-1 scroll-smooth snap-x snap-mandatory scrollbar-none touch-pan-x cursor-grab active:cursor-grabbing"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {displayItems.map((prod) => {
            const hasStock = prod.in_stock;
            const parsedSizes = prod.sizes || [];

            return (
              <div
                key={prod.id}
                onClick={() => onSelectProduct && onSelectProduct(prod)}
                className="snap-start shrink-0 w-[220px] sm:w-[260px] md:w-[280px] rounded-2xl bg-white border border-[#E8E2D8] hover:border-[#B89058]/50 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden group cursor-pointer"
              >
                {/* Image Showcase */}
                <div className="relative aspect-[3/4] bg-[#F4EFEA] overflow-hidden">
                  <img
                    src={prod.image_url}
                    alt={prod.name}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-700"
                    loading="lazy"
                  />

                  {/* Top Badge: Admin Pick */}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#18181B]/90 backdrop-blur-md text-white text-[9px] sm:text-[10px] font-bold tracking-wider shadow">
                    <Star className="w-3 h-3 text-[#DFCAA7] fill-[#DFCAA7]" />
                    <span>TOP PICK</span>
                  </div>

                  {/* Category Chip */}
                  <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-white/95 backdrop-blur-md text-[9px] sm:text-[10px] font-semibold text-[#18181B] shadow">
                    {prod.category}
                  </div>

                  {/* Available Sizes Bar */}
                  {parsedSizes.length > 0 && (
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center gap-1 flex-wrap">
                      {parsedSizes.map((s) => (
                        <span
                          key={s.size}
                          className="px-1.5 py-0.5 rounded bg-black/60 backdrop-blur-md text-[9px] font-bold text-white"
                        >
                          {s.size}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Card Content */}
                <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between space-y-2">
                  <div>
                    <h3 className="font-serif text-sm sm:text-base font-bold text-[#18181B] group-hover:text-[#936D33] line-clamp-1 transition-colors">
                      {prod.name}
                    </h3>
                    <p className="text-[11px] text-[#71717A] line-clamp-1 mt-0.5">
                      {prod.fabric || '100% Combed Cotton'} &bull; {prod.fit || 'Regular Fit'}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[#E8E2D8] flex items-center justify-between">
                    <div>
                      <span className="text-sm sm:text-base font-extrabold text-[#18181B]">
                        ₹{Number(prod.price).toFixed(0)}
                      </span>
                      {prod.original_price && prod.original_price > prod.price && (
                        <span className="ml-1.5 text-xs text-neutral-400 line-through">
                          ₹{Number(prod.original_price).toFixed(0)}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectProduct && onSelectProduct(prod);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-semibold shadow-sm active:scale-95 transition-all cursor-pointer"
                    >
                      <span>Book</span>
                      <ArrowRight className="w-3 h-3 text-[#DFCAA7]" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}

