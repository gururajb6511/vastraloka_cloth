import React from 'react';
import { 
  MapPin, Clock, MessageSquare, ExternalLink, 
  RotateCcw, Sparkles 
} from 'lucide-react';

export default function Footer({ ownerPhone = "919876543210", onOpenHowItWorks, onOpenPolicies, storeInfo }) {
  const currentPhone = storeInfo?.owner_phone || ownerPhone;
  const cleanPhone = currentPhone.replace(/\D/g, '');
  const targetPhone = cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone;
  const OWNER_WHATSAPP = `https://wa.me/${targetPhone}?text=Hello%20VASTRALOKA!%20I%20have%20an%20inquiry%20about%20your%20clothing%20collections%20in%20Koppal%20District.`;

  const businessName = storeInfo?.business_name || "VASTRALOKA";
  const storeAddress = storeInfo?.store_address || "Main Bazaar Road, Near City Bus Stand";
  const storeLandmark = storeInfo?.store_landmark || "Koppal District, Karnataka";
  const storeTimings = storeInfo?.store_timings || "Mon - Sun: 9:00 AM - 9:30 PM";
  const mapsUrl = storeInfo?.maps_url || "https://maps.google.com/?q=Koppal+Karnataka";

  return (
    <footer id="about" className="bg-[#121214] border-t border-[#232328] py-6 sm:py-8 text-neutral-400 text-xs">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        
        {/* Brand & Tagline - Clean Centered */}
        <div className="flex flex-col items-center text-center space-y-2 mb-5">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt={businessName}
              className="h-8 sm:h-9 w-auto object-contain rounded"
            />
            <div className="text-left">
              <span className="font-cinzel text-base sm:text-lg font-bold tracking-wider text-white block leading-tight">
                {businessName}
              </span>
              <span className="text-[9px] tracking-[0.2em] text-[#C5A880] uppercase block">
                Premier Menswear &bull; Koppal
              </span>
            </div>
          </div>
          <p className="text-[11px] text-neutral-400 max-w-sm">
            Curated heavyweight tees, pure linen, and tailored trousers delivered across Koppal District.
          </p>
        </div>

        {/* Compact Single Store Info Box (No Repetition) */}
        <div className="bg-[#1A1A1F] border border-[#272730] rounded-2xl p-3.5 sm:p-4 mb-5 text-[11px]">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 text-center sm:text-left">
            
            {/* Address */}
            <div className="flex flex-col justify-between space-y-1">
              <div className="flex items-center justify-center sm:justify-start gap-1.5 text-white font-semibold">
                <MapPin className="w-3.5 h-3.5 text-[#C5A880] shrink-0" />
                <span>Store Location</span>
              </div>
              <p className="text-neutral-400 leading-tight">
                {storeAddress}, {storeLandmark}
              </p>
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center sm:justify-start gap-1 text-[10px] text-[#C5A880] hover:text-white pt-0.5"
                >
                  <span>Open in Maps</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              )}
            </div>

            {/* Timings */}
            <div className="flex flex-col justify-between space-y-1 border-t sm:border-t-0 sm:border-x border-[#272730] pt-2 sm:pt-0 sm:px-3">
              <div className="flex items-center justify-center sm:justify-start gap-1.5 text-white font-semibold">
                <Clock className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span>Working Hours</span>
              </div>
              <p className="text-neutral-300 font-medium leading-tight">
                {storeTimings}
              </p>
              <span className="text-[10px] text-emerald-400">
                Doorstep Delivery Active
              </span>
            </div>

            {/* Direct Contact */}
            <div className="flex flex-col justify-between space-y-1 border-t sm:border-t-0 border-[#272730] pt-2 sm:pt-0">
              <div className="flex items-center justify-center sm:justify-start gap-1.5 text-white font-semibold">
                <MessageSquare className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Direct Contact</span>
              </div>
              <a
                href={OWNER_WHATSAPP}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white hover:text-emerald-400 font-mono font-bold"
              >
                +{targetPhone}
              </a>
              <a
                href={OWNER_WHATSAPP}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center sm:justify-start gap-1 text-[10px] text-emerald-400 hover:underline"
              >
                <span>Chat on WhatsApp &rarr;</span>
              </a>
            </div>

          </div>
        </div>

        {/* Quick Nav Links */}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] text-neutral-400 pb-4 border-b border-[#232328]">
          <a href="#collection" className="hover:text-white transition-colors">Collection</a>
          <span>&bull;</span>
          <button
            type="button"
            onClick={onOpenHowItWorks}
            className="hover:text-white transition-colors cursor-pointer"
          >
            How It Works
          </button>
          <span>&bull;</span>
          <button
            type="button"
            onClick={() => onOpenPolicies && onOpenPolicies('return')}
            className="hover:text-[#DFCAA7] text-[#C5A880] transition-colors cursor-pointer"
          >
            3-Day Return Policy
          </button>
          <span>&bull;</span>
          <a href="#reviews" className="hover:text-white transition-colors">Reviews</a>
        </div>

        {/* Minimal Copyright */}
        <div className="pt-3 flex flex-col sm:flex-row items-center justify-between text-[10px] text-neutral-500 gap-1 text-center sm:text-left">
          <p>&copy; {new Date().getFullYear()} {businessName}. All rights reserved.</p>
          <p className="text-[#C5A880]">Koppal District &bull; Karnataka</p>
        </div>

      </div>
    </footer>
  );
}
