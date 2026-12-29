import { useState } from "react";
import { Button, ScrollView, Text } from "react-native";
import { AppRoot } from "./src/app/AppRoot";
import { WorkerInterviewScreen } from "./src/features/onboarding/components/WorkerInterviewScreen";
import { preview } from "./src/features/onboarding/adaptiveInterview";

function InterviewTest() {
  const [started, start] = useState(false);
  const [result, show] = useState<string | null>(null);
  if (started) return <WorkerInterviewScreen temporary onExit={() => start(false)}
    onFinish={answers => { show(preview(answers).description || "Sin respuestas"); start(false); }} />;
  return <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 64, gap: 24 }}>
    <Text style={{ fontSize: 28, fontWeight: "bold" }}>Formalizate</Text>
    <Text>Prueba de entrevista sin conexión. Usá datos ficticios. Nada se publica ni se guarda en tu cuenta.</Text>
    {result !== null && <Text style={{ fontSize: 18, lineHeight: 26 }}>Vista previa autodeclarada{"\n\n"}{result}</Text>}
    <Button title={result === null ? "Empezar entrevista" : "Borrar y volver a empezar"} onPress={() => { show(null); start(true); }} />
    {result !== null && <Button title="Descartar perfil" onPress={() => show(null)} />}
  </ScrollView>;
}

export default function App() {
  return process.env.EXPO_PUBLIC_INTERVIEW_TEST === "1" ? <InterviewTest /> : <AppRoot />;
}
