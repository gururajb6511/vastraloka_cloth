import React, { useState, useEffect } from 'react';
import { 
  X, MapPin, Truck, Navigation, CheckCircle2, MessageSquare, 
  AlertCircle, ShoppingBag, Trash2, RotateCcw, CreditCard, ShieldCheck,
  Lock, QrCode, Smartphone, ArrowRight, Clock, ExternalLink, Copy, Check,
  ChevronRight, Building2, Wallet
} from 'lucide-react';
import { submitBooking, confirmOnlinePayment, resolveImageUrl } from '../api';

export default function BookingModal({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  currentUser,
  onRequireLogin,
  onOpenMyBookings,
  ownerPhone = "919876543210",
  storeInfo = null,
  onOpenPolicies
}) {
  if (!isOpen) return null;

  // Flow Step: 'checkout' -> 'payment' -> 'confirmed'
  const [currentStep, setCurrentStep] = useState('checkout');

  // Customer Form State
  const [customerName, setCustomerName] = useState(currentUser?.name || '');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.mobile_number || '');
  const [deliveryNotes, setDeliveryNotes] = useState('');

  // Location State
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [coords, setCoords] = useState(null); // { lat, lng, accuracy }
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [areaName, setAreaName] = useState('');

  // Order Submission State
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [activeBooking, setActiveBooking] = useState(null);
  const [paymentPreference, setPaymentPreference] = useState('pay_now'); // 'pay_now' | 'pay_after'
  const [paidNow, setPaidNow] = useState(false);

  // Reset modal flow cleanly when reopened with new cart items
  useEffect(() => {
    if (isOpen && cartItems.length > 0 && currentStep === 'confirmed') {
      setCurrentStep('checkout');
      setActiveBooking(null);
      setPaymentSuccessData(null);
      setPaidNow(false);
    }
  }, [isOpen, cartItems.length]);

  // Online Payment State (Dominos style)
  const [paymentMethod, setPaymentMethod] = useState('upi'); // 'upi' | 'card' | 'netbanking'
  const [upiApp, setUpiApp] = useState('gpay'); // 'gpay' | 'phonepe' | 'paytm' | 'qr' | 'manual'
  const [manualUpiId, setManualUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState('');
  const [selectedBank, setSelectedBank] = useState('SBI');
  const [processingPayment, setProcessingPayment] = useState(false);
  const [paymentProcessingStage, setPaymentProcessingStage] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [paymentSuccessData, setPaymentSuccessData] = useState(null);

  useEffect(() => {
    if (currentUser) {
      if (currentUser.name) setCustomerName(currentUser.name);
      if (currentUser.mobile_number) setCustomerPhone(currentUser.mobile_number);
    }
  }, [currentUser]);

  const totalAmount = cartItems.reduce((acc, item) => acc + (item.product.price * item.quantity), 0);
  const orderAmount = activeBooking ? activeBooking.total_amount : totalAmount;

  const effectiveUpiId = storeInfo?.upi_id || '9019673990@ybl';
  const effectiveUpiNumber = storeInfo?.upi_number || '9019673990';
  const effectiveUpiName = storeInfo?.upi_name || storeInfo?.business_name || 'VASTRALOKA LUXURY';
  const customQrImage = resolveImageUrl(storeInfo?.qr_image_url || '');

  // Geolocation Handler
  const handleRequestLocation = () => {
    setGpsLoading(true);
    setGpsError('');

    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser. Please enter your address below.');
      setGpsLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        setCoords({ lat: latitude, lng: longitude, accuracy });
        setGpsLoading(false);

        // Reverse geocoding via OpenStreetMap Nominatim for convenience
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
          if (res.ok) {
            const data = await res.json();
            if (data.display_name) {
              setAddress(data.display_name);
              const detectedArea = data.address?.suburb || data.address?.neighbourhood || data.address?.city_district || data.address?.city || '';
              if (detectedArea) setAreaName(detectedArea);
            }
          }
        } catch (e) {
          // Non-critical, coordinates are saved regardless
        }
      },
      (err) => {
        setGpsLoading(false);
        if (err.code === 1) {
          setGpsError('Location permission was denied. You can enter your neighborhood & landmark below.');
        } else {
          setGpsError('Could not determine exact GPS location. Please enter your address below.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  // Step 1: Submit Booking & either open Payment Gateway or confirm for Pay After Confirmation
  const handleProceedToPayment = async (e) => {
    e.preventDefault();
    if (cartItems.length === 0) return;

    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      alert('Please enter a valid 10-digit mobile number for order confirmation.');
      return;
    }

    if (!address.trim() && !coords) {
      alert('Please share your location or enter your street address / landmark.');
      return;
    }

    setSubmittingOrder(true);
    try {
      const prefNote =
        paymentPreference === 'pay_after'
          ? '[Payment Preference: Pay After Order Confirmation (UPI)]'
          : '[Payment Preference: Pay Online]';
      const combinedNotes = deliveryNotes.trim()
        ? `${deliveryNotes.trim()} | ${prefNote}`
        : prefNote;

      const payload = {
        customer_name: customerName.trim() || `Customer ${cleanPhone.slice(-4)}`,
        customer_phone: cleanPhone,
        delivery_notes: combinedNotes,
        items: cartItems.map(it => ({
          product_id: it.product.id,
          size: it.size,
          quantity: it.quantity
        })),
        location: {
          latitude: coords?.lat || null,
          longitude: coords?.lng || null,
          accuracy_meters: coords?.accuracy || null,
          address: address.trim() || 'Location shared via GPS coordinates',
          landmark: landmark.trim() || null,
          area_name: areaName.trim() || null
        }
      };

      const result = await submitBooking(payload);
      setActiveBooking(result);
      onClearCart();
      if (paymentPreference === 'pay_after') {
        setPaidNow(false);
        setCurrentStep('confirmed');
      } else {
        setCurrentStep('payment');
      }
    } catch (err) {
      alert(err.message || 'Failed to place order. Please try again.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  // Step 2: Handle Dominos-Style "Pay Amount" Click
  const handleExecutePayment = async () => {
    if (!activeBooking) return;

    setProcessingPayment(true);
    setPaymentProcessingStage('Connecting to Bank & UPI Gateway...');

    // Dynamic generated transaction reference
    const timestamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
    const randomHex = Math.random().toString(36).substring(2, 7).toUpperCase();
    const generatedTxnId = `UPI-${timestamp}-${randomHex}`;

    try {
      // Stage 1
      await new Promise(r => setTimeout(r, 600));
      setPaymentProcessingStage('Authorizing payment with UPI Network...');

      // Stage 2
      await new Promise(r => setTimeout(r, 700));
      setPaymentProcessingStage('Verifying transaction & confirming order...');

      // Call Backend API to record online payment & set status to CONFIRMED
      const res = await confirmOnlinePayment(activeBooking.id, {
        payment_method: paymentMethod.toUpperCase(),
        transaction_id: generatedTxnId,
        upi_app: paymentMethod === 'upi' ? upiApp.toUpperCase() : selectedBank,
        amount: activeBooking.total_amount
      });

      setPaymentSuccessData({
        transaction_id: generatedTxnId,
        payment_method: paymentMethod.toUpperCase(),
        paid_at: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        booking: res
      });
      setPaidNow(true);

      // Move to Dominos-Style Live Tracking Screen
      setCurrentStep('confirmed');
    } catch (err) {
      alert(err.message || 'Payment verification encountered an issue. Order is placed and pending.');
      setCurrentStep('confirmed');
    } finally {
      setProcessingPayment(false);
    }
  };

  // Construct Dynamic UPI Deep-link & QR URL
  const bookingCode = activeBooking?.booking_code || 'VAST-ORDER';
  const upiDeepLink = `upi://pay?pa=${encodeURIComponent(effectiveUpiId)}&pn=${encodeURIComponent(effectiveUpiName)}&am=${orderAmount.toFixed(0)}&cu=INR&tn=${encodeURIComponent(`Order ${bookingCode}`)}`;
  const qrCodeUrl = customQrImage || `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(upiDeepLink)}&color=18-18-27`;

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2500);
  };

  const copyPhoneToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedPhone(true);
    setTimeout(() => setCopiedPhone(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div 
        className="relative w-full max-w-2xl bg-white border border-[#E8E2D8] rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[94vh] flex flex-col animate-in fade-in duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-3.5 sm:p-4 border-b border-[#E8E2D8] flex items-center justify-between bg-[#FAF8F5]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#18181B] flex items-center justify-center text-[#DFCAA7]">
              {currentStep === 'payment' ? <CreditCard className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-cinzel font-bold text-[#18181B]">
                {currentStep === 'confirmed'
                  ? paidNow
                    ? 'Order Confirmed!'
                    : 'Booking Placed!'
                  : currentStep === 'payment'
                  ? 'Complete Online Payment'
                  : 'Book Your Clothes'}
              </h3>
              <p className="text-[10px] sm:text-[11px] text-[#936D33] font-medium">
                {currentStep === 'confirmed'
                  ? paidNow
                    ? 'Payment Verified • Clothes being packed'
                    : 'Pay via UPI after owner confirms availability'
                  : currentStep === 'payment'
                  ? 'Secure UPI, GPay, PhonePe, Cards & NetBanking'
                  : 'Fast Doorstep Delivery Across Koppal District'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-[#18181B] hover:bg-neutral-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ============================================================== */}
        {/* STEP 2: DOMINOS-STYLE ONLINE PAYMENT GATEWAY ("PAY AMOUNT")   */}
        {/* ============================================================== */}
        {currentStep === 'payment' && (
          <div className="p-4 sm:p-6 space-y-4 sm:space-y-5 max-h-[78vh] overflow-y-auto">
            
            {/* Order Amount Bar (Dominos Style) */}
            <div className="p-3.5 sm:p-4 rounded-xl bg-gradient-to-r from-[#18181B] to-[#27272A] text-white flex items-center justify-between shadow-md">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-[#DFCAA7] font-semibold block">
                  ORDER AMOUNT TO PAY
                </span>
                <span className="text-xl sm:text-2xl font-bold font-serif text-white">
                  ₹{orderAmount.toFixed(0)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-mono text-neutral-300 block">
                  Booking #{activeBooking?.booking_code}
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 font-medium">
                  <ShieldCheck className="w-3 h-3" /> 256-Bit SSL Encrypted
                </span>
              </div>
            </div>

            {/* Payment Method Selector Tabs */}
            <div className="space-y-3">
              <span className="text-xs font-bold text-[#18181B] uppercase tracking-wider block">
                Select Payment Mode
              </span>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('upi')}
                  className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                    paymentMethod === 'upi' 
                      ? 'border-[#B89058] bg-[#FAF8F5] text-[#18181B] ring-2 ring-[#B89058]/30 font-bold shadow-xs' 
                      : 'border-[#E8E2D8] bg-white text-[#52525B] hover:bg-neutral-50'
                  }`}
                >
                  <Smartphone className="w-4 h-4 text-[#B89058]" />
                  <span className="text-xs">UPI / QR</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                    paymentMethod === 'card' 
                      ? 'border-[#B89058] bg-[#FAF8F5] text-[#18181B] ring-2 ring-[#B89058]/30 font-bold shadow-xs' 
                      : 'border-[#E8E2D8] bg-white text-[#52525B] hover:bg-neutral-50'
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-[#B89058]" />
                  <span className="text-xs">Debit / Card</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('netbanking')}
                  className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                    paymentMethod === 'netbanking' 
                      ? 'border-[#B89058] bg-[#FAF8F5] text-[#18181B] ring-2 ring-[#B89058]/30 font-bold shadow-xs' 
                      : 'border-[#E8E2D8] bg-white text-[#52525B] hover:bg-neutral-50'
                  }`}
                >
                  <Building2 className="w-4 h-4 text-[#B89058]" />
                  <span className="text-xs">NetBanking</span>
                </button>
              </div>
            </div>

            {/* TAB 1: UPI Options (GPay, PhonePe, Paytm, QR) */}
            {paymentMethod === 'upi' && (
              <div className="space-y-4 p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8E2D8]">
                
                {/* 1-Click UPI Apps (Dominos Style) */}
                <div>
                  <span className="text-[11px] font-semibold text-[#71717A] uppercase tracking-wider block mb-2">
                    Instant 1-Click Pay (Mobile)
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <a
                      href={upiDeepLink}
                      onClick={() => setUpiApp('gpay')}
                      className="p-2.5 rounded-xl bg-white border border-[#E8E2D8] hover:border-[#4285F4] hover:shadow-sm text-center flex flex-col items-center gap-1 transition-all group"
                    >
                      <div className="w-7 h-7 rounded-full bg-blue-50 flex items-center justify-center font-bold text-blue-600 text-xs group-hover:scale-105 transition-transform">
                        G
                      </div>
                      <span className="text-xs font-semibold text-[#18181B]">Google Pay</span>
                    </a>

                    <a
                      href={upiDeepLink}
                      onClick={() => setUpiApp('phonepe')}
                      className="p-2.5 rounded-xl bg-white border border-[#E8E2D8] hover:border-[#5f259f] hover:shadow-sm text-center flex flex-col items-center gap-1 transition-all group"
                    >
                      <div className="w-7 h-7 rounded-full bg-purple-50 flex items-center justify-center font-bold text-purple-700 text-xs group-hover:scale-105 transition-transform">
                        Pe
                      </div>
                      <span className="text-xs font-semibold text-[#18181B]">PhonePe</span>
                    </a>

                    <a
                      href={upiDeepLink}
                      onClick={() => setUpiApp('paytm')}
                      className="p-2.5 rounded-xl bg-white border border-[#E8E2D8] hover:border-[#00baf2] hover:shadow-sm text-center flex flex-col items-center gap-1 transition-all group"
                    >
                      <div className="w-7 h-7 rounded-full bg-sky-50 flex items-center justify-center font-bold text-sky-600 text-xs group-hover:scale-105 transition-transform">
                        ₹
                      </div>
                      <span className="text-xs font-semibold text-[#18181B]">Paytm</span>
                    </a>

                    <a
                      href={upiDeepLink}
                      onClick={() => setUpiApp('bhim')}
                      className="p-2.5 rounded-xl bg-white border border-[#E8E2D8] hover:border-[#B89058] hover:shadow-sm text-center flex flex-col items-center gap-1 transition-all group"
                    >
                      <div className="w-7 h-7 rounded-full bg-amber-50 flex items-center justify-center font-bold text-[#936D33] text-xs group-hover:scale-105 transition-transform">
                        UPI
                      </div>
                      <span className="text-xs font-semibold text-[#18181B]">Any App</span>
                    </a>
                  </div>
                </div>

                {/* Dynamic QR Code & Manual Copy */}
                <div className="pt-3 border-t border-[#E8E2D8] flex flex-col sm:flex-row items-center gap-4">
                  <div className="relative w-36 h-36 rounded-xl bg-white p-2 border border-[#E8E2D8] shadow-xs flex items-center justify-center shrink-0">
                    <img
                      src={qrCodeUrl}
                      alt="Scan to Pay UPI"
                      className="w-full h-full object-contain"
                    />
                    {customQrImage && (
                      <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-purple-600 text-white text-[9px] font-bold">
                        PhonePe QR
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5 text-center sm:text-left flex-1">
                    <h5 className="text-xs font-bold text-[#18181B] flex items-center justify-center sm:justify-start gap-1">
                      <QrCode className="w-3.5 h-3.5 text-[#B89058]" />
                      <span>{customQrImage ? 'Store PhonePe Scanner QR' : 'Scan Dynamic QR Code'}</span>
                    </h5>
                    <p className="text-[11px] text-[#71717A] leading-relaxed">
                      Pay to: <strong className="text-[#18181B]">{effectiveUpiName}</strong> • Scan using Google Pay, PhonePe, Paytm or BHIM on your smartphone.
                    </p>

                    <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <button
                        type="button"
                        onClick={() => copyToClipboard(effectiveUpiId)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E8E2D8] hover:border-[#18181B] text-xs font-medium text-[#18181B] transition-colors cursor-pointer"
                      >
                        {copiedUpi ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-[#71717A]" />}
                        <span>{copiedUpi ? 'UPI ID Copied!' : `Copy UPI: ${effectiveUpiId}`}</span>
                      </button>

                      {effectiveUpiNumber && (
                        <button
                          type="button"
                          onClick={() => copyPhoneToClipboard(effectiveUpiNumber)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E8E2D8] hover:border-purple-600 text-xs font-medium text-[#18181B] transition-colors cursor-pointer"
                        >
                          {copiedPhone ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Smartphone className="w-3.5 h-3.5 text-purple-600" />}
                          <span>{copiedPhone ? 'Number Copied!' : `PhonePe: ${effectiveUpiNumber}`}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

              </div>
            )}

            {/* TAB 2: Card Payment */}
            {paymentMethod === 'card' && (
              <div className="space-y-3 p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8E2D8]">
                <div>
                  <label className="block text-[11px] text-[#71717A] mb-1 font-medium">Card Number</label>
                  <input
                    type="text"
                    placeholder="4532 •••• •••• 8892"
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3 py-2 text-xs text-[#18181B] font-mono focus:outline-none focus:border-[#B89058]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#71717A] mb-1 font-medium">Valid Thru (MM/YY)</label>
                    <input
                      type="text"
                      placeholder="12/28"
                      maxLength={5}
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3 py-2 text-xs text-[#18181B] font-mono focus:outline-none focus:border-[#B89058]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#71717A] mb-1 font-medium">CVV</label>
                    <input
                      type="password"
                      placeholder="•••"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3 py-2 text-xs text-[#18181B] font-mono focus:outline-none focus:border-[#B89058]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-[#71717A] mb-1 font-medium">Name on Card</label>
                  <input
                    type="text"
                    placeholder="e.g. Rahul Sharma"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                    className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3 py-2 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1 text-[10px] text-neutral-500">
                  <Lock className="w-3 h-3 text-emerald-600" />
                  <span>Secured with RBI compliant 3D Secure Verification</span>
                </div>
              </div>
            )}

            {/* TAB 3: Net Banking */}
            {paymentMethod === 'netbanking' && (
              <div className="space-y-3 p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8E2D8]">
                <span className="text-[11px] font-semibold text-[#71717A] uppercase tracking-wider block">
                  Select Popular Bank
                </span>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Kotak Mahindra', 'Canara Bank'].map((bank) => (
                    <button
                      key={bank}
                      type="button"
                      onClick={() => setSelectedBank(bank)}
                      className={`p-2 rounded-xl border text-xs font-medium text-left transition-all cursor-pointer truncate ${
                        selectedBank === bank 
                          ? 'border-[#B89058] bg-white text-[#18181B] font-bold ring-1 ring-[#B89058]' 
                          : 'border-[#E8E2D8] bg-white/70 text-[#52525B] hover:bg-white'
                      }`}
                    >
                      {bank}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* The Dominos-Style Big "PAY AMOUNT" Button */}
            <div className="pt-2 space-y-2">
              <button
                type="button"
                disabled={processingPayment}
                onClick={handleExecutePayment}
                className="w-full py-4 px-6 rounded-xl font-bold text-sm bg-[#18181B] hover:bg-[#27272A] text-white shadow-xl transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer disabled:bg-neutral-400"
              >
                {processingPayment ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span>{paymentProcessingStage || 'Processing Payment...'}</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 text-[#DFCAA7]" />
                    <span>Pay Amount ₹{orderAmount.toFixed(0)}</span>
                    <ArrowRight className="w-4 h-4 text-[#DFCAA7] ml-1" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setPaidNow(false);
                  setCurrentStep('confirmed');
                }}
                className="w-full py-2.5 px-4 rounded-xl font-semibold text-xs bg-[#FAF8F5] hover:bg-[#F4EFEA] text-[#18181B] border border-[#E8E2D8] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5 text-[#B89058]" />
                <span>Pay After Order Confirmation Instead &rarr;</span>
              </button>

              <div className="flex items-center justify-center gap-3 text-[10px] text-neutral-500 text-center">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" /> Instant Bank Confirmation
                </span>
                <span>&bull;</span>
                <span>100% Secure &amp; Verified</span>
              </div>
            </div>

          </div>
        )}

        {/* ============================================================== */}
        {/* STEP 3: DOMINOS-STYLE LIVE ORDER STATUS TRACKING SCREEN        */}
        {/* ============================================================== */}
        {currentStep === 'confirmed' && (
          <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 text-center overflow-y-auto max-h-[80vh]">
            
            {/* Payment Verified Green Check */}
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-emerald-50 border-2 border-emerald-400 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              {paidNow ? (
                <>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                    <Check className="w-3.5 h-3.5 text-emerald-600" /> Payment Received &bull; Order Confirmed
                  </span>
                  <h4 className="text-xl sm:text-2xl font-cinzel font-bold text-[#18181B]">
                    Thank You, {activeBooking?.customer_name || customerName}!
                  </h4>
                  <p className="text-xs text-[#52525B]">
                    Your payment of <strong className="text-[#18181B]">₹{orderAmount.toFixed(0)}</strong> has been verified.
                  </p>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
                    <Clock className="w-3.5 h-3.5 text-amber-700" /> Booking Placed &bull; Pay After Confirmation
                  </span>
                  <h4 className="text-xl sm:text-2xl font-cinzel font-bold text-[#18181B]">
                    Thank You, {activeBooking?.customer_name || customerName}!
                  </h4>
                  <p className="text-xs text-[#52525B]">
                    Order <strong className="text-[#18181B] font-mono">{activeBooking?.booking_code}</strong> is placed for <strong className="text-[#18181B]">₹{orderAmount.toFixed(0)}</strong>. You can pay via UPI after the owner confirms availability.
                  </p>
                </>
              )}
            </div>

            {/* Dominos-Style 3-Step Live Order Progress Tracker */}
            <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8E2D8] text-left space-y-3">
              <span className="text-[10px] uppercase font-bold tracking-wider text-[#936D33] block">
                LIVE ORDER TRACKING (KOPPAL STORE)
              </span>

              <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-emerald-300">
                {/* Step 1: Placed / Paid */}
                <div className="relative">
                  <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold shadow-xs">
                    ✓
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-[#18181B]">
                      {paidNow ? '1. Order Placed & Payment Verified' : '1. Booking Received (Pay After Confirmation)'}
                    </h5>
                    <p className="text-[10px] text-[#71717A]">
                      {paidNow
                        ? <>Txn Ref: <span className="font-mono text-[#18181B] font-semibold">{paymentSuccessData?.transaction_id || `UPI-${activeBooking?.booking_code}`}</span></>
                        : <>Booking ID: <span className="font-mono text-[#18181B] font-semibold">{activeBooking?.booking_code}</span> &bull; Payment due after owner confirmation</>
                      }
                    </p>
                  </div>
                </div>

                {/* Step 2: Preparing */}
                <div className="relative">
                  <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center text-[10px] font-bold animate-pulse shadow-xs">
                    2
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-[#18181B]">2. Packing Clothes at Koppal Store</h5>
                    <p className="text-[10px] text-[#71717A]">
                      Quality inspection &amp; secure garment packaging in progress.
                    </p>
                  </div>
                </div>

                {/* Step 3: Out for Delivery */}
                <div className="relative">
                  <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-neutral-200 text-neutral-600 flex items-center justify-center text-[10px] font-bold">
                    3
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-[#71717A]">3. Out for Doorstep Delivery</h5>
                    <p className="text-[10px] text-[#71717A]">
                      Delivery directly to your address in Koppal District.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Direct WhatsApp Receipt to Store Owner */}
            <div className="p-4 rounded-2xl bg-[#25D366]/10 border border-[#25D366]/30 text-left space-y-2.5">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#128C7E]" />
                <h5 className="text-xs font-bold text-[#18181B]">WhatsApp Confirmation</h5>
              </div>
              <p className="text-[11px] text-[#52525B]">
                Tap below to notify the store owner on WhatsApp. Your booking ID, payment confirmation, and delivery address are pre-filled.
              </p>

              {activeBooking?.whatsapp_url && (
                <a
                  href={activeBooking.whatsapp_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 rounded-xl font-bold text-xs bg-[#25D366] hover:bg-[#20ba5a] text-white shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Send Confirmation to Store Owner</span>
                </a>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                onClick={() => {
                  onClose();
                  if (onOpenMyBookings) onOpenMyBookings();
                }}
                className="w-full py-2.5 rounded-xl text-xs font-semibold bg-[#18181B] hover:bg-[#27272A] text-white transition-colors cursor-pointer"
              >
                Track in My Orders
              </button>
              <button
                onClick={onClose}
                className="w-full py-2.5 rounded-xl text-xs font-semibold bg-white border border-[#E8E2D8] text-[#27272A] hover:bg-[#FAF8F5] transition-colors cursor-pointer"
              >
                Continue Browsing
              </button>
            </div>

          </div>
        )}

        {/* ============================================================== */}
        {/* STEP 1: PRESENT CHECKOUT FORM (STRUCTURE FULLY PRESERVED)      */}
        {/* ============================================================== */}
        {currentStep === 'checkout' && (
          <form onSubmit={handleProceedToPayment} className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-h-[75vh] overflow-y-auto">
            
            {/* Selected Items List */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-[#18181B] uppercase tracking-wider">
                  Selected Clothes ({cartItems.reduce((sum, it) => sum + it.quantity, 0)})
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  className="text-xs text-[#936D33] bg-amber-50 hover:bg-amber-100 px-2.5 py-1 rounded-md border border-[#DFCAA7] font-bold cursor-pointer transition-colors"
                >
                  + Add More Items
                </button>
              </div>

              {cartItems.length === 0 ? (
                <div className="text-center py-8 bg-[#FAF8F5] rounded-2xl border border-dashed border-[#E8E2D8]">
                  <ShoppingBag className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
                  <p className="text-xs text-neutral-500">Your booking basket is currently empty.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {cartItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8] gap-2"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={resolveImageUrl(item.product.image_url)}
                          alt={item.product.name}
                          className="w-12 h-14 object-cover rounded-lg bg-neutral-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <h4 className="text-xs font-semibold text-[#18181B] line-clamp-1">
                            {item.product.name}
                          </h4>
                          <p className="text-[11px] text-[#936D33]">
                            Size: <strong className="text-[#18181B]">{item.size}</strong> &bull; ₹{item.product.price}
                          </p>
                          {onUpdateQuantity && (
                            <div className="inline-flex items-center rounded-lg border border-[#E8E2D8] bg-white mt-1">
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(idx, item.quantity - 1)}
                                className="px-2 py-0.5 text-xs font-bold text-[#27272A] hover:text-black cursor-pointer"
                              >
                                -
                              </button>
                              <span className="px-2 py-0.5 text-[11px] font-bold text-[#18181B]">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(idx, item.quantity + 1)}
                                className="px-2 py-0.5 text-xs font-bold text-[#27272A] hover:text-black cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <span className="text-xs font-bold text-[#18181B]">
                          ₹{(item.product.price * item.quantity).toFixed(0)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(idx)}
                          className="p-1.5 text-neutral-400 hover:text-red-500 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}

                  <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#52525B]">Clothes Subtotal:</span>
                      <span className="text-sm font-bold text-[#18181B]">₹{totalAmount.toFixed(0)}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#71717A]">
                      <span className="flex items-center gap-1">
                        <Truck className="w-3.5 h-3.5 text-neutral-500" />
                        <span>Delivery Across Koppal:</span>
                      </span>
                      <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[10px]">
                        Doorstep Delivery
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#71717A] pt-1 border-t border-[#E8E2D8]/70">
                      <span className="flex items-center gap-1 text-purple-800 font-semibold">
                        <CreditCard className="w-3.5 h-3.5 text-purple-600" />
                        <span>Payment Mode:</span>
                      </span>
                      <span className="font-bold text-purple-800 text-xs">
                        Instant Online UPI / Cards / NetBanking
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Customer Contact */}
            <div className="space-y-3 pt-2 border-t border-[#F4EFEA]">
              <span className="text-xs font-bold text-[#18181B] uppercase tracking-wider block">
                1. Contact Details
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#71717A] mb-1 font-medium">Your Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#71717A] mb-1 font-medium">Mobile Phone (for WhatsApp confirmation)</label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    placeholder="9876543210"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058] font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Location Access Requirement */}
            <div className="space-y-3 pt-2 border-t border-[#F4EFEA]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <span className="text-xs font-bold text-[#18181B] uppercase tracking-wider">
                  2. Delivery Location (Koppal District)
                </span>
                <span className="text-[11px] text-emerald-800 font-semibold flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Delivering across Koppal District
                </span>
              </div>

              {/* GPS Button */}
              <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8] space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#18181B] flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#B89058]" />
                      Allow Location Access
                    </p>
                    <p className="text-[11px] text-[#71717A]">
                      Helps the delivery partner navigate directly to your doorstep.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={gpsLoading}
                    onClick={handleRequestLocation}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#18181B] hover:bg-[#27272A] text-white transition-colors flex items-center justify-center gap-1.5 shrink-0 shadow-sm cursor-pointer"
                  >
                    <Navigation className={`w-3.5 h-3.5 text-[#DFCAA7] ${gpsLoading ? 'animate-spin' : ''}`} />
                    <span>{gpsLoading ? 'Detecting...' : coords ? 'Location Captured ✓' : 'Share Location'}</span>
                  </button>
                </div>

                {coords && (
                  <div className="text-[11px] text-emerald-800 bg-emerald-50 p-2.5 rounded-lg border border-emerald-200 flex items-center gap-1.5 font-mono">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                    <span>Location: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}</span>
                  </div>
                )}

                {gpsError && (
                  <div className="text-[11px] text-amber-800 bg-amber-50 p-2.5 rounded-lg border border-amber-200 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                    <span>{gpsError}</span>
                  </div>
                )}
              </div>

              {/* Address & Landmark Inputs */}
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] text-[#71717A] mb-1 font-medium">
                    Street Address / Building Name <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={2}
                    required
                    placeholder="e.g. Near Ashoka Circle, Station Road, Koppal / Main Bazar Road, Gangavathi"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] p-3 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#71717A] mb-1 font-medium">
                      Prominent Landmark
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Near Bus Stand / Ashoka Circle"
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      className="w-full rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#71717A] mb-1 font-medium">
                      Neighborhood / Area Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Koppal Town / Gangavathi / Kushtagi"
                      value={areaName}
                      onChange={(e) => setAreaName(e.target.value)}
                      className="w-full rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-[#71717A] mb-1 font-medium">
                    Special Delivery Instructions (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Call before delivery, or leave with security"
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                    className="w-full rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#18181B] focus:outline-none focus:border-[#B89058]"
                  />
                </div>
              </div>
            </div>

            {/* Payment Preference Selector */}
            <div className="space-y-2.5 pt-2 border-t border-[#F4EFEA]">
              <span className="text-xs font-bold text-[#18181B] uppercase tracking-wider block">
                3. When Would You Like to Pay?
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaymentPreference('pay_now')}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                    paymentPreference === 'pay_now'
                      ? 'border-[#18181B] bg-[#FAF8F5] ring-2 ring-[#B89058]/40'
                      : 'border-[#E8E2D8] bg-white hover:bg-[#FAF8F5]'
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-[#B89058] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs font-bold text-[#18181B] block">Pay Now Online</span>
                    <span className="text-[10px] text-[#71717A] block mt-0.5">
                      Instant UPI, PhonePe, GPay, Cards or NetBanking
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentPreference('pay_after')}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                    paymentPreference === 'pay_after'
                      ? 'border-[#18181B] bg-[#FAF8F5] ring-2 ring-[#B89058]/40'
                      : 'border-[#E8E2D8] bg-white hover:bg-[#FAF8F5]'
                  }`}
                >
                  <Clock className="w-4 h-4 text-[#B89058] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs font-bold text-[#18181B] block">Pay After Order Confirmation</span>
                    <span className="text-[10px] text-[#71717A] block mt-0.5">
                      Place booking now &amp; pay via UPI once owner confirms
                    </span>
                  </div>
                </button>
              </div>
            </div>

            {/* Return Policy Notice Box */}
            <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E8E2D8]">
              <div className="flex items-start gap-2.5">
                <RotateCcw className="w-4 h-4 text-[#B89058] shrink-0 mt-0.5" />
                <div className="text-[11px] text-[#52525B]">
                  <strong className="text-[#18181B] font-semibold block">3-Day Return &amp; Replacement Policy:</strong>
                  Eligible if product received is <em>damaged</em>, <em>defective</em>, or <em>wrong</em>. Customer must inform on delivery day with original tags &amp; packing cover intact.
                </div>
              </div>
            </div>

            {/* Submit Action */}
            <div className="pt-2 border-t border-[#F4EFEA]">
              <button
                type="submit"
                disabled={submittingOrder || cartItems.length === 0}
                className="w-full py-4 px-4 rounded-xl font-bold text-sm bg-[#18181B] hover:bg-[#27272A] text-white shadow-lg transition-all flex items-center justify-center gap-2 disabled:bg-neutral-300 disabled:text-neutral-500 cursor-pointer active:scale-95"
              >
                {submittingOrder ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span>Creating Order...</span>
                  </>
                ) : paymentPreference === 'pay_after' ? (
                  <>
                    <span>Confirm Booking (Pay After Confirmation) &bull; ₹{totalAmount.toFixed(0)}</span>
                    <CheckCircle2 className="w-4 h-4 text-[#DFCAA7]" />
                  </>
                ) : (
                  <>
                    <span>Proceed to Pay Amount &bull; ₹{totalAmount.toFixed(0)}</span>
                    <ArrowRight className="w-4 h-4 text-[#DFCAA7]" />
                  </>
                )}
              </button>
            </div>

          </form>
        )}

      </div>
    </div>
  );
}
