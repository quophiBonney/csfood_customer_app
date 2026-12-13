import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Dimensions,
  Modal,
  Pressable,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import type { Address } from "@/hooks/useDeliveryAddress";

type LocationSheetProps = {
  visible: boolean;
  addresses: Address[];
  selectedAddressId?: string | null;
  deletingAddressId?: string | null;
  loading?: boolean;
  onClose: () => void;
  onSelect: (address: Address) => void;
  onRemove: (addressId: string) => void;
  onAllowLocation: () => void;
};

export default function LocationSheet({
  visible,
  addresses,
  selectedAddressId = null,
  deletingAddressId = null,
  loading = false,
  onClose,
  onSelect,
  onRemove,
  onAllowLocation,
}: LocationSheetProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.handle} />

          <View style={styles.sheetHeader}>
            <View style={styles.iconWrap}>
              <Ionicons name="location-outline" size={24} color="#111827" />
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={styles.closeButton}
              activeOpacity={0.8}
            >
              <Ionicons name="close" size={20} color="#111827" />
            </TouchableOpacity>
          </View>

          <AppText variant="bold" style={styles.sheetTitle}>
            Select your address
          </AppText>

          <AppText style={styles.sheetText}>
            Choose one of your saved addresses below to set it as your current
            delivery location.
          </AppText>

          {addresses.length > 0 ? (
            <View style={styles.addressList}>
              {addresses.map((address) => {
                const isSelected = selectedAddressId === address._id;
                const isDeleting = deletingAddressId === address._id;

                return (
                  <View key={address._id} style={styles.addressRow}>
                    <TouchableOpacity
                      style={[
                        styles.addressCard,
                        isSelected && styles.addressCardSelected,
                      ]}
                      onPress={() => onSelect(address)}
                      activeOpacity={0.85}
                    >
                      <View style={styles.addressIcon}>
                        <Ionicons
                          name="location-sharp"
                          size={18}
                          color={isSelected ? "#111827" : "#6B7280"}
                        />
                      </View>

                      <View style={styles.addressTextWrap}>
                        <AppText
                          style={styles.addressDetails}
                          numberOfLines={2}
                        >
                          {address.line1}
                        </AppText>
                      </View>

                      {isSelected ? (
                        <Ionicons
                          name="checkmark-circle"
                          size={22}
                          color="#111827"
                        />
                      ) : (
                        <Ionicons
                          name="chevron-forward"
                          size={20}
                          color="#9CA3AF"
                        />
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={() => onRemove(address._id)}
                      disabled={isDeleting}
                      activeOpacity={0.8}
                    >
                      {isDeleting ? (
                        <ActivityIndicator size="small" color="#DC2626" />
                      ) : (
                        <Ionicons
                          name="trash-outline"
                          size={20}
                          color="#DC2626"
                        />
                      )}
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <AppText variant="bold" style={styles.emptyStateTitle}>
                No saved address yet
              </AppText>
              <AppText style={styles.emptyStateText}>
                Turn on location so we can detect and save your delivery
                address.
              </AppText>
            </View>
          )}

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={onAllowLocation}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <AppText variant="bold" style={styles.primaryButtonText}>
                Allow location
              </AppText>
            )}
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const { height } = Dimensions.get("window");

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  sheet: {
    minHeight: height * 0.4,
    backgroundColor: "#fff",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 22,
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: -4 },
    elevation: 20,
  },
  handle: {
    width: 54,
    height: 5,
    borderRadius: 999,
    backgroundColor: "#E5E7EB",
    alignSelf: "center",
    marginBottom: 16,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  sheetTitle: {
    fontSize: 20,
    color: "#111827",
    marginBottom: 5,
    textAlign: "center",
  },
  sheetText: {
    fontSize: 14,
    lineHeight: 20,
    color: "#6B7280",
    marginBottom: 14,
    textAlign: "center",
  },
  addressList: {
    gap: 12,
    marginBottom: 16,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  addressCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    gap: 12,
  },
  addressCardSelected: {
    borderColor: "#111827",
    backgroundColor: "#F3F4F6",
  },
  addressIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  addressTextWrap: {
    flex: 1,
  },
  addressDetails: {
    fontSize: 13,
    lineHeight: 18,
    color: "#6B7280",
  },
  deleteButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  emptyState: {
    backgroundColor: "#F9FAFB",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  emptyStateTitle: {
    fontSize: 15,
    color: "#111827",
    marginBottom: 4,
  },
  emptyStateText: {
    fontSize: 13,
    lineHeight: 18,
    color: "#6B7280",
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 30,
  },
  primaryButtonText: {
    color: "#fff",
    fontSize: 15,
  },
});
