import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { useSignIn } from "@clerk/react/legacy";
import { checkAuth } from "../Redux/authSlice";
import ThemeSelector from "../components/ThemeSelector";
import BrandLogo from "../components/BrandLogo";
import { Lock, Mail, Eye, EyeOff, AlertCircle } from "lucide-react";

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters")
});

export default function Login() {
  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm({ resolver: zodResolver(loginSchema) });

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [clerkError, setClerkError] = useState("");

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoaded, signIn, setActive } = useSignIn();
  const { isAuthenticated, error } = useSelector((state) => state.auth);
  const loading = submitting;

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
      const res = await signIn.create({
        identifier: data.email,
        password: data.password,
      });
      if (res.status === "complete") {
        await setActive({ session: res.createdSessionId });
        await dispatch(checkAuth());
        navigate("/problems");
      } else {
        setClerkError("Additional verification required to sign in.");
      }
    } catch (err) {
      setClerkError(err.errors?.[0]?.longMessage || err.errors?.[0]?.message || "Invalid email or password");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleOAuthLogin(strategy) {
    if (!isLoaded) return;
    setClerkError("");
    try {
      await signIn.authenticateWithRedirect({
        strategy,
        redirectUrl: "/sso-callback",
        redirectUrlComplete: "/problems",
      });
    } catch (err) {
      setClerkError(err.errors?.[0]?.message || "Social login failed");
    }
  }

  const [searchParams] = useSearchParams();
  const queryError = searchParams.get("error");
  const displayError = clerkError || error || queryError;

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
            <span>Don&rsquo;t have an account?</span>
            <Link
              to="/signup"
              className="text-primary font-bold hover:underline"
            >
              Sign up
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content (2-Column on Desktop, 1-Column on Mobile) */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-4 sm:py-8 md:py-12 flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-16">
        {/* LEFT COLUMN: Clean Minimalist Login Form (Desktop + Mobile) */}
        <div className="w-full lg:w-[440px] max-w-md mx-auto">
          <div className="space-y-6">
            {/* Form Title & Subtitle */}
            <div className="space-y-1.5">
              <h1 className="text-3xl sm:text-4xl font-extrabold text-base-content tracking-tight font-['Inter']">
                Welcome <span className="text-primary font-bold">back</span>
              </h1>
              <p className="text-sm text-base-content/70">
                Login to continue your coding journey.
              </p>
            </div>

            {/* Error Notification */}
            {displayError && (
              <div className="p-3 rounded-xl border border-error/40 bg-error/10 text-error text-xs font-bold flex items-center gap-2 font-['Inter']">
                <AlertCircle size={16} className="flex-shrink-0" />
                <span>{displayError}</span>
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
                {errors.password && (
                  <p className="text-[11px] text-error font-medium font-['Inter']">
                    {errors.password.message}
                  </p>
                )}
              </div>

              {/* Forgot Password Link */}
              <div className="flex justify-end pt-0.5">
                <Link
                  to="/forgot-password"
                  className="text-xs sm:text-sm font-semibold text-primary hover:underline font-['Inter']"
                >
                  Forgot password?
                </Link>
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
                  "Log in"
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
                onClick={() => handleOAuthLogin("oauth_google")}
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
                onClick={() => handleOAuthLogin("oauth_github")}
                className="w-full py-2.5 sm:py-3 px-4 rounded-lg border border-base-300 bg-base-100 hover:bg-base-200 text-base-content font-bold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer font-['Inter']"
              >
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                </svg>
                <span>Continue with GitHub</span>
              </button>
            </div>

            {/* Mobile/Tablet Bottom Navigation */}
            <div className="text-center text-xs sm:text-sm text-base-content/70 pt-2 font-['Inter']">
              Don&rsquo;t have an account?{" "}
              <Link
                to="/signup"
                className="font-bold text-primary hover:underline ml-1"
              >
                Sign up
              </Link>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Visual Artwork & KunaiCode Branding (DESKTOP ONLY) */}
        <div className="hidden lg:flex w-full lg:w-1/2 flex-col items-center justify-center space-y-6">
          {/* Kunai Dagger Artwork with Floating Code Badges */}
          <div className="relative w-72 sm:w-80 lg:w-[420px] flex justify-center">
            <img
              src="/assets/login-kunai.png"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = "/assets/login-kunai.svg";
              }}
              alt="KunaiCode Illustration"
              className="w-full h-auto object-contain"
            />
          </div>

          {/* Spaced KunaiCode Brand Wordmark */}
          <div className="text-center space-y-3 font-['Inter']">
            <h3 className="text-xl font-bold tracking-[0.25em] text-base-content uppercase">
              K u n a i <span className="text-primary font-bold">C o d e</span>
            </h3>

            {/* Minimal Carousel Indicators */}
            <div className="flex items-center justify-center gap-2 pt-1">
              <span className="w-8 h-1 rounded-full bg-primary"></span>
              <span className="w-6 h-1 rounded-full bg-base-300"></span>
              <span className="w-6 h-1 rounded-full bg-base-300"></span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
