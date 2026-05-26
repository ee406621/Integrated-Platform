import React, { useState } from "react";
import {
  ActivityIndicator,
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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@/contexts/auth";
import { useColors } from "@/hooks/useColors";

export default function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login, isLoading } = useAuth();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      Alert.alert("خطأ", "يرجى إدخال اسم المستخدم وكلمة المرور");
      return;
    }
    try {
      await login(username.trim(), password);
    } catch (err: any) {
      Alert.alert("خطأ في تسجيل الدخول", err.message ?? "حاول مرة أخرى");
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.primary }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: topPad + 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={[styles.iconBox, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
            <Text style={styles.iconText}>🏪</Text>
          </View>
          <Text style={[styles.title, { fontFamily: "Inter_700Bold" }]}>نظام إدارة المخازن</Text>
          <Text style={[styles.subtitle, { fontFamily: "Inter_400Regular" }]}>سجّل دخولك للمتابعة</Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>
              اسم المستخدم
            </Text>
            <View style={[styles.inputRow, { borderColor: colors.border, backgroundColor: colors.background }]}>
              <Feather name="user" size={18} color={colors.mutedForeground} />
              <TextInput
                style={[styles.input, { color: colors.text, fontFamily: "Inter_400Regular" }]}
                value={username}
                onChangeText={setUsername}
                placeholder="أدخل اسم المستخدم"
                placeholderTextColor={colors.mutedForeground}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>
              كلمة المرور
            </Text>
            <View style={[styles.inputRow, { borderColor: colors.border, backgroundColor: colors.background }]}>
              <Feather name="lock" size={18} color={colors.mutedForeground} />
              <TextInput
                style={[styles.input, { color: colors.text, fontFamily: "Inter_400Regular" }]}
                value={password}
                onChangeText={setPassword}
                placeholder="أدخل كلمة المرور"
                placeholderTextColor={colors.mutedForeground}
                secureTextEntry={!showPassword}
                returnKeyType="go"
                onSubmitEditing={handleLogin}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Feather name={showPassword ? "eye-off" : "eye"} size={18} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.loginBtn, { backgroundColor: colors.primary }]}
            onPress={handleLogin}
            disabled={isLoading}
            activeOpacity={0.85}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={[styles.loginBtnText, { fontFamily: "Inter_700Bold" }]}>دخول</Text>
            )}
          </TouchableOpacity>

          <View style={[styles.hintBox, { backgroundColor: colors.muted, borderColor: colors.border }]}>
            <Text style={[styles.hintText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
              الحساب الافتراضي:{" "}
              <Text style={{ fontFamily: "Inter_600SemiBold", color: colors.text }}>admin</Text>
              {" / "}
              <Text style={{ fontFamily: "Inter_600SemiBold", color: colors.text }}>admin123</Text>
            </Text>
          </View>
        </View>

        <View style={styles.rolesBox}>
          {[
            { role: "🛡️ مدير النظام", desc: "كل الصلاحيات" },
            { role: "👔 مدير", desc: "بدون إدارة المستخدمين" },
            { role: "🧾 كاشير", desc: "فواتير ومنتجات فقط" },
          ].map((r) => (
            <View key={r.role} style={[styles.roleChip, { backgroundColor: "rgba(255,255,255,0.15)" }]}>
              <Text style={[styles.roleText, { fontFamily: "Inter_500Medium" }]}>{r.role}</Text>
              <Text style={[styles.roleDesc, { fontFamily: "Inter_400Regular" }]}>{r.desc}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 40 },
  header: { alignItems: "center", marginBottom: 32 },
  iconBox: { width: 72, height: 72, borderRadius: 20, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  iconText: { fontSize: 36 },
  title: { fontSize: 24, color: "#fff", marginBottom: 6 },
  subtitle: { fontSize: 15, color: "rgba(255,255,255,0.8)" },
  card: { borderRadius: 20, padding: 24, gap: 18, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 8, marginBottom: 20 },
  field: { gap: 8 },
  label: { fontSize: 14 },
  inputRow: { flexDirection: "row", alignItems: "center", borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, gap: 10 },
  input: { flex: 1, fontSize: 15 },
  loginBtn: { borderRadius: 12, padding: 16, alignItems: "center", marginTop: 4 },
  loginBtnText: { color: "#fff", fontSize: 17 },
  hintBox: { borderRadius: 10, padding: 12, borderWidth: 1, alignItems: "center" },
  hintText: { fontSize: 13, textAlign: "center" },
  rolesBox: { gap: 8 },
  roleChip: { borderRadius: 12, padding: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  roleText: { color: "#fff", fontSize: 14 },
  roleDesc: { color: "rgba(255,255,255,0.75)", fontSize: 12 },
});
