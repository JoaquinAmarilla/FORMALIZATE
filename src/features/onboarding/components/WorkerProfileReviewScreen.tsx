import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { colors } from "../../../theme";

type Props = {
  fullName: string;
  introduction: string;
  skills: string;
  onChangeIntroduction: (value: string) => void;
  onChangeSkills: (value: string) => void;
  onBack: () => void;
  onConfirm: () => void;
  saving: boolean;
};

export function WorkerProfileReviewScreen({
  fullName,
  introduction,
  skills,
  onChangeIntroduction,
  onChangeSkills,
  onBack,
  onConfirm,
  saving,
}: Props) {
  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.eyebrow}>TU PERFIL, TUS PALABRAS</Text>
        <Text style={styles.title}>Así podría verse tu presentación</Text>
        <Text style={styles.helper}>Revisá lo que escribiste. Podés cambiarlo ahora o más adelante. Nada se publica sin tu decisión.</Text>
        <View style={styles.preview}>
          <Text style={styles.name}>{fullName || "Tu nombre"}</Text>
          <Text style={styles.sectionLabel}>Presentación</Text>
          <TextInput
            accessibilityLabel="Editar presentación profesional"
            multiline
            value={introduction}
            onChangeText={onChangeIntroduction}
            placeholder="Contá qué trabajos sabés hacer y qué tareas realizás."
            placeholderTextColor={colors.placeholder}
            style={styles.input}
            maxLength={2000}
          />
          <Text style={styles.sectionLabel}>Habilidades que querés destacar (opcional)</Text>
          <TextInput
            accessibilityLabel="Editar habilidades"
            multiline
            value={skills}
            onChangeText={onChangeSkills}
            placeholder="Por ejemplo: instalaciones eléctricas, pintura, mantenimiento…"
            placeholderTextColor={colors.placeholder}
            style={[styles.input, styles.skillsInput]}
            maxLength={1000}
          />
        </View>
        <Text style={styles.note}>Lo que compartiste se considera información declarada por vos. No es una certificación ni una verificación externa.</Text>
      </ScrollView>
      <View style={styles.footer}>
        <Text onPress={onBack} accessibilityRole="button" style={styles.back}>Volver a la entrevista</Text>
        <Text
          onPress={saving ? undefined : onConfirm}
          accessibilityRole="button"
          style={[styles.confirm, saving && styles.disabled]}
        >{saving ? "Guardando…" : "Confirmar mi perfil"}</Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, paddingHorizontal: 22, paddingTop: 28, paddingBottom: 24 },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: "700", letterSpacing: 1 },
  title: { color: colors.text, fontSize: 27, lineHeight: 35, fontWeight: "700", marginTop: 12 },
  helper: { color: colors.mutedText, fontSize: 16, lineHeight: 24, marginTop: 10 },
  preview: { backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.borderMuted, padding: 18, marginTop: 24 },
  name: { color: colors.text, fontSize: 20, fontWeight: "700", marginBottom: 20 },
  sectionLabel: { color: colors.text, fontSize: 14, fontWeight: "700", marginBottom: 8, marginTop: 10 },
  input: { minHeight: 130, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 13, color: colors.text, backgroundColor: colors.background, fontSize: 16, lineHeight: 23, textAlignVertical: "top" },
  skillsInput: { minHeight: 88 },
  note: { color: colors.mutedText, fontSize: 13, lineHeight: 19, marginTop: 16 },
  footer: { backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.borderMuted, padding: 18, gap: 14 },
  back: { color: colors.primary, fontSize: 15, fontWeight: "600", textAlign: "center", paddingVertical: 8 },
  confirm: { backgroundColor: colors.primary, color: "#FFFFFF", overflow: "hidden", borderRadius: 14, textAlign: "center", paddingVertical: 16, fontSize: 16, fontWeight: "700" },
  disabled: { opacity: 0.55 },
});
