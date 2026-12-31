import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useSelector } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import { useSignUp } from "@clerk/react/legacy";
import ThemeSelector from "../components/ThemeSelector";
import BrandLogo from "../components/BrandLogo";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Code2,
  BarChart3,
  Target
} from "lucide-react";

const signupSchema = z
  .object({
    email: z.string().email("Invalid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Must contain at least one uppercase letter")
      .regex(/[a-z]/, "Must contain at least one lowercase letter")
      .regex(/[0-9]/, "Must contain at least one number")
      .regex(/[^A-Za-z0-9]/, "Must contain at least one special character"),
    confirmPassword: z.string().min(8, "Passwords must match")
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords must match",
    path: ["confirmPassword"]
  });

export default function Signup() {
  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm({ resolver: zodResolver(signupSchema) });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [clerkError, setClerkError] = useState("");

  const navigate = useNavigate();
  const { isLoaded, signUp } = useSignUp();
  const { isAuthenticated, error: reduxError } = useSelector((state) => state.auth);
  const loading = submitting;
  const error = clerkError || reduxError;

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/problems");
    }
  }, [isAuthenticated, navigate]);

  async function submitData(data) {
    if (!isLoaded) return;
    setSubmitting(true);
    setClerkError("");
    try {
      const derivedName = data.email.split("@")[0].replace(/[^a-zA-Z0-9]/g, "").slice(0, 20) || "Coder";
      await signUp.create({
        emailAddress: data.email,
        password: data.password,
        firstName: derivedName,
      });
      await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      navigate(`/verify-email?email=${encodeURIComponent(data.email)}`);
    } catch (err) {
      setClerkError(err.errors?.[0]?.longMessage || err.errors?.[0]?.message || "Registration failed");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleOAuthSignup(strategy) {
    if (!isLoaded) return;
    setClerkError("");
    try {
      await signUp.authenticateWithRedirect({
        strategy,
        redirectUrl: "/sso-callback",
        redirectUrlComplete: "/problems",
      });
    } catch (err) {
      setClerkError(err.errors?.[0]?.message || "Social signup failed");
    }
  }

  return (
    <div className="min-h-screen bg-base-100 text-base-content flex flex-col font-sans transition-colors duration-200">
      {/* Top Header */}
      <header className="w-full max-w-7xl mx-auto px-6 h-16 sm:h-20 flex items-center justify-between">
        {/* Brand Logo & Name */}
        <BrandLogo to="/" />

        {/* Right Nav */}
        <div className="flex items-center gap-4 text-sm font-medium font-['Inter']">
          <ThemeSelector />
          <div className="hidden sm:flex items-center gap-1.5 text-base-content/70">
            <span>Already have an account?</span>
            <Link
              to="/login"
              className="text-primary font-bold hover:underline"
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content (2-Column on Desktop, 1-Column on Mobile) */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-4 sm:py-8 md:py-12 flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-16">
        {/* LEFT COLUMN: Visual Artwork & Value Proposition (DESKTOP ONLY) */}
        <div className="hidden lg:flex w-full lg:w-1/2 flex-col items-start space-y-6 text-left">
          {/* Kunai Illustration */}
          <div className="relative w-64 sm:w-72 lg:w-80 flex justify-center">
            <img
              src="/assets/signup-kunai.png"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = "/assets/signup-kunai.svg";
              }}
              alt="KunaiCode Workspace"
              className="w-full h-auto object-contain"
            />
          </div>

          {/* Value Headline */}
          <div className="space-y-2">
            <h2 className="text-4xl sm:text-5xl font-black tracking-tight text-base-content leading-tight font-['Inter']">
              Build. Submit. <span className="text-primary">Solve.</span>
            </h2>
            <p className="text-base sm:text-lg text-base-content/70 font-normal">
              Your coding workspace starts here.
            </p>
          </div>

          {/* Value Checklist */}
          <div className="space-y-3 pt-2 text-sm font-medium text-base-content/80 text-left font-['Inter']">
            <div className="flex items-center gap-3">
              <Code2 size={20} className="text-primary flex-shrink-0" />
              <span>Practice with confidence</span>
            </div>
            <div className="flex items-center gap-3">
              <BarChart3 size={20} className="text-primary flex-shrink-0" />
              <span>Track your progress</span>
            </div>
            <div className="flex items-center gap-3">
              <Target size={20} className="text-primary flex-shrink-0" />
              <span>Keep your workflow focused</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Clean Minimalist Sign Up Form (Desktop + Mobile) */}
        <div className="w-full lg:w-[440px] max-w-md mx-auto">
          <div className="space-y-6">
            {/* Form Title & Subtitle */}
            <div className="space-y-1.5">
              <h1 className="text-3xl sm:text-4xl font-extrabold text-base-content tracking-tight font-['Inter']">
                Create your <span className="text-primary font-bold">account</span>
              </h1>
              <p className="text-sm text-base-content/70">
                Get started with KunaiCode &mdash; it&rsquo;s free.
              </p>
            </div>

            {/* Error Notification */}
            {error && (
              <div className="p-3 rounded-xl border border-error/40 bg-error/10 text-error text-xs font-bold flex items-center gap-2 font-['Inter']">
                <AlertCircle size={16} className="flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit(submitData)} className="space-y-4">
              {/* Email Address */}
              <div className="space-y-1.5">
                <label
                  htmlFor="email"
                  className="text-xs sm:text-sm font-semibold text-base-content/90 block font-['Inter']"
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
                    className="w-full pl-10 pr-4 py-2.5 sm:py-3 rounded-lg border border-base-300 bg-base-100 text-sm font-medium text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors font-sans"
                  />
                </div>
                {errors.email && (
                  <p className="text-[11px] text-error font-medium font-['Inter']">
                    {errors.email.message}
                  </p>
                )}
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label
                  htmlFor="password"
                  className="text-xs sm:text-sm font-semibold text-base-content/90 block font-['Inter']"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock
                    size={18}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base-content/40"
                  />
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    {...register("password")}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-10 py-2.5 sm:py-3 rounded-lg border border-base-300 bg-base-100 text-sm font-medium text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors font-sans"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-base-content transition-colors cursor-pointer"
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <p className="text-[11px] text-base-content/50 font-['Inter']">
                  Use at least 8 characters
                </p>
                {errors.password && (
                  <p className="text-[11px] text-error font-medium font-['Inter']">
                    {errors.password.message}
                  </p>
                )}
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <label
                  htmlFor="confirmPassword"
                  className="text-xs sm:text-sm font-semibold text-base-content/90 block font-['Inter']"
                >
                  Confirm password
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
                    placeholder="Confirm your password"
                    className="w-full pl-10 pr-10 py-2.5 sm:py-3 rounded-lg border border-base-300 bg-base-100 text-sm font-medium text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors font-sans"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-base-content transition-colors cursor-pointer"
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
                  <p className="text-[11px] text-error font-medium font-['Inter']">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-lg bg-primary hover:bg-emerald-600 text-white font-bold text-sm shadow-none transition-all flex items-center justify-center cursor-pointer disabled:opacity-50 font-['Inter']"
              >
                {loading ? (
                  <span className="loading loading-spinner loading-sm"></span>
                ) : (
                  "Create account"
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-base-300"></div>
              <span className="flex-shrink mx-4 text-xs font-bold text-base-content/40 uppercase font-['Inter']">
                OR
              </span>
              <div className="flex-grow border-t border-base-300"></div>
            </div>

            {/* Social OAuth Buttons */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => handleOAuthSignup("oauth_google")}
                className="w-full py-2.5 sm:py-3 px-4 rounded-lg border border-base-300 bg-base-100 hover:bg-base-200 text-base-content font-bold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer font-['Inter']"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                </svg>
                <span>Continue with Google</span>
              </button>

              <button
                type="button"
                onClick={() => handleOAuthSignup("oauth_github")}
                className="w-full py-2.5 sm:py-3 px-4 rounded-lg border border-base-300 bg-base-100 hover:bg-base-200 text-base-content font-bold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer font-['Inter']"
              >
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                </svg>
                <span>Sign up with GitHub</span>
              </button>
            </div>

            {/* Mobile/Tablet Bottom Navigation */}
            <div className="text-center text-xs sm:text-sm text-base-content/70 pt-2 font-['Inter']">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-bold text-primary hover:underline ml-1"
              >
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
