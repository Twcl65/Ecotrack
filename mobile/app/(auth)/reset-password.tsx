import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppButton from "@/components/AppButton";
import AppInput from "@/components/AppInput";
import Logo from "@/components/Logo";
import { colors, fontSize, radius, spacing } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { getPasswordRecoveryRedirectUrl } from "@/lib/auth";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

function getRecoveryErrorMessage(message: string) {
  return /user is banned/i.test(message)
    ? "This account is inactive. Ask an administrator to reactivate it in User Management, then request a new reset link."
    : message;
}

export default function ResetPasswordScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { email: emailParam, sentAt: sentAtParam } = useLocalSearchParams<{
    email?: string | string[];
    sentAt?: string | string[];
  }>();
  const routeEmail = Array.isArray(emailParam) ? emailParam[0] ?? "" : emailParam ?? "";
  const hasSentResetLink = Array.isArray(sentAtParam)
    ? Boolean(sentAtParam[0])
    : Boolean(sentAtParam);
  const { passwordRecovery } = useAuth();
  const [email, setEmail] = useState(routeEmail);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sendingLink, setSendingLink] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(() =>
    hasSentResetLink
      ? "Please check your Gmail for the password recovery link."
      : null
  );
  const [resendSeconds, setResendSeconds] = useState(() => {
    const sentAtValue = Number(
      Array.isArray(sentAtParam) ? sentAtParam[0] : sentAtParam
    );
    if (!Number.isFinite(sentAtValue)) return 0;
    const elapsedSeconds = Math.floor((Date.now() - sentAtValue) / 1000);
    return Math.min(300, Math.max(0, 300 - elapsedSeconds));
  });

  const hasVerifiedLink = passwordRecovery.status === "ready";

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setInterval(() => {
      setResendSeconds((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendSeconds]);

  async function handleUpdatePassword() {
    if (!hasVerifiedLink) {
      setError("Open the password reset link from your email before continuing.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!isSupabaseConfigured) {
      setError("The app is missing its server connection. Please contact support.");
      return;
    }

    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(getRecoveryErrorMessage(updateError.message));
      } else {
        setCompleted(true);
      }
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Could not update your password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSendResetLink() {
    if (resendSeconds > 0) return;
    const accountEmail = email.trim().toLowerCase();
    if (!accountEmail) {
      setError("Enter your account email before requesting a reset link.");
      return;
    }
    if (!isSupabaseConfigured) {
      setError("The app is missing its server connection. Please contact support.");
      return;
    }

    setSendingLink(true);
    setError(null);
    setNotice(null);
    try {
      const { error: resetError } =
        await supabase.auth.resetPasswordForEmail(accountEmail, {
          redirectTo: getPasswordRecoveryRedirectUrl(),
        });
      if (resetError) {
        setError(resetError.message);
      } else {
        setResendSeconds(300);
        setNotice(
          "Please check your Gmail for the password recovery link."
        );
      }
    } catch (resendError) {
      setError(
        resendError instanceof Error
          ? resendError.message
          : "Could not send a password reset link."
      );
    } finally {
      setSendingLink(false);
    }
  }

  const recoveryError =
    passwordRecovery.status === "error" ? passwordRecovery.error : null;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Logo variant="light" size="sm" />
      </View>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.lg },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <Logo size="sm" />
          <Text style={styles.title}>
            {completed ? "Password updated" : "Reset your password"}
          </Text>

          {completed ? (
            <>
              <Text style={styles.subtitle}>
                Your password has been changed. Sign in with your new password to continue.
              </Text>
              <AppButton
                label="Continue to app"
                onPress={() => router.replace("/")}
              />
            </>
          ) : passwordRecovery.status === "processing" ? (
            <Text style={styles.subtitle}>Verifying your recovery link…</Text>
          ) : !hasVerifiedLink ? (
            <View style={styles.form}>
              <Text style={styles.subtitle}>
                Open the secure password reset link sent to your email to choose a new password.
              </Text>
              <AppInput
                label="Account email"
                icon="mail-outline"
                placeholder="you@email.com"
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                value={email}
                onChangeText={setEmail}
              />
              {recoveryError && !notice ? (
                <Text style={styles.error}>{recoveryError}</Text>
              ) : null}
              {notice ? <Text style={styles.notice}>{notice}</Text> : null}
              <AppButton
                label={
                  resendSeconds > 0
                    ? `Resend another recovery reset link in ${Math.floor(
                        resendSeconds / 60
                      )}:${String(resendSeconds % 60).padStart(2, "0")}`
                    : "Resend another recovery reset link"
                }
                onPress={handleSendResetLink}
                loading={sendingLink}
                disabled={resendSeconds > 0}
                variant="outline"
              />
            </View>
          ) : (
            <View style={styles.form}>
              <Text style={styles.subtitle}>
                Choose a new password for your account.
              </Text>
              <AppInput
                label="New password"
                icon="lock-closed-outline"
                placeholder="At least 6 characters"
                secureTextEntry={!showPassword}
                rightIcon={showPassword ? "eye-off-outline" : "eye-outline"}
                rightIconAccessibilityLabel={
                  showPassword ? "Hide password" : "Show password"
                }
                onRightIconPress={() => setShowPassword((visible) => !visible)}
                autoCapitalize="none"
                autoComplete="new-password"
                value={password}
                onChangeText={setPassword}
              />
              <AppInput
                label="Confirm new password"
                icon="lock-closed-outline"
                placeholder="Confirm your new password"
                secureTextEntry={!showConfirmPassword}
                rightIcon={
                  showConfirmPassword ? "eye-off-outline" : "eye-outline"
                }
                rightIconAccessibilityLabel={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
                onRightIconPress={() =>
                  setShowConfirmPassword((visible) => !visible)
                }
                autoCapitalize="none"
                autoComplete="new-password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
              />
              {error || recoveryError ? (
                <Text style={styles.error}>{error ?? recoveryError}</Text>
              ) : null}
              <AppButton
                label="Update password"
                onPress={handleUpdatePassword}
                loading={loading}
              />
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  header: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    alignItems: "center",
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    padding: spacing.lg,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  form: { gap: spacing.md },
  title: {
    fontSize: fontSize.xl,
    fontWeight: "800",
    color: colors.text,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    lineHeight: 20,
  },
  error: {
    color: colors.danger,
    fontSize: fontSize.sm,
    backgroundColor: "#fef2f2",
    padding: spacing.sm,
    borderRadius: radius.sm,
  },
  notice: {
    color: colors.primary,
    fontSize: fontSize.sm,
    backgroundColor: colors.primaryLight,
    padding: spacing.sm,
    borderRadius: radius.sm,
  },
});
