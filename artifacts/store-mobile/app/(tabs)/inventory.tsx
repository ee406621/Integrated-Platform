import { useListInventoryTransactions } from "@workspace/api-client-react";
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
  { label: "دخول", value: "in" as const },
  { label: "خروج", value: "out" as const },
  { label: "تعديل", value: "adjustment" as const },
];

const TYPE_ICONS: Record<string, string> = {
  in: "📥",
  out: "📤",
  adjustment: "⚖️",
};

const TYPE_LABELS: Record<string, string> = {
  in: "دخول",
  out: "خروج",
  adjustment: "تعديل",
};

export default function InventoryScreen() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [typeFilter, setTypeFilter] = useState<"in" | "out" | "adjustment" | undefined>(undefined);

  const { data: transactions, isLoading, refetch } = useListInventoryTransactions({ type: typeFilter });

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.primary, paddingTop: topPad + 12 }]}>
        <View style={styles.headerRow}>
          <Text style={[styles.headerTitle, { color: "#fff", fontFamily: "Inter_700Bold" }]}>حركات المخزون</Text>
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: "rgba(255,255,255,0.2)" }]}
            onPress={() => router.push("/inventory/new")}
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
              <Text style={[styles.filterText, { color: typeFilter === f.value ? colors.primary : "#fff", fontFamily: "Inter_500Medium" }]}>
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
          data={transactions}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ padding: 16, paddingBottom: bottomPad + 100 }}
          showsVerticalScrollIndicator={false}
          onRefresh={refetch}
          refreshing={isLoading}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>🔄</Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                لا توجد حركات
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const isIn = item.type === "in";
            const isAdj = item.type === "adjustment";
            const qColor = isIn ? colors.success : isAdj ? colors.warning : colors.destructive;
            return (
              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.cardRow}>
                  <View style={styles.typeIcon}>
                    <Text style={styles.typeEmoji}>{TYPE_ICONS[item.type]}</Text>
                  </View>
                  <View style={styles.cardInfo}>
                    <Text style={[styles.productName, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>
                      {item.productName}
                    </Text>
                    <Text style={[styles.typeName, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                      {TYPE_LABELS[item.type]}
                      {item.supplierName ? ` • ${item.supplierName}` : ""}
                    </Text>
                    {item.notes && (
                      <Text style={[styles.notes, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]} numberOfLines={1}>
                        {item.notes}
                      </Text>
                    )}
                  </View>
                  <View style={[styles.qtyBadge, { backgroundColor: qColor + "15" }]}>
                    <Text style={[styles.qtyText, { color: qColor, fontFamily: "Inter_700Bold" }]}>
                      {isIn ? "+" : isAdj ? "±" : "-"}{item.quantity}
                    </Text>
                  </View>
                </View>
              </View>
            );
          }}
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
  filterChip: { borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  filterText: { fontSize: 12 },
  card: { borderRadius: 12, padding: 14, marginBottom: 8, borderWidth: 1 },
  cardRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  typeIcon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.05)" },
  typeEmoji: { fontSize: 20 },
  cardInfo: { flex: 1 },
  productName: { fontSize: 14, marginBottom: 2 },
  typeName: { fontSize: 12 },
  notes: { fontSize: 11, marginTop: 2 },
  qtyBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  qtyText: { fontSize: 16 },
  empty: { alignItems: "center", paddingTop: 60, gap: 12 },
  emptyIcon: { fontSize: 48 },
  emptyText: { fontSize: 16 },
});
