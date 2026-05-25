import {
  useGetDashboardStats,
  useGetLowStockProducts,
  useGetRecentInvoices,
} from "@workspace/api-client-react";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

function StatCard({
  label,
  value,
  color,
  icon,
}: {
  label: string;
  value: string | number;
  color: string;
  icon: string;
}) {
  const colors = useColors();
  return (
    <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Feather name={icon as any} size={22} color={color} />
      <Text style={[styles.statValue, { color, fontFamily: "Inter_700Bold" }]}>
        {value}
      </Text>
      <Text style={[styles.statLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
        {label}
      </Text>
    </View>
  );
}

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { data: stats, isLoading: loadingStats } = useGetDashboardStats();
  const { data: lowStock } = useGetLowStockProducts();
  const { data: recentInvoices } = useGetRecentInvoices();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.primary, paddingTop: topPad + 12 }]}>
        <Text style={[styles.headerTitle, { color: "#fff", fontFamily: "Inter_700Bold" }]}>
          لوحة التحكم
        </Text>
        <Text style={[styles.headerSubtitle, { color: "rgba(255,255,255,0.8)", fontFamily: "Inter_400Regular" }]}>
          نظام إدارة المخازن
        </Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: bottomPad + 100 }}
        showsVerticalScrollIndicator={false}
      >
        {loadingStats ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : (
          <>
            <View style={styles.statsGrid}>
              <StatCard label="إجمالي المنتجات" value={stats?.totalProducts ?? 0} color={colors.primary} icon="package" />
              <StatCard label="إجمالي الفواتير" value={stats?.totalInvoices ?? 0} color={colors.accent} icon="file-text" />
              <StatCard label="إجمالي العملاء" value={stats?.totalCustomers ?? 0} color={colors.info} icon="users" />
              <StatCard label="منخفض المخزون" value={stats?.lowStockCount ?? 0} color={colors.destructive} icon="alert-triangle" />
            </View>

            <View style={[styles.revenueCard, { backgroundColor: colors.primary }]}>
              <Text style={[styles.revenueLabel, { color: "rgba(255,255,255,0.8)", fontFamily: "Inter_400Regular" }]}>
                إجمالي الإيرادات
              </Text>
              <Text style={[styles.revenueValue, { color: "#fff", fontFamily: "Inter_700Bold" }]}>
                {Number(stats?.totalRevenue ?? 0).toFixed(2)} ر.س
              </Text>
            </View>
          </>
        )}

        {(lowStock?.length ?? 0) > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>
                ⚠️ منخفض المخزون
              </Text>
              <TouchableOpacity onPress={() => router.push("/products")}>
                <Text style={[styles.seeAll, { color: colors.primary, fontFamily: "Inter_500Medium" }]}>
                  عرض الكل
                </Text>
              </TouchableOpacity>
            </View>
            {lowStock?.slice(0, 5).map((p) => (
              <TouchableOpacity
                key={p.id}
                style={[styles.listItem, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => router.push(`/products/${p.id}` as any)}
              >
                <View style={styles.listItemContent}>
                  <Text style={[styles.listItemTitle, { color: colors.text, fontFamily: "Inter_500Medium" }]}>
                    {p.name}
                  </Text>
                  <Text style={[styles.listItemSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                    {p.sku}
                  </Text>
                </View>
                <View style={[styles.stockBadge, { backgroundColor: colors.destructive + "20" }]}>
                  <Text style={[styles.stockText, { color: colors.destructive, fontFamily: "Inter_600SemiBold" }]}>
                    {p.quantity} {p.unit}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>
              🧾 أحدث الفواتير
            </Text>
            <TouchableOpacity onPress={() => router.push("/invoices")}>
              <Text style={[styles.seeAll, { color: colors.primary, fontFamily: "Inter_500Medium" }]}>
                عرض الكل
              </Text>
            </TouchableOpacity>
          </View>
          {recentInvoices?.slice(0, 5).map((inv) => (
            <TouchableOpacity
              key={inv.id}
              style={[styles.listItem, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => router.push(`/invoices/${inv.id}` as any)}
            >
              <View style={styles.listItemContent}>
                <Text style={[styles.listItemTitle, { color: colors.text, fontFamily: "Inter_500Medium" }]}>
                  {inv.invoiceNumber}
                </Text>
                <Text style={[styles.listItemSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                  {inv.type === "sale" ? "مبيعات" : "مشتريات"}
                </Text>
              </View>
              <Text style={[styles.invoiceAmount, { color: colors.primary, fontFamily: "Inter_700Bold" }]}>
                {Number(inv.total).toFixed(2)} ر.س
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.quickActions}>
          <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: "Inter_600SemiBold", marginBottom: 12 }]}>
            إجراءات سريعة
          </Text>
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: colors.primary }]}
              onPress={() => router.push("/invoices/new")}
            >
              <Feather name="file-text" size={22} color="#fff" />
              <Text style={[styles.actionLabel, { color: "#fff", fontFamily: "Inter_500Medium" }]}>
                فاتورة جديدة
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: colors.accent }]}
              onPress={() => router.push("/inventory/new")}
            >
              <Feather name="inbox" size={22} color="#fff" />
              <Text style={[styles.actionLabel, { color: "#fff", fontFamily: "Inter_500Medium" }]}>
                حركة مخزون
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: colors.secondary }]}
              onPress={() => router.push("/products/new")}
            >
              <Feather name="plus-circle" size={22} color={colors.text} />
              <Text style={[styles.actionLabel, { color: colors.text, fontFamily: "Inter_500Medium" }]}>
                منتج جديد
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerTitle: { fontSize: 24, marginBottom: 2 },
  headerSubtitle: { fontSize: 14 },
  scroll: { flex: 1 },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    padding: 16,
    gap: 12,
  },
  statCard: {
    width: "47%",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    alignItems: "center",
    gap: 4,
  },
  statIcon: { fontSize: 24 },
  statValue: { fontSize: 26 },
  statLabel: { fontSize: 12, textAlign: "center" },
  revenueCard: {
    marginHorizontal: 16,
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    marginBottom: 8,
  },
  revenueLabel: { fontSize: 14, marginBottom: 4 },
  revenueValue: { fontSize: 32 },
  section: { padding: 16, paddingTop: 8 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 16 },
  seeAll: { fontSize: 14 },
  listItem: {
    borderRadius: 10,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  listItemContent: { flex: 1 },
  listItemTitle: { fontSize: 14, marginBottom: 2 },
  listItemSub: { fontSize: 12 },
  stockBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  stockText: { fontSize: 13 },
  invoiceAmount: { fontSize: 15 },
  quickActions: { padding: 16, paddingTop: 8 },
  actionRow: { flexDirection: "row", gap: 10 },
  actionBtn: {
    flex: 1,
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
    gap: 6,
  },
  actionIcon: { fontSize: 24 },
  actionLabel: { fontSize: 12, textAlign: "center" },
});
