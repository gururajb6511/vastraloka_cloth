import React, { useState, useEffect } from 'react';
import { X, Search, MapPin, Calendar, Clock, Phone, MessageSquare, ExternalLink, Package } from 'lucide-react';
import { fetchUserBookings, trackBookingByCode } from '../api';

function formatDateTime(dateStr) {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    return d.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  } catch (e) {
    return dateStr;
  }
}

export default function MyBookingsModal({ isOpen, onClose, currentUser, onRequireLogin }) {
  if (!isOpen) return null;

  const [phoneInput, setPhoneInput] = useState(currentUser?.mobile_number || '');
  const [bookingCodeInput, setBookingCodeInput] = useState('');
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleTrackByCode = async (e) => {
    e.preventDefault();
    const clean = phoneInput.replace(/\D/g, '');
    if (clean.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!bookingCodeInput.trim()) {
      setError('Please enter your Booking ID (e.g. VLK-261201-123456).');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await trackBookingByCode(clean, bookingCodeInput.trim());
      setBookings(Array.isArray(data) ? data : [data]);
    } catch (err) {
      setBookings([]);
      setError(err.message || 'No matching order found.');
    } finally {
      setLoading(false);
    }
  };

  const loadBookings = async (phone) => {
    const clean = phone.replace(/\D/g, '');
    if (clean.length < 10) return;

    setLoading(true);
    setError('');
    try {
      const data = await fetchUserBookings(clean, currentUser?.token);
      setBookings(data);
      if (data.length === 0) {
        setError('No bookings found for this mobile number yet.');
      }
    } catch (err) {
      setError(err.message || 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser?.mobile_number) {
      setPhoneInput(currentUser.mobile_number);
      loadBookings(currentUser.mobile_number);
    }
  }, [currentUser]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!currentUser) {
      if (onRequireLogin) onRequireLogin();
      return;
    }
    loadBookings(phoneInput);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'NEW':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">Order Received</span>;
      case 'CONTACTED':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">Owner Contacted</span>;
      case 'CONFIRMED':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200">Confirmed / Dispatched</span>;
      case 'DELIVERED':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">Delivered</span>;
      case 'CANCELLED':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-800 border border-red-200">Cancelled</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-neutral-100 text-neutral-700">{status}</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div 
        className="relative w-full max-w-2xl bg-white border border-[#E8E2D8] rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[94vh] flex flex-col animate-in fade-in duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-3.5 sm:p-5 border-b border-[#E8E2D8] flex items-center justify-between bg-[#FAF8F5]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#18181B] flex items-center justify-center text-[#DFCAA7]">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-cinzel font-bold text-[#18181B]">My Orders & Bookings</h3>
              <p className="text-[10px] sm:text-[11px] text-[#936D33] font-medium">Track your clothing orders & delivery status</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-[#18181B] hover:bg-neutral-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-h-[75vh] overflow-y-auto">
          {!currentUser ? (
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF8F5] border border-[#E8E2D8] space-y-4">
              <form onSubmit={handleTrackByCode} className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#18181B] uppercase tracking-wider">
                    Quick Track by Booking ID
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      if (onRequireLogin) onRequireLogin();
                    }}
                    className="text-xs font-semibold text-[#936D33] hover:underline cursor-pointer"
                  >
                    Sign In for All Orders &rarr;
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="tel"
                    maxLength={10}
                    placeholder="10-digit Mobile Number"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, ''))}
                    className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3 py-2.5 text-xs font-mono text-[#18181B] focus:outline-none focus:border-[#B89058]"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Booking ID (e.g. VLK-...)"
                    value={bookingCodeInput}
                    onChange={(e) => setBookingCodeInput(e.target.value)}
                    className="w-full rounded-xl border border-[#E8E2D8] bg-white px-3 py-2.5 text-xs font-mono text-[#18181B] focus:outline-none focus:border-[#B89058]"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-[#18181B] text-[#DFCAA7] hover:bg-neutral-800 transition-colors shadow-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>{loading ? 'Searching...' : 'Track Order'}</span>
                </button>
              </form>
            </div>
          ) : (
            <div className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 border border-neutral-200 text-xs">
              <span className="text-neutral-600">
                Viewing verified orders for: <strong className="font-mono text-neutral-900">+91 {currentUser.mobile_number}</strong>
              </span>
              <button
                onClick={() => loadBookings(currentUser.mobile_number)}
                disabled={loading}
                className="px-3 py-1 rounded-lg bg-white border border-neutral-300 hover:bg-neutral-100 text-[11px] font-medium"
              >
                {loading ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8] text-center text-xs text-neutral-600">
              {error}
            </div>
          )}

          {/* Bookings List */}
          <div className="space-y-4">
            {bookings.map((b) => (
              <div
                key={b.id || b.booking_code}
                className="p-4 sm:p-5 rounded-2xl bg-[#FAF8F5] border border-[#E8E2D8] space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#936D33] px-2 py-0.5 rounded bg-amber-50 border border-amber-200">
                      {b.booking_code}
                    </span>
                    <span className="text-[11px] text-[#52525B] font-medium flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#B89058]" />
                      <span>Order Placed: {formatDateTime(b.created_at)}</span>
                    </span>
                  </div>
                  {getStatusBadge(b.status)}
                </div>

                {/* Items */}
                <div className="space-y-1.5 pt-2 border-t border-[#E8E2D8]">
                  {b.items.map((it, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs">
                      <span className="text-[#18181B] font-medium">
                        {it.product_name} <span className="text-[#936D33]">({it.size} x{it.quantity})</span>
                      </span>
                      <span className="text-neutral-700 font-mono font-semibold">
                        ₹{(it.unit_price * it.quantity).toFixed(0)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Location & Amount */}
                <div className="pt-2 border-t border-[#E8E2D8] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 text-neutral-600">
                    <MapPin className="w-3.5 h-3.5 text-[#B89058] shrink-0" />
                    <span className="truncate max-w-xs">
                      {b.location?.address || 'Sign in to view full delivery address & WhatsApp receipt'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <span className="font-bold text-[#18181B] text-sm">
                      Total: ₹{b.total_amount.toFixed(0)}
                    </span>
                  </div>
                </div>

                {/* WhatsApp Action */}
                {b.whatsapp_url && (
                  <div className="pt-2">
                    <a
                      href={b.whatsapp_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold bg-[#25D366]/10 hover:bg-[#25D366]/20 text-[#128C7E] border border-[#25D366]/30 transition-colors flex items-center justify-center gap-2"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Contact Owner on WhatsApp About This Booking</span>
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>

        </div>
      </div>
    </div>
  );
}
