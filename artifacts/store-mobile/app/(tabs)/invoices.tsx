import { useListInvoices } from "@workspace/api-client-react";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";

import { useColors } from "@/hooks/useColors";

const TYPE_FILTERS = [
  { label: "الكل", value: undefined },
  { label: "مبيعات", value: "sale" as const },
  { label: "مشتريات", value: "purchase" as const },
];

const STATUS_COLORS: Record<string, string> = {
  paid: "#16a34a",
  pending: "#d97706",
  cancelled: "#dc2626",
};
const STATUS_LABELS: Record<string, string> = {
  paid: "مدفوع",
  pending: "معلق",
  cancelled: "ملغي",
};

export default function InvoicesScreen() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [typeFilter, setTypeFilter] = useState<"sale" | "purchase" | undefined>(undefined);

  const { data: invoices, isLoading, refetch } = useListInvoices({ type: typeFilter });

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.primary, paddingTop: topPad + 12 }]}>
        <View style={styles.headerRow}>
          <Text style={[styles.headerTitle, { color: "#fff", fontFamily: "Inter_700Bold" }]}>الفواتير</Text>
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: "rgba(255,255,255,0.2)" }]}
            onPress={() => router.push("/invoices/new")}
          >
            <Feather name="plus" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
        <View style={styles.filterRow}>
          {TYPE_FILTERS.map((f) => (
            <TouchableOpacity
              key={String(f.value)}
              style={[
                styles.filterChip,
                typeFilter === f.value
                  ? { backgroundColor: "#fff" }
                  : { backgroundColor: "rgba(255,255,255,0.15)" },
              ]}
              onPress={() => setTypeFilter(f.value)}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: typeFilter === f.value ? colors.primary : "#fff", fontFamily: "Inter_500Medium" },
                ]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={invoices}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ padding: 16, paddingBottom: bottomPad + 100 }}
          showsVerticalScrollIndicator={false}
          onRefresh={refetch}
          refreshing={isLoading}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>🧾</Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                لا توجد فواتير
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => router.push(`/invoices/${item.id}` as any)}
            >
              <View style={styles.cardRow}>
                <View style={styles.cardLeft}>
                  <Text style={[styles.invoiceNum, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>
                    {item.invoiceNumber}
                  </Text>
                  <Text style={[styles.invoiceType, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                    {item.type === "sale" ? "🛒 مبيعات" : "📥 مشتريات"}
                  </Text>
                  {item.customerName && (
                    <Text style={[styles.invoiceCustomer, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                      {item.customerName}
                    </Text>
                  )}
                </View>
                <View style={styles.cardRight}>
                  <Text style={[styles.invoiceTotal, { color: colors.accent, fontFamily: "Inter_700Bold" }]}>
                    {Number(item.total).toFixed(2)} ر.س
                  </Text>
                  <View style={[styles.statusBadge, { backgroundColor: (STATUS_COLORS[item.status] ?? colors.muted) + "20" }]}>
                    <Text style={[styles.statusText, { color: STATUS_COLORS[item.status] ?? colors.mutedForeground, fontFamily: "Inter_600SemiBold" }]}>
                      {STATUS_LABELS[item.status] ?? item.status}
                    </Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 14, gap: 10 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerTitle: { fontSize: 22 },
  addBtn: { borderRadius: 8, padding: 8 },
  filterRow: { flexDirection: "row", gap: 8 },
  filterChip: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  filterText: { fontSize: 13 },
  card: { borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1 },
  cardRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  cardLeft: { flex: 1, gap: 3 },
  cardRight: { alignItems: "flex-end", gap: 6 },
  invoiceNum: { fontSize: 15 },
  invoiceType: { fontSize: 13 },
  invoiceCustomer: { fontSize: 12 },
  invoiceTotal: { fontSize: 17 },
  statusBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  statusText: { fontSize: 12 },
  empty: { alignItems: "center", paddingTop: 60, gap: 12 },
  emptyIcon: { fontSize: 48 },
  emptyText: { fontSize: 16 },
});
