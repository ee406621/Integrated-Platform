import { useCreateInventoryTransaction, useListProducts, useListSuppliers } from "@workspace/api-client-react";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";

type TxType = "in" | "out" | "adjustment";

export default function NewInventoryScreen() {
  const colors = useColors();
  const router = useRouter();

  const createMutation = useCreateInventoryTransaction();
  const { data: products } = useListProducts({});
  const { data: suppliers } = useListSuppliers();

  const [txType, setTxType] = useState<TxType>("in");
  const [productId, setProductId] = useState<number | null>(null);
  const [supplierId, setSupplierId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [notes, setNotes] = useState("");
  const [search, setSearch] = useState("");

  const filteredProducts = products?.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreate = () => {
    if (!productId) {
      Alert.alert("خطأ", "يرجى اختيار منتج");
      return;
    }
    createMutation.mutate(
      {
        data: {
          productId,
          type: txType,
          quantity: Number(quantity),
          supplierId: txType === "in" ? (supplierId ?? undefined) : undefined,
          notes: notes || undefined,
        },
      },
      {
        onSuccess: () => router.back(),
        onError: () => Alert.alert("خطأ", "فشل تسجيل الحركة"),
      }
    );
  };

  const TYPE_OPTIONS: { value: TxType; label: string; icon: string }[] = [
    { value: "in", label: "دخول", icon: "📥" },
    { value: "out", label: "خروج", icon: "📤" },
    { value: "adjustment", label: "تعديل", icon: "⚖️" },
  ];

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={{ padding: 16 }}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>نوع الحركة</Text>
          <View style={styles.typeRow}>
            {TYPE_OPTIONS.map((t) => (
              <TouchableOpacity
                key={t.value}
                style={[styles.typeBtn, txType === t.value ? { backgroundColor: colors.primary } : { backgroundColor: colors.secondary }]}
                onPress={() => setTxType(t.value)}
              >
                <Text style={styles.typeIcon}>{t.icon}</Text>
                <Text style={[styles.typeBtnText, { color: txType === t.value ? "#fff" : colors.text, fontFamily: "Inter_600SemiBold" }]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>اختر المنتج</Text>
          <View style={[styles.searchBox, { borderColor: colors.border, backgroundColor: colors.background }]}>
            <TextInput
              style={[styles.searchInput, { color: colors.text, fontFamily: "Inter_400Regular" }]}
              placeholder="بحث عن منتج..."
              placeholderTextColor={colors.mutedForeground}
              value={search}
              onChangeText={setSearch}
            />
          </View>
          <View style={styles.productList}>
            {filteredProducts?.map((p) => (
              <TouchableOpacity
                key={p.id}
                style={[
                  styles.productItem,
                  productId === p.id
                    ? { backgroundColor: colors.primary }
                    : { backgroundColor: colors.secondary, borderWidth: 1, borderColor: colors.border },
                ]}
                onPress={() => setProductId(p.id)}
              >
                <Text style={[styles.productName, { color: productId === p.id ? "#fff" : colors.text, fontFamily: "Inter_500Medium" }]}>
                  {p.name}
                </Text>
                <Text style={[styles.productQty, { color: productId === p.id ? "rgba(255,255,255,0.8)" : colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                  {p.quantity} {p.unit}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>الكمية</Text>
          <TextInput
            style={[styles.input, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text, fontFamily: "Inter_400Regular" }]}
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="numeric"
          />
        </View>

        {txType === "in" && (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.label, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>المورد (اختياري)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.chipRow}>
                <TouchableOpacity
                  style={[styles.chip, supplierId === null ? { backgroundColor: colors.primary } : { backgroundColor: colors.secondary }]}
                  onPress={() => setSupplierId(null)}
                >
                  <Text style={{ color: supplierId === null ? "#fff" : colors.text, fontFamily: "Inter_500Medium" }}>بلا مورد</Text>
                </TouchableOpacity>
                {suppliers?.map((s) => (
                  <TouchableOpacity
                    key={s.id}
                    style={[styles.chip, supplierId === s.id ? { backgroundColor: colors.primary } : { backgroundColor: colors.secondary }]}
                    onPress={() => setSupplierId(s.id)}
                  >
                    <Text style={{ color: supplierId === s.id ? "#fff" : colors.text, fontFamily: "Inter_500Medium" }}>{s.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>ملاحظات</Text>
          <TextInput
            style={[styles.notesInput, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text, fontFamily: "Inter_400Regular" }]}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
            placeholder="ملاحظات اختيارية..."
            placeholderTextColor={colors.mutedForeground}
          />
        </View>

        <TouchableOpacity
          style={[styles.createBtn, { backgroundColor: colors.primary }]}
          onPress={handleCreate}
          disabled={createMutation.isPending}
        >
          <Text style={[styles.createBtnText, { fontFamily: "Inter_600SemiBold" }]}>
            {createMutation.isPending ? "جاري التسجيل..." : "تسجيل الحركة"}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  card: { borderRadius: 14, padding: 14, borderWidth: 1, marginBottom: 14, gap: 10 },
  label: { fontSize: 15 },
  typeRow: { flexDirection: "row", gap: 8 },
  typeBtn: { flex: 1, borderRadius: 10, padding: 12, alignItems: "center", gap: 4 },
  typeIcon: { fontSize: 20 },
  typeBtnText: { fontSize: 13 },
  searchBox: { borderWidth: 1, borderRadius: 8, padding: 10 },
  searchInput: { fontSize: 14 },
  productList: { gap: 8 },
  productItem: { borderRadius: 10, padding: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  productName: { fontSize: 14 },
  productQty: { fontSize: 12 },
  input: { borderWidth: 1, borderRadius: 8, padding: 10, fontSize: 18, textAlign: "center" },
  chipRow: { flexDirection: "row", gap: 8 },
  chip: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 },
  notesInput: { borderWidth: 1, borderRadius: 8, padding: 10, fontSize: 14 },
  createBtn: { borderRadius: 12, padding: 16, alignItems: "center", marginBottom: 30 },
  createBtnText: { color: "#fff", fontSize: 16 },
});
