import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { useSignIn } from "@clerk/react/legacy";
import ThemeSelector from "../components/ThemeSelector";
import BrandLogo from "../components/BrandLogo";
import {
  Mail,
  ArrowRight,
  ShieldCheck,
  Clock,
  Send,
  AlertCircle,
  CheckCircle2
} from "lucide-react";

const forgotSchema = z.object({
  email: z.string().email("Invalid email address")
});

export default function ForgotPassword() {
  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm({ resolver: zodResolver(forgotSchema) });

  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState("");

  const navigate = useNavigate();
  const { isLoaded, signIn } = useSignIn();

  async function submitData(data) {
    if (!isLoaded) return;
    setLoading(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      await signIn.create({
        strategy: "reset_password_email_code",
        identifier: data.email
      });
      setSubmittedEmail(data.email);
      setSuccessMessage("Reset code sent! Check your inbox.");
    } catch (err) {
      setErrorMessage(
        err.errors?.[0]?.longMessage || err.errors?.[0]?.message || "Failed to process request. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-base-100 text-base-content flex flex-col font-sans transition-colors duration-200">
      {/* Top Header */}
      <header className="w-full max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        {/* Brand Logo & Name */}
        <BrandLogo to="/" />

        {/* Right Nav: Theme Toggle & Sign in Link */}
        <div className="flex items-center gap-4 text-sm font-medium">
          <ThemeSelector />
          <div className="hidden sm:flex items-center gap-1.5 text-base-content/70">
            <span>Remembered password?</span>
            <Link
              to="/login"
              className="text-primary font-bold hover:underline"
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>

      {/* Main 2-Column Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-6 md:py-12 flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-16">
        {/* LEFT COLUMN: Visual Artwork & Recovery Reassurance */}
        <div className="w-full lg:w-1/2 flex flex-col items-center lg:items-start text-center lg:text-left space-y-6">
          {/* Recovery Shield Artwork */}
          <div className="relative w-64 sm:w-72 lg:w-80 flex justify-center">
            <img
              src="/assets/forgot-shield.png"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = "/assets/forgot-shield.svg";
              }}
              alt="Account Recovery Shield"
              className="w-full h-auto object-contain"
            />
          </div>

          {/* Heading */}
          <div className="space-y-2">
            <h2 className="text-4xl sm:text-5xl font-black tracking-tight text-base-content leading-tight">
              Recover your <span className="text-primary">access.</span>
            </h2>
            <p className="text-base sm:text-lg text-base-content/70 font-normal">
              Enter your email to receive a secure password reset code.
            </p>
          </div>

          {/* Value Checklist */}
          <div className="space-y-3 pt-2 text-sm font-medium text-base-content/80 text-left">
            <div className="flex items-center gap-3">
              <ShieldCheck size={20} className="text-primary flex-shrink-0" />
              <span>Encrypted OTP code via Gmail SMTP</span>
            </div>
            <div className="flex items-center gap-3">
              <Clock size={20} className="text-primary flex-shrink-0" />
              <span>Valid for 15 minutes</span>
            </div>
            <div className="flex items-center gap-3">
              <Send size={20} className="text-primary flex-shrink-0" />
              <span>Instant delivery straight to your inbox</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Minimalist Forgot Password Form */}
        <div className="w-full lg:w-[440px] max-w-md">
          <div className="space-y-6">
            {/* Form Title & Subtitle */}
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-base-content tracking-tight">
                Forgot password?
              </h1>
              <p className="text-sm text-base-content/70">
                No worries! Enter your registered email to reset your credentials.
              </p>
            </div>

           

{/* Error Notification */}
{errorMessage && (
  <div
    role="alert"
    className="flex items-start gap-3 border-l-2 border-error px-3 py-2.5"
  >
    <AlertCircle
      size={17}
      className="mt-0.5 shrink-0 text-error"
    />

    <p className="text-sm font-medium leading-relaxed text-error">
      {errorMessage}
    </p>
  </div>
)}

{/* Success Notification */}
{successMessage && (
  <div
    role="status"
    className="space-y-5"
  >
    {/* Success Header */}
    <div className="flex items-start gap-3">
      <CheckCircle2
        size={21}
        strokeWidth={1.8}
        className="mt-0.5 shrink-0 text-primary"
      />

      <div className="min-w-0 space-y-1">
        <h3 className="text-base font-semibold tracking-tight text-base-content">
          Check your inbox
        </h3>

        <p className="text-sm leading-relaxed text-base-content/60">
          {successMessage}
        </p>
      </div>
    </div>

    {/* Email Information */}
    <div className="space-y-1 border-b border-base-content/10 pb-3">
      <p className="text-xs text-base-content/50">
        Verification email sent to
      </p>

      <p className="break-all text-sm font-medium text-base-content">
        {submittedEmail}
      </p>
    </div>

    {/* Continue Button */}
    <button
      type="button"
      onClick={() =>
        navigate(
          `/reset-password?email=${encodeURIComponent(submittedEmail)}`
        )
      }
      className="group flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-content transition-colors duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-base-100"
    >
      <span>Enter verification code</span>

      <span
        aria-hidden="true"
        className="transition-transform duration-200 group-hover:translate-x-0.5"
      >
        &rarr;
      </span>
    </button>
  </div>
)}

{/* Form Inputs — Hidden After Successful Submission */}
{!successMessage && (
  <form
    onSubmit={handleSubmit(submitData)}
    className="space-y-5"
  >
    {/* Email Address */}
    <div className="space-y-2">
      <label
        htmlFor="email"
        className="block text-sm font-semibold text-base-content"
      >
        Registered email address
      </label>

      <div className="relative">
        <Mail
          size={17}
          strokeWidth={1.7}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base-content/40"
        />

        <input
          type="email"
          id="email"
          autoComplete="email"
          placeholder="you@example.com"
          {...register("email")}
          aria-invalid={!!errors.email}
          aria-describedby={
            errors.email ? "email-error" : undefined
          }
          className="w-full rounded-lg border border-base-content/15 bg-transparent py-3 pl-10 pr-4 text-sm text-base-content outline-none transition-colors duration-200 placeholder:text-base-content/35 hover:border-base-content/30 focus:border-primary focus:ring-1 focus:ring-primary/30"
        />
      </div>

      {errors.email && (
        <p
          id="email-error"
          className="text-xs font-medium text-error"
        >
          {errors.email.message}
        </p>
      )}
    </div>

    {/* Submit Button */}
    <button
      type="submit"
      disabled={loading}
      className="group flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-content transition-colors duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-base-100 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {loading ? (
        <>
          <span className="loading loading-spinner loading-sm" />
          <span>Sending reset code...</span>
        </>
      ) : (
        <>
          <span>Send reset code</span>

          <span
            aria-hidden="true"
            className="transition-transform duration-200 group-hover:translate-x-0.5"
          >
            &rarr;
          </span>
        </>
      )}
    </button>

    {/* Supporting Text */}
    <p className="text-center text-xs leading-relaxed text-base-content/50">
      We'll send a 6-digit verification code to your registered email.
    </p>
  </form>
)}





            {/* Back to Login Link */}
            <div className="text-center text-xs text-base-content/70 pt-2 border-t border-base-300">
              <Link
                to="/login"
                className="font-bold text-primary hover:underline flex items-center justify-center gap-1"
              >
                &larr; Back to Sign in
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
