import React, { useEffect } from 'react';
import { 
  X, RotateCcw, AlertTriangle, CheckCircle2, 
  Truck, CreditCard, PackageCheck, Sparkles, PhoneCall
} from 'lucide-react';

export default function StorePoliciesModal({ isOpen, onClose, ownerPhone = "919876543210" }) {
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
  const OWNER_WHATSAPP = `https://wa.me/${targetPhone}?text=Hello%20VASTRALOKA!%20I%20have%20an%20inquiry%20regarding%20Return%20Policy%20or%20Order%20Support.`;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-3xl bg-[#FAF8F5] rounded-3xl border border-[#E8E2D8] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="p-4 sm:p-5 border-b border-[#E8E2D8] bg-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#18181B] flex items-center justify-center text-[#DFCAA7]">
              <RotateCcw className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-cinzel text-base sm:text-lg font-bold text-[#18181B]">
                3-Day Return &amp; Replacement Policy
              </h3>
              <p className="text-[11px] text-[#936D33] font-medium">
                Official store standards for VASTRALOKA &bull; Koppal District, Karnataka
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

        {/* Scrollable Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6">
          
          {/* Highlight Banner */}
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#18181B] to-[#27272A] text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#B89058]/30 text-[#DFCAA7] text-[10px] font-bold border border-[#B89058]/40">
                <Sparkles className="w-3 h-3 text-[#C5A880]" />
                <span>CUSTOMER ASSURANCE</span>
              </div>
              <h4 className="font-cinzel text-lg sm:text-xl font-bold text-white">
                3-Day Return &amp; Replacement Policy
              </h4>
              <p className="text-xs text-[#DFCAA7]/90 leading-relaxed">
                We want you to dress with complete confidence. Review our straightforward return conditions below.
              </p>
            </div>
            <div className="px-4 py-2 rounded-xl bg-white/10 border border-white/20 text-center shrink-0">
              <span className="text-[10px] text-neutral-300 block uppercase font-medium">Return Window</span>
              <span className="text-base font-extrabold text-[#DFCAA7]">3 DAYS</span>
            </div>
          </div>

          {/* Conditions for Return */}
          <div className="bg-white rounded-2xl border border-[#E8E2D8] p-5 shadow-sm space-y-3.5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <h4 className="text-sm font-bold text-[#18181B]">
                What Are the Conditions for Return / Replacement?
              </h4>
            </div>
            <p className="text-xs text-[#52525B]">
              Returns or replacements are exclusively accepted under the following 3 verified conditions:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8] space-y-1.5">
                <div className="w-6 h-6 rounded-full bg-red-100 text-red-700 flex items-center justify-center text-xs font-bold">1</div>
                <h5 className="text-xs font-bold text-[#18181B]">Received Damaged Product</h5>
                <p className="text-[11px] text-[#71717A] leading-relaxed">
                  Physical tear, fabric cut, or damage occurred during transit/dispatch.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8] space-y-1.5">
                <div className="w-6 h-6 rounded-full bg-red-100 text-red-700 flex items-center justify-center text-xs font-bold">2</div>
                <h5 className="text-xs font-bold text-[#18181B]">Received Defective Product</h5>
                <p className="text-[11px] text-[#71717A] leading-relaxed">
                  Manufacturing fault, stitching flaw, discoloration, or missing buttons.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8] space-y-1.5">
                <div className="w-6 h-6 rounded-full bg-red-100 text-red-700 flex items-center justify-center text-xs font-bold">3</div>
                <h5 className="text-xs font-bold text-[#18181B]">Received Wrong Product</h5>
                <p className="text-[11px] text-[#71717A] leading-relaxed">
                  Item delivered does not match your ordered design, color, or confirmed size.
                </p>
              </div>
            </div>
          </div>

          {/* Crucial Eligibility Requirements */}
          <div className="bg-white rounded-2xl border border-[#E8E2D8] p-5 shadow-sm space-y-4">
            <h4 className="text-xs font-bold text-[#18181B] uppercase tracking-wider flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-[#B89058]" />
              <span>Mandatory Conditions for Return or Replacement</span>
            </h4>

            <div className="space-y-3 text-xs text-[#27272A]">
              <div className="flex items-start gap-3 p-3 rounded-xl bg-amber-50/70 border border-amber-200/80">
                <CheckCircle2 className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#18181B] block">Inform on the Day of Delivery:</strong>
                  <p className="text-[#52525B] mt-0.5 leading-relaxed">
                    For any return, refund, or replacement, the customer must inform the owner on the <strong>same day they receive the product</strong> via WhatsApp or phone call.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8]">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#18181B] block">Original State, Packing Cover &amp; Tags Intact:</strong>
                  <p className="text-[#52525B] mt-0.5 leading-relaxed">
                    The cloth must be unworn, unwashed, unaltered, and kept in its original pristine state together with the <strong>original packing cover and brand tags fully attached</strong>.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8]">
                <Truck className="w-4 h-4 text-[#B89058] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#18181B] block">Delivery Charges are Extra:</strong>
                  <p className="text-[#52525B] mt-0.5 leading-relaxed">
                    Nominal delivery charges apply extra based on your location in Koppal District. Return or replacement transit fees will be borne as per courier terms.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-purple-50/70 border border-purple-200/80">
                <CreditCard className="w-4 h-4 text-purple-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#18181B] block">Payment Mode: 100% UPI Only (No Cash on Delivery):</strong>
                  <p className="text-[#52525B] mt-0.5 leading-relaxed">
                    To guarantee safe, contactless, and auditable transactions, all orders are processed strictly via <strong>UPI (Google Pay, PhonePe, Paytm, BHIM)</strong>. We do not support Cash on Delivery (COD).
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Direct Support WhatsApp */}
          <div className="p-4 rounded-2xl bg-white border border-[#E8E2D8] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-center sm:text-left">
              <p className="text-xs font-bold text-[#18181B]">Need to request a replacement or report an issue?</p>
              <p className="text-[11px] text-[#71717A] mt-0.5">
                Share photos of the damaged/wrong item with your booking code to the owner.
              </p>
            </div>
            <a
              href={OWNER_WHATSAPP}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#20ba5a] text-white text-xs font-semibold flex items-center gap-2 shadow-sm shrink-0"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Notify Owner on WhatsApp</span>
            </a>
          </div>

        </div>

        {/* Footer Action */}
        <div className="p-4 border-t border-[#E8E2D8] bg-white flex items-center justify-between">
          <span className="text-[11px] text-[#71717A]">
            VASTRALOKA &bull; Koppal District, Karnataka
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-semibold shadow-sm transition-colors"
          >
            I Understand &amp; Agree
          </button>
        </div>

      </div>
    </div>
  );
}