import React, { useState, useEffect } from 'react';
import { X, Smartphone, KeyRound, User, ArrowRight, ShieldCheck, CheckCircle2, AlertCircle, Lock } from 'lucide-react';
import { sendOTP, verifyOTP, getOTPStatus, registerCustomer, loginCustomer } from '../api';

export default function AuthModal({ isOpen, onClose, onLoginSuccess }) {
  if (!isOpen) return null;

  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register' | 'otp'
  const [step, setStep] = useState('phone'); // for OTP flow: 'phone' | 'otp' | 'name'
  const [smsOtpEnabled, setSmsOtpEnabled] = useState(false);

  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [bookingCode, setBookingCode] = useState('');
  const [needsBookingCode, setNeedsBookingCode] = useState(false);

  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [verifiedUser, setVerifiedUser] = useState(null);

  useEffect(() => {
    if (isOpen) {
      getOTPStatus().then((res) => {
        setSmsOtpEnabled(Boolean(res?.sms_otp_enabled));
      });
    }
  }, [isOpen]);

  const switchMode = (mode) => {
    setAuthMode(mode);
    setError('');
    setStep('phone');
    setNeedsBookingCode(false);
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setError('');
    const cleanNumber = mobileNumber.replace(/\D/g, '');
    if (cleanNumber.length !== 10) {
      setError('Please enter a valid 10-digit Indian mobile number');
      return;
    }
    if (!password) {
      setError('Please enter your password or PIN');
      return;
    }

    setLoading(true);
    try {
      const user = await loginCustomer(cleanNumber, password);
      localStorage.setItem('vasthralok_user', JSON.stringify(user));
      onLoginSuccess(user);
      onClose();
    } catch (err) {
      const msg = err.message || 'Invalid mobile number or password';
      setError(msg);
      if (msg.toLowerCase().includes('no account') || msg.toLowerCase().includes('no password set')) {
        // Helpful hint without forcing tab switch
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    const cleanNumber = mobileNumber.replace(/\D/g, '');
    if (cleanNumber.length !== 10) {
      setError('Please enter a valid 10-digit Indian mobile number');
      return;
    }
    if (!name.trim() || name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters)');
      return;
    }
    if (!password || password.length < 8) {
      setError('Password must be at least 8 characters and include letters and numbers');
      return;
    }

    setLoading(true);
    try {
      const user = await registerCustomer(cleanNumber, password, name.trim(), bookingCode.trim());
      localStorage.setItem('vasthralok_user', JSON.stringify(user));
      onLoginSuccess(user);
      onClose();
    } catch (err) {
      const msg = err.message || 'Could not create account';
      if (msg.toLowerCase().includes('booking id')) {
        setNeedsBookingCode(true);
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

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
      setError(err.message || 'Failed to send OTP. Please use Mobile + Password Sign In.');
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
      const user = await verifyOTP(mobileNumber, otp, '');
      setVerifiedUser(user);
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
      const user = await verifyOTP(mobileNumber, otp, name.trim());
      localStorage.setItem('vasthralok_user', JSON.stringify(user));
      onLoginSuccess(user);
      onClose();
    } catch (err) {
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
        className="relative w-full max-w-md bg-white border border-[#E8E2D8] rounded-2xl shadow-2xl p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-neutral-400 hover:text-black hover:bg-neutral-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center mb-5">
          <div className="w-11 h-11 rounded-2xl bg-[#FAF8F5] border border-[#E8E2D8] flex items-center justify-center text-[#936D33] mx-auto mb-3 shadow-sm">
            {authMode === 'otp' ? <KeyRound className="w-5 h-5 text-[#B89058]" /> : <User className="w-5 h-5 text-[#B89058]" />}
          </div>
          <h3 className="text-lg font-cinzel font-bold text-[#18181B]">
            {authMode === 'login' && 'Customer Sign In'}
            {authMode === 'register' && 'Create Customer Account'}
            {authMode === 'otp' && (step === 'otp' ? 'Verify SMS OTP' : step === 'name' ? 'Enter Your Name' : 'Sign In via SMS OTP')}
          </h3>
          <p className="text-xs text-[#52525B] mt-1">
            {authMode === 'login' && 'Sign in with your mobile number & password'}
            {authMode === 'register' && 'Create a free account to manage your orders'}
            {authMode === 'otp' && (smsOtpEnabled ? 'Enter your mobile number for SMS OTP' : 'Use Mobile + Password if SMS OTP is unavailable')}
          </p>
        </div>

        {/* Auth Mode Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8] mb-5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`py-2 rounded-lg transition-all cursor-pointer ${
              authMode === 'login' ? 'bg-[#18181B] text-[#DFCAA7] shadow-sm' : 'text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`py-2 rounded-lg transition-all cursor-pointer ${
              authMode === 'register' ? 'bg-[#18181B] text-[#DFCAA7] shadow-sm' : 'text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            New Account
          </button>
          <button
            type="button"
            onClick={() => switchMode('otp')}
            className={`py-2 rounded-lg transition-all cursor-pointer ${
              authMode === 'otp' ? 'bg-[#18181B] text-[#DFCAA7] shadow-sm' : 'text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            SMS OTP
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* TAB 1: MOBILE + PASSWORD LOGIN */}
        {authMode === 'login' && (
          <form onSubmit={handlePasswordLogin} className="space-y-4">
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
                  placeholder="9876543210"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, ''))}
                  className="w-full bg-transparent px-3 py-3 text-sm text-[#18181B] focus:outline-none placeholder-neutral-400 font-mono tracking-wide"
                  autoFocus
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#27272A] mb-1.5">
                Password / PIN <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  placeholder="Enter your PIN or password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] pl-10 pr-4 py-3 text-sm text-[#18181B] focus:outline-none focus:border-[#B89058]"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl font-semibold text-sm bg-[#18181B] hover:bg-[#27272A] text-white shadow-md transition-all flex items-center justify-center gap-2 disabled:bg-neutral-300 cursor-pointer"
            >
              <span>{loading ? 'Signing In...' : 'Sign In'}</span>
              {!loading && <ArrowRight className="w-4 h-4 text-[#DFCAA7]" />}
            </button>

            <p className="text-center text-xs text-[#71717A]">
              New customer?{' '}
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="text-[#936D33] font-semibold hover:underline cursor-pointer"
              >
                Create an account here
              </button>
            </p>
          </form>
        )}

        {/* TAB 2: REGISTER NEW ACCOUNT */}
        {authMode === 'register' && (
          <form onSubmit={handleRegister} className="space-y-4">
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
                  placeholder="9876543210"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, ''))}
                  className="w-full bg-transparent px-3 py-3 text-sm text-[#18181B] focus:outline-none placeholder-neutral-400 font-mono tracking-wide"
                  autoFocus
                  required
                />
              </div>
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
                  required
                  minLength={2}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#27272A] mb-1.5">
                Create Password (min 8 chars, letters &amp; numbers) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  placeholder="Min 8 characters (e.g. Store@2026)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] pl-10 pr-4 py-3 text-sm text-[#18181B] focus:outline-none focus:border-[#B89058]"
                  required
                  minLength={8}
                />
              </div>
            </div>

            {needsBookingCode && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                <label className="block text-xs font-semibold text-amber-900">
                  Existing Booking ID (Required to verify your number) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. VLK-261201-294567"
                  value={bookingCode}
                  onChange={(e) => setBookingCode(e.target.value)}
                  className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2.5 text-xs font-mono text-[#18181B] focus:outline-none focus:border-[#B89058]"
                  required
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl font-semibold text-sm bg-[#18181B] hover:bg-[#27272A] text-white shadow-md transition-all flex items-center justify-center gap-2 disabled:bg-neutral-300 cursor-pointer"
            >
              <span>{loading ? 'Creating Account...' : 'Create Account & Sign In'}</span>
              {!loading && <ArrowRight className="w-4 h-4 text-[#DFCAA7]" />}
            </button>
          </form>
        )}

        {/* TAB 3: SMS OTP */}
        {authMode === 'otp' && (
          <>
            {!smsOtpEnabled ? (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-3 text-xs text-amber-950">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block">SMS OTP is currently offline</strong>
                    <p className="text-amber-900/90 mt-1 leading-relaxed">
                      Automated SMS delivery requires a Fast2SMS API key configured by the store owner. Please use <strong>Sign In</strong> or <strong>New Account</strong> with your mobile number &amp; password — it works instantly!
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="w-full py-2.5 px-4 rounded-xl font-semibold text-xs bg-[#18181B] text-[#DFCAA7] hover:bg-[#27272A] transition-colors cursor-pointer"
                >
                  Continue with Mobile + Password &rarr;
                </button>
              </div>
            ) : (
              <>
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
                          placeholder="9876543210"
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
                      className="w-full py-3.5 px-4 rounded-xl font-semibold text-sm bg-[#18181B] hover:bg-[#27272A] text-white shadow-md transition-all flex items-center justify-center gap-2 disabled:bg-neutral-300"
                    >
                      {loading ? <span>Sending OTP...</span> : <><span>Get OTP on Mobile</span><ArrowRight className="w-4 h-4 text-[#DFCAA7]" /></>}
                    </button>
                  </form>
                )}

                {step === 'otp' && (
                  <form onSubmit={handleVerifyOTP} className="space-y-4">
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Verification code sent to <strong>+91 {mobileNumber}</strong>. Please check your SMS inbox.</span>
                    </div>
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
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3.5 px-4 rounded-xl font-semibold text-sm bg-[#18181B] hover:bg-[#27272A] text-white shadow-md transition-all"
                    >
                      {loading ? 'Verifying...' : 'Verify OTP →'}
                    </button>
                  </form>
                )}

                {step === 'name' && (
                  <form onSubmit={handleSaveName} className="space-y-4">
                    <input
                      type="text"
                      placeholder="e.g. Rahul Sharma"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] px-4 py-3 text-sm text-[#18181B] focus:outline-none focus:border-[#B89058]"
                      autoFocus
                      required
                      minLength={2}
                    />
                    <button
                      type="submit"
                      disabled={loading || name.trim().length < 2}
                      className="w-full py-3.5 px-4 rounded-xl font-semibold text-sm bg-[#18181B] hover:bg-[#27272A] text-white shadow-md transition-all"
                    >
                      {loading ? 'Saving...' : 'Complete Login'}
                    </button>
                  </form>
                )}
              </>
            )}
          </>
        )}

        <div className="mt-5 pt-4 border-t border-[#F4EFEA] text-center text-[11px] text-neutral-500 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Your number is used strictly for booking coordination</span>
        </div>

      </div>
    </div>
  );
}
