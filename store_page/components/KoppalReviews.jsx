import React, { useState, useEffect, useRef } from 'react';
import { 
  Star, ChevronDown, Edit3, Eye, Camera, Send, X, 
  CheckCircle2, AlertCircle, MessageSquare, ChevronRight 
} from 'lucide-react';
import { fetchReviews, submitReview, uploadReviewPhoto } from '../api';
import AllReviewsModal from './AllReviewsModal';

export default function KoppalReviews({ currentUser, onOpenAuth }) {
  const [reviews, setReviews] = useState([]);
  const [isAllReviewsModalOpen, setIsAllReviewsModalOpen] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [showAddReview, setShowAddReview] = useState(false);

  // Form State
  const [formName, setFormName] = useState(currentUser?.name || '');
  const [formArea, setFormArea] = useState('');
  const [formRating, setFormRating] = useState(5);
  const [formText, setFormText] = useState('');
  const [formPhoto, setFormPhoto] = useState(null);
  const [formPhotoPreview, setFormPhotoPreview] = useState('');
  const [formPhotoUrl, setFormPhotoUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  // Load reviews from API
  const loadReviewsData = async () => {
    try {
      const data = await fetchReviews();
      if (data && Array.isArray(data)) {
        setReviews(data);
      }
    } catch (e) {
      console.error('Failed to load reviews:', e);
    }
  };

  useEffect(() => {
    loadReviewsData();
  }, []);

  useEffect(() => {
    if (currentUser?.name && !formName) {
      setFormName(currentUser.name);
    }
  }, [currentUser]);

  // Compute Brand Average Rating & Star Range Distribution
  const totalCount = reviews.length;
  const ratingCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let ratingSum = 0;

  reviews.forEach((r) => {
    const star = Math.min(5, Math.max(1, r.rating || 5));
    ratingCounts[star] = (ratingCounts[star] || 0) + 1;
    ratingSum += star;
  });

  const averageRating = totalCount > 0 ? (ratingSum / totalCount) : 5.0;

  const getPercentage = (count) => {
    if (totalCount === 0) return 0;
    return Math.round((count / totalCount) * 100);
  };

  // Photo upload handler
  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Photo must be under 5MB.');
      return;
    }
    setFormPhoto(file);

    const reader = new FileReader();
    reader.onload = (ev) => setFormPhotoPreview(ev.target.result);
    reader.readAsDataURL(file);

    setUploading(true);
    try {
      const res = await uploadReviewPhoto(file);
      setFormPhotoUrl(res.url || '');
    } catch (err) {
      setError(err.message || 'Photo upload failed. You can still submit without photo.');
    } finally {
      setUploading(false);
    }
  };

  // Submit review
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setError('');

    if (!formName.trim() || formName.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (!formText.trim() || formText.trim().length < 5) {
      setError('Please write a brief review message (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const newReview = await submitReview({
        customer_name: formName.trim(),
        mobile_number: currentUser?.mobile_number || null,
        rating: formRating,
        review_text: formText.trim(),
        location_area: formArea.trim() || null,
        photo_url: formPhotoUrl || null
      });

      setReviews((prev) => [newReview, ...prev]);
      setSubmitted(true);
      setFormText('');
      setFormArea('');
      setFormPhoto(null);
      setFormPhotoPreview('');
      setFormPhotoUrl('');
      setFormRating(5);
    } catch (err) {
      setError(err.message || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reviews" className="py-4 sm:py-6 bg-[#FAF8F5] border-b border-[#E8E2D8]">
      <div className="max-w-2xl mx-auto px-3 sm:px-6">
        
        {/* Minimized Ultra-Compact Card for Phone & Desktop */}
        <div className="bg-white rounded-2xl border border-[#E8E2D8] p-3 sm:p-4 shadow-sm transition-all">
          
          {/* Main Top Strip */}
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            
            {/* Clickable Rating Summary Button */}
            <button
              type="button"
              onClick={() => setShowBreakdown((prev) => !prev)}
              className="flex items-center gap-2 sm:gap-3 text-left group cursor-pointer hover:opacity-90 transition-opacity"
              title="Click to view rating range breakdown"
            >
              <div className="flex items-center gap-1 bg-[#FAF8F5] border border-[#E8E2D8] px-2.5 py-1 rounded-xl shadow-2xs">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                <span className="font-bold text-sm sm:text-base text-[#18181B] leading-none">
                  {averageRating.toFixed(1)}
                </span>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs sm:text-sm font-semibold text-[#18181B]">
                    {totalCount} Verified Reviews
                  </span>
                  <ChevronDown className={`w-3.5 h-3.5 text-[#936D33] transition-transform duration-200 ${showBreakdown ? 'rotate-180' : ''}`} />
                </div>
                <span className="text-[10px] text-[#71717A] block leading-tight">
                  {showBreakdown ? 'Tap to hide breakdown' : 'Tap to see ratings breakdown'}
                </span>
              </div>
            </button>

            {/* Small Action Icon/Button: Write a Review */}
            <button
              type="button"
              onClick={() => setShowAddReview((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shadow-xs cursor-pointer ${
                showAddReview
                  ? 'bg-neutral-100 text-[#18181B] border border-neutral-300'
                  : 'bg-[#B89058] hover:bg-[#A37B45] text-white active:scale-95'
              }`}
              title="Add your customer review"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{showAddReview ? 'Close' : 'Add Review'}</span>
            </button>

          </div>

          {/* RANGE BAR BREAKDOWN (Shown on click) */}
          {showBreakdown && (
            <div className="mt-3.5 pt-3 border-t border-[#E8E2D8] space-y-3 animate-fade-in">
              <div className="flex items-center justify-between text-xs text-[#18181B] font-semibold pb-1">
                <span>Rating Breakdown</span>
                <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 uppercase font-bold">
                  Verified Shoppers
                </span>
              </div>

              {/* 5 Star to 1 Star Progress Bars */}
              <div className="space-y-1.5 max-w-md mx-auto">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = ratingCounts[star] || 0;
                  const pct = getPercentage(count);
                  return (
                    <div key={star} className="flex items-center gap-2 text-xs text-[#52525B]">
                      <span className="w-12 font-medium shrink-0 text-[11px]">{star} Star</span>
                      <div className="flex-1 h-2 rounded-full bg-neutral-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            star >= 4 ? 'bg-[#B89058]' : 'bg-neutral-300'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-8 text-right font-mono text-[11px] text-[#71717A] font-medium">
                        ({count})
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* See All Reviews Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setIsAllReviewsModalOpen(true)}
                  className="w-full py-2 px-3 rounded-xl bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-semibold transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-[#DFCAA7]" />
                  <span>See All Reviews ({totalCount})</span>
                </button>
              </div>
            </div>
          )}

          {/* ADD REVIEW FORM (Shown after clicking Add Review icon/button) */}
          {showAddReview && (
            <div className="mt-3.5 pt-3 border-t border-[#E8E2D8] animate-fade-in">
              {submitted ? (
                <div className="py-4 text-center space-y-1.5">
                  <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
                  <h4 className="text-xs font-bold text-[#18181B]">Thank you for your review!</h4>
                  <p className="text-[11px] text-[#71717A]">Your feedback helps fellow Koppal shoppers.</p>
                  <div className="pt-2 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="px-3 py-1 rounded-md text-[10px] font-bold text-[#936D33] hover:underline"
                    >
                      Write another
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddReview(false)}
                      className="px-3 py-1 rounded-md text-[10px] font-semibold bg-neutral-100 hover:bg-neutral-200 text-[#18181B]"
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitReview} className="space-y-2.5">
                  <div className="flex items-center justify-between pb-1 border-b border-[#E8E2D8]">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-[#18181B]">Your Rating:</span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setFormRating(star)}
                            className="p-0.5 hover:scale-110 transition-transform cursor-pointer"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                star <= formRating
                                  ? 'text-amber-500 fill-amber-500'
                                  : 'text-neutral-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <span className="text-[10px] text-[#71717A]">Verified Feedback</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Your Name *"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      className="w-full py-1.5 px-2.5 rounded-lg border border-[#E8E2D8] text-xs text-[#18181B] placeholder-neutral-400 focus:outline-none focus:border-[#B89058]"
                      required
                    />
                    <input
                      type="text"
                      placeholder="Your Area in Koppal (Optional)"
                      value={formArea}
                      onChange={(e) => setFormArea(e.target.value)}
                      className="w-full py-1.5 px-2.5 rounded-lg border border-[#E8E2D8] text-xs text-[#18181B] placeholder-neutral-400 focus:outline-none focus:border-[#B89058]"
                    />
                  </div>

                  <textarea
                    rows={2}
                    placeholder="Describe cloth fabric, fitting, or delivery experience..."
                    value={formText}
                    onChange={(e) => setFormText(e.target.value)}
                    className="w-full py-1.5 px-2.5 rounded-lg border border-[#E8E2D8] text-xs text-[#18181B] placeholder-neutral-400 focus:outline-none focus:border-[#B89058] resize-none"
                    required
                  />

                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoChange}
                        className="hidden"
                      />
                      {formPhotoPreview ? (
                        <div className="flex items-center gap-1.5 bg-[#FAF8F5] border border-[#E8E2D8] px-2 py-0.5 rounded-md">
                          <img src={formPhotoPreview} alt="preview" className="w-4 h-4 rounded object-cover" />
                          <span className="text-[10px] text-emerald-700 font-semibold truncate max-w-[100px]">Photo attached</span>
                          <button type="button" onClick={() => { setFormPhoto(null); setFormPhotoPreview(''); setFormPhotoUrl(''); }}>
                            <X className="w-3.5 h-3.5 text-neutral-400 hover:text-red-500" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => fileRef.current?.click()}
                          disabled={uploading}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#52525B] hover:text-[#18181B] px-2.5 py-1 rounded-md border border-dashed border-[#E8E2D8] hover:border-[#B89058] transition-colors cursor-pointer"
                        >
                          <Camera className="w-3.5 h-3.5 text-[#B89058]" />
                          <span>{uploading ? 'Attaching...' : 'Add Photo'}</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || uploading}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-semibold shadow-sm active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5 text-[#DFCAA7]" />
                      <span>{submitting ? 'Submitting...' : 'Submit Review'}</span>
                    </button>
                  </div>

                  {error && (
                    <p className="text-[11px] text-red-600 mt-1">{error}</p>
                  )}
                </form>
              )}
            </div>
          )}

        </div>

      </div>

      {/* Main Full Reviews Modal */}
      <AllReviewsModal
        isOpen={isAllReviewsModalOpen}
        onClose={() => setIsAllReviewsModalOpen(false)}
        reviews={reviews}
      />
    </section>
  );
}
