"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function getRecoveryErrorMessage(message: string) {
  return /user is banned/i.test(message)
    ? "This account is inactive. Ask an administrator to reactivate it in User Management, then request a new reset code."
    : message;
}

export default function ResetPasswordPage() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const [checkingSession, setCheckingSession] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        try {
          const storedEmail = window.sessionStorage.getItem(
            "ecotrack-password-reset-email"
          );
          if (storedEmail && active) setEmail(storedEmail);
        } catch {
          // The recovery form can accept the email manually.
        }

        const { data, error } = await supabase.auth.getSession();
        if (!active) return;

        if (error) setMessage(error.message);
        setHasSession(Boolean(data.session));
        setCheckingSession(false);
      } catch (sessionError) {
        if (!active) return;
        setCheckingSession(false);
        setMessage(
          sessionError instanceof Error
            ? sessionError.message
            : "Could not verify the recovery session."
        );
      }
    }

    void checkSession();
    return () => {
      active = false;
    };
  }, [supabase]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const accountEmail = email.trim().toLowerCase();

    if (!hasSession && !accountEmail) {
      setMessage("Enter the email address where you received the code.");
      return;
    }
    if (!hasSession && !/^\d{6,8}$/.test(otp)) {
      setMessage("Enter the 6- or 8-digit code from your email.");
      return;
    }
    if (password.length < 6) {
      setMessage("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);
    setMessage(null);
    setStatus(null);
    try {
      if (!hasSession) {
        const { error: verifyError } = await supabase.auth.verifyOtp({
          email: accountEmail,
          token: otp,
          type: "recovery",
        });
        if (verifyError) {
          setMessage(getRecoveryErrorMessage(verifyError.message));
          return;
        }
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });
      if (updateError) {
        setMessage(getRecoveryErrorMessage(updateError.message));
        return;
      }

      setCompleted(true);
      try {
        window.sessionStorage.removeItem("ecotrack-password-reset-email");
      } catch {
        // The password has been updated; storage cleanup is optional.
      }
    } catch (resetError) {
      setMessage(
        resetError instanceof Error
          ? resetError.message
          : "Could not reset your password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleResendCode() {
    const accountEmail = email.trim().toLowerCase();
    if (!accountEmail) {
      setMessage("Enter your account email before requesting a new code.");
      return;
    }

    setResending(true);
    setMessage(null);
    setStatus(null);
    try {
      const { error: resendError } =
        await supabase.auth.resetPasswordForEmail(accountEmail);
      if (resendError) {
        setMessage(resendError.message);
        return;
      }
      setStatus(
        "If an account matches that email, a new verification code will be sent."
      );
    } catch (resendError) {
      setMessage(
        resendError instanceof Error
          ? resendError.message
          : "Could not send a new verification code."
      );
    } finally {
      setResending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <section className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <p className="text-xs font-semibold tracking-widest text-eco-primary">
          ECOTRACK ADMIN
        </p>
        <h1 className="mt-3 text-2xl font-bold text-gray-900">
          {completed ? "Password updated" : "Reset your password"}
        </h1>

        {checkingSession ? (
          <p className="mt-3 text-sm text-gray-600">
            Preparing password recovery…
          </p>
        ) : completed ? (
          <>
            <p className="mt-3 text-sm text-gray-600">
              Your password has been changed. Continue to the admin dashboard.
            </p>
            <button
              type="button"
              onClick={() => {
                router.replace("/dashboard");
                router.refresh();
              }}
              className="mt-6 w-full rounded-lg bg-eco-primary px-4 py-3 text-sm font-semibold text-white hover:bg-eco-dark"
            >
              Continue to dashboard
            </button>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm text-gray-600">
              Enter the one-time code sent to your email and choose a new password.
            </p>
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {!hasSession && (
                <>
                  <div>
                    <label
                      htmlFor="email"
                      className="mb-1.5 block text-sm font-medium text-gray-700"
                    >
                      Account email
                    </label>
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      autoComplete="email"
                      required
                      className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-eco-primary focus:ring-2 focus:ring-eco-primary/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="otp"
                      className="mb-1.5 block text-sm font-medium text-gray-700"
                    >
                      Email verification code
                    </label>
                    <input
                      id="otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      value={otp}
                      onChange={(event) =>
                        setOtp(event.target.value.replace(/\D/g, "").slice(0, 8))
                      }
                      maxLength={8}
                      pattern="\d{6,8}"
                      required
                      className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm tracking-[0.3em] outline-none focus:border-eco-primary focus:ring-2 focus:ring-eco-primary/20"
                    />
                  </div>
                </>
              )}
              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-sm font-medium text-gray-700"
                >
                  New password
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={6}
                  autoComplete="new-password"
                  required
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-eco-primary focus:ring-2 focus:ring-eco-primary/20"
                />
              </div>
              <div>
                <label
                  htmlFor="confirm-password"
                  className="mb-1.5 block text-sm font-medium text-gray-700"
                >
                  Confirm new password
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  minLength={6}
                  autoComplete="new-password"
                  required
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-eco-primary focus:ring-2 focus:ring-eco-primary/20"
                />
              </div>
              {message && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600"
                >
                  {message}
                </p>
              )}
              {status && (
                <p
                  role="status"
                  className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700"
                >
                  {status}
                </p>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-eco-primary px-4 py-3 text-sm font-semibold text-white hover:bg-eco-dark disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Verifying code…" : "Verify code and update password"}
              </button>
              {!hasSession && (
                <button
                  type="button"
                  onClick={() => void handleResendCode()}
                  disabled={resending}
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {resending ? "Sending code…" : "Send a new code"}
                </button>
              )}
            </form>
          </>
        )}
      </section>
    </main>
  );
}
