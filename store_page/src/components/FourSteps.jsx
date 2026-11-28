import React from 'react';
import { Search, Scissors, ShieldCheck, Heart } from 'lucide-react';

export default function FourSteps() {
  const steps = [
    {
      num: '01',
      icon: Search,
      title: 'Browse',
      desc: 'Explore our latest curated collections'
    },
    {
      num: '02',
      icon: Scissors,
      title: 'Select Size',
      desc: 'Find your perfect fit and silhouette'
    },
    {
      num: '03',
      icon: ShieldCheck,
      title: 'Checkout',
      desc: 'Instant 1-click WhatsApp & direct zero-fee UPI'
    },
    {
      num: '04',
      icon: Heart,
      title: 'Wear with Confidence',
      desc: 'Look sharp and feel confident every day'
    }
  ];

  return (
    <section className="py-12 sm:py-16 bg-[#FAF8F5] border-y border-[#E8E2D8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="inline-flex items-center gap-2 mb-2">
          <span className="w-4 h-[1px] bg-[#B89058]"></span>
          <span className="text-[10px] tracking-[0.25em] uppercase font-bold text-[#936D33]">
            SEAMLESS EXPERIENCE
          </span>
          <span className="w-4 h-[1px] bg-[#B89058]"></span>
        </div>
        <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-normal text-[#18181B] tracking-tight">
          Style Delivered in 4 Simple Steps
        </h2>
        
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 mt-10">
          {steps.map((s, idx) => {
            const Icon = s.icon;
            return (
              <div key={idx} className="flex flex-col items-center text-center p-4 rounded-2xl bg-white border border-[#E8E2D8] shadow-xs hover:shadow-md transition-all">
                <div className="w-12 h-12 rounded-full bg-[#FAF8F5] border border-[#E8E2D8] flex items-center justify-center text-[#B89058] mb-3 shadow-2xs">
                  <Icon className="w-5 h-5 text-[#936D33]" />
                </div>
                <span className="text-[10px] font-bold text-[#B89058] tracking-widest uppercase mb-1">
                  Step {s.num}
                </span>
                <h3 className="font-serif text-base font-bold text-[#18181B] mb-1">
                  {s.title}
                </h3>
                <p className="text-xs text-[#71717A] max-w-[200px] leading-relaxed">
                  {s.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
