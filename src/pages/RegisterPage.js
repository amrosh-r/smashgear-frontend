import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";

const OTP_BG =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuDk6luc48HhmtSoLMPxdip6OyEA5MnZK_kWEF3NWehQuc9rAGdz6H1-BnImUrZ2I64x6fHqkp1jd2cGuRKBOkIy1Mm-aIMF4lpNm7ol-9TZQnbeQOX9DNne9FnI7Sz32b6kj-khCaT1FoZ5wp0qLz5CU0a9jIsVttaRui5i3mXwJoU8gf0Kr2SuX3pXxFiUhyljCp7kARODEGCUgV8WSmt0thqttOqXoDR_1eXLSKc";

const STRONG_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/;

const formatSeconds = (totalSec) => {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

const RegisterPage = () => {
  const [step, setStep] = useState("REGISTER");
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [expiryLeft, setExpiryLeft] = useState(0);
  const [resendLeft, setResendLeft] = useState(0);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  const digitRefs = useRef([]);
  const { saveSession } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (expiryLeft <= 0 && resendLeft <= 0) return;
    const timer = setInterval(() => {
      setExpiryLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setResendLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [expiryLeft, resendLeft]);

  const applyOtpMeta = (meta) => {
    const now = Date.now();
    const expMs = meta?.expires_at
      ? new Date(meta.expires_at).getTime()
      : now + 2 * 60 * 1000;
    setExpiryLeft(Math.max(0, Math.floor((expMs - now) / 1000)));
    setResendLeft(Number(meta?.resend_after_sec ?? 60));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nextValue =
      name === "phone" ? value.replace(/\D/g, "").slice(0, 10) : value;
    setForm((prev) => ({ ...prev, [name]: nextValue }));
    setError("");
  };

  const validateRegister = () => {
    if (form.full_name.trim().length < 2) {
      return "Full name must be at least 2 characters.";
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      return "Enter a valid email address.";
    }
    if (!/^[6-9][0-9]{9}$/.test(form.phone.trim())) {
      return "Enter a valid 10-digit Indian mobile number.";
    }
    if (!STRONG_PASSWORD_REGEX.test(form.password)) {
      return "Password must be at least 8 characters and include 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character (@$!%*?&#).";
    }
    return "";
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");

    const validationErr = validateRegister();
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setLoading(true);
    try {
      const { data } = await axiosClient.post("/auth/register", {
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });

      applyOtpMeta(data.data);
      setOtpDigits(["", "", "", "", "", ""]);
      setInfo(data.message || "6-digit security token sent to your email.");
      setStep("OTP");
      setTimeout(() => digitRefs.current[0]?.focus(), 80);
    } catch (err) {
      const detail = err.response?.data?.errors?.[0]?.message;
      setError(detail || err.response?.data?.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setError("");
    setInfo("");
    if (!credentialResponse?.credential) {
      setError("Google sign-in token was missing.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await axiosClient.post("/auth/google", {
        credential: credentialResponse.credential,
      });

      saveSession(data.token, data.user);
      if (String(data.user?.role || "").toUpperCase() === "ADMIN") {
        navigate("/admin/users", { replace: true });
      } else {
        navigate("/", { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || "Google sign-in failed.");
    } finally {
      setLoading(false);
    }
  };

  const submitOtpCode = async (code) => {
    if (loading || expiryLeft === 0) return;
    setError("");

    if (!/^\d{6}$/.test(code)) {
      setError("Enter the complete 6-digit security token.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await axiosClient.post("/auth/verify-registration-otp", {
        email: form.email.trim(),
        otp: code,
      });

      saveSession(data.token, data.user);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleDigitChange = (idx, raw) => {
    const clean = raw.replace(/\D/g, "");
    setError("");

    if (clean.length > 1) {
      const pasted = clean.slice(0, 6).split("");
      const next = ["", "", "", "", "", ""];
      pasted.forEach((ch, i) => {
        next[i] = ch;
      });
      setOtpDigits(next);
      const focusIdx = Math.min(pasted.length, 5);
      digitRefs.current[focusIdx]?.focus();

      const joined = next.join("");
      if (/^\d{6}$/.test(joined)) {
        submitOtpCode(joined);
      }
      return;
    }

    const next = [...otpDigits];
    next[idx] = clean;
    setOtpDigits(next);

    if (clean && idx < 5) {
      digitRefs.current[idx + 1]?.focus();
    }

    const joined = next.join("");
    if (/^\d{6}$/.test(joined)) {
      submitOtpCode(joined);
    }
  };

  const handleDigitKeyDown = (idx, e) => {
    if (e.key === "Backspace" && !otpDigits[idx] && idx > 0) {
      digitRefs.current[idx - 1]?.focus();
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    await submitOtpCode(otpDigits.join(""));
  };

  const handleResendOtp = async () => {
    if (resendLeft > 0) return;
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const { data } = await axiosClient.post("/auth/resend-otp", {
        email: form.email.trim(),
      });
      applyOtpMeta(data.data);
      setOtpDigits(["", "", "", "", "", ""]);
      setInfo(data.message || "A fresh 6-digit OTP has been sent.");
      setTimeout(() => digitRefs.current[0]?.focus(), 80);
    } catch (err) {
      setError(err.response?.data?.message || "Could not resend OTP.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-obsidian flex flex-col lg:flex-row overflow-x-hidden">
      <section className="relative w-full lg:w-1/2 min-h-[420px] lg:min-h-screen flex flex-col justify-between p-8 sm:p-12 lg:p-16 overflow-hidden border-b lg:border-b-0 lg:border-r border-card-border/70">
        <div className="absolute inset-0 z-0">
          <img
            src={OTP_BG}
            alt="Dark badminton court arena"
            className="w-full h-full object-cover object-center scale-105 brightness-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/80 to-obsidian/50" />
          <div className="absolute inset-0 bg-gradient-to-r from-obsidian/90 via-obsidian/50 to-transparent" />
        </div>

        <header className="relative z-10 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-surface-card/90 border border-lime/50 flex items-center justify-center">
              <span className="material-symbols-outlined text-lime text-xl">sports_tennis</span>
            </div>
            <div>
              <div className="text-xl font-extrabold text-white tracking-tight flex items-center gap-1.5">
                SmashGear
                <span className="w-1.5 h-1.5 rounded-full bg-lime" />
              </div>
              <div className="text-[9px] font-bold tracking-[0.2em] text-neutral-400 uppercase">
                PREMIUM COURT GEAR
              </div>
            </div>
          </Link>

          <Link
            to="/"
            className="text-xs font-bold uppercase tracking-wider text-neutral-300 hover:text-lime transition-colors"
          >
            ← Storefront
          </Link>
        </header>

        <div className="relative z-10 max-w-lg mt-auto pt-12">
          <div className="flex flex-wrap gap-2 mb-5">
            {["RACKETS", "GRIPS", "SHOES", "ACCESSORIES"].map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-card/80 border border-card-border text-[11px] font-semibold text-neutral-200"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-lime" />
                {tag}
              </span>
            ))}
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.12]">
            {step === "REGISTER" ? "Gear up for the court." : "Verify your court access."}
          </h1>
          <p className="mt-4 text-sm sm:text-base text-neutral-400 leading-relaxed font-body">
            {step === "REGISTER"
              ? "Create your account to access pro-grade gear, tailored court services, and our badminton community."
              : "Enter the 6-digit security code sent to your email to activate your account and unlock your terminal."}
          </p>

          <div className="mt-8 pt-4 border-t border-card-border/60 flex items-center justify-between text-[11px] font-mono text-neutral-400 uppercase">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-lime inline-block" />
              SMASHGEAR ARENA · COURT IX
            </span>
            <span>PRIVATE ACCESS ONLY</span>
          </div>
        </div>
      </section>

      <section className="w-full lg:w-1/2 bg-obsidian flex items-center justify-center p-6 sm:p-10 lg:p-16 relative">
        <div className="w-full max-w-[460px] bg-surface-card border border-card-border rounded-[20px] p-7 sm:p-9 shadow-2xl relative z-10">
          <div className="flex items-center justify-between mb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-obsidian border border-card-border text-xs font-semibold text-neutral-300">
              <span className="material-symbols-outlined text-[15px] text-lime">verified_user</span>
              <span>Secure Terminal</span>
            </div>
            <span className="text-xs font-mono text-neutral-400">
              {step === "REGISTER" ? "Step 1 of 2" : "Step 2 of 2"}
            </span>
          </div>

          <h2 className="text-2xl font-extrabold text-white tracking-tight mb-1.5">
            {step === "REGISTER" ? "Create Account" : "Enter verification code"}
          </h2>

          {step === "REGISTER" ? (
            <p className="text-sm text-neutral-400 mb-6 font-body">
              Fill in your details to receive a 6-digit OTP.
            </p>
          ) : (
            <div className="mb-6 flex items-center flex-wrap gap-1.5 text-sm text-neutral-400">
              <span>We sent a 6-digit code to</span>
              <span className="text-white font-semibold">{form.email}</span>
              <button
                type="button"
                onClick={() => {
                  setStep("REGISTER");
                  setError("");
                }}
                className="text-xs text-lime hover:underline ml-1 font-semibold"
              >
                Edit
              </button>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs font-medium">
              {error}
            </div>
          )}
          {info && (
            <div className="mb-4 p-3 rounded-xl bg-lime/10 border border-lime/40 text-lime-bright text-xs font-medium">
              {info}
            </div>
          )}

          {step === "REGISTER" ? (
            <>
              <form onSubmit={handleRegister} className="space-y-4" noValidate>
                <div>
                  <label className="block text-[11px] font-bold tracking-widest text-neutral-300 uppercase mb-1.5">
                    FULL NAME
                  </label>
                  <input
                    type="text"
                    name="full_name"
                    value={form.full_name}
                    onChange={handleChange}
                    placeholder="Your full name"
                    className="w-full bg-white text-neutral-900 placeholder:text-neutral-400 font-medium px-4 py-3 rounded-xl border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-lime text-sm"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold tracking-widest text-neutral-300 uppercase mb-1.5">
                    EMAIL ADDRESS
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    className="w-full bg-white text-neutral-900 placeholder:text-neutral-400 font-medium px-4 py-3 rounded-xl border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-lime text-sm"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold tracking-widest text-neutral-300 uppercase mb-1.5">
                    PHONE NUMBER (10-DIGIT)
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    name="phone"
                    maxLength={10}
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="9876543210"
                    className="w-full bg-white text-neutral-900 placeholder:text-neutral-400 font-medium px-4 py-3 rounded-xl border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-lime text-sm"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold tracking-widest text-neutral-300 uppercase mb-1.5">
                    PASSWORD
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      placeholder="Min 8 chars, A-Z, a-z, 0-9 & symbol"
                      className="w-full bg-white text-neutral-900 placeholder:text-neutral-400 font-medium px-4 py-3 pr-11 rounded-xl border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-lime text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label="Toggle password visibility"
                      className="absolute right-3.5 text-neutral-500 hover:text-neutral-900 p-1"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {showPassword ? "visibility_off" : "visibility"}
                      </span>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 bg-lime hover:bg-lime-hover disabled:opacity-60 text-black font-extrabold py-3.5 px-6 rounded-full transition-all text-sm shadow-[0_0_25px_-4px_rgba(149,225,22,0.45)]"
                >
                  {loading ? "Sending OTP..." : "Continue to OTP →"}
                </button>
              </form>

              {/* Google Sign-Up */}
              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-card-border/80" />
                <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
                  OR
                </span>
                <div className="h-px flex-1 bg-card-border/80" />
              </div>

              <div className="flex justify-center">
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={() =>
                    setError("Google sign-in was cancelled or failed.")
                  }
                  theme="filled_black"
                  shape="pill"
                  text="signup_with"
                  width="380"
                />
              </div>
            </>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-6" noValidate>
              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-obsidian border border-card-border text-xs font-mono">
                <span className="text-neutral-400">TOKEN EXPIRY</span>
                <span className={expiryLeft > 0 ? "text-lime-bright font-bold" : "text-red-400 font-bold"}>
                  {expiryLeft > 0 ? formatSeconds(expiryLeft) : "EXPIRED"}
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-400 mb-2.5">
                  6-DIGIT SECURITY TOKEN
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        digitRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={digit}
                      onChange={(e) => handleDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                      aria-label={`OTP digit ${idx + 1}`}
                      className="w-full h-13 sm:h-14 bg-obsidian border border-card-border rounded-xl text-center text-xl font-bold font-mono text-white focus:outline-none focus:border-lime focus:ring-1 focus:ring-lime"
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || expiryLeft === 0}
                className="w-full bg-lime hover:bg-lime-hover disabled:opacity-50 text-black font-extrabold py-3.5 px-6 rounded-full transition-all text-sm shadow-[0_0_25px_-4px_rgba(149,225,22,0.45)]"
              >
                {loading ? "Verifying..." : "Verify & Activate Account →"}
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={loading || resendLeft > 0}
                  className="font-semibold text-lime hover:underline disabled:text-neutral-500 disabled:no-underline"
                >
                  {resendLeft > 0 ? `Resend in ${resendLeft}s` : "Resend OTP"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStep("REGISTER");
                    setError("");
                  }}
                  className="text-neutral-400 hover:text-white underline"
                >
                  Change email
                </button>
              </div>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-card-border/60 text-center text-xs text-neutral-400">
            Already have an account?
            <Link to="/login" className="text-lime font-bold ml-1.5 hover:underline">
              Sign in →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default RegisterPage;