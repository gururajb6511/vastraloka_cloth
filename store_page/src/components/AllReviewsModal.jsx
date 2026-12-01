import React, { useState, useEffect } from 'react';
import { X, Star, MapPin, ShieldCheck, Image as ImageIcon, Sparkles, Filter } from 'lucide-react';
import { resolveImageUrl } from '../api';

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 14) return '1 week ago';
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  return `${Math.floor(days / 30)} months ago`;
}

export default function AllReviewsModal({ isOpen, onClose, reviews = [], averageRating = 5.0, totalReviews = 0 }) {
  const [filterRating, setFilterRating] = useState('all'); // 'all', '5', '4', 'photo'
  const [activePhoto, setActivePhoto] = useState(null);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        if (activePhoto) {
          setActivePhoto(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, activePhoto, onClose]);

  // Lock body scroll when modal open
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

  const filteredReviews = reviews.filter((r) => {
    if (filterRating === 'all') return true;
    if (filterRating === 'photo') return Boolean(r.photo_url);
    return r.rating === parseInt(filterRating, 10);
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-[#FAF8F5] rounded-3xl border border-[#E8E2D8] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="p-4 sm:p-5 border-b border-[#E8E2D8] bg-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#18181B] flex items-center justify-center text-[#DFCAA7]">
              <Star className="w-5 h-5 fill-[#DFCAA7]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-cinzel text-base sm:text-lg font-bold text-[#18181B]">
                  Customer Reviews &amp; Ratings
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
                  ★ {averageRating.toFixed(1)}
                </span>
              </div>
              <p className="text-[11px] text-[#71717A]">
                Showing {filteredReviews.length} of {totalReviews} verified reviews from Koppal District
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

        {/* Filter Bar */}
        <div className="p-3 sm:px-6 bg-white border-b border-[#E8E2D8] flex items-center gap-2 overflow-x-auto scrollbar-none text-xs">
          <span className="text-neutral-400 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider shrink-0 mr-1">
            <Filter className="w-3 h-3" /> Filter:
          </span>
          <button
            onClick={() => setFilterRating('all')}
            className={`px-3 py-1.5 rounded-xl font-semibold transition-all shrink-0 ${
              filterRating === 'all'
                ? 'bg-[#18181B] text-[#DFCAA7] shadow-sm'
                : 'bg-[#FAF8F5] text-[#27272A] hover:bg-neutral-100 border border-[#E8E2D8]'
            }`}
          >
            All Reviews ({reviews.length})
          </button>
          <button
            onClick={() => setFilterRating('5')}
            className={`px-3 py-1.5 rounded-xl font-semibold transition-all shrink-0 flex items-center gap-1 ${
              filterRating === '5'
                ? 'bg-[#18181B] text-[#DFCAA7] shadow-sm'
                : 'bg-[#FAF8F5] text-[#27272A] hover:bg-neutral-100 border border-[#E8E2D8]'
            }`}
          >
            <span>5 Stars</span>
            <span className="text-[10px] opacity-80">({reviews.filter(r => r.rating === 5).length})</span>
          </button>
          <button
            onClick={() => setFilterRating('4')}
            className={`px-3 py-1.5 rounded-xl font-semibold transition-all shrink-0 flex items-center gap-1 ${
              filterRating === '4'
                ? 'bg-[#18181B] text-[#DFCAA7] shadow-sm'
                : 'bg-[#FAF8F5] text-[#27272A] hover:bg-neutral-100 border border-[#E8E2D8]'
            }`}
          >
            <span>4 Stars</span>
            <span className="text-[10px] opacity-80">({reviews.filter(r => r.rating === 4).length})</span>
          </button>
          <button
            onClick={() => setFilterRating('photo')}
            className={`px-3 py-1.5 rounded-xl font-semibold transition-all shrink-0 flex items-center gap-1 ${
              filterRating === 'photo'
                ? 'bg-[#18181B] text-[#DFCAA7] shadow-sm'
                : 'bg-[#FAF8F5] text-[#27272A] hover:bg-neutral-100 border border-[#E8E2D8]'
            }`}
          >
            <ImageIcon className="w-3 h-3" />
            <span>With Photos ({reviews.filter(r => r.photo_url).length})</span>
          </button>
        </div>

        {/* Scrollable Reviews List */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {filteredReviews.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-[#E8E2D8]">
              <Star className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
              <p className="text-xs text-neutral-500 font-medium">No reviews match this filter.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
              {filteredReviews.map((r, i) => (
                <div
                  key={r.id || i}
                  className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E8E2D8] shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2.5">
                    {/* Stars + Date */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= r.rating ? 'text-[#B89058] fill-[#B89058]' : 'text-neutral-200 fill-neutral-100'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[10px] text-neutral-400 font-medium">{timeAgo(r.created_at)}</span>
                    </div>

                    {/* Customer Photo if attached */}
                    {r.photo_url && (
                      <div className="relative rounded-xl overflow-hidden border border-[#E8E2D8] bg-neutral-100 group cursor-pointer max-h-48"
                        onClick={() => setActivePhoto(r.photo_url)}
                      >
                        <img
                          src={resolveImageUrl(r.photo_url)}
                          alt="Customer review photo"
                          className="w-full h-44 object-cover object-center group-hover:scale-105 transition-transform"
                        />
                        <span className="absolute bottom-2 right-2 text-[10px] bg-black/60 text-white px-2 py-0.5 rounded backdrop-blur-sm">
                          Click to enlarge
                        </span>
                      </div>
                    )}

                    {/* Review text */}
                    <p className="text-xs sm:text-sm text-[#27272A] leading-relaxed italic">
                      "{r.review_text}"
                    </p>
                  </div>

                  {/* Customer Footer */}
                  <div className="pt-3 border-t border-[#F0EBE3] flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-[#18181B]">{r.customer_name}</h4>
                      {r.location_area && (
                        <div className="flex items-center gap-1 text-[11px] text-[#936D33] font-medium mt-0.5">
                          <MapPin className="w-3 h-3 text-[#B89058] shrink-0" />
                          <span>{r.location_area}</span>
                        </div>
                      )}
                    </div>
                    <div className="px-2 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-semibold flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" />
                      <span>Verified</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-[#E8E2D8] bg-white flex items-center justify-between">
          <p className="text-xs text-[#71717A]">
            VASTRALOKA &bull; Koppal District Men's Fashion
          </p>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-semibold shadow-sm transition-colors"
          >
            Close
          </button>
        </div>

      </div>

      {/* Lightbox Photo Preview if Clicked */}
      {activePhoto && (
        <div
          className="fixed inset-0 z-60 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setActivePhoto(null)}
        >
          <div className="relative max-w-3xl max-h-[90vh]">
            <img src={resolveImageUrl(activePhoto)} alt="Customer product photo" className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl" />
            <button
              onClick={() => setActivePhoto(null)}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white text-black font-bold flex items-center justify-center shadow"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
