import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StatusBar, Text } from "react-native";
import { Field, ActionButton } from "../../../components/ui/FormPrimitives";
import { styles } from "../../../app/appStyles";

type AuthMode = "login" | "signup";
interface AuthScreenProps {
  busy: boolean;
  authMode: AuthMode;
  setAuthMode: (value: AuthMode) => void;
  fullName: string;
  setFullName: (value: string) => void;
  email: string;
  setEmail: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  onSubmit: () => void;
}

export function AuthScreen({ busy, authMode, setAuthMode, fullName, setFullName, email, setEmail, password, setPassword, onSubmit }: AuthScreenProps) {
  return (

    <KeyboardAvoidingView style={styles.authScreen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.authContent} keyboardShouldPersistTaps="handled">
        <Text style={styles.brand}>Formalizate</Text>
        <Text style={styles.tagline}>Tu trabajo habla por vos.</Text>
        <Text style={styles.sectionTitle}>{authMode === "signup" ? "Crear cuenta" : "Ingresar"}</Text>
        {authMode === "signup" && <Field label="Nombre y apellido" value={fullName} onChangeText={setFullName} placeholder="Tu nombre" />}
        <Field label="Correo electrónico" value={email} onChangeText={setEmail} placeholder="nombre@correo.com" keyboardType="email-address" autoCapitalize="none" />
        <Field label="Contraseña" value={password} onChangeText={setPassword} placeholder="Mínimo 8 caracteres" secureTextEntry />
        <ActionButton title={authMode === "signup" ? "Crear mi cuenta" : "Ingresar"} onPress={onSubmit} loading={busy} />
        <Pressable onPress={() => setAuthMode(authMode === "signup" ? "login" : "signup")}>
          <Text style={styles.switchAuth}>{authMode === "signup" ? "Ya tengo una cuenta · Ingresar" : "Todavía no tengo cuenta · Registrarme"}</Text>
        </Pressable>
        <Text style={styles.legal}>Al continuar, tus datos se gestionan según las políticas de privacidad de Formalizate.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
