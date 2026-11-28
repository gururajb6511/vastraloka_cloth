import React, { useEffect } from 'react';
import { 
  X, Search, Scissors, Heart, MapPin, Sparkles, MessageCircle, 
  ShieldCheck, ArrowRight, CheckCircle2, RotateCcw, CreditCard, Truck, Lock 
} from 'lucide-react';

export default function HowItWorksModal({ isOpen, onClose, ownerPhone = "919876543210", onOpenPolicies }) {
  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const cleanPhone = ownerPhone.replace(/\D/g, '');
  const targetPhone = cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone;
  const OWNER_WHATSAPP = `https://wa.me/${targetPhone}?text=Hello%20VASTRALOKA!%20I%20have%20questions%20about%20booking%20clothes%20and%20sizes.`;

  const steps = [
    {
      icon: Search,
      num: "01",
      title: "Browse",
      desc: "Explore our latest curated collections"
    },
    {
      icon: Scissors,
      num: "02",
      title: "Select Size",
      desc: "Find your perfect fit and silhouette"
    },
    {
      icon: ShieldCheck,
      num: "03",
      title: "Checkout",
      desc: "Instant 1-click WhatsApp & direct zero-fee UPI"
    },
    {
      icon: Heart,
      num: "04",
      title: "Wear with Confidence",
      desc: "Look sharp and feel confident every day"
    }
  ];

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-5xl bg-[#FAF8F5] rounded-3xl border border-[#E8E2D8] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header with Close Button */}
        <div className="p-4 sm:p-6 border-b border-[#E8E2D8] bg-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#18181B] flex items-center justify-center text-[#DFCAA7]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-cinzel text-base sm:text-lg font-bold text-[#18181B]">
                How Booking Works
              </h3>
              <p className="text-[11px] text-[#936D33] font-medium">
                Simple, transparent 4-step doorstep shopping in Koppal District
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-neutral-400 hover:text-[#18181B] hover:bg-neutral-100 transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Content */}
        <div className="p-4 sm:p-8 overflow-y-auto space-y-5 sm:space-y-8">
          
          {/* Main Title Section */}
          <div className="text-center max-w-3xl mx-auto space-y-1.5 sm:space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-xs font-semibold text-[#936D33] border border-[#E8E2D8] shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-[#B89058]" />
              <span className="tracking-[0.25em] uppercase font-bold text-[10px]">SEAMLESS EXPERIENCE</span>
            </div>
            <h2 className="font-serif text-xl sm:text-3xl lg:text-4xl font-normal text-[#18181B] tracking-tight">
              Style Delivered in 4 Simple Steps
            </h2>
            <p className="text-xs sm:text-sm text-[#52525B]">
              Explore our curated collections, select your fit, and get doorstep delivery across Koppal District.
            </p>
          </div>

          {/* 4 Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {steps.map((st, i) => {
              const Icon = st.icon;
              return (
                <div
                  key={i}
                  className="relative bg-white border border-[#E8E2D8] hover:border-[#B89058] rounded-2xl p-5 sm:p-6 transition-all duration-300 hover:-translate-y-0.5 group shadow-sm hover:shadow-md flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-11 h-11 rounded-xl bg-[#FAF8F5] group-hover:bg-[#18181B] text-[#936D33] group-hover:text-[#DFCAA7] flex items-center justify-center transition-colors border border-[#E8E2D8]">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="font-cinzel text-lg font-bold text-[#D8CFBF] group-hover:text-[#B89058] transition-colors">
                        {st.num}
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-semibold text-[#18181B] mb-2">
                      {st.title}
                    </h3>
                    <p className="text-xs text-[#52525B] leading-relaxed">
                      {st.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Return Policy Quick Overview */}
          <div className="rounded-2xl bg-[#FAF8F5] border border-[#E8E2D8] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-cinzel text-sm sm:text-base font-bold text-[#18181B] flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-[#B89058]" />
                <span>3-Day Return &amp; Replacement Policy</span>
              </h4>
              {onOpenPolicies && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPolicies('return');
                  }}
                  className="text-xs font-semibold text-[#936D33] hover:underline"
                >
                  View Full Policy &rarr;
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-white rounded-xl border border-[#E8E2D8] space-y-1">
                <strong className="text-[#18181B] block font-bold">3-Day Return Conditions:</strong>
                <p className="text-[#52525B] text-[11px] leading-relaxed">
                  Accepted exclusively for <strong>Damaged</strong>, <strong>Defective</strong>, or <strong>Wrong</strong> products. Must inform on the day of delivery with original tags &amp; packing cover.
                </p>
              </div>

              <div className="p-3 bg-white rounded-xl border border-[#E8E2D8] space-y-1">
                <strong className="text-[#18181B] block font-bold">100% UPI Only &bull; Delivery Extra:</strong>
                <p className="text-[#52525B] text-[11px] leading-relaxed">
                  All payments are processed strictly through official UPI (GPay, PhonePe, Paytm). No Cash on Delivery. Delivery charges are extra.
                </p>
              </div>
            </div>
          </div>

          {/* Reassurance WhatsApp Banner */}
          <div className="rounded-2xl bg-white border border-[#E8E2D8] p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-5 shadow-sm">
            <div className="flex items-center gap-3.5 text-center sm:text-left">
              <div className="w-11 h-11 rounded-full bg-[#25D366]/15 border border-[#25D366]/30 flex items-center justify-center text-[#128C7E] shrink-0 mx-auto sm:mx-0">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-[#18181B]">
                  Direct WhatsApp Communication with the Owner
                </h4>
                <p className="text-[11px] sm:text-xs text-[#52525B] mt-0.5">
                  Have questions about sizes, fabrics, or delivery time? You can talk directly with the owner anytime!
                </p>
              </div>
            </div>
            <a
              href={OWNER_WHATSAPP}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto shrink-0 px-5 py-3 rounded-xl bg-[#25D366] hover:bg-[#20ba5a] text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Chat with Owner on WhatsApp</span>
            </a>
          </div>

          {/* Bottom Action */}
          <div className="text-center pt-2">
            <button
              onClick={onClose}
              className="px-6 py-2.5 rounded-xl bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-semibold shadow-sm transition-colors"
            >
              Start Browsing Clothes
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
