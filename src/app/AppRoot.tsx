import { readProfile, saveProfile } from "../features/profile/profileStore";
import { useEffect, useMemo, useRef, useState } from "react";
import * as ExpoLinking from "expo-linking";
import type { ReactNode } from "react";
import {
  Alert, Linking, Pressable, ScrollView, StatusBar, StyleSheet,
  Text, TextInput, View
} from "react-native";
import type { ActivityPost, Opportunity, OpportunityType, ProfessionalProfile, UserRole } from "../domain/types";
import { WorkerInterviewScreen } from "../features/onboarding/components/WorkerInterviewScreen";
import { preview, type Answers } from "../features/onboarding/adaptiveInterview";
import { colors } from "../theme";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import { handleAuthDeepLink } from "../features/auth/authDeepLink";
import { resendConfirmation, signInWithEmail, signUpWithEmail } from "../features/auth/authService";

type Screen = "interview" | "auth" | "welcome" | "home" | "opportunities" | "profile" | "publish" | "activity" | "references" | "applications" | "directory";
type OpportunityFilter = "all" | "employment" | "service";

const roleLabels: Record<UserRole, string> = {
  worker: "Trabajador",
  contractor: "Contratista",
  hirer: "Contratante"
};

export function AppRoot() {
  const [screen, setScreen] = useState<Screen>("auth");
  const [authReady, setAuthReady] = useState(false);
  const handledAuthUrl = useRef<string | null>(null);
  const authenticatedUser = useRef<string | null>(null);
  const [owner, setOwner] = useState<string | null>(null);
  const [sync, setSync] = useState<"loading" | "ready" | "saving" | "failed">("loading");
  const [retry, setRetry] = useState(0);
  const [visible, setVisible] = useState(false);
  const epoch = useRef(0);
  const saving = useRef(false);
  const incomingUrl = ExpoLinking.useURL();
  const [profile, setProfile] = useState<ProfessionalProfile>({ id: "", fullName: "", headline: "", roles: [], bio: "", location: "", phone: "", experiences: [], skills: [], activity: [], references: [] });
  const [activeRole, setActiveRole] = useState<UserRole>("worker");
  const [filter, setFilter] = useState<OpportunityFilter>("all");
  const [published, setPublished] = useState<Opportunity[]>([]);
  const [opportunityState, setOpportunityState] = useState<"loading" | "ready" | "error">("loading");
  const [opportunityRetry, setOpportunityRetry] = useState(0);
  const [localPreviews, setOpportunities] = useState<Opportunity[]>([]);
  const opportunities = useMemo(() => [...localPreviews, ...published], [localPreviews, published]);
  const [applications, setApplications] = useState<string[]>([]);
  const [candidateSearch, setCandidateSearch] = useState("");
  const [name, setName] = useState("");
  const [headline, setHeadline] = useState("");
  const [postText, setPostText] = useState("");
  const [opportunityType, setOpportunityType] = useState<OpportunityType>("employment");
  const [opportunityTitle, setOpportunityTitle] = useState("");
  const [opportunityDescription, setOpportunityDescription] = useState("");
  const [opportunityLocation, setOpportunityLocation] = useState("");
  const [opportunitySkills, setOpportunitySkills] = useState("");
  const [peopleNeeded, setPeopleNeeded] = useState("1");
  const [priceMode, setPriceMode] = useState<"public" | "quote">("quote");
  const [publicPrice, setPublicPrice] = useState("");

  function resetAccountState() {
    setProfile({ id: "", fullName: "", headline: "", roles: [], bio: "", location: "", phone: "", experiences: [], skills: [], activity: [], references: [] });
    setActiveRole("worker"); setFilter("all"); setOpportunities([]); setPublished([]); setOpportunityState("loading");
    setApplications([]); setCandidateSearch(""); setName(""); setHeadline(""); setPostText("");
    setOpportunityType("employment"); setOpportunityTitle(""); setOpportunityDescription("");
    setOpportunityLocation(""); setOpportunitySkills(""); setPeopleNeeded("1");
    setPriceMode("quote"); setPublicPrice("");
  }

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      setAuthReady(true);
      const id = session?.user.id ?? null;
      if (id === authenticatedUser.current) return;
      epoch.current++;
      saving.current = false;
      authenticatedUser.current = id;
      resetAccountState();
      setVisible(false);
      setSync("loading");
      setOwner(id);
      setScreen(id ? "welcome" : "auth");
    });
    return () => { epoch.current++; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!owner || !supabase) return;
    let active = true;
    setSync("loading");
    readProfile(supabase, owner).then(saved => {
      if (!active || authenticatedUser.current !== owner) return;
      setName(saved.fullName);
      setHeadline(saved.headline);
      setVisible(saved.isPublic);
      setActiveRole(saved.roles[0] ?? "worker");
      setProfile(current => ({ ...current, id: owner, fullName: saved.fullName,
        headline: saved.headline, roles: saved.roles }));
      setSync("ready");
    }).catch(() => { if (active && authenticatedUser.current === owner) setSync("failed"); });
    return () => { active = false; };
  }, [owner, retry]);

  useEffect(() => {
    if (!incomingUrl || handledAuthUrl.current === incomingUrl) return;
    if (!incomingUrl.startsWith("formalizate://auth/callback")) return;
    handledAuthUrl.current = incomingUrl;
    handleAuthDeepLink(incomingUrl).then(() => {
      Alert.alert("Correo verificado", "Tu cuenta quedó confirmada. Sigamos con tu perfil profesional.");
    }).catch(error => {
      Alert.alert("No pudimos verificar el correo", error instanceof Error ? error.message : "Solicitá un nuevo enlace de verificación.");
    });
  }, [incomingUrl]);

  useEffect(() => {
    if (!owner || !supabase) return;
    let active = true;
    const currentEpoch = epoch.current;
    const client = supabase;
    setOpportunityState("loading");
    setPublished([]);
    async function load() {
      try {
        const { data, error } = await client.from("opportunities")
          .select("id,type,title,description,location,skills,people_needed,price_mode,public_price,contact_phone")
          .eq("status", "published").order("created_at", { ascending: false }).limit(100);
        if (error) throw error;
        if (!active || epoch.current !== currentEpoch) return;
        setPublished((data ?? []).map(row => ({
          id: row.id, type: row.type, title: row.title, description: row.description,
          location: row.location, skills: row.skills ?? [], peopleNeeded: row.people_needed,
          publisher: "Contratante", contactPhone: row.contact_phone ?? "",
          ...(row.price_mode === "public" || row.price_mode === "quote" ? { priceMode: row.price_mode } : {}),
          ...(row.public_price ? { publicPrice: row.public_price } : {})
        })));
        setOpportunityState("ready");
      } catch {
        if (active && epoch.current === currentEpoch) setOpportunityState("error");
      }
    }
    void load();
    return () => { active = false; };
  }, [owner, opportunityRetry]);

  const filteredOpportunities = useMemo(
    () => opportunities.filter(item => filter === "all" || item.type === filter),
    [filter, opportunities]
  );

  const finishOnboarding = async () => {
    const nextName = name.trim();
    if (!nextName) {
      Alert.alert("Completá tu nombre", "Necesitamos tu nombre para crear el perfil inicial.");
      return;
    }
    if (!supabase || !owner || owner !== authenticatedUser.current || saving.current || sync !== "ready") return;
    const currentEpoch = epoch.current;
    saving.current = true;
    setSync("saving");
    try {
      const saved = await saveProfile(supabase, owner, nextName, headline, activeRole);
      if (currentEpoch !== epoch.current) return;
      setName(saved.fullName); setHeadline(saved.headline);
      setProfile(current => ({ ...current, id: owner, fullName: saved.fullName,
        headline: saved.headline || "Perfil profesional", roles: saved.roles }));
      setScreen(activeRole === "worker" ? "interview" : "home");
    } catch {
      if (currentEpoch === epoch.current) Alert.alert("No pudimos confirmar todos los cambios", "Revisá la conexión y volvé a guardar. Los roles existentes se conservan.");
    } finally {
      if (currentEpoch === epoch.current) { saving.current = false; setSync("ready"); }
    }
  };

  const confirmInterview = (answers: Answers) => {
    setProfile(current => ({ ...current, headline: answers.oficio || current.headline, bio: preview(answers).description,
      location: answers.zonas?.join(", ") || "", skills: (answers.habilidades ?? []).map((name, index) => ({
        id: String(index), name, level: answers.niveles?.[name] ?? "Sin indicar", evidence: "declared"
      })) }));
    setScreen("profile");
  };

  const addActivity = () => {
    if (!postText.trim()) {
      Alert.alert("Agregá una descripción", "Contanos brevemente qué trabajo realizaste o qué querés compartir.");
      return;
    }
    const post: ActivityPost = { id: String(Date.now()), description: postText.trim(), createdAt: "Ahora" };
    setProfile(current => ({ ...current, activity: [post, ...current.activity] }));
    setPostText("");
    setScreen("profile");
  };

  const publishOpportunity = () => {
    if (!opportunityTitle.trim() || !opportunityDescription.trim() || !opportunityLocation.trim()) {
      Alert.alert("Faltan datos", "Completá el título, la descripción y la ubicación.");
      return;
    }
    const item: Opportunity = {
      id: String(Date.now()), type: opportunityType, title: opportunityTitle.trim(),
      description: opportunityDescription.trim(), location: opportunityLocation.trim(),
      skills: opportunitySkills.split(",").map(value => value.trim()).filter(Boolean),
      peopleNeeded: Math.max(1, Number.parseInt(peopleNeeded, 10) || 1),
      publisher: profile.fullName, contactPhone: profile.phone,
      ...(opportunityType === "service" ? { priceMode, ...(priceMode === "public" ? { publicPrice: publicPrice.trim() } : {}) } : {})
    };
    setOpportunities(current => [item, ...current]);
    setOpportunityTitle(""); setOpportunityDescription(""); setOpportunityLocation("");
    setOpportunitySkills(""); setPublicPrice(""); setScreen("opportunities");
    Alert.alert("Vista previa creada", "Solo vos podés verla durante esta sesión.");
  };

  const toggleReference = (referenceId: string) => {
    setProfile(current => ({
      ...current,
      references: current.references.map(reference =>
        reference.id === referenceId
          ? { ...reference, status: reference.status === "accepted" ? "declined" : "accepted", publicProfileAccepted: reference.status !== "accepted" }
          : reference
      )
    }));
  };

  const openWhatsApp = async (phone: string, message: string) => {
    const digits = phone.replace(/\D/g, "");
    if (!digits) { Alert.alert("Esta publicación no tiene teléfono de contacto."); return; }
    const url = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
    try { await Linking.openURL(url); }
    catch { Alert.alert("No se pudo abrir WhatsApp", "Podés comunicarte por teléfono con la persona que publicó la oportunidad."); }
  };

  const applyToOpportunity = (opportunityId: string) => {
    if (applications.includes(opportunityId)) return;
    setApplications(current => [...current, opportunityId]);
    Alert.alert("Interés guardado", "Solo se guarda en esta sesión. El empleador no recibió una postulación.");
  };

  const activateRole = (role: UserRole) => {
    setProfile(current => ({ ...current, roles: current.roles.includes(role) ? current.roles : [...current.roles, role] }));
    setActiveRole(role);
  };

  const navigate = (next: Screen) => setScreen(next);

  return (
    <View style={styles.app}>
      <StatusBar barStyle="dark-content" />
      {screen === "auth" ? (
        <AuthScreen configured={isSupabaseConfigured && authReady} onSignUp={signUpWithEmail} onSignIn={signInWithEmail} onResend={resendConfirmation} />
      ) : screen === "welcome" ? (
        sync !== "ready" ? <View style={styles.welcome}>
          <Text style={styles.body}>{sync === "failed" ? "No pudimos recuperar tu perfil." : sync === "saving" ? "Guardando tu perfil…" : "Recuperando tu perfil…"}</Text>
          {sync === "failed" && <SecondaryButton label="Reintentar" onPress={() => setRetry(n => n + 1)} />}
          {sync !== "saving" && <SecondaryButton label="Cerrar sesión" onPress={() => void supabase?.auth.signOut({ scope: "local" })} />}
        </View> : <WelcomeScreen visible={visible} name={name} setName={setName} headline={headline} setHeadline={setHeadline}
          activeRole={activeRole} setActiveRole={setActiveRole} onContinue={finishOnboarding} />
      ) : screen === "interview" ? (
        <WorkerInterviewScreen onDeleted={() => { setProfile(current => ({ ...current, headline: headline.trim() || "Perfil profesional", bio: "", location: "", skills: [] })); setScreen("welcome"); }} onFinish={confirmInterview} onExit={() => setScreen("welcome")} />
      ) : (
        <>
          <View style={styles.topBar}>
            <View><Text style={styles.brand}>formalizate</Text><Text style={styles.topSubtitle}>Tu trabajo habla por vos</Text></View>
            <Pressable style={styles.rolePill} onPress={() => navigate("profile")}><Text style={styles.rolePillText}>{roleLabels[activeRole]}</Text></Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {screen === "home" && opportunityState === "ready" && <HomeScreen profile={profile} opportunities={opportunities} applications={applications} onNavigate={navigate} />}
            {(screen === "opportunities" || screen === "home") && opportunityState !== "ready" && <View><Text style={styles.body}>{opportunityState === "loading" ? "Cargando oportunidades…" : "No pudimos cargar las oportunidades."}</Text>{opportunityState === "error" && <SecondaryButton label="Reintentar" onPress={() => setOpportunityRetry(n => n + 1)} />}</View>}
            {screen === "opportunities" && opportunityState === "ready" && <OpportunitiesScreen opportunities={filteredOpportunities} filter={filter} setFilter={setFilter} applications={applications} onApply={applyToOpportunity} onContact={openWhatsApp} onPublish={() => navigate("publish")} />}
            {screen === "applications" && <ApplicationsScreen applications={applications} opportunities={opportunities} />}
            {screen === "directory" && <DirectoryScreen query={candidateSearch} setQuery={setCandidateSearch} onContact={openWhatsApp} />}
            {screen === "profile" && <SecondaryButton label="Editar datos o agregar rol" onPress={() => navigate("welcome")} />}
            {screen === "profile" && profile.roles.includes("worker") && <SecondaryButton label="Editar entrevista privada" onPress={() => navigate("interview")} />}
            {screen === "profile" && <SecondaryButton label="Cerrar sesión" onPress={async () => {
              try {
                if (!supabase) return;
                const { error } = await supabase.auth.signOut({ scope: "local" });
                if (error) throw error;
              } catch { Alert.alert("No pudimos cerrar la sesión", "Volvé a intentarlo."); }
            }} />}
            {screen === "profile" && <ProfileScreen profile={profile} onReferences={() => navigate("references")} onActivity={() => navigate("activity")} onRoleChange={activateRole} />}
            {screen === "publish" && <PublishScreen type={opportunityType} setType={setOpportunityType} title={opportunityTitle} setTitle={setOpportunityTitle}
              description={opportunityDescription} setDescription={setOpportunityDescription} location={opportunityLocation} setLocation={setOpportunityLocation}
              skills={opportunitySkills} setSkills={setOpportunitySkills} peopleNeeded={peopleNeeded} setPeopleNeeded={setPeopleNeeded}
              priceMode={priceMode} setPriceMode={setPriceMode} publicPrice={publicPrice} setPublicPrice={setPublicPrice}
              onSubmit={publishOpportunity} onCancel={() => navigate("opportunities")} />}
            {screen === "activity" && <Section title="Compartí tu trabajo" subtitle="Mostrá proyectos realizados, tareas en curso, nuevas habilidades o formación.">
              <Field label="Descripción" value={postText} onChangeText={setPostText} placeholder="¿Qué trabajo realizaste?" multiline />
              <Text style={styles.helper}>En la versión conectada podrás adjuntar fotos y videos. Esta pantalla registra por ahora publicaciones de texto.</Text>
              <PrimaryButton label="Publicar actividad" onPress={addActivity} />
            </Section>}
            {screen === "references" && <Section title="Referencias" subtitle="El referente puede emitir una referencia sin aprobación previa. Solo se muestra públicamente cuando aceptás publicarla.">
              {profile.references.map(reference => <View key={reference.id} style={styles.referenceCard}>
                <Text style={styles.cardTitle}>{reference.authorName}</Text><Text style={styles.muted}>{reference.relationship}</Text>
                <Text style={styles.body}>{reference.message}</Text>
                <Text style={styles.status}>{reference.status === "accepted" ? "Aceptada para publicación" : reference.status === "pending" ? "Pendiente de revisión" : "No publicada"}</Text>
                <SecondaryButton label={reference.publicProfileAccepted ? "Ocultar del perfil" : "Aceptar publicación"} onPress={() => toggleReference(reference.id)} />
              </View>)}
              <Text style={styles.helper}>Las referencias originales no se pueden editar. Rechazar su publicación no equivale a borrar el registro.</Text>
            </Section>}
          </ScrollView>
          <BottomNavigation current={screen} onNavigate={navigate} />
        </>
      )}
    </View>
  );
}

function AuthScreen({ configured, onSignUp, onSignIn, onResend }: {
  configured: boolean;
  onSignUp: (email: string, password: string, fullName: string) => Promise<unknown>;
  onSignIn: (email: string, password: string) => Promise<unknown>;
  onResend: (email: string) => Promise<void>;
}) {
  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const submit = async () => {
    if (!email.trim() || !password) {
      Alert.alert("Faltan datos", "Ingresá tu correo y contraseña para continuar.");
      return;
    }
    if (mode === "signup" && !fullName.trim()) {
      Alert.alert("¿Cómo te llamás?", "Necesitamos tu nombre para iniciar el perfil.");
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      if (mode === "signup") {
        const result = await onSignUp(email, password, fullName);
        const payload = result as { session?: unknown };
        if (!payload.session) setNotice("Te enviamos un correo de confirmación. Abrí el enlace desde este teléfono; Formalizate se abrirá automáticamente para terminar la verificación.");
      } else {
        await onSignIn(email, password);
      }
    } catch (error) {
      Alert.alert("No pudimos continuar", error instanceof Error ? error.message : "Revisá los datos e intentá nuevamente.");
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (!email.trim()) {
      Alert.alert("Ingresá tu correo", "Escribí el correo con el que creaste tu cuenta.");
      return;
    }
    setBusy(true);
    try {
      await onResend(email);
      setNotice("Te enviamos otro enlace. Usá el correo más reciente y abrilo desde este teléfono.");
    } catch (error) {
      Alert.alert("No pudimos reenviar el correo", error instanceof Error ? error.message : "Intentá nuevamente más tarde.");
    } finally { setBusy(false); }
  };

  return <ScrollView contentContainerStyle={styles.welcome} keyboardShouldPersistTaps="handled">
    <Text style={styles.brandLarge}>formalizate</Text>
    <Text style={styles.hero}>{mode === "signup" ? "Tu experiencia merece ser reconocida." : "Qué bueno tenerte de vuelta."}</Text>
    <Text style={styles.body}>Creá tu cuenta para construir un perfil profesional con tu experiencia, habilidades y referencias.</Text>
    {!configured ? <View style={styles.card}>
      <Text style={styles.cardTitle}>Falta configurar la conexión</Text>
      <Text style={styles.body}>La app ya tiene preparado el flujo de autenticación, pero todavía necesita las variables públicas de Supabase en el entorno de Expo. No ingreses tus credenciales hasta completar esa configuración.</Text>
    </View> : <>
      {mode === "signup" && <Field label="¿Cómo te llamás?" value={fullName} onChangeText={setFullName} placeholder="Nombre y apellido" />}
      <Field label="Correo electrónico" value={email} onChangeText={setEmail} placeholder="tu@correo.com" />
      <View style={styles.field}><Text style={styles.label}>Contraseña</Text><TextInput value={password} onChangeText={setPassword} placeholder="Tu contraseña" placeholderTextColor={colors.mutedText} secureTextEntry autoCapitalize="none" style={styles.input} /></View>
      <PrimaryButton label={busy ? "Un momento…" : mode === "signup" ? "Crear cuenta" : "Iniciar sesión"} onPress={() => { if (!busy) void submit(); }} />
      {notice ? <Text style={styles.helper}>{notice}</Text> : null}
      {mode === "signup" && <SecondaryButton label="Reenviar correo de confirmación" onPress={() => { if (!busy) void resend(); }} />}
      <Pressable onPress={() => { setMode(mode === "signup" ? "signin" : "signup"); setNotice(""); }} style={{ marginTop: 18, alignItems: "center" }}>
        <Text style={styles.action}>{mode === "signup" ? "Ya tengo una cuenta · Iniciar sesión" : "Todavía no tengo cuenta · Registrarme"}</Text>
      </Pressable>
    </>}
    <Text style={styles.disclaimer}>La confirmación del correo es necesaria para activar tu cuenta.</Text>
  </ScrollView>;
}

function WelcomeScreen(props: { visible: boolean; name: string; setName: (value: string) => void; headline: string; setHeadline: (value: string) => void; activeRole: UserRole; setActiveRole: (value: UserRole) => void; onContinue: () => void }) {
  return <ScrollView contentContainerStyle={styles.welcome}>
    <Text style={styles.brandLarge}>formalizate</Text><Text style={styles.hero}>Tu experiencia vale. Tu trabajo también.</Text>
    <Text style={styles.body}>Un perfil para mostrar lo que sabés hacer y conectar con oportunidades laborales y trabajos por servicio.</Text>
    <Text style={styles.helper}>{props.visible ? "Tu perfil es público. Los cambios en nombre, oficio y roles serán visibles." : "Tu perfil es privado. Guardar estos datos no lo publica."}</Text>
    <Field label="¿Cómo te llamás?" value={props.name} onChangeText={props.setName} placeholder="Nombre y apellido" />
    <Field label="¿Cuál es tu oficio o actividad?" value={props.headline} onChangeText={props.setHeadline} placeholder="Ej. Electricista, albañil, diseñador..." />
    <Text style={styles.label}>¿Cómo querés usar Formalizate?</Text>
    <View style={styles.choiceList}>
      {(["worker", "contractor", "hirer"] as UserRole[]).map(role => <Pressable key={role} style={[styles.choice, props.activeRole === role && styles.choiceActive]} onPress={() => props.setActiveRole(role)}>
        <View style={styles.radioOuter}>{props.activeRole === role && <View style={styles.radioInner} />}</View>
        <View style={{ flex: 1 }}><Text style={styles.cardTitle}>{roleLabels[role]}</Text>
          <Text style={styles.muted}>{role === "worker" ? "Busco oportunidades y muestro mi experiencia." : role === "contractor" ? "Ofrezco servicios y puedo sumar personas a mis trabajos." : "Busco trabajadores o contrato un servicio."}</Text></View>
      </Pressable>)}
    </View>
    <Text style={styles.helper}>Los roles se pueden combinar y cambiar desde la misma cuenta.</Text>
    <PrimaryButton label="Guardar y continuar" onPress={props.onContinue} />
    <Text style={styles.disclaimer}>Tu cuenta ya está autenticada. La sincronización del perfil profesional con la base de datos se incorporará en la siguiente etapa.</Text>
  </ScrollView>;
}

function HomeScreen({ profile, opportunities, applications, onNavigate }: { profile: ProfessionalProfile; opportunities: Opportunity[]; applications: string[]; onNavigate: (screen: Screen) => void }) {
  return <View>
    <Text style={styles.eyebrow}>INICIO</Text><Text style={styles.hero}>Hola, {profile.fullName.split(" ")[0]}.</Text>
    <Text style={styles.body}>Tu experiencia puede abrir nuevas oportunidades.</Text>
    <View style={styles.highlightCard}><Text style={styles.highlightTitle}>Tu perfil profesional</Text><Text style={styles.highlightText}>{profile.headline}</Text>
      <Text style={styles.highlightMeta}>{profile.skills.length} habilidades · {profile.experiences.length} experiencias · {profile.references.filter(item => item.status === "accepted" && item.publicProfileAccepted).length} referencias públicas</Text>
      <PrimaryButton label="Ver mi perfil" onPress={() => onNavigate("profile")} /></View>
    <SectionHeading title="Oportunidades recientes" action="Ver todas" onAction={() => onNavigate("opportunities")} />
    {opportunities.length === 0 && <EmptyState text="Todavía no hay oportunidades disponibles." />}
    {opportunities.slice(0, 2).map(item => <OpportunityCard key={item.id} opportunity={item} compact />)}
    <SectionHeading title="Mis postulaciones" action="Ver estado" onAction={() => onNavigate("applications")} />
    <Text style={styles.body}>Tenés {applications.length} postulaciones registradas en esta sesión.</Text>
    <SectionHeading title="Tu actividad" action="Publicar" onAction={() => onNavigate("activity")} />
    <Text style={styles.body}>Compartí trabajos, proyectos y nuevas habilidades. No necesitás acumular seguidores ni reacciones para mostrar lo que sabés hacer.</Text>
  </View>;
}

function OpportunitiesScreen({ opportunities, filter, setFilter, applications, onApply, onContact, onPublish }: { opportunities: Opportunity[]; filter: OpportunityFilter; setFilter: (value: OpportunityFilter) => void; applications: string[]; onApply: (id: string) => void; onContact: (phone: string, message: string) => void; onPublish: () => void }) {
  return <View><Text style={styles.eyebrow}>OPORTUNIDADES</Text><Text style={styles.hero}>Trabajo y servicios</Text>
    <Text style={styles.body}>Encontrá una incorporación laboral o un trabajo por obra o servicio.</Text>
    <View style={styles.filters}>{(["all", "employment", "service"] as OpportunityFilter[]).map(value => <Pressable key={value} onPress={() => setFilter(value)} style={[styles.filter, filter === value && styles.filterActive]}>
      <Text style={[styles.filterText, filter === value && styles.filterTextActive]}>{value === "all" ? "Todas" : value === "employment" ? "Empleo" : "Obras y servicios"}</Text></Pressable>)}</View>
    {opportunities.map(item => <View key={item.id}><OpportunityCard opportunity={item} />
      {item.type === "employment"
        ? applications.includes(item.id)
          ? <Text style={styles.status}>Interés guardado solo en esta sesión</Text>
          : <SecondaryButton label="Guardar interés en esta sesión" onPress={() => onApply(item.id)} />
        : <SecondaryButton label="Consultar por WhatsApp" onPress={() => onContact(item.contactPhone, `Hola, vi tu publicación "${item.title}" en Formalizate y quisiera obtener más información.`)} />}
    </View>)}
    {opportunities.length === 0 && <EmptyState text="Todavía no hay publicaciones en esta categoría." />}
    <PrimaryButton label="Publicar una oportunidad" onPress={onPublish} />
    <Text style={styles.helper}>Las oportunidades de empleo y las contrataciones de obras o servicios son modalidades diferentes.</Text>
  </View>;
}



function DirectoryScreen({ query, setQuery, onContact, profiles = [] }: { profiles?: ProfessionalProfile[]; query: string; setQuery: (value: string) => void; onContact: (phone: string, message: string) => void }) {
  const normalized = query.trim().toLocaleLowerCase();
  const candidates = profiles.filter(candidate =>
    [candidate.fullName, candidate.headline, candidate.location, ...candidate.skills.map(skill => skill.name)]
      .some(value => value.toLocaleLowerCase().includes(normalized))
  );
  return <View>
    <Text style={styles.eyebrow}>HERRAMIENTA PARA CONTRATANTES</Text>
    <Text style={styles.hero}>Encontrá talento</Text>
    <Text style={styles.body}>Buscá perfiles por oficio, ubicación o habilidad. Revisá experiencia y referencias aceptadas por cada trabajador.</Text>
    <Field label="Buscar perfiles" value={query} onChangeText={setQuery} placeholder="Ej. electricista, mampostería, Avellaneda..." />
    {candidates.map(candidate => {
      const publicReferences = candidate.references.filter(reference => reference.status === "accepted" && reference.publicProfileAccepted);
      return <View key={candidate.id} style={styles.card}>
        <Text style={styles.cardTitle}>{candidate.fullName}</Text>
        <Text style={styles.body}>{candidate.headline}</Text>
        <Text style={styles.muted}>{candidate.location}</Text>
        <Text style={styles.muted}>{candidate.skills.map(skill => skill.name).join(" · ")}</Text>
        <Text style={styles.evidence}>{publicReferences.length} referencias públicas · {candidate.experiences.length} experiencias</Text>
        <SecondaryButton label="Contactar por WhatsApp" onPress={() => onContact(candidate.phone, `Hola, encontré tu perfil en Formalizate y quisiera conversar sobre una oportunidad.`)} />
      </View>;
    })}
    {candidates.length === 0 && <EmptyState text="No encontramos perfiles con esos términos. Probá con otro oficio o habilidad." />}
  </View>;
}

function ApplicationsScreen({ applications, opportunities }: { applications: string[]; opportunities: Opportunity[] }) {
  const applied = opportunities.filter(item => applications.includes(item.id));
  return <View>
    <Text style={styles.eyebrow}>MI ACTIVIDAD</Text>
    <Text style={styles.hero}>Mis postulaciones</Text>
    <Text style={styles.body}>Acá podés consultar las oportunidades a las que manifestaste interés.</Text>
    {applied.length === 0
      ? <EmptyState text="Todavía no te postulaste a ninguna búsqueda de empleo." />
      : applied.map(item => <View key={item.id} style={styles.card}>
          <Text style={styles.tag}>SIN ENVIAR · SOLO EN ESTA SESIÓN</Text>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <Text style={styles.muted}>{item.publisher} · {item.location}</Text>
          <Text style={styles.body}>{item.description}</Text>
        </View>)}
  </View>;
}

function OpportunityCard({ opportunity, compact = false }: { opportunity: Opportunity; compact?: boolean }) {
  return <View style={styles.card}><View style={styles.rowBetween}>
    <Text style={styles.tag}>{opportunity.type === "employment" ? "BÚSQUEDA DE EMPLEO" : "OBRA / SERVICIO"}</Text>
    <Text style={styles.muted}>{opportunity.peopleNeeded} {opportunity.peopleNeeded === 1 ? "persona" : "personas"}</Text></View>
    <Text style={styles.cardTitle}>{opportunity.title}</Text><Text style={styles.body}>{opportunity.description}</Text>
    <Text style={styles.muted}>⌖ {opportunity.location}</Text>
    {!compact && opportunity.skills.length > 0 && <Text style={styles.muted}>Habilidades: {opportunity.skills.join(" · ")}</Text>}
    <Text style={styles.publisher}>Publicado por {opportunity.publisher}</Text>
    {opportunity.type === "service" && <Text style={styles.price}>{opportunity.priceMode === "public" ? `Precio publicado: ${opportunity.publicPrice || "A consultar"}` : "Presupuesto personalizado"}</Text>}
  </View>;
}

function ProfileScreen({ profile, onReferences, onActivity, onRoleChange }: { profile: ProfessionalProfile; onReferences: () => void; onActivity: () => void; onRoleChange: (role: UserRole) => void }) {
  const publicReferences = profile.references.filter(item => item.status === "accepted" && item.publicProfileAccepted);
  return <View><Text style={styles.eyebrow}>PERFIL PROFESIONAL</Text>
    <View style={styles.profileHeader}><View style={styles.avatar}><Text style={styles.avatarText}>{profile.fullName.split(" ").map(part => part[0]).slice(0, 2).join("").toUpperCase()}</Text></View>
      <Text style={styles.hero}>{profile.fullName}</Text><Text style={styles.body}>{profile.headline}</Text><Text style={styles.muted}>{profile.location}</Text><Text style={styles.body}>{profile.bio}</Text></View>
    <SectionHeading title="Mis roles" /><View style={styles.filters}>{profile.roles.map(role => <Pressable key={role} style={styles.filter} onPress={() => onRoleChange(role)}><Text style={styles.filterText}>{roleLabels[role]}</Text></Pressable>)}</View>
    <SectionHeading title="Habilidades" />
    {profile.skills.map(skill => <View key={skill.id} style={styles.skillRow}><View style={{ flex: 1 }}><Text style={styles.cardTitle}>{skill.name}</Text><Text style={styles.muted}>{skill.level}</Text></View>
      <Text style={styles.evidence}>{skill.evidence === "declared" ? "Declarada" : skill.evidence === "supported" ? "Respaldada" : "Certificada"}</Text></View>)}
    <SectionHeading title="Experiencia" />
    {profile.experiences.map(item => <View key={item.id} style={styles.card}><Text style={styles.cardTitle}>{item.role}</Text><Text style={styles.muted}>{item.organization} · {item.period}</Text><Text style={styles.body}>{item.description}</Text></View>)}
    <SectionHeading title="Actividad" action="Compartir trabajo" onAction={onActivity} />
    {profile.activity.map(item => <View key={item.id} style={styles.card}><Text style={styles.body}>{item.description || "Actualización de actividad"}</Text>{item.mediaLabel && <Text style={styles.muted}>{item.mediaLabel}</Text>}<Text style={styles.muted}>{item.createdAt}</Text></View>)}
    <SectionHeading title="Referencias" action="Gestionar" onAction={onReferences} />
    {publicReferences.length === 0 ? <EmptyState text="Todavía no hay referencias aceptadas para publicación." /> : publicReferences.map(item => <View key={item.id} style={styles.card}>
      <Text style={styles.cardTitle}>{item.authorName}</Text><Text style={styles.muted}>{item.relationship}</Text><Text style={styles.body}>{item.message}</Text></View>)}
    <Text style={styles.helper}>Las habilidades declaradas, respaldadas y certificadas se distinguen sin exigir certificados para declarar lo que sabés hacer.</Text>
  </View>;
}

function PublishScreen(props: { type: OpportunityType; setType: (value: OpportunityType) => void; title: string; setTitle: (value: string) => void; description: string; setDescription: (value: string) => void; location: string; setLocation: (value: string) => void; skills: string; setSkills: (value: string) => void; peopleNeeded: string; setPeopleNeeded: (value: string) => void; priceMode: "public" | "quote"; setPriceMode: (value: "public" | "quote") => void; publicPrice: string; setPublicPrice: (value: string) => void; onSubmit: () => void; onCancel: () => void }) {
  return <Section title="Crear publicación" subtitle="Elegí qué necesitás: incorporar personas a un puesto o contratar una obra/servicio determinado.">
    <Text style={styles.label}>Modalidad</Text><View style={styles.choiceList}>
      <Choice label="Búsqueda de empleo" description="Quiero incorporar trabajadores." selected={props.type === "employment"} onPress={() => props.setType("employment")} />
      <Choice label="Obra o servicio" description="Necesito realizar un trabajo determinado." selected={props.type === "service"} onPress={() => props.setType("service")} /></View>
    <Field label="Título" value={props.title} onChangeText={props.setTitle} placeholder="Ej. Oficial electricista para obra" />
    <Field label="Descripción del trabajo" value={props.description} onChangeText={props.setDescription} placeholder="Detallá tareas, condiciones y requisitos..." multiline />
    <Field label="Ubicación" value={props.location} onChangeText={props.setLocation} placeholder="Barrio, localidad o zona" />
    <Field label="Habilidades requeridas (separadas por coma)" value={props.skills} onChangeText={props.setSkills} placeholder="Ej. Instalaciones, mantenimiento" />
    <Field label="Cantidad de personas" value={props.peopleNeeded} onChangeText={props.setPeopleNeeded} placeholder="1" keyboardType="number-pad" />
    {props.type === "service" && <><Text style={styles.label}>Presupuesto</Text><View style={styles.choiceList}>
      <Choice label="Presupuesto personalizado" description="Coordinar precio según el trabajo." selected={props.priceMode === "quote"} onPress={() => props.setPriceMode("quote")} />
      <Choice label="Precio público" description="Mostrar un precio orientativo." selected={props.priceMode === "public"} onPress={() => props.setPriceMode("public")} /></View>
      {props.priceMode === "public" && <Field label="Precio publicado" value={props.publicPrice} onChangeText={props.setPublicPrice} placeholder="Ej. $150.000" />}</>}
    <PrimaryButton label="Crear vista previa local" onPress={props.onSubmit} /><SecondaryButton label="Cancelar" onPress={props.onCancel} />
    <Text style={styles.helper}>El contacto inicial se realiza por teléfono o WhatsApp. El chat interno no forma parte de esta versión.</Text>
  </Section>;
}

function Choice({ label, description, selected, onPress }: { label: string; description: string; selected: boolean; onPress: () => void }) {
  return <Pressable style={[styles.choice, selected && styles.choiceActive]} onPress={onPress}>
    <View style={styles.radioOuter}>{selected && <View style={styles.radioInner} />}</View>
    <View style={{ flex: 1 }}><Text style={styles.cardTitle}>{label}</Text><Text style={styles.muted}>{description}</Text></View>
  </Pressable>;
}

function Field({ label, value, onChangeText, placeholder, multiline = false, keyboardType = "default" }: { label: string; value: string; onChangeText: (value: string) => void; placeholder: string; multiline?: boolean; keyboardType?: "default" | "number-pad" }) {
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder}
    placeholderTextColor={colors.mutedText} multiline={multiline} keyboardType={keyboardType}
    style={[styles.input, multiline && styles.inputMultiline]} textAlignVertical={multiline ? "top" : "center"} /></View>;
}

function Section({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return <View><Text style={styles.eyebrow}>FORMALIZATE</Text><Text style={styles.hero}>{title}</Text><Text style={styles.body}>{subtitle}</Text>{children}</View>;
}

function SectionHeading({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>{title}</Text>{action && onAction && <Pressable onPress={onAction}><Text style={styles.action}>{action}</Text></Pressable>}</View>;
}
function EmptyState({ text }: { text: string }) { return <View style={styles.empty}><Text style={styles.muted}>{text}</Text></View>; }
function PrimaryButton({ label, onPress }: { label: string; onPress: () => void }) { return <Pressable onPress={onPress} style={styles.primaryButton}><Text style={styles.primaryButtonText}>{label}</Text></Pressable>; }
function SecondaryButton({ label, onPress }: { label: string; onPress: () => void }) { return <Pressable onPress={onPress} style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>{label}</Text></Pressable>; }

function BottomNavigation({ current, onNavigate }: { current: Screen; onNavigate: (screen: Screen) => void }) {
  const items: { screen: Screen; label: string }[] = [{ screen: "home", label: "Inicio" }, { screen: "opportunities", label: "Oportunidades" }, { screen: "directory", label: "Talento" }, { screen: "publish", label: "Publicar" }, { screen: "profile", label: "Perfil" }];
  return <View style={styles.bottomNav}>{items.map(item => <Pressable key={item.screen} onPress={() => onNavigate(item.screen)} style={styles.navItem}>
    <Text style={[styles.navText, current === item.screen && styles.navTextActive]}>{item.label}</Text></Pressable>)}</View>;
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: colors.background },
  topBar: { paddingHorizontal: 22, paddingTop: 14, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.border, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brand: { color: colors.primary, fontSize: 22, fontWeight: "800", letterSpacing: -0.7 },
  brandLarge: { color: colors.primary, fontSize: 34, fontWeight: "800", letterSpacing: -1.2, marginBottom: 26 },
  topSubtitle: { color: colors.mutedText, fontSize: 11, marginTop: 1 },
  rolePill: { backgroundColor: colors.soft, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8 },
  rolePillText: { color: colors.primary, fontWeight: "700", fontSize: 12 },
  content: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 34 },
  welcome: { flexGrow: 1, justifyContent: "center", padding: 24, paddingTop: 44, paddingBottom: 40 },
  eyebrow: { color: colors.primary, fontWeight: "800", fontSize: 10, letterSpacing: 1.5, marginBottom: 8 },
  hero: { color: colors.text, fontSize: 27, lineHeight: 34, fontWeight: "800", letterSpacing: -0.8, marginBottom: 8 },
  body: { color: colors.mutedText, fontSize: 14, lineHeight: 21, marginBottom: 12 },
  label: { color: colors.text, fontWeight: "700", fontSize: 13, marginBottom: 7 },
  field: { marginTop: 16 },
  input: { minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 14, color: colors.text, backgroundColor: colors.surface, fontSize: 14 },
  inputMultiline: { minHeight: 108, paddingTop: 12 },
  helper: { color: colors.mutedText, fontSize: 12, lineHeight: 18, marginTop: 14, marginBottom: 10 },
  disclaimer: { color: colors.mutedText, fontSize: 11, lineHeight: 16, textAlign: "center", marginTop: 18 },
  primaryButton: { minHeight: 48, borderRadius: 12, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: 18, marginTop: 18 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  secondaryButton: { minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center", paddingHorizontal: 16, marginTop: 10, backgroundColor: colors.surface },
  secondaryButtonText: { color: colors.primary, fontWeight: "700", fontSize: 13 },
  highlightCard: { backgroundColor: colors.soft, borderRadius: 18, padding: 18, marginTop: 18, marginBottom: 24 },
  highlightTitle: { color: colors.primary, fontSize: 16, fontWeight: "800", marginBottom: 8 },
  highlightText: { color: colors.text, fontSize: 16, fontWeight: "700" },
  highlightMeta: { color: colors.mutedText, fontSize: 12, marginTop: 8 },
  sectionHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 24, marginBottom: 12 },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: "800", letterSpacing: -0.4 },
  action: { color: colors.primary, fontWeight: "700", fontSize: 12 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 15, padding: 16, marginBottom: 12 },
  cardTitle: { color: colors.text, fontSize: 15, fontWeight: "800", marginBottom: 5 },
  muted: { color: colors.mutedText, fontSize: 12, lineHeight: 18, marginTop: 3 },
  publisher: { color: colors.text, fontWeight: "600", fontSize: 12, marginTop: 8 },
  price: { color: colors.primary, fontWeight: "800", marginTop: 9, fontSize: 13 },
  tag: { color: colors.primary, fontSize: 9, fontWeight: "800", letterSpacing: 1 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12, marginBottom: 16 },
  filter: { paddingHorizontal: 13, paddingVertical: 9, borderRadius: 20, backgroundColor: colors.soft },
  filterActive: { backgroundColor: colors.primary },
  filterText: { color: colors.text, fontSize: 12, fontWeight: "700" },
  filterTextActive: { color: "#FFFFFF" },
  profileHeader: { alignItems: "flex-start", backgroundColor: colors.soft, borderRadius: 18, padding: 18, marginTop: 8 },
  avatar: { width: 58, height: 58, borderRadius: 29, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  avatarText: { color: "#FFFFFF", fontSize: 18, fontWeight: "800" },
  skillRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  evidence: { color: colors.primary, fontSize: 11, fontWeight: "700" },
  choiceList: { gap: 9, marginTop: 10 },
  choice: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 13, padding: 13, backgroundColor: colors.surface },
  choiceActive: { borderColor: colors.primary, backgroundColor: colors.soft },
  radioOuter: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: colors.primary, alignItems: "center", justifyContent: "center" },
  radioInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  referenceCard: { borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 14 },
  status: { color: colors.primary, fontSize: 11, fontWeight: "700", marginTop: 8 },
  empty: { padding: 18, borderRadius: 12, backgroundColor: colors.soft, marginVertical: 8 },
  bottomNav: { minHeight: 62, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface, flexDirection: "row", alignItems: "center", justifyContent: "space-around", paddingHorizontal: 8 },
  navItem: { flex: 1, alignItems: "center", paddingVertical: 14 },
  navText: { color: colors.mutedText, fontSize: 11, fontWeight: "700" },
  navTextActive: { color: colors.primary }
});

