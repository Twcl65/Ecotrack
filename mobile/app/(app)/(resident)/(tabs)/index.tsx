import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import AnnouncementTypeIcon, { AnnouncementTypeBadge } from "@/components/AnnouncementTypeIcon";
import AppHeader from "@/components/AppHeader";
import { useTheme } from "@/context/ThemeContext";
import { fetchAnnouncements, type AnnouncementItem } from "@/lib/data/announcements";
import {
  fetchSchedules,
  formatTimeRange,
  getNextCollection,
  type ScheduleItem,
} from "@/lib/data/schedules";
import { fontSize, radius, spacing, type ThemeColors } from "@/constants/theme";

export default function ResidentDashboard() {
  const { colors } = useTheme();
  const router = useRouter();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [nextCollection, setNextCollection] = useState<ScheduleItem | null>(null);
  const [latestAnnouncement, setLatestAnnouncement] = useState<AnnouncementItem | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const collectionStatus = nextCollection
    ? nextCollection.status === "ongoing"
      ? "In Progress"
      : nextCollection.status === "completed"
        ? "Completed"
        : "Scheduled"
    : "Unavailable";

  const load = useCallback(async () => {
    const [schedules, announcements] = await Promise.all([
      fetchSchedules(),
      fetchAnnouncements(),
    ]);
    setNextCollection(getNextCollection(schedules));
    setLatestAnnouncement(announcements[0] ?? null);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  return (
    <View style={styles.screen}>
      <AppHeader />
      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {latestAnnouncement ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open all announcements"
            style={styles.announcementCard}
            onPress={() => router.push("/(app)/(resident)/announcements")}
          >
            <View style={styles.noticeHeader}>
              <AnnouncementTypeIcon type={latestAnnouncement.type} colors={colors} size="sm" />
              <Text style={styles.noticeTitle}>Latest Announcement</Text>
              <AnnouncementTypeBadge type={latestAnnouncement.type} colors={colors} />
            </View>
            <Text style={styles.announcementHeading}>{latestAnnouncement.title}</Text>
            <Text style={styles.noticeBody} numberOfLines={2}>
              {latestAnnouncement.content}
            </Text>
            <Text style={styles.noticeDate}>{latestAnnouncement.dateLabel}</Text>
            <View style={styles.viewAllRow}>
              <Text style={styles.viewAllAnnouncements}>Tap to view all announcements</Text>
              <Ionicons name="arrow-forward" size={18} color={colors.primary} />
            </View>
          </Pressable>
        ) : null}

        <View style={styles.nextCard}>
          <View pointerEvents="none" style={styles.truckDecoration}>
            <MaterialCommunityIcons
              name="truck-outline"
              size={104}
              color={colors.primary}
            />
          </View>
          <View style={styles.nextHeader}>
            <View style={styles.nextIcon}>
              <MaterialCommunityIcons
                name="truck-outline"
                size={22}
                color={colors.primary}
              />
            </View>
            <Text style={styles.nextTitle}>Next Collection</Text>
            <View
              style={[
                styles.collectionStatus,
                !nextCollection && styles.noCollectionStatus,
              ]}
            >
              <Text
                style={[
                  styles.collectionStatusText,
                  !nextCollection && styles.noCollectionStatusText,
                ]}
              >
                {collectionStatus}
              </Text>
            </View>
          </View>
          {nextCollection ? (
            <View style={styles.nextDetails}>
              <View style={styles.detailRow}>
                <Ionicons name="location-outline" size={19} color={colors.primary} />
                <Text style={styles.detailText}>{nextCollection.barangay}</Text>
              </View>
              <View style={styles.detailRow}>
                <Ionicons name="calendar-outline" size={19} color={colors.primary} />
                <Text style={styles.detailText}>{nextCollection.dateLabel}</Text>
              </View>
              <View style={styles.detailRow}>
                <Ionicons name="time-outline" size={22} color={colors.primary} />
                <Text style={styles.collectionTime}>
                  {formatTimeRange(nextCollection.timeStart, nextCollection.timeEnd)}
                </Text>
              </View>
            </View>
          ) : (
            <Text style={styles.noCollectionText}>No upcoming collection scheduled.</Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    body: { flex: 1 },
    content: {
      padding: spacing.md,
      gap: spacing.md,
      paddingBottom: spacing.xl,
    },
    nextCard: {
      position: "relative",
      backgroundColor: colors.primaryLight,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      gap: spacing.md,
      overflow: "hidden",
    },
    nextHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      padding: spacing.sm,
    },
    nextIcon: {
      width: 36,
      height: 36,
      borderRadius: radius.sm,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.surface,
    },
    nextTitle: {
      flex: 1,
      fontSize: fontSize.md,
      fontWeight: "800",
      color: colors.text,
    },
    collectionStatus: {
      borderRadius: radius.full,
      paddingHorizontal: spacing.sm,
      paddingVertical: 5,
      backgroundColor: "#dcfce7",
    },
    collectionStatusText: {
      color: "#166534",
      fontSize: fontSize.xs,
      fontWeight: "800",
    },
    noCollectionStatus: {
      backgroundColor: colors.background,
    },
    noCollectionStatusText: {
      color: colors.textMuted,
    },
    nextDetails: {
      maxWidth: "82%",
      gap: spacing.sm,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
    },
    detailRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
    },
    detailText: {
      flexShrink: 1,
      color: colors.text,
      fontSize: fontSize.sm,
    },
    collectionTime: {
      flexShrink: 1,
      color: colors.primary,
      fontSize: fontSize.lg,
      fontWeight: "800",
    },
    noCollectionText: {
      color: colors.textMuted,
      fontSize: fontSize.sm,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
    },
    truckDecoration: {
      position: "absolute",
      right: 4,
      bottom: 4,
      opacity: 0.2,
    },
    announcementCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      gap: spacing.sm,
    },
    viewAllRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.xs,
      marginTop: spacing.xs,
    },
    viewAllAnnouncements: {
      color: colors.primary,
      fontSize: fontSize.sm,
      fontWeight: "700",
    },
    noticeHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
    },
    noticeTitle: {
      flex: 1,
      fontWeight: "700",
      color: colors.textMuted,
      fontSize: fontSize.xs,
      textTransform: "uppercase",
      letterSpacing: 0.4,
    },
    announcementHeading: {
      fontWeight: "800",
      color: colors.text,
      fontSize: fontSize.lg,
      textTransform: "uppercase",
    },
    noticeBody: {
      color: colors.textMuted,
      fontSize: fontSize.md,
      lineHeight: 22,
    },
    noticeDate: {
      color: colors.textMuted,
      fontSize: fontSize.sm,
      marginTop: 2,
    },
  });
}
