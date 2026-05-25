import { useGetProduct, useUpdateProduct, useDeleteProduct } from "@workspace/api-client-react";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState, useEffect } from "react";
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
  ActivityIndicator,
} from "react-native";

import { useColors } from "@/hooks/useColors";

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useColors();

  const { data: product, isLoading } = useGetProduct({ id: Number(id) });
  const updateMutation = useUpdateProduct();
  const deleteMutation = useDeleteProduct();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [minQuantity, setMinQuantity] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (product) {
      setName(product.name);
      setPrice(String(product.price));
      setCostPrice(String(product.costPrice));
      setMinQuantity(String(product.minQuantity));
      setDescription(product.description ?? "");
    }
  }, [product]);

  const handleSave = () => {
    updateMutation.mutate(
      {
        id: Number(id),
        data: {
          name,
          price: Number(price),
          costPrice: Number(costPrice),
          minQuantity: Number(minQuantity),
          description: description || undefined,
        },
      },
      {
        onSuccess: () => setEditing(false),
        onError: () => Alert.alert("خطأ", "فشل تحديث المنتج"),
      }
    );
  };

  const handleDelete = () => {
    Alert.alert("حذف المنتج", "هل أنت متأكد؟", [
      { text: "إلغاء", style: "cancel" },
      {
        text: "حذف",
        style: "destructive",
        onPress: () =>
          deleteMutation.mutate({ id: Number(id) }, { onSuccess: () => router.back() }),
      },
    ]);
  };

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!product) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.mutedForeground }}>المنتج غير موجود</Text>
      </View>
    );
  }

  const isLow = product.quantity <= product.minQuantity;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={{ padding: 16 }}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.cardHeader}>
            <View style={[styles.stockBadge, { backgroundColor: isLow ? colors.destructive + "20" : colors.success + "20" }]}>
              <Text style={[styles.stockText, { color: isLow ? colors.destructive : colors.success, fontFamily: "Inter_700Bold" }]}>
                {product.quantity} {product.unit}
              </Text>
            </View>
            <Text style={[styles.sku, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
              {product.sku}
            </Text>
          </View>

          {editing ? (
            <View style={styles.form}>
              <Field label="اسم المنتج" value={name} onChangeText={setName} colors={colors} />
              <Field label="سعر البيع" value={price} onChangeText={setPrice} keyboard="decimal-pad" colors={colors} />
              <Field label="سعر التكلفة" value={costPrice} onChangeText={setCostPrice} keyboard="decimal-pad" colors={colors} />
              <Field label="الحد الأدنى للمخزون" value={minQuantity} onChangeText={setMinQuantity} keyboard="numeric" colors={colors} />
              <Field label="الوصف" value={description} onChangeText={setDescription} multiline colors={colors} />
            </View>
          ) : (
            <View style={styles.details}>
              <DetailRow label="الاسم" value={product.name} colors={colors} />
              <DetailRow label="الفئة" value={product.categoryName ?? "—"} colors={colors} />
              <DetailRow label="الباركود" value={product.barcode ?? "—"} colors={colors} />
              <DetailRow label="سعر البيع" value={`${Number(product.price).toFixed(2)} ر.س`} colors={colors} highlight />
              <DetailRow label="سعر التكلفة" value={`${Number(product.costPrice).toFixed(2)} ر.س`} colors={colors} />
              <DetailRow label="الكمية" value={`${product.quantity} ${product.unit}`} colors={colors} />
              <DetailRow label="الحد الأدنى" value={String(product.minQuantity)} colors={colors} />
              {product.description && <DetailRow label="الوصف" value={product.description} colors={colors} />}
            </View>
          )}
        </View>

        <View style={styles.actions}>
          {editing ? (
            <>
              <TouchableOpacity
                style={[styles.btn, { backgroundColor: colors.primary }]}
                onPress={handleSave}
                disabled={updateMutation.isPending}
              >
                <Text style={[styles.btnText, { color: "#fff", fontFamily: "Inter_600SemiBold" }]}>
                  {updateMutation.isPending ? "جاري الحفظ..." : "حفظ"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, { backgroundColor: colors.secondary }]}
                onPress={() => setEditing(false)}
              >
                <Text style={[styles.btnText, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>
                  إلغاء
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity
                style={[styles.btn, { backgroundColor: colors.primary }]}
                onPress={() => setEditing(true)}
              >
                <Text style={[styles.btnText, { color: "#fff", fontFamily: "Inter_600SemiBold" }]}>تعديل</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, { backgroundColor: colors.destructive + "15" }]}
                onPress={handleDelete}
              >
                <Text style={[styles.btnText, { color: colors.destructive, fontFamily: "Inter_600SemiBold" }]}>حذف</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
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

function DetailRow({
  label,
  value,
  colors,
  highlight,
}: {
  label: string;
  value: string;
  colors: ReturnType<typeof useColors>;
  highlight?: boolean;
}) {
  return (
    <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
      <Text style={[styles.detailLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{label}</Text>
      <Text style={[styles.detailValue, { color: highlight ? colors.primary : colors.text, fontFamily: highlight ? "Inter_700Bold" : "Inter_500Medium" }]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  card: { borderRadius: 14, padding: 16, borderWidth: 1, marginBottom: 16 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  stockBadge: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  stockText: { fontSize: 16 },
  sku: { fontSize: 13 },
  form: { gap: 14 },
  field: { gap: 6 },
  fieldLabel: { fontSize: 13 },
  fieldInput: { borderWidth: 1, borderRadius: 8, padding: 10, fontSize: 15 },
  details: {},
  detailRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 12, borderBottomWidth: 1 },
  detailLabel: { fontSize: 14 },
  detailValue: { fontSize: 14 },
  actions: { gap: 10 },
  btn: { borderRadius: 12, padding: 16, alignItems: "center" },
  btnText: { fontSize: 16 },
});
