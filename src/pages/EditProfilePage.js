import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";

const EditProfilePage = () => {
  const { user, refreshUser } = useAuth();

  // 1. Profile Details
  const [profileForm, setProfileForm] = useState({
    full_name: "",
    phone: "",
    profile_image_url: "",
  });
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // 2. Password Update
  const [passForm, setPassForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [passMsg, setPassMsg] = useState("");
  const [passErr, setPassErr] = useState("");
  const [savingPass, setSavingPass] = useState(false);

  // 3. Email Change + OTP Verification
  const [newEmail, setNewEmail] = useState("");
  const [emailOtp, setEmailOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [resendLeft, setResendLeft] = useState(0);
  const [emailMsg, setEmailMsg] = useState("");
  const [emailErr, setEmailErr] = useState("");
  const [emailLoading, setEmailLoading] = useState(false);

  useEffect(() => {
    const loadCurrent = async () => {
      try {
        const { data } = await axiosClient.get("/users/profile");
        const p = data?.profile || user;
        if (p) {
          setProfileForm({
            full_name: p.full_name || "",
            phone: p.phone || "",
            profile_image_url: p.profile_image_url || "",
          });
        }
      } catch {
        if (user) {
          setProfileForm({
            full_name: user.full_name || "",
            phone: user.phone || "",
            profile_image_url: user.profile_image_url || "",
          });
        }
      }
    };
    loadCurrent();
  }, [user]);

  useEffect(() => {
    if (resendLeft <= 0) return;
    const t = setInterval(() => {
      setResendLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [resendLeft]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileMsg("");
    setProfileErr("");

    if (profileForm.full_name.trim().length < 2) {
      setProfileErr("Full name must be at least 2 characters.");
      return;
    }
    if (profileForm.phone && !/^[6-9][0-9]{9}$/.test(profileForm.phone.trim())) {
      setProfileErr("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    setSavingProfile(true);
    try {
      const { data } = await axiosClient.patch("/users/profile", {
        full_name: profileForm.full_name.trim(),
        phone: profileForm.phone.trim(),
        profile_image_url: profileForm.profile_image_url.trim(),
      });
      setProfileMsg(data.message || "Profile updated successfully.");
      await refreshUser();
    } catch (err) {
      const detail = err.response?.data?.errors?.[0]?.message;
      setProfileErr(
        detail || err.response?.data?.message || "Failed to update profile."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPassMsg("");
    setPassErr("");

    if (!passForm.current_password) {
      setPassErr("Current password is required.");
      return;
    }
    if (passForm.new_password.length < 8) {
      setPassErr("New password must be at least 8 characters.");
      return;
    }
    if (passForm.new_password !== passForm.confirm_password) {
      setPassErr("New passwords do not match.");
      return;
    }

    setSavingPass(true);
    try {
      const { data } = await axiosClient.patch("/users/change-password", {
        current_password: passForm.current_password,
        new_password: passForm.new_password,
      });
      setPassMsg(data.message || "Password updated successfully.");
      setPassForm({
        current_password: "",
        new_password: "",
        confirm_password: "",
      });
    } catch (err) {
      const detail = err.response?.data?.errors?.[0]?.message;
      setPassErr(
        detail || err.response?.data?.message || "Failed to update password."
      );
    } finally {
      setSavingPass(false);
    }
  };

  const handleRequestEmailOtp = async (e) => {
    e.preventDefault();
    setEmailMsg("");
    setEmailErr("");

    if (!/^\S+@\S+\.\S+$/.test(newEmail.trim())) {
      setEmailErr("Enter a valid new email address.");
      return;
    }

    setEmailLoading(true);
    try {
      const { data } = await axiosClient.post("/users/request-email-change", {
        new_email: newEmail.trim(),
      });
      setOtpSent(true);
      setResendLeft(Number(data?.data?.resend_after_sec ?? 60));
      setEmailMsg(data.message || "Verification OTP sent to your new email.");
    } catch (err) {
      const detail = err.response?.data?.errors?.[0]?.message;
      setEmailErr(
        detail || err.response?.data?.message || "Could not send email OTP."
      );
    } finally {
      setEmailLoading(false);
    }
  };

  const handleVerifyEmailOtp = async (e) => {
    e.preventDefault();
    setEmailMsg("");
    setEmailErr("");

    if (!/^\d{6}$/.test(emailOtp.trim())) {
      setEmailErr("Enter the 6-digit OTP.");
      return;
    }

    setEmailLoading(true);
    try {
      const { data } = await axiosClient.post("/users/verify-email-change", {
        new_email: newEmail.trim(),
        otp: emailOtp.trim(),
      });
      setEmailMsg(data.message || "Email address verified and updated.");
      setOtpSent(false);
      setNewEmail("");
      setEmailOtp("");
      await refreshUser();
    } catch (err) {
      const detail = err.response?.data?.errors?.[0]?.message;
      setEmailErr(
        detail || err.response?.data?.message || "OTP verification failed."
      );
    } finally {
      setEmailLoading(false);
    }
  };

  return (
    <div className="max-w-[780px] mx-auto px-5 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-lime-bright" />
            <span className="text-[11px] text-lime-bright tracking-widest uppercase font-bold">
              Security &amp; Identity
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Edit Profile Settings
          </h1>
        </div>

        <Link
          to="/profile"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-card hover:bg-surface-high border border-card-border text-xs font-bold uppercase tracking-wider text-neutral-300 hover:text-white transition-colors self-start sm:self-auto"
        >
          <span>← Back to Profile</span>
        </Link>
      </div>

      {/* 1. Profile Details */}
      <section className="p-6 sm:p-7 rounded-2xl bg-surface-card border border-card-border shadow-xl">
        <h2 className="text-lg font-extrabold text-white mb-4">
          Personal Details
        </h2>

        {profileErr && (
          <div className="mb-4 p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs">
            {profileErr}
          </div>
        )}
        {profileMsg && (
          <div className="mb-4 p-3 rounded-xl bg-lime/10 border border-lime/40 text-lime-bright text-xs">
            {profileMsg}
          </div>
        )}

        <form onSubmit={handleProfileSave} className="space-y-4" noValidate>
          <div>
            <label className="block text-[11px] font-bold tracking-widest text-neutral-400 uppercase mb-1.5">
              FULL NAME
            </label>
            <input
              type="text"
              value={profileForm.full_name}
              onChange={(e) =>
                setProfileForm((p) => ({ ...p, full_name: e.target.value }))
              }
              className="w-full bg-obsidian text-white px-4 py-3 rounded-xl border border-card-border focus:outline-none focus:border-lime text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold tracking-widest text-neutral-400 uppercase mb-1.5">
                PHONE NUMBER
              </label>
              <input
                type="tel"
                value={profileForm.phone}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, phone: e.target.value }))
                }
                placeholder="9876543210"
                className="w-full bg-obsidian text-white font-mono px-4 py-3 rounded-xl border border-card-border focus:outline-none focus:border-lime text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold tracking-widest text-neutral-400 uppercase mb-1.5">
                PROFILE IMAGE URL
              </label>
              <input
                type="url"
                value={profileForm.profile_image_url}
                onChange={(e) =>
                  setProfileForm((p) => ({
                    ...p,
                    profile_image_url: e.target.value,
                  }))
                }
                placeholder="https://example.com/avatar.jpg"
                className="w-full bg-obsidian text-white px-4 py-3 rounded-xl border border-card-border focus:outline-none focus:border-lime text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="px-6 py-2.5 rounded-full bg-lime hover:bg-lime-bright text-on-lime font-extrabold text-xs uppercase tracking-wider shadow-[0_0_16px_rgba(149,225,22,0.3)] transition-all"
          >
            {savingProfile ? "Saving..." : "Save Profile Changes"}
          </button>
        </form>
      </section>

      {/* 2. Change Password */}
      <section className="p-6 sm:p-7 rounded-2xl bg-surface-card border border-card-border shadow-xl">
        <h2 className="text-lg font-extrabold text-white mb-4">
          Change Password
        </h2>

        {passErr && (
          <div className="mb-4 p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs">
            {passErr}
          </div>
        )}
        {passMsg && (
          <div className="mb-4 p-3 rounded-xl bg-lime/10 border border-lime/40 text-lime-bright text-xs">
            {passMsg}
          </div>
        )}

        <form onSubmit={handlePasswordChange} className="space-y-4" noValidate>
          <div>
            <label className="block text-[11px] font-bold tracking-widest text-neutral-400 uppercase mb-1.5">
              CURRENT PASSWORD
            </label>
            <input
              type="password"
              value={passForm.current_password}
              onChange={(e) =>
                setPassForm((p) => ({ ...p, current_password: e.target.value }))
              }
              className="w-full bg-obsidian text-white px-4 py-3 rounded-xl border border-card-border focus:outline-none focus:border-lime text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold tracking-widest text-neutral-400 uppercase mb-1.5">
                NEW PASSWORD
              </label>
              <input
                type="password"
                value={passForm.new_password}
                onChange={(e) =>
                  setPassForm((p) => ({ ...p, new_password: e.target.value }))
                }
                placeholder="At least 8 characters"
                className="w-full bg-obsidian text-white px-4 py-3 rounded-xl border border-card-border focus:outline-none focus:border-lime text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold tracking-widest text-neutral-400 uppercase mb-1.5">
                CONFIRM NEW PASSWORD
              </label>
              <input
                type="password"
                value={passForm.confirm_password}
                onChange={(e) =>
                  setPassForm((p) => ({
                    ...p,
                    confirm_password: e.target.value,
                  }))
                }
                className="w-full bg-obsidian text-white px-4 py-3 rounded-xl border border-card-border focus:outline-none focus:border-lime text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingPass}
            className="px-6 py-2.5 rounded-full bg-lime hover:bg-lime-bright text-on-lime font-extrabold text-xs uppercase tracking-wider shadow-[0_0_16px_rgba(149,225,22,0.3)] transition-all"
          >
            {savingPass ? "Updating..." : "Update Password"}
          </button>
        </form>
      </section>

      {/* 3. Change Email with OTP */}
      <section className="p-6 sm:p-7 rounded-2xl bg-surface-card border border-card-border shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-lg font-extrabold text-white">
            Change Email Address
          </h2>
          <span className="text-xs font-mono text-neutral-400">
            Current: <strong className="text-neutral-200">{user?.email}</strong>
          </span>
        </div>

        {emailErr && (
          <div className="mb-4 p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs">
            {emailErr}
          </div>
        )}
        {emailMsg && (
          <div className="mb-4 p-3 rounded-xl bg-lime/10 border border-lime/40 text-lime-bright text-xs">
            {emailMsg}
          </div>
        )}

        <form onSubmit={handleRequestEmailOtp} className="space-y-4" noValidate>
          <div>
            <label className="block text-[11px] font-bold tracking-widest text-neutral-400 uppercase mb-1.5">
              NEW EMAIL ADDRESS
            </label>
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="newemail@example.com"
              className="w-full bg-obsidian text-white px-4 py-3 rounded-xl border border-card-border focus:outline-none focus:border-lime text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={emailLoading || (otpSent && resendLeft > 0)}
              className="px-6 py-2.5 rounded-full bg-surface-high hover:bg-lime hover:text-on-lime disabled:opacity-50 text-white border border-card-border font-extrabold text-xs uppercase tracking-wider transition-all"
            >
              {emailLoading
                ? "Sending..."
                : otpSent
                ? resendLeft > 0
                  ? `Resend OTP in ${resendLeft}s`
                  : "Resend OTP"
                : "Send Verification OTP"}
            </button>
          </div>
        </form>

        {otpSent && (
          <form
            onSubmit={handleVerifyEmailOtp}
            className="mt-5 pt-5 border-t border-card-border/70 space-y-4"
            noValidate
          >
            <div>
              <label className="block text-[11px] font-mono font-bold tracking-widest text-lime-bright uppercase mb-1.5">
                6-DIGIT VERIFICATION OTP
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={emailOtp}
                onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="000000"
                className="w-full sm:w-56 bg-obsidian text-white font-mono text-center tracking-[0.3em] text-lg px-4 py-2.5 rounded-xl border border-card-border focus:outline-none focus:border-lime"
              />
            </div>

            <button
              type="submit"
              disabled={emailLoading}
              className="px-6 py-2.5 rounded-full bg-lime hover:bg-lime-bright text-on-lime font-extrabold text-xs uppercase tracking-wider shadow-[0_0_16px_rgba(149,225,22,0.3)] transition-all"
            >
              {emailLoading ? "Verifying..." : "Verify & Update Email"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
};

export default EditProfilePage;