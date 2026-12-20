import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Calendar } from "react-native-calendars";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppButton from "@/components/AppButton";
import AppHeader from "@/components/AppHeader";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { fontSize, radius, spacing, type ThemeColors } from "@/constants/theme";
import {
  fetchAssignedVehicle,
  fetchDriverVehicleMaintenanceRequests,
  submitVehicleMaintenanceRequest,
  VEHICLE_MAINTENANCE_REQUEST_TYPES,
  type DriverVehicle,
  type DriverVehicleMaintenanceRequest,
} from "@/lib/data/vehicles";

function formatDate(value: string | null) {
  if (!value) return "Not scheduled";
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function todayDateString() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatMaintenanceDate(value: string | null) {
  if (!value) return "Not specified";
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day ?? 1).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: day ? "numeric" : undefined,
  });
}

function formatRequestId(id: string) {
  return `DMR-${id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

function formatSubmittedDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function DriverVehicleScreen() {
  const { profile } = useAuth();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [vehicle, setVehicle] = useState<DriverVehicle | null>(null);
  const [requests, setRequests] = useState<DriverVehicleMaintenanceRequest[]>([]);
  const [expandedRequests, setExpandedRequests] = useState<Record<string, boolean>>({});
  const [submittedRequest, setSubmittedRequest] =
    useState<DriverVehicleMaintenanceRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [requestType, setRequestType] =
    useState<(typeof VEHICLE_MAINTENANCE_REQUEST_TYPES)[number]>(
      VEHICLE_MAINTENANCE_REQUEST_TYPES[0]
    );
  const [description, setDescription] = useState("");
  const [preferredMaintenanceDate, setPreferredMaintenanceDate] = useState(
    todayDateString
  );
  const [error, setError] = useState("");
  const driverId = profile?.id;
  const driverName = profile?.fullName;

  const load = useCallback(async () => {
    if (!driverId || !driverName) {
      setVehicle(null);
      setRequests([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const [assigned, driverRequests] = await Promise.all([
        fetchAssignedVehicle(driverName),
        fetchDriverVehicleMaintenanceRequests(driverId),
      ]);
      setVehicle(assigned);
      setRequests(driverRequests);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load vehicle information."
      );
    } finally {
      setLoading(false);
    }
  }, [driverId, driverName]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const activeRequest = requests.find(
    (request) =>
      request.vehicleId === vehicle?.id &&
      ["pending", "approved", "in_progress"].includes(request.status)
  );

  async function sendRequest() {
    if (!vehicle) return;
    setSaving(true);
    setError("");
    try {
      const result = await submitVehicleMaintenanceRequest({
        vehicleId: vehicle.id,
        requestType,
        description,
        preferredMaintenanceDate,
      });
      if (!result.success) {
        setError(result.error);
        return;
      }
      setDescription("");
      setModalOpen(false);
      setSubmittedRequest(result.request);
      await load();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not submit the maintenance request."
      );
    } finally {
      setSaving(false);
    }
  }

  function submitAnotherRequest() {
    setSubmittedRequest(null);
    setRequestType(VEHICLE_MAINTENANCE_REQUEST_TYPES[0]);
    setDescription("");
    setPreferredMaintenanceDate(todayDateString());
    setError("");
    setModalOpen(true);
  }

  if (submittedRequest && vehicle) {
    const submittedStatus = submittedRequest.status.replace("_", " ");
    return (
      <View
        style={[
          styles.successScreen,
          {
            paddingBottom: insets.bottom,
          },
        ]}
      >
        <AppHeader title="Request Submitted" showBack module="driver" />
        <ScrollView
          contentContainerStyle={styles.successContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.successCard}>
            <View style={styles.successHeader}>
              <View style={styles.successIcon}>
                <Ionicons
                  name="checkmark-circle"
                  size={34}
                  color={colors.primary}
                />
              </View>
              <View style={styles.successHeaderText}>
                <Text style={styles.successTitle}>
                  Maintenance Request Submitted
                </Text>
                <Text style={styles.helper}>
                  Your request was successfully submitted to the ECOTRACK
                  admin.
                </Text>
              </View>
            </View>

            <View style={styles.detailsCard}>
              <View style={styles.detailsHeader}>
                <Text style={styles.detailsTitle}>Request Details</Text>
                <Text style={styles.pendingBadge}>
                  {submittedStatus.charAt(0).toUpperCase() +
                    submittedStatus.slice(1)}
                </Text>
              </View>
              {[
                {
                  icon: "document-text-outline" as const,
                  label: "Request ID",
                  value: formatRequestId(submittedRequest.id),
                },
                {
                  icon: "person-outline" as const,
                  label: "Driver Name",
                  value: profile?.fullName ?? "Driver",
                },
                {
                  icon: "car-outline" as const,
                  label: "Vehicle Plate Number",
                  value: vehicle.plateNumber,
                },
                {
                  icon: "bus-outline" as const,
                  label: "Vehicle Type",
                  value: vehicle.vehicleType,
                },
                {
                  icon: "construct-outline" as const,
                  label: "Vehicle Model",
                  value: vehicle.model,
                },
                {
                  icon: "build-outline" as const,
                  label: "Maintenance Type",
                  value: submittedRequest.requestType,
                },
                {
                  icon: "calendar-outline" as const,
                  label: "Preferred Maintenance Date",
                  value: formatMaintenanceDate(
                    submittedRequest.preferredMaintenanceDate
                  ),
                },
                {
                  icon: "reader-outline" as const,
                  label: "Description",
                  value: submittedRequest.description,
                },
                {
                  icon: "time-outline" as const,
                  label: "Date Submitted",
                  value: formatSubmittedDate(submittedRequest.requestedAt),
                },
              ].map((item) => (
                <View key={item.label} style={styles.detailsRow}>
                  <Ionicons
                    name={item.icon}
                    size={17}
                    color={colors.textMuted}
                  />
                  <Text style={styles.detailsLabel}>{item.label}</Text>
                  <Text style={styles.detailsValue}>{item.value}</Text>
                </View>
              ))}
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={submitAnotherRequest}
              style={styles.submitAnother}
            >
              <Ionicons
                name="add-circle-outline"
                size={21}
                color={colors.primary}
              />
              <Text style={styles.submitAnotherText}>
                Submit Another Request
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <AppHeader title="Manage Vehicle" showBack module="driver" />
      <ScrollView contentContainerStyle={styles.content}>
        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <>
            {vehicle ? (
              <>
            <View style={styles.vehicleCard}>
              <View style={styles.vehicleHeading}>
                <View style={styles.vehicleIcon}>
                  <Ionicons name="bus" size={25} color={colors.primary} />
                </View>
                <View style={styles.vehicleTitle}>
                  <Text style={styles.vehicleCode}>{vehicle.vehicleCode}</Text>
                  <Text style={styles.vehicleModel}>
                    {vehicle.plateNumber} · {vehicle.vehicleType}
                  </Text>
                  <Text style={styles.vehicleModel}>{vehicle.model}</Text>
                </View>
              </View>
              <View style={styles.odometerCard}>
                <Text style={styles.label}>Current odometer</Text>
                <Text style={styles.odometerValue}>
                  {vehicle.currentOdometerKm.toLocaleString(undefined, {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}{" "}
                  <Text style={styles.km}>km</Text>
                </Text>
                <Text style={styles.helper}>
                  Updated after completed collections using accepted GPS readings.
                </Text>
              </View>
              <View style={styles.maintenanceSection}>
                <Text style={styles.sectionTitle}>Maintenance</Text>
                <InfoRow
                  label="Last service"
                  value={`${formatDate(vehicle.lastMaintenanceDate)}${
                    vehicle.lastMaintenanceOdometerKm === null
                      ? ""
                      : ` · ${vehicle.lastMaintenanceOdometerKm.toLocaleString()} km`
                  }`}
                  styles={styles}
                />
                <InfoRow
                  label="Next service"
                  value={`${vehicle.maintenanceType ?? "Service"} · ${formatDate(
                    vehicle.nextMaintenanceDate
                  )}${
                    vehicle.nextMaintenanceOdometerKm === null
                      ? ""
                      : ` · ${vehicle.nextMaintenanceOdometerKm.toLocaleString()} km`
                  }`}
                  styles={styles}
                />
              </View>
            </View>

            {activeRequest ? (
              <View style={styles.notice}>
                <Ionicons name="time-outline" size={19} color={colors.warning} />
                <Text style={styles.noticeText}>
                  You already have a {activeRequest.status.replace("_", " ")} maintenance request.
                </Text>
              </View>
            ) : (
              <AppButton
                label="Request Maintenance"
                onPress={() => setModalOpen(true)}
                variant="primary"
              />
            )}
              </>
            ) : (
              <View style={styles.emptyCard}>
                <Ionicons name="bus-outline" size={32} color={colors.textMuted} />
                <Text style={styles.sectionTitle}>No vehicle assigned</Text>
                <Text style={styles.helper}>
                  Ask an administrator to assign an active vehicle to one of your collection schedules.
                </Text>
              </View>
            )}
            <View style={styles.requestList}>
              <Text style={styles.sectionTitle}>Maintenance Requests</Text>
              {requests.length ? (
                requests.map((request) => {
                  const expanded = Boolean(expandedRequests[request.id]);
                  const requestVehicle =
                    request.vehicleId === vehicle?.id ? vehicle : null;
                  const details = [
                    {
                      label: "Request ID",
                      value: formatRequestId(request.id),
                    },
                    {
                      label: "Driver Name",
                      value: profile?.fullName ?? "Driver",
                    },
                    {
                      label: "Vehicle Plate Number",
                      value:
                        request.plateNumber ??
                        requestVehicle?.plateNumber ??
                        "Unavailable",
                    },
                    {
                      label: "Vehicle Type",
                      value:
                        request.vehicleType ??
                        requestVehicle?.vehicleType ??
                        "Unavailable",
                    },
                    {
                      label: "Vehicle Model",
                      value:
                        request.vehicleModel ??
                        requestVehicle?.model ??
                        "Unavailable",
                    },
                    {
                      label: "Maintenance Type",
                      value: request.requestType,
                    },
                    {
                      label: "Preferred Maintenance Date",
                      value: formatMaintenanceDate(
                        request.preferredMaintenanceDate
                      ),
                    },
                    {
                      label: "Description",
                      value: request.description,
                    },
                    {
                      label: "Date Submitted",
                      value: formatSubmittedDate(request.requestedAt),
                    },
                    ...(request.scheduledMaintenanceDate
                      ? [
                          {
                            label: "Scheduled Maintenance",
                            value: formatDate(request.scheduledMaintenanceDate),
                          },
                        ]
                      : []),
                    ...(request.adminNote
                      ? [{ label: "Admin Response", value: request.adminNote }]
                      : []),
                  ];

                  return (
                    <View key={request.id} style={styles.requestCard}>
                      <View style={styles.requestTop}>
                        <Text style={styles.requestType}>{request.requestType}</Text>
                        <Text style={styles.requestStatus}>
                          {request.status.replace("_", " ")}
                        </Text>
                      </View>
                      <Text
                        numberOfLines={expanded ? 1 : 2}
                        style={styles.requestDescription}
                      >
                        {request.description}
                      </Text>
                      {request.preferredMaintenanceDate ? (
                        <Text style={styles.requestDate}>
                          Preferred maintenance date:{" "}
                          {formatMaintenanceDate(request.preferredMaintenanceDate)}
                        </Text>
                      ) : null}
                      <Text style={styles.requestDate}>
                        {formatSubmittedDate(request.requestedAt)}
                      </Text>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                          expanded ? "Hide full request details" : "View full request details"
                        }
                        accessibilityState={{ expanded }}
                        onPress={() =>
                          setExpandedRequests((current) => ({
                            ...current,
                            [request.id]: !current[request.id],
                          }))
                        }
                        style={styles.requestExpand}
                      >
                        <Text style={styles.requestExpandText}>
                          {expanded ? "Hide details" : "View full details"}
                        </Text>
                        <Ionicons
                          name={expanded ? "chevron-up" : "chevron-down"}
                          size={18}
                          color={colors.primary}
                        />
                      </Pressable>
                      {expanded ? (
                        <View style={styles.requestDetails}>
                          {details.map((item) => (
                            <View key={item.label} style={styles.requestDetailRow}>
                              <Text style={styles.requestDetailLabel}>{item.label}</Text>
                              <Text style={styles.requestDetailValue}>{item.value}</Text>
                            </View>
                          ))}
                        </View>
                      ) : null}
                    </View>
                  );
                })
              ) : (
                <Text style={styles.helper}>No maintenance requests yet.</Text>
              )}
            </View>
          </>
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>

      <Modal
        visible={modalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modal}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.sectionTitle}>Request vehicle maintenance</Text>
            <Text style={styles.label}>Request type</Text>
            <View style={styles.typeList}>
              {VEHICLE_MAINTENANCE_REQUEST_TYPES.map((type) => (
                <Pressable
                  key={type}
                  onPress={() => setRequestType(type)}
                  style={[
                    styles.typeOption,
                    requestType === type && styles.typeOptionSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.typeOptionText,
                      requestType === type && styles.typeOptionTextSelected,
                    ]}
                  >
                    {type}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.label}>Preferred maintenance date</Text>
            <Pressable
              onPress={() => setDatePickerOpen(true)}
              disabled={saving}
              style={styles.datePickerButton}
            >
              <Text style={styles.datePickerText}>
                {formatMaintenanceDate(preferredMaintenanceDate)}
              </Text>
              <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
            </Pressable>
            <TextInput
              multiline
              maxLength={2000}
              value={description}
              onChangeText={setDescription}
              placeholder="Describe the issue or service needed"
              placeholderTextColor={colors.textMuted}
              style={styles.description}
              textAlignVertical="top"
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <AppButton
              label="Send Request"
              onPress={() => void sendRequest()}
              loading={saving}
              disabled={!description.trim()}
            />
            <AppButton
              label="Cancel"
              onPress={() => setModalOpen(false)}
              variant="ghost"
              disabled={saving}
            />
          </ScrollView>
        </View>
      </Modal>

      <Modal
        visible={datePickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDatePickerOpen(false)}
      >
        <View style={styles.datePickerBackdrop}>
          <View style={styles.datePickerSheet}>
            <View style={styles.datePickerHeader}>
              <Text style={styles.datePickerTitle}>Preferred maintenance date</Text>
              <Pressable onPress={() => setDatePickerOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.textMuted} />
              </Pressable>
            </View>
            <Calendar
              minDate={todayDateString()}
              markedDates={{
                [preferredMaintenanceDate]: {
                  selected: true,
                  selectedColor: colors.primary,
                },
              }}
              onDayPress={(day) => {
                setPreferredMaintenanceDate(day.dateString);
                setDatePickerOpen(false);
              }}
              theme={{
                backgroundColor: colors.surface,
                calendarBackground: colors.surface,
                textSectionTitleColor: colors.textMuted,
                selectedDayBackgroundColor: colors.primary,
                selectedDayTextColor: "#ffffff",
                todayTextColor: colors.primary,
                dayTextColor: colors.text,
                textDisabledColor: colors.textMuted,
                monthTextColor: colors.text,
                arrowColor: colors.primary,
              }}
            />
          </View>
        </View>
      </Modal>

    </View>
  );
}

function InfoRow({
  label,
  value,
  styles,
}: {
  label: string;
  value: string;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
    vehicleCard: {
      padding: spacing.md,
      gap: spacing.md,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    vehicleHeading: { flexDirection: "row", alignItems: "center", gap: spacing.md },
    vehicleIcon: {
      width: 52,
      height: 52,
      borderRadius: radius.md,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.primaryLight,
    },
    vehicleTitle: { flex: 1, gap: 2 },
    vehicleCode: { color: colors.text, fontSize: fontSize.lg, fontWeight: "800" },
    vehicleModel: { color: colors.textMuted, fontSize: fontSize.sm },
    odometerCard: {
      padding: spacing.md,
      borderRadius: radius.md,
      backgroundColor: colors.background,
      gap: spacing.xs,
    },
    label: { color: colors.textMuted, fontSize: fontSize.sm, fontWeight: "600" },
    odometerValue: { color: colors.text, fontSize: fontSize.xxl, fontWeight: "800" },
    km: { color: colors.textMuted, fontSize: fontSize.md, fontWeight: "600" },
    helper: { color: colors.textMuted, fontSize: fontSize.sm, lineHeight: 19 },
    maintenanceSection: { gap: spacing.sm },
    sectionTitle: { color: colors.text, fontSize: fontSize.md, fontWeight: "800" },
    infoRow: {
      gap: 3,
      paddingVertical: spacing.xs,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    infoValue: { color: colors.text, fontSize: fontSize.sm, fontWeight: "600" },
    notice: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      padding: spacing.md,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    noticeText: { flex: 1, color: colors.text, fontSize: fontSize.sm },
    requestList: { gap: spacing.sm },
    requestCard: {
      gap: spacing.xs,
      padding: spacing.md,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    requestTop: { flexDirection: "row", justifyContent: "space-between", gap: spacing.sm },
    requestType: { color: colors.text, fontSize: fontSize.sm, fontWeight: "700" },
    requestStatus: {
      color: colors.primary,
      fontSize: fontSize.xs,
      fontWeight: "800",
      textTransform: "capitalize",
    },
    requestDescription: { color: colors.text, fontSize: fontSize.sm, lineHeight: 19 },
    requestDate: { color: colors.textMuted, fontSize: fontSize.xs },
    requestExpand: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingTop: spacing.xs,
    },
    requestExpandText: {
      color: colors.primary,
      fontSize: fontSize.xs,
      fontWeight: "700",
    },
    requestDetails: {
      gap: spacing.sm,
      paddingTop: spacing.sm,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    requestDetailRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: spacing.sm,
    },
    requestDetailLabel: {
      flex: 1,
      color: colors.textMuted,
      fontSize: fontSize.xs,
    },
    requestDetailValue: {
      flex: 1.2,
      color: colors.text,
      fontSize: fontSize.xs,
      fontWeight: "600",
      textAlign: "right",
    },
    emptyCard: {
      alignItems: "center",
      gap: spacing.sm,
      padding: spacing.lg,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    error: { color: colors.danger, fontSize: fontSize.sm },
    modalBackdrop: {
      flex: 1,
      justifyContent: "flex-end",
      backgroundColor: "#0008",
    },
    modalScroll: {
      maxHeight: "92%",
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      backgroundColor: colors.surface,
    },
    modal: {
      gap: spacing.md,
      padding: spacing.lg,
      paddingBottom: spacing.xl,
      backgroundColor: colors.surface,
    },
    typeList: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
    typeOption: {
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.border,
    },
    typeOptionSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.primaryLight,
    },
    typeOptionText: { color: colors.textMuted, fontSize: fontSize.xs },
    typeOptionTextSelected: { color: colors.primary, fontWeight: "700" },
    datePickerButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      backgroundColor: colors.background,
      paddingHorizontal: spacing.md,
      paddingVertical: 14,
    },
    datePickerText: { color: colors.text, fontSize: fontSize.md },
    datePickerBackdrop: {
      flex: 1,
      justifyContent: "center",
      padding: spacing.md,
      backgroundColor: "#0008",
    },
    datePickerSheet: {
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
      padding: spacing.md,
    },
    datePickerHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: spacing.sm,
    },
    datePickerTitle: { color: colors.text, fontSize: fontSize.md, fontWeight: "700" },
    description: {
      minHeight: 110,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      padding: spacing.md,
      color: colors.text,
      backgroundColor: colors.background,
      fontSize: fontSize.md,
    },
    successScreen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    successContent: {
      flexGrow: 1,
      justifyContent: "center",
      padding: spacing.md,
    },
    successCard: {
      gap: spacing.md,
      padding: spacing.md,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    successHeader: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: spacing.sm,
    },
    successIcon: {
      width: 48,
      height: 48,
      borderRadius: radius.full,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.primaryLight,
    },
    successHeaderText: {
      flex: 1,
      gap: spacing.xs,
    },
    successTitle: {
      color: colors.text,
      fontSize: fontSize.lg,
      fontWeight: "800",
    },
    detailsCard: {
      gap: spacing.md,
      padding: spacing.md,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
    },
    detailsHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.sm,
    },
    detailsTitle: {
      flex: 1,
      color: colors.text,
      fontSize: fontSize.md,
      fontWeight: "800",
    },
    pendingBadge: {
      overflow: "hidden",
      borderRadius: radius.full,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      backgroundColor: colors.warning + "22",
      color: colors.warning,
      fontSize: fontSize.xs,
      fontWeight: "700",
      textTransform: "capitalize",
    },
    detailsRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: spacing.sm,
    },
    detailsLabel: {
      flex: 1,
      color: colors.textMuted,
      fontSize: fontSize.xs,
    },
    detailsValue: {
      flex: 1.2,
      color: colors.text,
      fontSize: fontSize.xs,
      fontWeight: "600",
      textAlign: "right",
    },
    submitAnother: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: spacing.xs,
      padding: spacing.sm,
    },
    submitAnotherText: {
      color: colors.primary,
      fontSize: fontSize.sm,
      fontWeight: "700",
    },
  });
}
