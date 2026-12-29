import { useEffect, useRef, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { colors } from "../../../theme";
import { answerQuestion, cleanList, normalizeAnswers, preview, questionIndex, questions, type Answers } from "../adaptiveInterview";
import { deleteDraft, loadDraft, saveDraft, type Draft } from "../interviewDraft";

type Props = { onDeleted?: () => void; temporary?: boolean; onFinish: (answers: Answers) => void; onExit: () => void };

export function WorkerInterviewScreen({ onDeleted, onFinish, onExit, temporary = false }: Props) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [custom, setCustom] = useState("");
  const mounted = useRef(false);
  const locked = useRef(false);

  async function remove(current: Draft) {
    if (!mounted.current || locked.current || temporary) return;
    locked.current = true;
    setBusy(true); setError("");
    try {
      await deleteDraft(current);
      if (mounted.current) (onDeleted ?? onExit)();
    } catch (e) {
      if (mounted.current) setError(e instanceof Error ? e.message : "No pudimos borrar el borrador.");
    } finally {
      locked.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  async function recover() {
    if (locked.current) return;
    locked.current = true;
    setBusy(true); setError("");
    try {
      const value: Draft = temporary ? { owner: "test", revision: null, answers: {}, questionId: "oficio", stage: "interview" } : await loadDraft();
      if (mounted.current) { setDraft(value); setCustom(""); }
    } catch (e) {
      if (mounted.current) setError(e instanceof Error ? e.message : "No pudimos recuperar tu borrador.");
    } finally {
      locked.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  useEffect(() => { mounted.current = true; void recover(); return () => { mounted.current = false; }; }, []);

  async function persist(next: Draft, after?: (saved: Draft) => void) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true); setError("");
    try {
      const saved = temporary ? next : await saveDraft(next);
      if (mounted.current) { setDraft(saved); setCustom(""); after?.(saved); }
    } catch (e) {
      if (mounted.current) setError(e instanceof Error ? e.message : "No pudimos guardar tu borrador.");
    } finally {
      locked.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  const a = draft?.answers ?? {};
  const qs = questions(a);
  const i = questionIndex(a, draft?.questionId ?? "oficio");
  const q = qs[i];
  const level = q.id.startsWith("nivel:");
  const raw = level ? a.niveles?.[q.id.slice(6)] : a[q.id as keyof Answers];
  const selected = Array.isArray(raw) ? raw : [];
  const currentText = typeof raw === "string" ? raw : "";
  const progress = Math.round(100 * (i + 1) / qs.length);

  function change(value: string | string[]) {
    if (!draft || locked.current) return;
    const next = answerQuestion(a, q, value);
    // Preserve spaces while typing; normalize when saving or moving steps.
    if (q.kind === "text" && typeof value === "string") setDraft({ ...draft, answers: { ...next, [q.id]: value } });
    else setDraft({ ...draft, answers: next });
  }
  function move(offset: number, skip = false) {
    if (!draft || locked.current) return;
    const answers = skip ? answerQuestion(a, q, q.kind === "multi" ? [] : "") : normalizeAnswers(a);
    const nextQuestions = questions(answers);
    const nextIndex = questionIndex(answers, q.id) + offset;
    if (nextIndex >= nextQuestions.length) void persist({ ...draft, answers, questionId: q.id, stage: "review" });
    else void persist({ ...draft, answers, questionId: nextQuestions[Math.max(0, nextIndex)].id, stage: "interview" });
  }

  const button = (label: string, action: () => void, primary = false, disabled = busy) =>
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled}
      onPress={action} style={[primary ? styles.nextButton : styles.backButton, disabled && styles.disabled, { marginTop: 10 }]}>
      <Text style={primary ? styles.nextText : styles.backText}>{label}</Text>
    </Pressable>;

  return <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <View style={styles.header}>
      <Text style={styles.eyebrow}>{temporary ? "PRUEBA SIN GUARDADO" : "CONOZCAMOS TU EXPERIENCIA"}</Text>
      {draft && draft.stage === "interview" && <>
        <Text style={styles.stepText}>Pregunta {i + 1} de {qs.length}</Text>
        <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: progress }} style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
      </>}
      {button(temporary ? "Descartar y salir" : draft ? "Guardar y salir" : "Salir", () => draft ? void persist(draft, onExit) : onExit())}
    </View>
    <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
      {error !== "" && <>
        <Text accessibilityRole="alert" style={styles.helper}>{error}</Text>
        {button("Recuperar versión guardada (descarta cambios locales)", () => void recover())}
        {draft && button("Salir sin guardar los últimos cambios", onExit)}
      </>}
      {!draft ? <Text style={styles.helper}>{busy ? "Recuperando tu borrador privado…" : "La entrevista necesita una conexión a la base de datos de pruebas."}</Text>
      : draft.stage === "review" ? <>
        <Text style={styles.title}>Revisá tu perfil</Text>
        <Text style={styles.helper}>Información autodeclarada. Las referencias y fotos todavía no constituyen evidencia verificada.</Text>
        <Text style={styles.helper}>{preview(a).description || "Todavía no agregaste información."}</Text>
        {button("Editar respuestas", () => void persist({ ...draft, stage: "interview", questionId: "oficio" }))}
        {button("Confirmar vista previa privada", () => void persist(draft, saved => onFinish(saved.answers)), true)}
      </> : <>
        <Text style={styles.title}>{q.prompt}</Text>
        <Text style={styles.helper}>Podés omitir cualquier pregunta. Tus respuestas quedan privadas.</Text>
        {q.kind === "text" ? <TextInput accessibilityLabel={q.prompt} value={currentText} onChangeText={change} editable={!busy}
          maxLength={500} multiline style={styles.answerInput} placeholder="Escribí tu respuesta" placeholderTextColor={colors.mutedText} />
        : <>
          {[...new Set([...(q.options ?? []), ...selected])].map(option => {
            const checked = q.kind === "multi" ? selected.includes(option) : currentText === option;
            return <Pressable key={option} accessibilityRole={q.kind === "multi" ? "checkbox" : "radio"}
              accessibilityState={{ checked, disabled: busy }} disabled={busy} style={[styles.backButton, { marginTop: 12, backgroundColor: checked ? colors.soft : colors.surface, borderColor: checked ? colors.primary : colors.border }]}
              onPress={() => change(q.kind === "multi" ? checked ? selected.filter(s => s !== option) : cleanList([...selected, option]) : option)}>
              <Text style={styles.backText}>{checked ? "✓ " : ""}{option}</Text>
            </Pressable>;
          })}
          {q.kind === "multi" && <>
            <TextInput accessibilityLabel="Agregar otra opción" value={custom} onChangeText={setCustom} maxLength={100} editable={!busy} style={[styles.answerInput, { minHeight: 60 }]} placeholder="Agregar otra opción" placeholderTextColor={colors.mutedText} />
            {button("Agregar", () => { change(cleanList([...selected, custom])); setCustom(""); }, false, busy || !custom.trim() || selected.length >= 30)}
          </>}
        </>}
        {button(busy ? (temporary ? "Continuando…" : "Guardando…") : i === qs.length - 1 ? "Revisar mis respuestas" : "Continuar", () => move(1), true, busy || (q.kind === "multi" && !!custom.trim()))}
        {button("Omitir", () => move(1, true))}
        {i > 0 && button("Anterior", () => move(-1))}
      </>}
      {!temporary && draft && draft.revision !== null && button("Borrar entrevista privada", () =>
        Alert.alert("¿Borrar la entrevista?", "Se eliminarán tus respuestas guardadas y los cambios de esta pantalla. Tu cuenta seguirá activa.", [
          { text: "Cancelar", style: "cancel" },
          { text: "Borrar", style: "destructive", onPress: () => void remove(draft) }
        ]))}
    </ScrollView>
  </KeyboardAvoidingView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: 24, paddingTop: 18, paddingBottom: 20 },
  exitButton: { alignSelf: "flex-start", paddingVertical: 8, paddingRight: 12, marginBottom: 18 },
  exitText: { color: colors.mutedText, fontSize: 15, fontWeight: "600" },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: "700", letterSpacing: 1.1 },
  stepText: { color: colors.mutedText, fontSize: 13, marginTop: 8, marginBottom: 10 },
  progressTrack: { height: 6, borderRadius: 99, backgroundColor: "#E4E8EF", overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 99, backgroundColor: colors.primary },
  body: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 22, paddingBottom: 28 },
  title: { color: colors.text, fontSize: 27, lineHeight: 35, fontWeight: "700", letterSpacing: -0.4 },
  helper: { color: colors.mutedText, fontSize: 16, lineHeight: 24, marginTop: 14 },
  answerInput: {
    minHeight: 180,
    marginTop: 28,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 17,
    lineHeight: 25,
  },
  hint: { color: colors.mutedText, fontSize: 13, lineHeight: 19, marginTop: 12 },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 24,
    paddingTop: 14,
    paddingBottom: Platform.OS === "ios" ? 28 : 18,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  backButton: {
    minHeight: 52,
    minWidth: 96,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
  },
  backText: { color: colors.text, fontSize: 15, fontWeight: "600" },
  backPlaceholder: { width: 96 },
  nextButton: {
    flex: 1,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
  },
  nextText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700", textAlign: "center" },
  disabled: { opacity: 0.55 },
});

