"use client";

import { Eye, EyeOff, Lock, ShieldCheck, User, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import Logo from "./Logo";
import { resolveLoginEmail } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/client";

type LoginModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onBackToRoles?: () => void;
};

export default function LoginModal({
  isOpen,
  onClose,
  onBackToRoles,
}: LoginModalProps) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isForgotPassword, setIsForgotPassword] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const email = await resolveLoginEmail(username);

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (signInError) {
      setError(signInError.message);
      return;
    }

    if (!rememberMe) {
      // Session persists in cookies by default; rememberMe is UI-only for now.
    }

    onClose();
    router.push("/dashboard");
    router.refresh();
  }

  async function handlePasswordReset(e: FormEvent) {
    e.preventDefault();
    const identifier = username.trim();
    if (!identifier) {
      setError("Enter your account email or username.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const email = await resolveLoginEmail(identifier);
      const { error: resetError } = await createClient().auth.resetPasswordForEmail(
        email,
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        }
      );

      if (resetError) {
        setError(resetError.message);
        return;
      }

      try {
        window.sessionStorage.setItem("ecotrack-password-reset-email", email);
      } catch {
        // The reset form also allows the email to be entered manually.
      }
      router.push("/reset-password");
    } catch (resetError) {
      setError(
        resetError instanceof Error
          ? resetError.message
          : "Could not send a password reset email. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const origin = window.location.origin;
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${origin}/auth/callback?next=/dashboard`,
      },
    });
    if (oauthError) {
      setLoading(false);
      setError(oauthError.message);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
      <div className="relative z-10 m-4 w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl sm:m-8">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 rounded-lg p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
          aria-label="Close login modal"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="px-6 py-6 sm:px-8">
          <div className="flex justify-center">
            <Logo size="sm" showTagline={false} />
          </div>
          <h2 className="mt-4 text-center text-xl font-bold text-gray-900">
            {isForgotPassword ? "Reset your password" : "Login to ECOTRACK"}
          </h2>

          <form
            onSubmit={isForgotPassword ? handlePasswordReset : handleSubmit}
            className="mt-5 space-y-4"
          >
            <div>
              <label htmlFor="username" className="mb-1.5 block text-sm font-medium text-gray-700">
                {isForgotPassword ? "Email" : "Email"}
              </label>
              <div className="relative">
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={isForgotPassword ? "Enter Email" : "Enter Email"}
                  required
                  className="w-full rounded-lg border border-gray-200 py-2.5 pl-4 pr-10 text-sm outline-none transition focus:border-eco-primary focus:ring-2 focus:ring-eco-primary/20"
                />
                <User className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              </div>
            </div>

            {!isForgotPassword && (
              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-gray-700">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter Password"
                    required
                    className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-10 text-sm outline-none transition focus:border-eco-primary focus:ring-2 focus:ring-eco-primary/20"
                  />
          <button
            type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    aria-label={showPassword ? "Hide password" : "Show password"}
          >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
                </div>
              </div>
            )}

            {!isForgotPassword && <div className="flex items-center justify-between">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-eco-primary focus:ring-eco-primary"
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => {
                  setIsForgotPassword(true);
                  setError(null);
                }}
                className="text-sm font-medium text-eco-primary hover:underline"
              >
                Forgot Password?
              </button>
            </div>}

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-eco-primary py-3 text-sm font-semibold text-white transition hover:bg-eco-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? isForgotPassword
                  ? "Sending..."
                  : "Logging in..."
                : isForgotPassword
                  ? "Send verification code"
                  : "Login"}
            </button>

            {!isForgotPassword && (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="flex w-full items-center justify-center gap-3 rounded-md border border-blue-500 bg-white py-2.5 text-sm font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-60"
              >
                <svg
                  aria-hidden="true"
                  className="h-5 w-5"
                  viewBox="0 0 48 48"
                >
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.72 7.18l7.62 5.91c4.45-4.11 7.14-10.17 7.14-17.56Z" />
                  <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.62-5.91c-2.12 1.42-4.84 2.27-8.28 2.27-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
                </svg>
                Sign in with Google
              </button>
            )}
          </form>
          {isForgotPassword && (
            <button
              type="button"
              onClick={() => {
                setIsForgotPassword(false);
                setError(null);
              }}
              className="mt-4 text-sm text-gray-500 transition hover:text-eco-primary"
            >
              ← Back to Login
            </button>
          )}
          {!isForgotPassword && (
            <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-gray-600">
              <ShieldCheck className="h-4 w-4 text-eco-primary" />
              Authorized MENRO Administrator accounts only.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
