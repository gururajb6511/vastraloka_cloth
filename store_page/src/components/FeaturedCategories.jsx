import React from 'react';
import { ArrowRight } from 'lucide-react';

const CATEGORIES = [
  {
    id: 'T-shirts',
    name: 'Oversized Tees',
    subtitle: 'Heavyweight Cotton',
    image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'Shirts',
    name: 'Linen & Formals',
    subtitle: 'French Flax & Collars',
    image: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'Cargo & Trousers',
    name: 'Cargo Trousers',
    subtitle: '6-Pocket Tactical',
    image: 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'Jeans',
    name: 'Denim Jeans',
    subtitle: 'Raw & Mid-Wash',
    image: 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=600&q=80'
  }
];

export default function FeaturedCategories({ onSelectCategory }) {
  const handleCategoryClick = (categoryName) => {
    if (onSelectCategory) {
      onSelectCategory(categoryName);
    }
    const collectionEl = document.getElementById('collection');
    if (collectionEl) {
      collectionEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section id="categories" className="py-7 sm:py-9 lg:py-10 bg-white border-b border-[#E8E2D8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-xl mx-auto mb-5 sm:mb-7">
          <div className="flex items-center justify-center gap-2 mb-1.5">
            <span className="w-6 h-[1px] bg-[#B89058]"></span>
            <span className="text-[9px] sm:text-[10px] tracking-[0.25em] uppercase font-bold text-[#936D33]">
              SHOP BY CATEGORY
            </span>
            <span className="w-6 h-[1px] bg-[#B89058]"></span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#18181B] tracking-tight mb-1">
            Find Your Perfect Style
          </h2>
          <p className="text-xs text-[#71717A]">
            Curated collections for every mood, moment and occasion.
          </p>
        </div>

        {/* Compact Category Cards Grid with Small Arrow Icons */}
        <div className="max-w-4xl lg:max-w-5xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          {CATEGORIES.map((cat) => (
            <div
              key={cat.id}
              onClick={() => handleCategoryClick(cat.id)}
              className="group cursor-pointer rounded-xl bg-white border border-[#E8E2D8] hover:border-[#B89058]/50 p-2 sm:p-2.5 shadow-2xs hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 flex flex-col justify-between"
            >
              {/* Studio Cutout Image Frame - Compact Dimensions */}
              <div className="relative aspect-[4/4.2] rounded-lg overflow-hidden bg-[#FAF8F5] mb-2">
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                  loading="lazy"
                />
              </div>

              {/* Bottom Action Strip: Name on Left, Small Circle Arrow on Right */}
              <div className="px-1 py-0.5 flex items-center justify-between gap-1.5">
                <div className="min-w-0">
                  <h3 className="font-serif text-xs sm:text-sm font-bold text-[#18181B] group-hover:text-[#936D33] transition-colors leading-tight truncate">
                    {cat.name}
                  </h3>
                  <p className="text-[9px] sm:text-[10px] text-[#71717A] hidden sm:block truncate">
                    {cat.subtitle}
                  </p>
                </div>
                {/* Small Sized Circle Arrow Icon */}
                <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#FAF8F5] group-hover:bg-[#18181B] text-[#18181B] group-hover:text-white flex items-center justify-center border border-[#E8E2D8] transition-all shadow-2xs shrink-0">
                  <ArrowRight className="w-2.5 h-2.5 sm:w-3 sm:h-3 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
