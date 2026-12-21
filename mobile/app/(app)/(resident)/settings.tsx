import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import AppHeader from "@/components/AppHeader";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import {
  getPushNotificationsEnabled,
  registerPushToken,
  setPushNotificationsEnabled,
  unregisterPushToken,
} from "@/lib/pushNotifications";
import { fontSize, radius, spacing, type ThemeColors } from "@/constants/theme";

export default function SettingsScreen() {
  const { mode, setMode, colors } = useTheme();
  const { session, profile } = useAuth();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [pushEnabled, setPushEnabled] = useState(true);
  const [pushLoading, setPushLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void getPushNotificationsEnabled()
      .then((enabled) => {
        if (active) setPushEnabled(enabled);
      })
      .catch((error) => {
        console.warn(
          "Could not load push notification preference:",
          error instanceof Error ? error.message : error
        );
      })
      .finally(() => {
        if (active) setPushLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function togglePushNotifications(enabled: boolean) {
    if (!session?.user || !profile) {
      Alert.alert("Sign in required", "Sign in to manage push notifications.");
      return;
    }

    setPushLoading(true);
    try {
      await setPushNotificationsEnabled(enabled);
      if (enabled) {
        const result = await registerPushToken(session.user.id, profile.role);
        if (result.error) {
          await setPushNotificationsEnabled(false);
          setPushEnabled(false);
          Alert.alert("Push notifications unavailable", result.error);
          return;
        }
      } else {
        await unregisterPushToken(session.user.id);
      }
      setPushEnabled(enabled);
    } catch (error) {
      try {
        await setPushNotificationsEnabled(pushEnabled);
      } catch (restoreError) {
        console.warn(
          "Could not restore push notification preference:",
          restoreError instanceof Error ? restoreError.message : restoreError
        );
      }
      setPushEnabled(pushEnabled);
      Alert.alert(
        "Could not update push notifications",
        error instanceof Error ? error.message : "Please try again."
      );
    } finally {
      setPushLoading(false);
    }
  }

  return (
    <View style={styles.screen}>
      <AppHeader title="App Settings" showBack showBell={false} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>Appearance</Text>
        <Text style={styles.sectionHint}>Choose how ECOTRACK looks on your device.</Text>

        <View style={styles.themeRow}>
          <ThemeOption
            label="Light"
            icon="sunny-outline"
            selected={mode === "light"}
            onPress={() => setMode("light")}
            colors={colors}
          />
          <ThemeOption
            label="Dark"
            icon="moon-outline"
            selected={mode === "dark"}
            onPress={() => setMode("dark")}
            colors={colors}
          />
        </View>

        <View style={styles.previewCard}>
          <View style={styles.previewHeader}>
            <Ionicons name="leaf" size={16} color={colors.white} />
            <Text style={styles.previewHeaderText}>Preview</Text>
          </View>
          <View style={styles.previewBody}>
            <Text style={styles.previewTitle}>ECOTRACK</Text>
            <Text style={styles.previewText}>
              {mode === "dark"
                ? "Dark mode reduces glare in low-light environments."
                : "Light mode keeps the classic clean ECOTRACK look."}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Notifications</Text>
        <View style={styles.settingsCard}>
          <View style={styles.toggleRow}>
            <View style={styles.toggleText}>
              <Text style={styles.rowLabel}>Push Notifications</Text>
              <Text style={styles.rowHint}>
                Receive announcements and account updates.
              </Text>
            </View>
            {pushLoading ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <Switch
                value={pushEnabled}
                onValueChange={(enabled) =>
                  void togglePushNotifications(enabled)
                }
                trackColor={{ false: colors.border, true: colors.primaryLight }}
                thumbColor={pushEnabled ? colors.primary : colors.textMuted}
              />
            )}
          </View>
        </View>

        <View style={styles.settingsCard}>
          <SettingsValue label="App Version" value="2.0" />
          <SettingsValue label="Latest Update" value="December 22, 2026" />
        </View>
      </ScrollView>
    </View>
  );
}

function SettingsValue({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.valueRow}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

function ThemeOption({
  label,
  icon,
  selected,
  onPress,
  colors,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  selected: boolean;
  onPress: () => void;
  colors: ThemeColors;
}) {
  const styles = useMemo(() => createOptionStyles(colors), [colors]);

  return (
    <Pressable
      style={[styles.option, selected && styles.optionSelected]}
      onPress={onPress}
    >
      <View style={[styles.iconWrap, selected && styles.iconWrapSelected]}>
        <Ionicons
          name={icon}
          size={22}
          color={selected ? colors.primary : colors.textMuted}
        />
      </View>
      <Text style={[styles.optionLabel, selected && styles.optionLabelSelected]}>
        {label}
      </Text>
      {selected ? (
        <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
      ) : null}
    </Pressable>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: {
      padding: spacing.md,
      gap: spacing.md,
      paddingBottom: spacing.xl,
    },
    sectionTitle: {
      fontSize: fontSize.lg,
      fontWeight: "800",
      color: colors.text,
    },
    sectionHint: {
      color: colors.textMuted,
      fontSize: fontSize.sm,
      marginTop: -spacing.sm,
    },
    themeRow: {
      gap: spacing.sm,
    },
    previewCard: {
      borderRadius: radius.lg,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: colors.border,
    },
    previewHeader: {
      backgroundColor: colors.primary,
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      padding: spacing.md,
    },
    previewHeaderText: {
      color: colors.white,
      fontWeight: "700",
    },
    previewBody: {
      backgroundColor: colors.surface,
      padding: spacing.md,
      gap: spacing.sm,
    },
    previewTitle: {
      color: colors.text,
      fontWeight: "800",
      fontSize: fontSize.md,
    },
    previewText: {
      color: colors.textMuted,
      fontSize: fontSize.sm,
      lineHeight: 20,
    },
    settingsCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    toggleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      padding: spacing.md,
    },
    toggleText: { flex: 1, gap: 2 },
    rowLabel: {
      color: colors.text,
      fontSize: fontSize.md,
      fontWeight: "600",
    },
    rowHint: {
      color: colors.textMuted,
      fontSize: fontSize.sm,
    },
    valueRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: spacing.md,
      padding: spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    rowValue: {
      color: colors.textMuted,
      fontSize: fontSize.sm,
    },
  });
}

function createOptionStyles(colors: ThemeColors) {
  return StyleSheet.create({
    option: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      padding: spacing.md,
    },
    optionSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.primaryLight,
    },
    iconWrap: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.background,
      alignItems: "center",
      justifyContent: "center",
    },
    iconWrapSelected: {
      backgroundColor: colors.surface,
    },
    optionLabel: {
      flex: 1,
      fontSize: fontSize.md,
      fontWeight: "600",
      color: colors.text,
    },
    optionLabelSelected: {
      color: colors.primary,
      fontWeight: "800",
    },
  });
}
