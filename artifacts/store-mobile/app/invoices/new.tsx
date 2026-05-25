import {
  useCreateInvoice,
  useListCustomers,
  useListSuppliers,
  useListProducts,
} from "@workspace/api-client-react";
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
import { Feather } from "@expo/vector-icons";

import { useColors } from "@/hooks/useColors";

type InvoiceType = "sale" | "purchase";

interface Item {
  productId: number;
  productName: string;
  quantity: string;
  unitPrice: string;
}

export default function NewInvoiceScreen() {
  const colors = useColors();
  const router = useRouter();

  const createMutation = useCreateInvoice();
  const { data: customers } = useListCustomers({});
  const { data: suppliers } = useListSuppliers();
  const { data: products } = useListProducts({});

  const [type, setType] = useState<InvoiceType>("sale");
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [supplierId, setSupplierId] = useState<number | null>(null);
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<Item[]>([
    { productId: 0, productName: "", quantity: "1", unitPrice: "0" },
  ]);

  const addItem = () => setItems([...items, { productId: 0, productName: "", quantity: "1", unitPrice: "0" }]);
  const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i));

  const selectProduct = (index: number, productId: number) => {
    const product = products?.find((p) => p.id === productId);
    if (!product) return;
    const newItems = [...items];
    newItems[index] = {
      productId: product.id,
      productName: product.name,
      quantity: "1",
      unitPrice: type === "sale" ? String(product.price) : String(product.costPrice),
    };
    setItems(newItems);
  };

  const total = items.reduce((sum, item) => sum + Number(item.quantity) * Number(item.unitPrice), 0);

  const handleCreate = () => {
    const validItems = items.filter((i) => i.productId > 0);
    if (validItems.length === 0) {
      Alert.alert("خطأ", "أضف منتجاً واحداً على الأقل");
      return;
    }
    createMutation.mutate(
      {
        data: {
          type,
          customerId: type === "sale" ? (customerId ?? undefined) : undefined,
          supplierId: type === "purchase" ? (supplierId ?? undefined) : undefined,
          notes: notes || undefined,
          status: "pending",
          issueDate: new Date().toISOString().split("T")[0],
          items: validItems.map((i) => ({
            productId: i.productId,
            quantity: Number(i.quantity),
            unitPrice: Number(i.unitPrice),
          })),
        },
      },
      {
        onSuccess: () => router.back(),
        onError: () => Alert.alert("خطأ", "فشل إنشاء الفاتورة"),
      }
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={{ padding: 16 }}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>نوع الفاتورة</Text>
          <View style={styles.typeRow}>
            {(["sale", "purchase"] as InvoiceType[]).map((t) => (
              <TouchableOpacity
                key={t}
                style={[styles.typeBtn, type === t ? { backgroundColor: colors.primary } : { backgroundColor: colors.secondary }]}
                onPress={() => setType(t)}
              >
                <Text style={[styles.typeBtnText, { color: type === t ? "#fff" : colors.text, fontFamily: "Inter_600SemiBold" }]}>
                  {t === "sale" ? "🛒 مبيعات" : "📥 مشتريات"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {type === "sale" && (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>العميل (اختياري)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
              <View style={styles.chipRow}>
                <TouchableOpacity
                  style={[styles.chip, customerId === null ? { backgroundColor: colors.primary } : { backgroundColor: colors.secondary }]}
                  onPress={() => setCustomerId(null)}
                >
                  <Text style={{ color: customerId === null ? "#fff" : colors.text, fontFamily: "Inter_500Medium" }}>بدون عميل</Text>
                </TouchableOpacity>
                {customers?.map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    style={[styles.chip, customerId === c.id ? { backgroundColor: colors.primary } : { backgroundColor: colors.secondary }]}
                    onPress={() => setCustomerId(c.id)}
                  >
                    <Text style={{ color: customerId === c.id ? "#fff" : colors.text, fontFamily: "Inter_500Medium" }}>{c.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        {type === "purchase" && (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>المورد (اختياري)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
              <View style={styles.chipRow}>
                <TouchableOpacity
                  style={[styles.chip, supplierId === null ? { backgroundColor: colors.primary } : { backgroundColor: colors.secondary }]}
                  onPress={() => setSupplierId(null)}
                >
                  <Text style={{ color: supplierId === null ? "#fff" : colors.text, fontFamily: "Inter_500Medium" }}>بدون مورد</Text>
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
          <View style={styles.itemsHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>العناصر</Text>
            <TouchableOpacity style={[styles.addItemBtn, { backgroundColor: colors.primary }]} onPress={addItem}>
              <Feather name="plus" size={16} color="#fff" />
            </TouchableOpacity>
          </View>

          {items.map((item, index) => (
            <View key={index} style={[styles.itemCard, { borderColor: colors.border, backgroundColor: colors.background }]}>
              <View style={styles.itemCardHeader}>
                <Text style={[styles.itemCardTitle, { color: colors.text, fontFamily: "Inter_500Medium" }]}>
                  {item.productName || "اختر منتجاً"}
                </Text>
                {items.length > 1 && (
                  <TouchableOpacity onPress={() => removeItem(index)}>
                    <Feather name="x" size={18} color={colors.destructive} />
                  </TouchableOpacity>
                )}
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={[styles.productRow, { gap: 8 }]}>
                  {products?.map((p) => (
                    <TouchableOpacity
                      key={p.id}
                      style={[
                        styles.productChip,
                        item.productId === p.id
                          ? { backgroundColor: colors.primary }
                          : { backgroundColor: colors.secondary, borderWidth: 1, borderColor: colors.border },
                      ]}
                      onPress={() => selectProduct(index, p.id)}
                    >
                      <Text style={{ color: item.productId === p.id ? "#fff" : colors.text, fontSize: 12, fontFamily: "Inter_500Medium" }}>
                        {p.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
              <View style={styles.itemInputRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.inputLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>الكمية</Text>
                  <TextInput
                    style={[styles.itemInput, { borderColor: colors.border, backgroundColor: colors.card, color: colors.text, fontFamily: "Inter_400Regular" }]}
                    value={item.quantity}
                    onChangeText={(v) => {
                      const newItems = [...items];
                      newItems[index] = { ...newItems[index], quantity: v };
                      setItems(newItems);
                    }}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.inputLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>السعر</Text>
                  <TextInput
                    style={[styles.itemInput, { borderColor: colors.border, backgroundColor: colors.card, color: colors.text, fontFamily: "Inter_400Regular" }]}
                    value={item.unitPrice}
                    onChangeText={(v) => {
                      const newItems = [...items];
                      newItems[index] = { ...newItems[index], unitPrice: v };
                      setItems(newItems);
                    }}
                    keyboardType="decimal-pad"
                  />
                </View>
                <View style={{ alignItems: "flex-end", justifyContent: "flex-end", paddingBottom: 4 }}>
                  <Text style={[styles.itemSum, { color: colors.primary, fontFamily: "Inter_700Bold" }]}>
                    {(Number(item.quantity) * Number(item.unitPrice)).toFixed(2)}
                  </Text>
                </View>
              </View>
            </View>
          ))}

          <View style={[styles.totalRow, { borderTopColor: colors.border }]}>
            <Text style={[styles.totalLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>الإجمالي</Text>
            <Text style={[styles.totalValue, { color: colors.primary, fontFamily: "Inter_700Bold" }]}>
              {total.toFixed(2)} ر.س
            </Text>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>ملاحظات</Text>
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
            {createMutation.isPending ? "جاري الإنشاء..." : "إنشاء الفاتورة"}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  card: { borderRadius: 14, padding: 14, borderWidth: 1, marginBottom: 14, gap: 10 },
  sectionTitle: { fontSize: 15 },
  typeRow: { flexDirection: "row", gap: 10 },
  typeBtn: { flex: 1, borderRadius: 10, padding: 12, alignItems: "center" },
  typeBtnText: { fontSize: 14 },
  chipRow: { flexDirection: "row", gap: 8, paddingBottom: 4 },
  chip: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 },
  itemsHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  addItemBtn: { borderRadius: 8, padding: 8 },
  itemCard: { borderWidth: 1, borderRadius: 10, padding: 12, marginTop: 6, gap: 10 },
  itemCardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  itemCardTitle: { fontSize: 14 },
  productRow: { flexDirection: "row", marginBottom: 4 },
  productChip: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  itemInputRow: { flexDirection: "row", gap: 10, alignItems: "flex-end" },
  inputLabel: { fontSize: 12, marginBottom: 4 },
  itemInput: { borderWidth: 1, borderRadius: 8, padding: 8, fontSize: 14 },
  itemSum: { fontSize: 16 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 10, borderTopWidth: 1 },
  totalLabel: { fontSize: 15 },
  totalValue: { fontSize: 22 },
  notesInput: { borderWidth: 1, borderRadius: 8, padding: 10, fontSize: 14 },
  createBtn: { borderRadius: 12, padding: 16, alignItems: "center", marginBottom: 30 },
  createBtnText: { color: "#fff", fontSize: 16 },
});
