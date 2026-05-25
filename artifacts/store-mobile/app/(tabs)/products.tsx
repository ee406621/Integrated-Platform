import { useListProducts, useDeleteProduct } from "@workspace/api-client-react";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";

import { useColors } from "@/hooks/useColors";

export default function ProductsScreen() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState("");
  const [lowStock, setLowStock] = useState(false);

  const { data: products, isLoading, refetch } = useListProducts({ search: search || undefined, lowStock: lowStock || undefined });
  const deleteMutation = useDeleteProduct();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  const handleDelete = (id: number, name: string) => {
    Alert.alert("حذف المنتج", `هل تريد حذف "${name}"؟`, [
      { text: "إلغاء", style: "cancel" },
      {
        text: "حذف",
        style: "destructive",
        onPress: () => deleteMutation.mutate({ id }, { onSuccess: () => refetch() }),
      },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.primary, paddingTop: topPad + 12 }]}>
        <View style={styles.headerRow}>
          <Text style={[styles.headerTitle, { color: "#fff", fontFamily: "Inter_700Bold" }]}>المنتجات</Text>
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: "rgba(255,255,255,0.2)" }]}
            onPress={() => router.push("/products/new")}
          >
            <Feather name="plus" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
        <View style={[styles.searchBox, { backgroundColor: "rgba(255,255,255,0.15)" }]}>
          <Feather name="search" size={16} color="rgba(255,255,255,0.8)" />
          <TextInput
            style={[styles.searchInput, { color: "#fff", fontFamily: "Inter_400Regular" }]}
            placeholder="بحث..."
            placeholderTextColor="rgba(255,255,255,0.6)"
            value={search}
            onChangeText={setSearch}
          />
        </View>
        <TouchableOpacity
          style={[styles.filterBtn, { backgroundColor: lowStock ? colors.accent : "rgba(255,255,255,0.15)" }]}
          onPress={() => setLowStock(!lowStock)}
        >
          <Text style={[styles.filterText, { color: "#fff", fontFamily: "Inter_500Medium" }]}>
            {lowStock ? "✓ " : ""}منخفض المخزون فقط
          </Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ padding: 16, paddingBottom: bottomPad + 100 }}
          showsVerticalScrollIndicator={false}
          onRefresh={refetch}
          refreshing={isLoading}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={[styles.emptyIcon]}>📦</Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                لا توجد منتجات
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const isLow = item.quantity <= item.minQuantity;
            return (
              <TouchableOpacity
                style={[styles.card, { backgroundColor: colors.card, borderColor: isLow ? colors.destructive : colors.border }]}
                onPress={() => router.push(`/products/${item.id}` as any)}
              >
                <View style={styles.cardTop}>
                  <View style={styles.cardInfo}>
                    <Text style={[styles.productName, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>
                      {item.name}
                    </Text>
                    <Text style={[styles.productSku, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                      {item.sku} • {item.categoryName ?? "غير مصنف"}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => handleDelete(item.id, item.name)}
                  >
                    <Feather name="trash-2" size={18} color={colors.destructive} />
                  </TouchableOpacity>
                </View>
                <View style={styles.cardBottom}>
                  <View style={[styles.badge, { backgroundColor: isLow ? colors.destructive + "15" : colors.primary + "15" }]}>
                    <Text style={[styles.badgeText, { color: isLow ? colors.destructive : colors.primary, fontFamily: "Inter_600SemiBold" }]}>
                      {item.quantity} {item.unit}
                    </Text>
                  </View>
                  <Text style={[styles.price, { color: colors.accent, fontFamily: "Inter_700Bold" }]}>
                    {Number(item.price).toFixed(2)} ر.س
                  </Text>
                </View>
              </TouchableOpacity>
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
  searchBox: { flexDirection: "row", alignItems: "center", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  searchInput: { flex: 1, fontSize: 15 },
  filterBtn: { borderRadius: 8, paddingHorizontal: 14, paddingVertical: 6, alignSelf: "flex-start" },
  filterText: { fontSize: 13 },
  card: { borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1.5, gap: 10 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  cardInfo: { flex: 1 },
  productName: { fontSize: 15, marginBottom: 2 },
  productSku: { fontSize: 12 },
  deleteBtn: { padding: 4 },
  cardBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  badge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 13 },
  price: { fontSize: 16 },
  empty: { alignItems: "center", paddingTop: 60, gap: 12 },
  emptyIcon: { fontSize: 48 },
  emptyText: { fontSize: 16 },
});
