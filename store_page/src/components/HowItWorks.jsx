import React from 'react';
import { Smartphone, MapPin, Truck, CheckCircle, Sparkles, MessageCircle, ShieldCheck } from 'lucide-react';

export default function HowItWorks({ ownerPhone = "919876543210" }) {
  const cleanPhone = ownerPhone.replace(/\D/g, '');
  const targetPhone = cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone;
  const OWNER_WHATSAPP = `https://wa.me/${targetPhone}?text=Hello%20VASTRALOKA!%20I%20visited%20your%20website%20and%20would%20like%20to%20know%20more%20about%20your%20available%20collections.`;

  const steps = [
    {
      icon: Smartphone,
      num: "01",
      title: "Browse Clothes & Sizes",
      desc: "Explore heavyweight tees, pure linen shirts, cargos and jeans. Choose your preferred size and quantity."
    },
    {
      icon: ShieldCheck,
      num: "02",
      title: "Quick Mobile OTP Login",
      desc: "Sign in seamlessly using your 10-digit mobile number with instant verification. No passwords needed."
    },
    {
      icon: MapPin,
      num: "03",
      title: "Share Your Location",
      desc: "Allow one-click GPS access or type your street address and landmark so we know where to deliver."
    },
    {
      icon: MessageCircle,
      num: "04",
      title: "WhatsApp Confirmation & Delivery",
      desc: "The owner receives your booking, confirms with you on WhatsApp/phone, and arranges delivery!"
    }
  ];

  return (
    <section id="how-it-works" className="py-16 sm:py-20 bg-[#FAF8F5] border-b border-[#E8E2D8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-xs font-semibold text-[#936D33] border border-[#E8E2D8] mb-3 shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-[#B89058]" />
            <span>Simple &amp; Elegant Shopping Experience</span>
          </div>
          <h2 className="font-cinzel text-2xl sm:text-3xl lg:text-4xl font-bold text-[#18181B] tracking-wider uppercase">
            How Booking on VASTRALOKA Works
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#52525B]">
            Book your favorite clothes online, share your spot, and coordinate directly with the business owner.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((st, i) => {
            const Icon = st.icon;
            return (
              <div
                key={i}
                className="relative bg-white border border-[#E8E2D8] hover:border-[#B89058] rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 group shadow-sm hover:shadow-md"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-[#FAF8F5] group-hover:bg-[#18181B] text-[#936D33] group-hover:text-[#DFCAA7] flex items-center justify-center transition-colors border border-[#E8E2D8]">
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="font-cinzel text-xl font-bold text-[#D8CFBF] group-hover:text-[#B89058] transition-colors">
                    {st.num}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-[#18181B] mb-2">{st.title}</h3>
                <p className="text-xs text-[#52525B] leading-relaxed">{st.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Reassurance Banner */}
        <div className="mt-10 rounded-2xl bg-white border border-[#E8E2D8] p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-[#25D366]/15 border border-[#25D366]/30 flex items-center justify-center text-[#128C7E] shrink-0">
              <MessageCircle className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-[#18181B]">Direct WhatsApp Communication with the Owner</h4>
              <p className="text-xs text-[#52525B]">
                Have questions about sizes, fabrics, or delivery time? You can talk directly with the owner anytime!
              </p>
            </div>
          </div>
          <a
            href={OWNER_WHATSAPP}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 px-6 py-3 rounded-xl bg-[#25D366] hover:bg-[#20ba5a] text-white font-semibold text-xs transition-colors flex items-center gap-2 shadow-sm"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Chat with Owner on WhatsApp</span>
          </a>
        </div>

      </div>
    </section>
  );
}
