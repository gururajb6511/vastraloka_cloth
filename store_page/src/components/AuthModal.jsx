import React, { useState } from 'react';
import { X, Smartphone, KeyRound, User, ArrowRight, ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import { sendOTP, verifyOTP } from '../api';

export default function AuthModal({ isOpen, onClose, onLoginSuccess }) {
  if (!isOpen) return null;

  const [step, setStep] = useState('phone'); // 'phone' | 'otp' | 'name'
  const [mobileNumber, setMobileNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [verifiedUser, setVerifiedUser] = useState(null);

  const handleSendOTP = async (e) => {
    e.preventDefault();
    setError('');
    const cleanNumber = mobileNumber.replace(/\D/g, '');
    if (cleanNumber.length !== 10) {
      setError('Please enter a valid 10-digit Indian mobile number');
      return;
    }

    setLoading(true);
    try {
      await sendOTP(cleanNumber);
      setStep('otp');
    } catch (err) {
      setError(err.message || 'Failed to send OTP. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setError('');
    if (!otp || otp.trim().length < 4) {
      setError('Please enter the OTP you received on your mobile');
      return;
    }

    setLoading(true);
    try {
      // Verify with a placeholder name first; name will be collected on next step
      const user = await verifyOTP(mobileNumber, otp, '');
      setVerifiedUser(user);
      // If user already has a real name saved, pre-fill it
      if (user.name && !user.name.startsWith('Customer ')) {
        setName(user.name);
      }
      setStep('name');
    } catch (err) {
      setError(err.message || 'Invalid OTP. Please check and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveName = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }

    setLoading(true);
    try {
      // Update name on server
      const user = await verifyOTP(mobileNumber, otp, name.trim());
      localStorage.setItem('vasthralok_user', JSON.stringify(user));
      onLoginSuccess(user);
      onClose();
    } catch (err) {
      // Even if second verify fails (OTP used), just save locally with name
      const updatedUser = { ...verifiedUser, name: name.trim() };
      localStorage.setItem('vasthralok_user', JSON.stringify(updatedUser));
      onLoginSuccess(updatedUser);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div
        className="relative w-full max-w-md bg-white border border-[#E8E2D8] rounded-2xl shadow-2xl p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-neutral-400 hover:text-black hover:bg-neutral-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-2 mb-5">
          {['phone', 'otp', 'name'].map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center transition-colors ${
                step === s ? 'bg-[#18181B] text-[#DFCAA7]' :
                ['phone', 'otp', 'name'].indexOf(step) > i ? 'bg-emerald-500 text-white' : 'bg-neutral-100 text-neutral-400'
              }`}>
                {['phone', 'otp', 'name'].indexOf(step) > i ? <CheckCircle2 className="w-3.5 h-3.5" /> : i + 1}
              </div>
              {i < 2 && <div className={`w-8 h-px ${['phone', 'otp', 'name'].indexOf(step) > i ? 'bg-emerald-400' : 'bg-neutral-200'}`} />}
            </div>
          ))}
        </div>

        {/* Modal Header */}
        <div className="text-center mb-5">
          <div className="w-11 h-11 rounded-2xl bg-[#FAF8F5] border border-[#E8E2D8] flex items-center justify-center text-[#936D33] mx-auto mb-3 shadow-sm">
            {step === 'phone' && <Smartphone className="w-5 h-5 text-[#B89058]" />}
            {step === 'otp' && <KeyRound className="w-5 h-5 text-[#B89058]" />}
            {step === 'name' && <User className="w-5 h-5 text-[#B89058]" />}
          </div>
          <h3 className="text-lg font-cinzel font-bold text-[#18181B]">
            {step === 'phone' && 'Login or Sign Up'}
            {step === 'otp' && 'Verify OTP'}
            {step === 'name' && 'Enter Your Name'}
          </h3>
          <p className="text-xs text-[#52525B] mt-1">
            {step === 'phone' && 'Enter your mobile number — OTP will be sent via SMS'}
            {step === 'otp' && `OTP sent to +91 ${mobileNumber}`}
            {step === 'name' && 'Your name is required for order coordination'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: Phone Number */}
        {step === 'phone' && (
          <form onSubmit={handleSendOTP} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#27272A] mb-1.5">
                Mobile Number <span className="text-red-500">*</span>
              </label>
              <div className="relative flex rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] overflow-hidden focus-within:border-[#B89058] transition-colors">
                <span className="inline-flex items-center px-3.5 bg-neutral-100 text-xs font-semibold text-[#27272A] border-r border-[#E8E2D8]">
                  +91
                </span>
                <input
                  type="tel"
                  maxLength={10}
                  placeholder="98765 43210"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, ''))}
                  className="w-full bg-transparent px-3 py-3 text-sm text-[#18181B] focus:outline-none placeholder-neutral-400 font-mono tracking-wide"
                  autoFocus
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl font-semibold text-sm bg-[#18181B] hover:bg-[#27272A] text-white shadow-md transition-all flex items-center justify-center gap-2 disabled:bg-neutral-300 disabled:text-neutral-500"
            >
              {loading ? (
                <span>Sending OTP...</span>
              ) : (
                <>
                  <span>Get OTP on Mobile</span>
                  <ArrowRight className="w-4 h-4 text-[#DFCAA7]" />
                </>
              )}
            </button>
          </form>
        )}

        {/* STEP 2: OTP Entry */}
        {step === 'otp' && (
          <form onSubmit={handleVerifyOTP} className="space-y-4">
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Verification code sent to <strong>+91 {mobileNumber}</strong>. Please check your SMS inbox.</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#27272A] mb-1.5">
                6-Digit OTP Code <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="••••••"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                className="w-full rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] px-4 py-3 text-center text-xl tracking-[0.4em] font-mono text-[#18181B] focus:outline-none focus:border-[#B89058]"
                autoFocus
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl font-semibold text-sm bg-[#18181B] hover:bg-[#27272A] text-white shadow-md transition-all flex items-center justify-center gap-2 disabled:bg-neutral-300 disabled:text-neutral-500"
            >
              {loading ? 'Verifying...' : 'Verify OTP →'}
            </button>

            <button
              type="button"
              onClick={() => { setStep('phone'); setError(''); setOtp(''); }}
              className="w-full text-center text-xs text-neutral-500 hover:text-black pt-1"
            >
              ← Change mobile number
            </button>
          </form>
        )}

        {/* STEP 3: Compulsory Name */}
        {step === 'name' && (
          <form onSubmit={handleSaveName} className="space-y-4">
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Mobile <strong>+91 {mobileNumber}</strong> verified successfully!</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#27272A] mb-1.5">
                Your Full Name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  placeholder="e.g. Rahul Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] pl-10 pr-4 py-3 text-sm text-[#18181B] focus:outline-none focus:border-[#B89058]"
                  autoFocus
                  required
                  minLength={2}
                />
              </div>
              <p className="text-[11px] text-neutral-500 mt-1">
                Used for your booking confirmations and delivery coordination.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading || name.trim().length < 2}
              className="w-full py-3.5 px-4 rounded-xl font-semibold text-sm bg-[#18181B] hover:bg-[#27272A] text-white shadow-md transition-all flex items-center justify-center gap-2 disabled:bg-neutral-300 disabled:text-neutral-500"
            >
              {loading ? 'Saving...' : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#DFCAA7]" />
                  <span>Complete Login</span>
                </>
              )}
            </button>
          </form>
        )}

        <div className="mt-5 pt-4 border-t border-[#F4EFEA] text-center text-[11px] text-neutral-500 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Your number is used strictly for booking coordination</span>
        </div>

      </div>
    </div>
  );
}
