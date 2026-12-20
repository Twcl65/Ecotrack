import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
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
    ? "This account is inactive. Ask an administrator to reactivate it in User Management, then request a new reset code."
    : message;
}

export default function ResetPasswordScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { email: emailParam } = useLocalSearchParams<{
    email?: string | string[];
  }>();
  const routeEmail = Array.isArray(emailParam) ? emailParam[0] ?? "" : emailParam ?? "";
  const { passwordRecovery } = useAuth();
  const [email, setEmail] = useState(routeEmail);
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const hasVerifiedLink = passwordRecovery.status === "ready";

  async function handleUpdatePassword() {
    const accountEmail = email.trim().toLowerCase();
    if (!hasVerifiedLink && !accountEmail) {
      setError("Enter the email address where you received the code.");
      return;
    }
    if (!hasVerifiedLink && !/^\d{6,8}$/.test(otp)) {
      setError("Enter the 6- or 8-digit code from your email.");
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
      if (!hasVerifiedLink) {
        const { error: verifyError } = await supabase.auth.verifyOtp({
          email: accountEmail,
          token: otp,
          type: "recovery",
        });
        if (verifyError) {
          setError(getRecoveryErrorMessage(verifyError.message));
          return;
        }
      }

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

  async function handleResendCode() {
    const accountEmail = email.trim().toLowerCase();
    if (!accountEmail) {
      setError("Enter your account email before requesting a new code.");
      return;
    }
    if (!isSupabaseConfigured) {
      setError("The app is missing its server connection. Please contact support.");
      return;
    }

    setResending(true);
    setError(null);
    setNotice(null);
    try {
      const { error: resendError } =
        await supabase.auth.resetPasswordForEmail(accountEmail, {
          redirectTo: getPasswordRecoveryRedirectUrl(),
        });
      if (resendError) {
        setError(resendError.message);
      } else {
        setNotice(
          "If an account matches that email, a new verification code will be sent."
        );
      }
    } catch (resendError) {
      setError(
        resendError instanceof Error
          ? resendError.message
          : "Could not send a new verification code."
      );
    } finally {
      setResending(false);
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
          ) : (
            <View style={styles.form}>
              <Text style={styles.subtitle}>
                Enter the one-time code sent to your email and choose a new password.
              </Text>
              {!hasVerifiedLink && (
                <>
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
                  <AppInput
                    label="Email verification code"
                    icon="key-outline"
                    placeholder="6- or 8-digit code"
                    autoCapitalize="none"
                    keyboardType="number-pad"
                    maxLength={8}
                    autoComplete="one-time-code"
                    value={otp}
                    onChangeText={(value) =>
                      setOtp(value.replace(/\D/g, "").slice(0, 8))
                    }
                  />
                </>
              )}
              <AppInput
                label="New password"
                icon="lock-closed-outline"
                placeholder="At least 6 characters"
                secureTextEntry
                autoCapitalize="none"
                autoComplete="new-password"
                value={password}
                onChangeText={setPassword}
              />
              <AppInput
                label="Confirm new password"
                icon="lock-closed-outline"
                placeholder="Confirm your new password"
                secureTextEntry
                autoCapitalize="none"
                autoComplete="new-password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
              />
              {error || recoveryError ? (
                <Text style={styles.error}>{error ?? recoveryError}</Text>
              ) : null}
              {notice ? <Text style={styles.notice}>{notice}</Text> : null}
              <AppButton
                label="Verify code and update password"
                onPress={handleUpdatePassword}
                loading={loading}
              />
              {!hasVerifiedLink ? (
                <AppButton
                  label="Send a new code"
                  onPress={handleResendCode}
                  loading={resending}
                  variant="outline"
                />
              ) : null}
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
