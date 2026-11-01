import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Sprout, 
  Eye, 
  EyeOff, 
  Lock, 
  Mail, 
  User, 
  Phone, 
  ArrowRight, 
  ShieldCheck, 
  CheckCircle2, 
  KeyRound,
  RotateCcw
} from 'lucide-react';
import { farmImages } from '../data/mockData';

export default function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'otp'
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);

  // Form states
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('farmer@smartharvest.farm');
  const [password, setPassword] = useState('harvest2026');
  const [phone, setPhone] = useState('+91 98250 12345');
  const [otpSent, setOtpSent] = useState(false);
  const [otpValues, setOtpValues] = useState(['', '', '', '', '', '']);

  // Validation errors
  const [errors, setErrors] = useState({});

  const validate = () => {
    const newErrors = {};
    if (mode === 'signup' && !username.trim()) {
      newErrors.username = 'Please enter your full name or farmer username';
    }
    if (mode !== 'otp') {
      if (!email.trim()) {
        newErrors.email = 'Email address is required';
      } else if (!/\S+@\S+\.\S+/.test(email)) {
        newErrors.email = 'Please provide a valid email format';
      }
      if (!password) {
        newErrors.password = 'Password is required';
      } else if (password.length < 6) {
        newErrors.password = 'Password must be at least 6 characters';
      }
    } else {
      if (!phone.trim() || phone.length < 10) {
        newErrors.phone = 'Please enter a valid 10-digit mobile number';
      }
      if (otpSent && otpValues.join('').length < 6) {
        newErrors.otp = 'Please enter the complete 6-digit verification code';
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    // Simulate real auth handshake
    setTimeout(() => {
      setIsLoading(false);
      navigate('/dashboard');
    }, 1200);
  };

  const handleSendOtp = () => {
    if (!phone || phone.length < 10) {
      setErrors({ phone: 'Enter a valid phone number first' });
      return;
    }
    setErrors({});
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setOtpSent(true);
    }, 800);
  };

  const handleOtpChange = (index, value) => {
    if (value.length > 1) value = value.slice(-1);
    const updated = [...otpValues];
    updated[index] = value;
    setOtpValues(updated);

    // Auto-focus next input
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-input-${index + 1}`);
      if (nextInput) nextInput.focus();
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 sm:p-6 overflow-hidden">
      {/* ── Full-screen background photo with hands holding sprouting plant in soil ── */}
      <img
        src={farmImages.loginBg}
        alt="Hands holding sprouting plant in fertile soil with sunlight glow"
        className="absolute inset-0 w-full h-full object-cover object-center transform scale-105 filter brightness-95"
      />
      {/* Atmospheric overlays for sunlight glow & deep green hue */}
      <div className="absolute inset-0 bg-gradient-to-tr from-black/80 via-[#144717]/65 to-amber-900/30 backdrop-blur-[2px]" />

      {/* ── Top Left Logo Link ───────────────────────────────── */}
      <Link 
        to="/"
        className="absolute top-6 left-6 z-20 flex items-center gap-2.5 text-white bg-black/30 hover:bg-black/50 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/20 transition-all focus:outline-none focus:ring-2 focus:ring-[#F4B24A]"
      >
        <Sprout className="w-5 h-5 text-[#F4B24A]" />
        <span className="font-serif font-bold text-lg tracking-tight">SmartHarvest</span>
      </Link>

      {/* ── Centered White Card ───────────────────────────────── */}
      <div className="relative z-20 w-full max-w-md bg-white rounded-3xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.4)] border border-white/60 p-6 sm:p-9 transition-all">
        
        {/* Header Branding */}
        <div className="text-center space-y-2 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-[#1B5E20]/10 text-[#1B5E20] flex items-center justify-center mx-auto border border-[#4CAF50]/30 shadow-inner">
            <Sprout className="w-7 h-7" />
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2937]">
            {mode === 'signup' ? 'Join Smart Harvest' : mode === 'otp' ? 'Phone OTP Sign In' : 'Welcome Back'}
          </h2>
          <p className="text-xs sm:text-sm text-gray-500">
            {mode === 'signup' 
              ? 'Start optimizing your agricultural crop yields today' 
              : mode === 'otp'
              ? 'Fast and passwordless access using your registered phone'
              : 'Sign in to access your field telemetry & crop intelligence'}
          </p>
        </div>

        {/* ── Toggle Login | Signup Tabs ─────────────────────────── */}
        <div className="flex p-1 bg-[#F5F5F0] rounded-2xl mb-6 border border-gray-200">
          <button
            type="button"
            onClick={() => { setMode('login'); setErrors({}); }}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all duration-200 ${
              mode === 'login'
                ? 'bg-white text-[#1B5E20] shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode('signup'); setErrors({}); }}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all duration-200 ${
              mode === 'signup'
                ? 'bg-white text-[#1B5E20] shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => { setMode('otp'); setErrors({}); }}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all duration-200 ${
              mode === 'otp'
                ? 'bg-white text-[#1B5E20] shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            OTP Login
          </button>
        </div>

        {/* ── Form Body ────────────────────────────────────────── */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          
          {/* Signup Username */}
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Username / Farmer Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. Ramesh Patel"
                  className={`w-full bg-[#F5F5F0] border ${
                    errors.username ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-200'
                  } rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#1B5E20] focus:bg-white transition-all`}
                />
              </div>
              {errors.username && (
                <p className="text-red-500 text-[11px] mt-1 font-medium">{errors.username}</p>
              )}
            </div>
          )}

          {/* Email + Password Form (Login & Signup) */}
          {mode !== 'otp' && (
            <>
              {/* Email */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="farmer@smartharvest.farm"
                    className={`w-full bg-[#F5F5F0] border ${
                      errors.email ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-200'
                    } rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#1B5E20] focus:bg-white transition-all`}
                  />
                </div>
                {errors.email && (
                  <p className="text-red-500 text-[11px] mt-1 font-medium">{errors.email}</p>
                )}
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-gray-700">Password</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => setForgotPasswordOpen(true)}
                      className="text-xs font-semibold text-[#1B5E20] hover:text-[#4CAF50] transition-colors"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`w-full bg-[#F5F5F0] border ${
                      errors.password ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-200'
                    } rounded-xl pl-10 pr-11 py-2.5 text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#1B5E20] focus:bg-white transition-all`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-red-500 text-[11px] mt-1 font-medium">{errors.password}</p>
                )}
              </div>
            </>
          )}

          {/* OTP Mode Form */}
          {mode === 'otp' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Mobile Number (India)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98250 12345"
                    disabled={otpSent}
                    className="w-full bg-[#F5F5F0] border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#1B5E20] focus:bg-white disabled:opacity-60 transition-all"
                  />
                </div>
                {errors.phone && (
                  <p className="text-red-500 text-[11px] mt-1 font-medium">{errors.phone}</p>
                )}
              </div>

              {!otpSent ? (
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={isLoading}
                  className="w-full py-2.5 rounded-xl bg-[#F4B24A] hover:bg-[#e09e35] text-[#1F2937] font-bold text-xs uppercase tracking-wider transition-all duration-200 shadow-md flex items-center justify-center gap-2"
                >
                  {isLoading ? 'Sending SMS...' : 'Request 6-Digit OTP'}
                </button>
              ) : (
                <div className="space-y-3 animate-in fade-in">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-700">Enter 6-Digit Code</span>
                    <button
                      type="button"
                      onClick={() => setOtpSent(false)}
                      className="text-[11px] text-[#1B5E20] hover:underline flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" /> Change Number
                    </button>
                  </div>

                  <div className="flex justify-between gap-1.5">
                    {otpValues.map((digit, idx) => (
                      <input
                        key={idx}
                        id={`otp-input-${idx}`}
                        type="text"
                        maxLength="1"
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        className="w-11 h-12 text-center text-lg font-bold bg-[#F5F5F0] border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1B5E20] focus:bg-white transition-all"
                      />
                    ))}
                  </div>
                  {errors.otp && (
                    <p className="text-red-500 text-[11px] font-medium">{errors.otp}</p>
                  )}
                  <p className="text-[11px] text-gray-400 text-center">
                    Simulated code: enter any 6 digits (e.g. 1 2 3 4 5 6)
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ── Dark Green Full-Width Submit Button ─────────────── */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading || (mode === 'otp' && !otpSent)}
              className="w-full py-3.5 px-4 rounded-xl bg-[#1B5E20] hover:bg-[#144717] disabled:bg-gray-400 text-white font-semibold text-sm tracking-wide transition-all duration-200 shadow-md hover:shadow-lg hover:-translate-y-0.5 focus:outline-none focus:ring-4 focus:ring-[#1B5E20]/40 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>Authenticating Farm Portal...</span>
                </>
              ) : (
                <>
                  <span>
                    {mode === 'signup' 
                      ? 'Create Farmer Account' 
                      : mode === 'otp' 
                      ? 'Verify & Enter Dashboard' 
                      : 'Sign In to Dashboard'}
                  </span>
                  <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                </>
              )}
            </button>
          </div>

        </form>

        {/* Option: Login with phone OTP shortcut */}
        {mode === 'login' && (
          <div className="mt-4 pt-4 border-t border-gray-100 text-center">
            <button
              type="button"
              onClick={() => { setMode('otp'); setErrors({}); }}
              className="text-xs font-semibold text-[#1B5E20] hover:text-[#4CAF50] inline-flex items-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5 text-[#F4B24A]" />
              <span>Or sign in with Phone OTP</span>
            </button>
          </div>
        )}

        {/* Security badge footer */}
        <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-center gap-1.5 text-[11px] text-gray-400">
          <ShieldCheck className="w-3.5 h-3.5 text-[#4CAF50]" />
          <span>Encrypted Agritech Cloud Portal • 256-bit TLS</span>
        </div>

      </div>

      {/* ── Forgot Password Modal ─────────────────────────────── */}
      {forgotPasswordOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-[#1F2937]">Reset Your Password</h3>
              <button 
                onClick={() => setForgotPasswordOpen(false)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>
            {!forgotSent ? (
              <>
                <p className="text-xs text-gray-600">
                  Enter your registered farm email address. We will send a secure password reset link.
                </p>
                <input
                  type="email"
                  defaultValue={email}
                  placeholder="farmer@smartharvest.farm"
                  className="w-full bg-[#F5F5F0] border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B5E20]"
                />
                <button
                  onClick={() => setForgotSent(true)}
                  className="w-full py-2.5 bg-[#1B5E20] text-white rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-[#144717]"
                >
                  Send Reset Link
                </button>
              </>
            ) : (
              <div className="text-center py-4 space-y-2">
                <CheckCircle2 className="w-10 h-10 text-[#4CAF50] mx-auto" />
                <p className="text-xs font-semibold text-[#1F2937]">Reset Link Dispatched</p>
                <p className="text-xs text-gray-500">Check your inbox for instructions to restore access.</p>
                <button
                  onClick={() => { setForgotSent(false); setForgotPasswordOpen(false); }}
                  className="mt-2 text-xs text-[#1B5E20] font-bold underline"
                >
                  Return to Login
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
