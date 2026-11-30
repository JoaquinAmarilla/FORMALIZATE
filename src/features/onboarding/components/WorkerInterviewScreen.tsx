import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { colors } from "../../../theme";

export type WorkerInterviewAnswers = Record<string, string>;

type Question = {
  id: string;
  prompt: string;
  helper: string;
  placeholder: string;
};

const questions = [
  {
    id: "intro",
    prompt: "Contame un poco sobre vos y los trabajos que sabés hacer.",
    helper: "Podés mencionar trabajos formales, changas, proyectos o tareas que hacés por tu cuenta.",
    placeholder: "Por ejemplo: trabajé en construcción, hago instalaciones y también reparaciones…",
  },
  {
    id: "tasks",
    prompt: "¿Qué tareas hacés o hiciste en esos trabajos?",
    helper: "Contá qué hacías en un día normal. No hace falta usar palabras técnicas.",
    placeholder: "Me ocupaba de…",
  },
  {
    id: "learning",
    prompt: "¿Cómo aprendiste a hacer ese trabajo?",
    helper: "Puede haber sido en otro empleo, con alguien que te enseñó, estudiando o practicando.",
    placeholder: "Aprendí trabajando con…",
  },
  {
    id: "tools",
    prompt: "¿Qué herramientas, máquinas o materiales sabés utilizar?",
    helper: "Mencioná todo lo que te resulte familiar, aunque no tengas certificados.",
    placeholder: "Sé usar…",
  },
  {
    id: "next_step",
    prompt: "¿Qué tipo de trabajo te gustaría realizar ahora?",
    helper: "Esto nos ayuda a mostrar oportunidades que tengan sentido para vos.",
    placeholder: "Me gustaría trabajar en…",
  },
] as const satisfies readonly Question[];

type Props = {
  answers: WorkerInterviewAnswers;
  currentIndex: number;
  onChangeIndex: (index: number) => void;
  onChangeAnswer: (questionId: string, value: string) => void;
  onFinish: (answers: WorkerInterviewAnswers) => void;
  onExit: () => void;
  saving?: boolean;
};

export function WorkerInterviewScreen({
  answers,
  currentIndex,
  onChangeIndex,
  onChangeAnswer,
  onFinish,
  onExit,
  saving = false,
}: Props) {
  const question = questions[currentIndex];
  const isLast = currentIndex === questions.length - 1;
  const progress = Math.round(((currentIndex + 1) / questions.length) * 100);

  function continueInterview() {
    if (isLast) {
      onFinish(answers);
      return;
    }
    onChangeIndex(Math.min(currentIndex + 1, questions.length - 1));
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Salir de la entrevista"
          hitSlop={12}
          onPress={onExit}
          style={styles.exitButton}
        >
          <Text style={styles.exitText}>Salir</Text>
        </Pressable>
        <Text style={styles.eyebrow}>CONOZCAMOS TU EXPERIENCIA</Text>
        <Text style={styles.stepText}>
          Pregunta {currentIndex + 1} de {questions.length}
        </Text>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={`Progreso de la entrevista: ${progress}%`}
          accessibilityValue={{ min: 0, max: 100, now: progress }}
          style={styles.progressTrack}
        >
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>{question.prompt}</Text>
        <Text style={styles.helper}>{question.helper}</Text>
        <TextInput
          accessibilityLabel={question.prompt}
          multiline
          textAlignVertical="top"
          value={answers[question.id] ?? ""}
          onChangeText={(value) => onChangeAnswer(question.id, value)}
          placeholder={question.placeholder}
          placeholderTextColor={colors.placeholder}
          style={styles.answerInput}
          maxLength={2000}
          editable={!saving}
        />
        <Text style={styles.hint}>No necesitás escribir mucho. Respondé con tus propias palabras.</Text>
      </ScrollView>

      <View style={styles.footer}>
        {currentIndex > 0 ? (
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={() => onChangeIndex(Math.max(currentIndex - 1, 0))}
            style={[styles.backButton, saving && styles.disabled]}
          >
            <Text style={styles.backText}>Anterior</Text>
          </Pressable>
        ) : (
          <View style={styles.backPlaceholder} />
        )}
        <Pressable
          accessibilityRole="button"
          disabled={saving}
          onPress={continueInterview}
          style={[styles.nextButton, saving && styles.disabled]}
        >
          <Text style={styles.nextText}>
            {saving ? "Guardando…" : isLast ? "Revisar mis respuestas" : "Continuar"}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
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
    borderTopColor: colors.borderMuted,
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
