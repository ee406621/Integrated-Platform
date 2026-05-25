import { useGetInvoice, useUpdateInvoice } from "@workspace/api-client-react";
import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";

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

export default function InvoiceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();

  const { data: invoice, isLoading, refetch } = useGetInvoice({ id: Number(id) });
  const updateMutation = useUpdateInvoice();

  const handleStatusChange = (status: "paid" | "pending" | "cancelled") => {
    updateMutation.mutate(
      { id: Number(id), data: { status } },
      {
        onSuccess: () => refetch(),
        onError: () => Alert.alert("خطأ", "فشل تحديث الفاتورة"),
      }
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!invoice) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.mutedForeground }}>الفاتورة غير موجودة</Text>
      </View>
    );
  }

  const statusColor = STATUS_COLORS[invoice.status] ?? colors.mutedForeground;

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={{ padding: 16 }}>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.invoiceHeader}>
          <View>
            <Text style={[styles.invoiceNum, { color: colors.text, fontFamily: "Inter_700Bold" }]}>
              {invoice.invoiceNumber}
            </Text>
            <Text style={[styles.invoiceType, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
              {invoice.type === "sale" ? "🛒 فاتورة مبيعات" : "📥 فاتورة مشتريات"}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusColor + "20" }]}>
            <Text style={[styles.statusText, { color: statusColor, fontFamily: "Inter_700Bold" }]}>
              {STATUS_LABELS[invoice.status] ?? invoice.status}
            </Text>
          </View>
        </View>

        {invoice.customerName && (
          <Row label="العميل" value={invoice.customerName} colors={colors} />
        )}
        {invoice.supplierName && (
          <Row label="المورد" value={invoice.supplierName} colors={colors} />
        )}
        <Row label="تاريخ الإصدار" value={new Date(invoice.issueDate).toLocaleDateString("ar-SA")} colors={colors} />
        {invoice.notes && <Row label="ملاحظات" value={invoice.notes} colors={colors} />}
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>
          العناصر
        </Text>
        {invoice.items?.map((item, i) => (
          <View key={i} style={[styles.itemRow, { borderBottomColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.itemName, { color: colors.text, fontFamily: "Inter_500Medium" }]}>
                {item.productName}
              </Text>
              <Text style={[styles.itemDetail, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                {item.quantity} × {Number(item.unitPrice).toFixed(2)} ر.س
              </Text>
            </View>
            <Text style={[styles.itemTotal, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>
              {Number(item.total).toFixed(2)} ر.س
            </Text>
          </View>
        ))}
        <View style={styles.totalRow}>
          <Text style={[styles.totalLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>
            الإجمالي
          </Text>
          <Text style={[styles.totalValue, { color: colors.primary, fontFamily: "Inter_700Bold" }]}>
            {Number(invoice.total).toFixed(2)} ر.س
          </Text>
        </View>
      </View>

      {invoice.status === "pending" && (
        <View style={styles.statusActions}>
          <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: "Inter_600SemiBold", marginBottom: 10 }]}>
            تحديث الحالة
          </Text>
          <View style={styles.statusRow}>
            <TouchableOpacity
              style={[styles.statusBtn, { backgroundColor: STATUS_COLORS.paid + "20" }]}
              onPress={() => handleStatusChange("paid")}
              disabled={updateMutation.isPending}
            >
              <Text style={[styles.statusBtnText, { color: STATUS_COLORS.paid, fontFamily: "Inter_600SemiBold" }]}>
                ✓ مدفوع
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.statusBtn, { backgroundColor: STATUS_COLORS.cancelled + "20" }]}
              onPress={() => handleStatusChange("cancelled")}
              disabled={updateMutation.isPending}
            >
              <Text style={[styles.statusBtnText, { color: STATUS_COLORS.cancelled, fontFamily: "Inter_600SemiBold" }]}>
                ✕ ملغي
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

function Row({ label, value, colors }: { label: string; value: string; colors: ReturnType<typeof useColors> }) {
  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      <Text style={[styles.rowLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{label}</Text>
      <Text style={[styles.rowValue, { color: colors.text, fontFamily: "Inter_500Medium" }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  card: { borderRadius: 14, padding: 16, borderWidth: 1, marginBottom: 14 },
  invoiceHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 },
  invoiceNum: { fontSize: 20, marginBottom: 4 },
  invoiceType: { fontSize: 14 },
  statusBadge: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  statusText: { fontSize: 13 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: 1 },
  rowLabel: { fontSize: 14 },
  rowValue: { fontSize: 14 },
  sectionTitle: { fontSize: 16, marginBottom: 8 },
  itemRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1 },
  itemName: { fontSize: 14, marginBottom: 2 },
  itemDetail: { fontSize: 12 },
  itemTotal: { fontSize: 14 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 12 },
  totalLabel: { fontSize: 15 },
  totalValue: { fontSize: 22 },
  statusActions: { marginBottom: 30 },
  statusRow: { flexDirection: "row", gap: 10 },
  statusBtn: { flex: 1, borderRadius: 10, padding: 14, alignItems: "center" },
  statusBtnText: { fontSize: 15 },
});
