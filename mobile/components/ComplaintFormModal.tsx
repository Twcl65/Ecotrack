import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import AppButton from "@/components/AppButton";
import AppSelect from "@/components/AppSelect";
import { useTheme } from "@/context/ThemeContext";
import { fetchBarangayNames } from "@/lib/data/barangays";
import { COMPLAINT_TYPES } from "@/lib/data/complaints";
import { fontSize, radius, spacing, type ThemeColors } from "@/constants/theme";

export type ComplaintFormValues = {
  complaintType: string;
  barangay: string;
  description: string;
  attachmentUri: string | null;
};

type Props = {
  visible: boolean;
  loading: boolean;
  onClose: () => void;
  onSubmit: (values: ComplaintFormValues) => void;
};

export default function ComplaintFormModal({
  visible,
  loading,
  onClose,
  onSubmit,
}: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [barangays, setBarangays] = useState<string[]>([]);
  const [barangaysLoading, setBarangaysLoading] = useState(false);
  const [complaintType, setComplaintType] = useState(COMPLAINT_TYPES[0]);
  const [barangay, setBarangay] = useState("");
  const [description, setDescription] = useState("");
  const [attachmentUri, setAttachmentUri] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setComplaintType(COMPLAINT_TYPES[0]);
    setDescription("");
    setBarangay("");
    setAttachmentUri(null);
    setBarangaysLoading(true);

    fetchBarangayNames()
      .then((names) => {
        setBarangays(names);
        setBarangay(names[0] ?? "");
      })
      .finally(() => setBarangaysLoading(false));
  }, [visible]);

  function handleSubmit() {
    onSubmit({ complaintType, barangay, description, attachmentUri });
  }

  async function choosePhoto() {
    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Photo access required",
        "Allow photo access to attach an image to your complaint."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled) setAttachmentUri(result.assets[0].uri);
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.sheetWrap}
        >
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Submit Complaint</Text>
              <Pressable onPress={onClose} hitSlop={8}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.formScroll}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.form}
            >
              <AppSelect
                label="Complaint Type"
                value={complaintType}
                options={[...COMPLAINT_TYPES]}
                onChange={setComplaintType}
              />

              {barangaysLoading ? (
                <View style={styles.loadingField}>
                  <Text style={styles.label}>Location</Text>
                  <View style={styles.loadingBox}>
                    <ActivityIndicator color={colors.primary} size="small" />
                    <Text style={styles.loadingText}>Loading barangays...</Text>
                  </View>
                </View>
              ) : (
                <AppSelect
                  label="Location"
                  value={barangay}
                  options={barangays}
                  placeholder="Select barangay"
                  onChange={setBarangay}
                />
              )}

              <View style={styles.field}>
                <Text style={styles.label}>Description</Text>
                <TextInput
                  style={styles.textarea}
                  multiline
                  numberOfLines={5}
                  placeholder="Enter your complaint here..."
                  placeholderTextColor={colors.textMuted}
                  value={description}
                  onChangeText={setDescription}
                  textAlignVertical="top"
                />
              </View>

              <Pressable
                onPress={() => void choosePhoto()}
                accessibilityRole="button"
                accessibilityLabel={
                  attachmentUri ? "Change complaint photo" : "Upload complaint photo"
                }
                style={styles.upload}
              >
                {attachmentUri ? (
                  <>
                    <Image
                      source={{ uri: attachmentUri }}
                      style={styles.uploadPreview}
                      alt="Selected complaint photo"
                      accessibilityLabel="Selected complaint photo"
                    />
                    <Text style={styles.uploadText}>Change Photo</Text>
                  </>
                ) : (
                  <>
                    <Ionicons
                      name="camera-outline"
                      size={22}
                      color={colors.primary}
                    />
                    <Text style={styles.uploadText}>Upload Photo (Optional)</Text>
                  </>
                )}
              </Pressable>

              <AppButton
                label="Submit Complaint"
                onPress={handleSubmit}
                loading={loading}
                disabled={!barangay || barangaysLoading}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  sheetWrap: { width: "100%", maxHeight: "92%" },
  sheet: {
    maxHeight: "100%",
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingBottom: spacing.lg,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sheetTitle: {
    fontSize: fontSize.lg,
    fontWeight: "800",
    color: colors.text,
  },
  form: {
    padding: spacing.md,
    gap: spacing.md,
  },
  formScroll: { flexShrink: 1 },
  field: { gap: spacing.sm },
  loadingField: { gap: spacing.sm },
  label: {
    fontSize: fontSize.sm,
    fontWeight: "600",
    color: colors.text,
  },
  loadingBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
  },
  loadingText: {
    color: colors.textMuted,
    fontSize: fontSize.md,
  },
  textarea: {
    minHeight: 120,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    padding: spacing.md,
    fontSize: fontSize.md,
    color: colors.text,
  },
  upload: {
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: "dashed",
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    backgroundColor: colors.background,
  },
  uploadPreview: {
    width: "100%",
    height: 180,
    borderRadius: radius.md,
  },
  uploadText: {
    color: colors.primary,
    fontWeight: "600",
  },
  });
}
