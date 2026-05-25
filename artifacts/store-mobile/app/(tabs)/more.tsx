import { useListCustomers, useListSuppliers, useDeleteCustomer, useDeleteSupplier } from "@workspace/api-client-react";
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

type Tab = "customers" | "suppliers";

export default function MoreScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<Tab>("customers");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  const { data: customers, isLoading: loadingC, refetch: refetchC } = useListCustomers({ search: search || undefined });
  const { data: suppliers, isLoading: loadingS, refetch: refetchS } = useListSuppliers();

  const deleteCustomer = useDeleteCustomer();
  const deleteSupplier = useDeleteSupplier();

  const handleDeleteCustomer = (id: number, name: string) => {
    Alert.alert("حذف العميل", `هل تريد حذف "${name}"؟`, [
      { text: "إلغاء", style: "cancel" },
      { text: "حذف", style: "destructive", onPress: () => deleteCustomer.mutate({ id }, { onSuccess: () => refetchC() }) },
    ]);
  };

  const handleDeleteSupplier = (id: number, name: string) => {
    Alert.alert("حذف المورد", `هل تريد حذف "${name}"؟`, [
      { text: "إلغاء", style: "cancel" },
      { text: "حذف", style: "destructive", onPress: () => deleteSupplier.mutate({ id }, { onSuccess: () => refetchS() }) },
    ]);
  };

  const isLoading = activeTab === "customers" ? loadingC : loadingS;
  const data = activeTab === "customers" ? (customers ?? []) : (suppliers ?? []);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.primary, paddingTop: topPad + 12 }]}>
        <Text style={[styles.headerTitle, { color: "#fff", fontFamily: "Inter_700Bold" }]}>
          {activeTab === "customers" ? "العملاء" : "الموردون"}
        </Text>
        <View style={styles.tabRow}>
          {(["customers", "suppliers"] as Tab[]).map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.tabBtn, t === activeTab ? { backgroundColor: "#fff" } : { backgroundColor: "rgba(255,255,255,0.15)" }]}
              onPress={() => setActiveTab(t)}
            >
              <Text style={[styles.tabText, { color: t === activeTab ? colors.primary : "#fff", fontFamily: "Inter_600SemiBold" }]}>
                {t === "customers" ? "👥 العملاء" : "🏭 الموردون"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {activeTab === "customers" && (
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
        )}
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ padding: 16, paddingBottom: bottomPad + 100 }}
          showsVerticalScrollIndicator={false}
          onRefresh={activeTab === "customers" ? refetchC : refetchS}
          refreshing={isLoading}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>{activeTab === "customers" ? "👥" : "🏭"}</Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                {activeTab === "customers" ? "لا يوجد عملاء" : "لا يوجد موردون"}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.cardRow}>
                <View style={[styles.avatar, { backgroundColor: colors.primary + "20" }]}>
                  <Text style={[styles.avatarText, { color: colors.primary, fontFamily: "Inter_700Bold" }]}>
                    {item.name.charAt(0)}
                  </Text>
                </View>
                <View style={styles.cardInfo}>
                  <Text style={[styles.name, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>
                    {item.name}
                  </Text>
                  {item.phone && (
                    <Text style={[styles.detail, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                      📞 {item.phone}
                    </Text>
                  )}
                  {item.email && (
                    <Text style={[styles.detail, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                      ✉️ {item.email}
                    </Text>
                  )}
                </View>
                <TouchableOpacity
                  onPress={() =>
                    activeTab === "customers"
                      ? handleDeleteCustomer(item.id, item.name)
                      : handleDeleteSupplier(item.id, item.name)
                  }
                >
                  <Feather name="trash-2" size={18} color={colors.destructive} />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 14, gap: 10 },
  headerTitle: { fontSize: 22 },
  tabRow: { flexDirection: "row", gap: 8 },
  tabBtn: { borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
  tabText: { fontSize: 13 },
  searchBox: { flexDirection: "row", alignItems: "center", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  searchInput: { flex: 1, fontSize: 15 },
  card: { borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1 },
  cardRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 18 },
  cardInfo: { flex: 1 },
  name: { fontSize: 15, marginBottom: 2 },
  detail: { fontSize: 12 },
  empty: { alignItems: "center", paddingTop: 60, gap: 12 },
  emptyIcon: { fontSize: 48 },
  emptyText: { fontSize: 16 },
});
