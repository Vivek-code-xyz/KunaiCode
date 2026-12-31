import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useSignIn } from "@clerk/react/legacy";
import ThemeSelector from "../components/ThemeSelector";
import BrandLogo from "../components/BrandLogo";
import {
  Mail,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle
} from "lucide-react";

const resetSchema = z
  .object({
    email: z.string().email("Invalid email address"),
    code: z
      .string()
      .min(6, "Code must be 6 digits")
      .max(6, "Code must be 6 digits"),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Must contain at least one uppercase letter")
      .regex(/[a-z]/, "Must contain at least one lowercase letter")
      .regex(/[0-9]/, "Must contain at least one number")
      .regex(/[^A-Za-z0-9]/, "Must contain at least one special character"),
    confirmPassword: z.string().min(8, "Passwords must match")
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords must match",
    path: ["confirmPassword"]
  });

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const emailFromUrl = searchParams.get("email") || "";

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors }
  } = useForm({ resolver: zodResolver(resetSchema) });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const navigate = useNavigate();
  const { isLoaded, signIn, setActive } = useSignIn();

  useEffect(() => {
    if (emailFromUrl) {
      setValue("email", emailFromUrl);
    }
  }, [emailFromUrl, setValue]);

  async function submitData(data) {
    if (!isLoaded) return;
    setLoading(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const res = await signIn.attemptFirstFactor({
        strategy: "reset_password_email_code",
        code: data.code,
        password: data.newPassword
      });
      if (res.status === "complete") {
        await setActive({ session: res.createdSessionId });
        setSuccessMessage("Password reset successfully! You are now signed in.");
      } else {
        setErrorMessage("Could not complete password reset. Please try again.");
      }
    } catch (err) {
      setErrorMessage(
        err.errors?.[0]?.longMessage || err.errors?.[0]?.message || "Failed to reset password. Please check your code."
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
            <span>Remembered credentials?</span>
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
        {/* LEFT COLUMN: Visual Artwork & Security Information */}
        <div className="w-full lg:w-1/2 flex flex-col items-center lg:items-start text-center lg:text-left space-y-6">
          {/* Reset Key Artwork */}
          <div className="relative w-64 sm:w-72 lg:w-80 flex justify-center">
            <img
              src="/assets/reset-key.png"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = "/assets/reset-key.svg";
              }}
              alt="Reset Password Key"
              className="w-full h-auto object-contain"
            />
          </div>

          {/* Heading */}
          <div className="space-y-2">
            <h2 className="text-4xl sm:text-5xl font-black tracking-tight text-base-content leading-tight">
              New password, <br />
              <span className="text-primary">fresh start.</span>
            </h2>
            <p className="text-base sm:text-lg text-base-content/70 font-normal">
              Enter the 6-digit code sent to your email and choose a strong new password.
            </p>
          </div>

          {/* Value Checklist */}
          <div className="space-y-3 pt-2 text-sm font-medium text-base-content/80 text-left">
            <div className="flex items-center gap-3">
              <ShieldCheck size={20} className="text-primary flex-shrink-0" />
              <span>Bcrypt salted encryption with 9 rounds</span>
            </div>
            <div className="flex items-center gap-3">
              <KeyRound size={20} className="text-primary flex-shrink-0" />
              <span>Instant session cache invalidation</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Minimalist Reset Password Form */}
        <div className="w-full lg:w-[440px] max-w-md">
          <div className="space-y-6">
            {/* Form Title & Subtitle */}
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-base-content tracking-tight">
                Reset your password
              </h1>
              <p className="text-sm text-base-content/70">
                Please provide your verification code and enter a new password.
              </p>
            </div>

            {/* Error Notification */}
            {errorMessage && (
              <div className="p-3 rounded-xl border border-error/40 bg-error/10 text-error text-xs font-bold flex items-center gap-2">
                <AlertCircle size={16} className="flex-shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Success Notification */}
            {successMessage && (
              <div className="p-4 rounded-xl border border-success/40 bg-success/10 text-success text-xs font-medium space-y-3">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <CheckCircle2 size={18} className="flex-shrink-0" />
                  <span>{successMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/login")}
                  className="btn btn-sm btn-primary text-white font-bold w-full rounded-lg"
                >
                  Log in with New Password &rarr;
                </button>
              </div>
            )}

            {/* Form Inputs (hidden if success) */}
            {!successMessage && (
              <form onSubmit={handleSubmit(submitData)} className="space-y-4">
                {/* Email Address */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="email"
                    className="text-xs sm:text-sm font-semibold text-base-content/90 block"
                  >
                    Email address
                  </label>
                  <div className="relative">
                    <Mail
                      size={18}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base-content/40"
                    />
                    <input
                      type="email"
                      id="email"
                      {...register("email")}
                      placeholder="you@example.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-base-300 bg-base-100 text-sm font-medium text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                    />
                  </div>
                  {errors.email && (
                    <p className="text-[11px] text-error font-medium">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                {/* 6-Digit Verification Code */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="code"
                    className="text-xs sm:text-sm font-semibold text-base-content/90 block"
                  >
                    6-digit verification code
                  </label>
                  <div className="relative">
                    <KeyRound
                      size={18}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base-content/40"
                    />
                    <input
                      type="text"
                      id="code"
                      maxLength={6}
                      {...register("code")}
                      placeholder="123456"
                      className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-base-300 bg-base-100 text-sm font-bold tracking-widest text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                    />
                  </div>
                  {errors.code && (
                    <p className="text-[11px] text-error font-medium">
                      {errors.code.message}
                    </p>
                  )}
                </div>

                {/* New Password */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="newPassword"
                    className="text-xs sm:text-sm font-semibold text-base-content/90 block"
                  >
                    New password
                  </label>
                  <div className="relative">
                    <Lock
                      size={18}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base-content/40"
                    />
                    <input
                      type={showPassword ? "text" : "password"}
                      id="newPassword"
                      {...register("newPassword")}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-base-300 bg-base-100 text-sm font-medium text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-base-content transition-colors"
                      title={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  <p className="text-[11px] text-base-content/50">
                    Min 8 chars with uppercase, lowercase, number, and symbol
                  </p>
                  {errors.newPassword && (
                    <p className="text-[11px] text-error font-medium">
                      {errors.newPassword.message}
                    </p>
                  )}
                </div>

                {/* Confirm Password */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="confirmPassword"
                    className="text-xs sm:text-sm font-semibold text-base-content/90 block"
                  >
                    Confirm new password
                  </label>
                  <div className="relative">
                    <Lock
                      size={18}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base-content/40"
                    />
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      id="confirmPassword"
                      {...register("confirmPassword")}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-base-300 bg-base-100 text-sm font-medium text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-base-content transition-colors"
                      title={
                        showConfirmPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p className="text-[11px] text-error font-medium">
                      {errors.confirmPassword.message}
                    </p>
                  )}
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 mt-2 rounded-lg bg-primary hover:bg-primary/90 text-white font-bold text-sm shadow-none transition-all flex items-center justify-center cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <span className="loading loading-spinner loading-sm"></span>
                  ) : (
                    "Reset Password"
                  )}
                </button>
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
