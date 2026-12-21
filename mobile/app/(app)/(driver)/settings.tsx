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

export default function DriverSettingsScreen() {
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
      <AppHeader title="Settings" showBack module="driver" showBell={false} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.group}>
          <SettingsRow label="Language" value="English" />
          <View style={styles.row}>
            <Text style={[styles.rowLabel, { flex: 1 }]}>
              Push Notifications
            </Text>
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

        <Text style={styles.sectionTitle}>Appearance</Text>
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

        <View style={styles.group}>
          <SettingsRow label="App Version" value="2.0" showChevron={false} />
          <SettingsRow label="Latest Update" value="December 22, 2026" showChevron={false} />
        </View>
      </ScrollView>
    </View>
  );
}

function SettingsRow({
  label,
  value,
  showChevron = true,
}: {
  label: string;
  value: string;
  showChevron?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createRowStyles(colors), [colors]);

  return (
    <View style={styles.row}>
      <View style={styles.rowBody}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowValue}>{value}</Text>
      </View>
      {showChevron ? (
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      ) : null}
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
  return (
    <Pressable
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.sm,
        backgroundColor: selected ? colors.primaryLight : colors.surface,
        borderWidth: 1,
        borderColor: selected ? colors.primary : colors.border,
        borderRadius: radius.md,
        padding: spacing.md,
      }}
      onPress={onPress}
    >
      <Ionicons
        name={icon}
        size={22}
        color={selected ? colors.primary : colors.textMuted}
      />
      <Text
        style={{
          flex: 1,
          fontWeight: selected ? "800" : "600",
          color: selected ? colors.primary : colors.text,
        }}
      >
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
    group: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    sectionTitle: {
      fontSize: fontSize.md,
      fontWeight: "800",
      color: colors.text,
    },
    themeRow: { gap: spacing.sm },
    row: {
      flexDirection: "row",
      alignItems: "center",
      padding: spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      gap: spacing.sm,
    },
    rowLabel: {
      fontSize: fontSize.md,
      fontWeight: "600",
      color: colors.text,
    },
  });
}

function createRowStyles(colors: ThemeColors) {
  return StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      padding: spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      gap: spacing.sm,
    },
    rowBody: { flex: 1, gap: 2 },
    rowLabel: {
      fontSize: fontSize.md,
      fontWeight: "600",
      color: colors.text,
    },
    rowValue: {
      fontSize: fontSize.sm,
      color: colors.textMuted,
    },
  });
}
