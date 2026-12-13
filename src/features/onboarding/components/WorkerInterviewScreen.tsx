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
  options?: string[];
  multiple?: boolean;
};

export function interviewQuestions(answers: WorkerInterviewAnswers): Question[] {
  const masonry = /albañil|albanil|construcci[oó]n/i.test(answers.intro ?? "");
  const plumbing = /plomer|fontaner/i.test(answers.intro ?? "");
  const electrical = /electric/i.test(answers.intro ?? "");
  const skills = masonry ? ["Levantar paredes","Hacer revoques","Colocar cerámicos","Preparar mezclas","Hacer contrapisos","Leer planos"] : plumbing ? ["Instalar cañerías","Reparar pérdidas","Instalar grifería"] : electrical ? ["Instalar luminarias","Cablear circuitos","Diagnosticar fallas"] : [];
  return [
    { id:"intro", prompt:"¿A qué te dedicás?", helper:"Contanos tu oficio.", placeholder:"Tu oficio" },
    { id:"tasks", prompt:"¿Qué tareas sabés realizar?", helper:"Elegí varias o escribí otras.", placeholder:"Otras tareas", options:skills, multiple:true },
    ...Array.from(new Set((answers.tasks ?? "").split("\n").map(x=>x.trim()).filter(Boolean))).slice(0,20).map(skill=>({ id:"level:"+skill, prompt:"¿Qué tan bien sabés hacer: "+skill+"?", helper:"Nivel autodeclarado.", placeholder:"", options:["Estoy aprendiendo","Puedo hacerlo con ayuda","Puedo hacerlo por mi cuenta","Puedo enseñar a otros"] })),
    { id:"duration", prompt:"¿Hace cuánto trabajás en este oficio?", helper:"Incluí las changas.", placeholder:"", options:["Menos de 6 meses","Entre 6 meses y 1 año","Entre 1 y 3 años","Entre 3 y 5 años","Entre 5 y 10 años","Más de 10 años"] },
    { id:"projects", prompt:"¿En qué tipos de trabajos participaste?", helper:"Elegí o agregá otros.", placeholder:"Otros trabajos", options:masonry?["Construcción de casas","Ampliaciones","Refacciones y reparaciones","Edificios","Muros y medianeras"]:plumbing?["Instalaciones sanitarias","Reparación de pérdidas","Instalación de agua","Desagües"]:electrical?["Instalaciones domiciliarias","Reparaciones eléctricas","Tableros eléctricos","Iluminación"]:[], multiple:true },
    { id:"tools", prompt:"¿Qué herramientas sabés utilizar?", helper:"Elegí o agregá otras.", placeholder:"Otras herramientas", options:masonry?["Cuchara de albañil","Nivel y plomada","Mezcladora de cemento","Amoladora","Taladro"]:plumbing?["Llave ajustable","Llave para caños","Cortatubos","Termofusora"]:electrical?["Multímetro","Pinza amperométrica","Pelacables","Guía pasacables"]:[], multiple:true },
    { id:"modality", prompt:"¿Para quién trabajaste?", helper:"Podés elegir varias opciones.", placeholder:"", options:["Por mi cuenta","Para un contratista","Para una empresa","Con familiares o conocidos","Como ayudante"], multiple:true },
    { id:"references", prompt:"¿Alguien puede recomendarte?", helper:"No es obligatorio.", placeholder:"", options:["Sí","Más adelante","No"] },
    { id:"photos", prompt:"¿Tenés fotos de tus trabajos?", helper:"Podés agregarlas después.", placeholder:"", options:["Sí","Más adelante","No"] },
    { id:"next_step", prompt:"¿Qué trabajo buscás?", helper:"Elegí varias opciones.", placeholder:"", options:["Trabajo fijo","Changas","Trabajo por obra","Como ayudante"], multiple:true },
    { id:"zone", prompt:"¿En qué zonas podés trabajar?", helper:"Indicá las localidades o zonas.", placeholder:"Zona" },
    { id:"learning", prompt:"¿Hiciste algún curso relacionado?", helper:"Contanos qué aprendiste, si querés.", placeholder:"Formación o aprendizaje" }
  ];
}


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
  const [custom, setCustom] = useState<{ id: string; value: string }>({ id: "", value: "" });
  const questions = interviewQuestions(answers);
  currentIndex = Math.max(0, Math.min(currentIndex, questions.length - 1));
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
        {question.multiple && <Text style={styles.hint}>{(answers[question.id] ?? "").split("\n").filter(Boolean).length} de 20 opciones seleccionadas</Text>}
        {question.options?.map(option => {
          const selected = question.multiple ? (answers[question.id] ?? "").split("\n").includes(option) : answers[question.id] === option;
          const atLimit = !!question.multiple && !selected && (answers[question.id] ?? "").split("\n").filter(Boolean).length >= 20;
          return <Pressable key={option} accessibilityRole={question.multiple ? "checkbox" : "radio"} accessibilityState={{checked:selected,disabled:saving || atLimit}} disabled={saving || atLimit} style={[styles.backButton,{marginTop:10},selected && {borderColor:colors.primary,borderWidth:2}]} onPress={() => {
            const values = (answers[question.id] ?? "").split("\n").filter(Boolean);
            if (question.multiple && !selected && values.length >= 20) return;
            onChangeAnswer(question.id, question.multiple ? (selected ? values.filter(v=>v!==option) : [...values,option]).join("\n") : option);
          }}><Text style={styles.backText}>{selected ? "✓ " : ""}{option}</Text></Pressable>;
        })}
        {question.multiple && question.placeholder ? <>
          <TextInput accessibilityLabel={question.placeholder} value={custom.id === question.id ? custom.value : ""} onChangeText={value => setCustom({ id: question.id, value })} placeholder={question.placeholder} style={styles.answerInput} maxLength={200} editable={!saving} />
          <Pressable accessibilityRole="button" disabled={saving || custom.id !== question.id || !custom.value.trim() || (answers[question.id] ?? "").split("\n").filter(Boolean).length >= 20} style={styles.backButton} onPress={() => {
            const values = (answers[question.id] ?? "").split("\n").filter(Boolean);
            const value = custom.value.trim().replace(/\s+/g, " ");
            if (value && !values.includes(value) && values.length < 20) onChangeAnswer(question.id, [...values, value].join("\n"));
            setCustom({ id: "", value: "" });
          }}><Text style={styles.backText}>Agregar</Text></Pressable>
          {(answers[question.id] ?? "").split("\n").filter(value => value && !question.options?.includes(value)).map(value => <Pressable key={value} accessibilityRole="button" accessibilityLabel={`Quitar ${value}`} disabled={saving} style={styles.backButton} onPress={() => onChangeAnswer(question.id, (answers[question.id] ?? "").split("\n").filter(v => v !== value).join("\n"))}><Text style={styles.backText}>{value} · Quitar</Text></Pressable>)}
        </> : !question.options?.length && <TextInput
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
        />}
        <Pressable accessibilityRole="button" disabled={saving} style={[styles.backButton, { marginTop: 16 }, saving && styles.disabled]} onPress={() => {
          onChangeAnswer(question.id, "");
          if (isLast) onFinish({ ...answers, [question.id]: "" });
          else onChangeIndex(currentIndex + 1);
        }}><Text style={styles.backText}>Omitir pregunta</Text></Pressable>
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
