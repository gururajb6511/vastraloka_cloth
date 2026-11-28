import React from 'react';
import { HelpCircle } from 'lucide-react';

export default function Hero({ onExploreClick, onOpenHowItWorks }) {
  return (
    <section className="relative overflow-hidden bg-[#FAF8F5] text-[#18181B] border-b border-[#E8E2D8]">
      {/* Subtle Warm Luxury Ambient Lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[550px] h-[350px] bg-[#B89058]/8 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 w-[450px] h-[300px] bg-[#DFCAA7]/12 blur-[100px] rounded-full pointer-events-none" />

      {/* Hero Section Container - Cleanly Centered */}
      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20 text-center flex flex-col items-center">
        
        {/* Editorial Typography & Subtitle */}
        <div className="space-y-3 sm:space-y-4 max-w-2xl mx-auto">
          <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-normal text-[#18181B] tracking-tight leading-[1.15]">
            Wear the Story.<br />
            <span className="italic font-light text-[#936D33]">Live the Style.</span>
          </h1>
          
          <p className="font-serif italic text-sm sm:text-lg text-[#71717A] max-w-lg mx-auto leading-relaxed pt-1">
            Timeless designs. Thoughtfully crafted. Made for your every moment.
          </p>
        </div>

        {/* Actions: Shop New Arrivals & How It Works Icon Button */}
        <div className="pt-6 sm:pt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onExploreClick}
            className="px-6 sm:px-8 py-3.5 rounded-xl bg-[#B89058] hover:bg-[#A37B45] text-white font-semibold text-xs sm:text-sm tracking-widest uppercase transition-all shadow-md active:scale-95 cursor-pointer"
          >
            Shop New Arrivals
          </button>

          <button
            type="button"
            onClick={onOpenHowItWorks}
            className="inline-flex items-center gap-2 px-6 sm:px-8 py-3.5 rounded-xl bg-white hover:bg-[#FAF8F5] text-[#18181B] border border-[#E8E2D8] font-semibold text-xs sm:text-sm tracking-widest uppercase transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-[#B89058]" />
            <span>How It Works</span>
          </button>
        </div>

      </div>
    </section>
  );
}
