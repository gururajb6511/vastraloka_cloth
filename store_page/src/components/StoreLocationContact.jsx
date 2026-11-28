import React from 'react';
import { 
  MapPin, Clock, Phone, MessageSquare, 
  ExternalLink, Navigation, Sparkles 
} from 'lucide-react';

export default function StoreLocationContact({ storeInfo }) {
  const businessName = storeInfo?.business_name || "VASTRALOKA";
  const ownerPhone = storeInfo?.owner_phone || "919876543210";
  const cleanPhone = ownerPhone.replace(/\D/g, '');
  const targetPhone = cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone;
  
  const storeAddress = storeInfo?.store_address || "Shop #7, City Center Bazaar, Near Old Bus Stand";
  const storeLandmark = storeInfo?.store_landmark || "Koppal, Karnataka - 583231";
  const storeTimings = storeInfo?.store_timings || "Mon - Sun: 9:00 AM - 10:00 PM";
  const contactEmail = storeInfo?.contact_email || "support@vastraloka.in";
  const mapsUrl = storeInfo?.maps_url || "https://maps.google.com/?q=Koppal+Karnataka";
  const deliveryAreas = storeInfo?.delivery_areas || "Koppal, Gangavathi, Kushtagi, Yelburga, Munirabad";

  const whatsappUrl = `https://wa.me/${targetPhone}?text=Hello%20${encodeURIComponent(businessName)}!%20I%20have%20an%20inquiry%20about%20your%20store%20location%20or%20clothing%20availability.`;

  return (
    <section id="location" className="py-6 sm:py-8 bg-white border-t border-[#E8E2D8] relative overflow-hidden">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 relative z-10">
        
        {/* Compact Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-[#E8E2D8]">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded-full bg-[#B89058] text-white">
              <MapPin className="w-3 h-3" />
            </span>
            <h2 className="text-sm sm:text-base font-cinzel font-bold text-[#18181B] tracking-wide">
              Store Location &amp; Contact
            </h2>
            <span className="text-[#B89058]">&bull;</span>
            <span className="text-[11px] text-[#71717A] hidden sm:inline">Koppal District, Karnataka</span>
          </div>
          <span className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full font-semibold self-start sm:self-auto">
            Doorstep Delivery Active
          </span>
        </div>

        {/* 3 Compact Low-Profile Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
          
          {/* Card 1: Address */}
          <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8] hover:border-[#B89058]/50 transition-all flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <div className="w-6 h-6 rounded-md bg-white border border-[#E8E2D8] flex items-center justify-center text-[#B89058] shrink-0">
                  <Navigation className="w-3.5 h-3.5" />
                </div>
                <h3 className="text-xs font-bold text-[#18181B]">Store Address</h3>
              </div>
              <p className="text-[11px] text-[#27272A] font-medium leading-tight">
                {storeAddress}
              </p>
              <p className="text-[10px] text-[#71717A] mt-0.5">
                {storeLandmark}
              </p>
            </div>

            {mapsUrl && (
              <div className="pt-2 mt-2 border-t border-[#E8E2D8]">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#936D33] hover:text-[#18181B] transition-colors"
                >
                  <MapPin className="w-3 h-3 text-[#B89058]" />
                  <span>Open in Google Maps</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
            )}
          </div>

          {/* Card 2: Hours & Delivery */}
          <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8] hover:border-[#B89058]/50 transition-all flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <div className="w-6 h-6 rounded-md bg-white border border-[#E8E2D8] flex items-center justify-center text-blue-600 shrink-0">
                  <Clock className="w-3.5 h-3.5" />
                </div>
                <h3 className="text-xs font-bold text-[#18181B]">Working Hours</h3>
              </div>
              <p className="text-[11px] font-medium text-[#18181B] flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>{storeTimings}</span>
              </p>
              <p className="text-[10px] text-[#71717A] mt-1 line-clamp-1" title={deliveryAreas}>
                <span className="font-semibold text-[#52525B]">Areas:</span> {deliveryAreas}
              </p>
            </div>

            <div className="pt-2 mt-2 border-t border-[#E8E2D8] text-[10px] text-emerald-700 font-semibold">
              Open Daily for Orders &amp; Visits
            </div>
          </div>

          {/* Card 3: Direct Contact & WhatsApp */}
          <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8] hover:border-[#B89058]/50 transition-all flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <div className="w-6 h-6 rounded-md bg-white border border-[#E8E2D8] flex items-center justify-center text-emerald-600 shrink-0">
                  <Phone className="w-3.5 h-3.5" />
                </div>
                <h3 className="text-xs font-bold text-[#18181B]">Direct Contact</h3>
              </div>
              <p className="text-[11px] font-bold text-[#18181B] font-mono">
                +{targetPhone}
              </p>
              {contactEmail && (
                <p className="text-[10px] text-[#71717A] truncate">
                  {contactEmail}
                </p>
              )}
            </div>

            <div className="pt-2 mt-2 border-t border-[#E8E2D8]">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-1.5 px-3 rounded-lg text-[11px] font-semibold bg-[#25D366] hover:bg-[#20ba59] text-white transition-colors flex items-center justify-center gap-1.5 shadow-sm"
              >
                <MessageSquare className="w-3 h-3 fill-white" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
