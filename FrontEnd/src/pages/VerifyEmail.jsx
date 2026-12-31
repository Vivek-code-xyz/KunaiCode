import { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useSignUp } from "@clerk/react/legacy";
import { checkAuth } from "../Redux/authSlice";
import { Mail, ArrowLeft, RefreshCw, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";

export default function VerifyEmail() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { isLoaded, signUp, setActive } = useSignUp();

    const { isAuthenticated, user, error: reduxError } = useSelector((state) => state.auth);
    const [loading, setLoading] = useState(false);
    const [clerkError, setClerkError] = useState("");
    const error = clerkError || reduxError;

    const emailParam = searchParams.get("email") || "";
    const [email, setEmail] = useState(emailParam);
    const [otp, setOtp] = useState(["", "", "", "", "", ""]);
    const [cooldown, setCooldown] = useState(60);
    const [resendStatus, setResendStatus] = useState("");
    const inputRefs = useRef([]);

    // Timer countdown for resend
    useEffect(() => {
        if (cooldown > 0) {
            const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
            return () => clearTimeout(timer);
        }
    }, [cooldown]);

    // Redirect if already authenticated
    useEffect(() => {
        if (isAuthenticated && user) {
            if (!user.username) {
                navigate("/profile");
            } else {
                navigate("/");
            }
        }
    }, [isAuthenticated, user, navigate]);

    // Handle single digit input
    const handleChange = (index, value) => {
        if (!/^[0-9]?$/.test(value)) return;

        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);

        // Auto-advance to next input
        if (value && index < 5) {
            inputRefs.current[index + 1]?.focus();
        }

        // Auto submit if all 6 digits entered
        if (value && index === 5 && newOtp.every((digit) => digit !== "")) {
            handleVerify(newOtp.join(""));
        }
    };

    // Handle backspace navigation
    const handleKeyDown = (index, e) => {
        if (e.key === "Backspace" && !otp[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    // Handle paste of full 6-digit code
    const handlePaste = (e) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData("text").trim();
        if (/^\d{6}$/.test(pastedData)) {
            const digits = pastedData.split("");
            setOtp(digits);
            inputRefs.current[5]?.focus();
            handleVerify(pastedData);
        }
    };

    const handleVerify = async (fullCode) => {
        const codeToSubmit = fullCode || otp.join("");
        if (codeToSubmit.length !== 6 || !isLoaded) return;

        setLoading(true);
        setClerkError("");
        try {
            const res = await signUp.attemptEmailAddressVerification({ code: codeToSubmit });
            if (res.status === "complete") {
                await setActive({ session: res.createdSessionId });
                const authRes = await dispatch(checkAuth());
                const userObj = authRes.payload;
                if (!userObj?.username) {
                    navigate("/profile");
                } else {
                    navigate("/problems");
                }
            } else {
                setClerkError("Verification incomplete. Please try again.");
            }
        } catch (err) {
            setClerkError(err.errors?.[0]?.longMessage || err.errors?.[0]?.message || "Invalid verification code");
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        if (cooldown > 0 || !isLoaded) return;

        setResendStatus("Sending fresh code...");
        setClerkError("");
        try {
            await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
            setResendStatus("New 6-digit code sent to your inbox!");
            setCooldown(60);
            setOtp(["", "", "", "", "", ""]);
            inputRefs.current[0]?.focus();
        } catch (err) {
            setResendStatus(err.errors?.[0]?.message || "Failed to resend code");
        }
    };

    return (
        <div className="app-shell h-screen overflow-hidden bg-base-100 text-base-content flex items-center justify-center p-6 font-sans">
            <div className="w-full max-w-lg border-2 border-base-300 bg-base-200 rounded-2xl shadow-2xl overflow-hidden p-8 sm:p-10 flex flex-col text-base-content relative animate-fade-slide">
                {/* Back to Signup */}
                <div className="flex items-center justify-between mb-6">
                    <Link
                        to="/signup"
                        className="btn btn-xs btn-ghost gap-1.5 font-bold border border-base-300 text-xs"
                    >
                        <ArrowLeft size={13} />
                        Back to Signup
                    </Link>
                    <span className="badge badge-primary badge-sm font-bold flex items-center gap-1">
                        <Sparkles size={11} />
                        +100 Starter XP
                    </span>
                </div>

                {/* Header Icon */}
                <div className="flex flex-col items-center text-center space-y-3 mb-6">
                    <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shadow-md p-2 relative">
                        <img
                            src="/assets/shield-verified.png"
                            onError={(e) => { e.currentTarget.style.display = 'none'; const fb = e.currentTarget.nextElementSibling; if (fb) fb.style.display = 'block'; }}
                            alt="Verification Shield"
                            className="w-full h-full object-contain"
                        />
                        <ShieldCheck size={32} className="hidden" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-black tracking-tight app-title-gradient">Verify KunaiCode Account</h1>
                        <p className="text-xs opacity-80 mt-1 max-w-sm mx-auto">
                            We've sent a 6-digit verification code to
                        </p>
                        <p className="text-xs font-bold text-primary mt-0.5">{email || "your email address"}</p>
                    </div>
                </div>

                {/* Error Banner */}
                {error && (
                    <div className="mb-4 p-3 rounded-xl border border-error/40 bg-error/10 text-error text-xs font-bold text-center">
                        {error}
                    </div>
                )}

                {/* Resend Status Message */}
                {resendStatus && (
                    <div className="mb-4 p-2.5 rounded-xl border border-primary/30 bg-primary/10 text-primary text-xs font-bold text-center flex items-center justify-center gap-1.5">
                        <CheckCircle2 size={14} />
                        <span>{resendStatus}</span>
                    </div>
                )}

                {/* OTP 6-Digit Boxes */}
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        handleVerify();
                    }}
                    className="space-y-6"
                >
                    <div className="flex justify-center items-center gap-2 sm:gap-3" onPaste={handlePaste}>
                        {otp.map((digit, index) => (
                            <input
                                key={index}
                                ref={(el) => (inputRefs.current[index] = el)}
                                type="text"
                                inputMode="numeric"
                                maxLength={1}
                                value={digit}
                                onChange={(e) => handleChange(index, e.target.value)}
                                onKeyDown={(e) => handleKeyDown(index, e)}
                                autoFocus={index === 0}
                                className="w-11 h-13 sm:w-13 sm:h-15 text-center text-xl sm:text-2xl font-black rounded-xl bg-base-100 border-2 border-base-300 text-base-content focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                            />
                        ))}
                    </div>

                    <button
                        type="submit"
                        disabled={loading || otp.join("").length !== 6}
                        className="btn btn-primary w-full font-bold shadow-md"
                    >
                        {loading ? (
                            <span className="loading loading-spinner loading-xs"></span>
                        ) : (
                            "Verify & Claim 100 XP"
                        )}
                    </button>
                </form>

                {/* Resend Code Section */}
                <div className="mt-6 pt-4 border-t border-base-300 flex flex-col sm:flex-row items-center justify-between text-xs opacity-80 gap-2">
                    <span>Didn't receive the email?</span>
                    <button
                        type="button"
                        onClick={handleResend}
                        disabled={cooldown > 0}
                        className={`font-bold flex items-center gap-1 ${
                            cooldown > 0 ? "opacity-50 cursor-not-allowed" : "text-primary hover:underline cursor-pointer"
                        }`}
                    >
                        <RefreshCw size={12} className={cooldown > 0 ? "" : "animate-spin-slow"} />
                        {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
                    </button>
                </div>
            </div>
        </div>
    );
}
