import { useCreateProduct, useListCategories } from "@workspace/api-client-react";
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

export default function NewProductScreen() {
  const colors = useColors();
  const router = useRouter();

  const createMutation = useCreateProduct();
  const { data: categories } = useListCategories();

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  const [price, setPrice] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [quantity, setQuantity] = useState("0");
  const [minQuantity, setMinQuantity] = useState("5");
  const [unit, setUnit] = useState("قطعة");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [description, setDescription] = useState("");

  const handleCreate = () => {
    if (!name || !sku || !price || !costPrice || !categoryId) {
      Alert.alert("خطأ", "يرجى ملء جميع الحقول المطلوبة");
      return;
    }
    createMutation.mutate(
      {
        data: {
          name,
          sku,
          barcode: barcode || undefined,
          price: Number(price),
          costPrice: Number(costPrice),
          quantity: Number(quantity),
          minQuantity: Number(minQuantity),
          unit,
          categoryId,
          description: description || undefined,
        },
      },
      {
        onSuccess: () => router.back(),
        onError: () => Alert.alert("خطأ", "فشل إنشاء المنتج"),
      }
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={{ padding: 16 }}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Field label="اسم المنتج *" value={name} onChangeText={setName} colors={colors} />
          <Field label="رمز المنتج (SKU) *" value={sku} onChangeText={setSku} colors={colors} />
          <Field label="الباركود" value={barcode} onChangeText={setBarcode} colors={colors} keyboard="numeric" />
          <Field label="سعر البيع *" value={price} onChangeText={setPrice} keyboard="decimal-pad" colors={colors} />
          <Field label="سعر التكلفة *" value={costPrice} onChangeText={setCostPrice} keyboard="decimal-pad" colors={colors} />
          <Field label="الكمية الأولية" value={quantity} onChangeText={setQuantity} keyboard="numeric" colors={colors} />
          <Field label="الحد الأدنى للمخزون" value={minQuantity} onChangeText={setMinQuantity} keyboard="numeric" colors={colors} />
          <Field label="الوحدة" value={unit} onChangeText={setUnit} colors={colors} />
          <Field label="الوصف" value={description} onChangeText={setDescription} multiline colors={colors} />

          <View style={styles.field}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>الفئة *</Text>
            <View style={styles.categoryGrid}>
              {categories?.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  style={[
                    styles.categoryChip,
                    categoryId === c.id
                      ? { backgroundColor: colors.primary }
                      : { backgroundColor: colors.secondary, borderColor: colors.border, borderWidth: 1 },
                  ]}
                  onPress={() => setCategoryId(c.id)}
                >
                  <Text style={[styles.categoryText, { color: categoryId === c.id ? "#fff" : colors.text, fontFamily: "Inter_500Medium" }]}>
                    {c.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.createBtn, { backgroundColor: colors.primary }]}
          onPress={handleCreate}
          disabled={createMutation.isPending}
        >
          <Text style={[styles.createBtnText, { fontFamily: "Inter_600SemiBold" }]}>
            {createMutation.isPending ? "جاري الإنشاء..." : "إنشاء المنتج"}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({
  label,
  value,
  onChangeText,
  keyboard,
  multiline,
  colors,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  keyboard?: "decimal-pad" | "numeric";
  multiline?: boolean;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>{label}</Text>
      <TextInput
        style={[styles.fieldInput, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text, fontFamily: "Inter_400Regular" }]}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboard}
        multiline={multiline}
        numberOfLines={multiline ? 3 : 1}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  card: { borderRadius: 14, padding: 16, borderWidth: 1, marginBottom: 16, gap: 14 },
  field: { gap: 6 },
  fieldLabel: { fontSize: 13 },
  fieldInput: { borderWidth: 1, borderRadius: 8, padding: 10, fontSize: 15 },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  categoryChip: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 },
  categoryText: { fontSize: 13 },
  createBtn: { borderRadius: 12, padding: 16, alignItems: "center" },
  createBtnText: { color: "#fff", fontSize: 16 },
});
