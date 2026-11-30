import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable,
  ScrollView, StatusBar, StyleSheet, Switch, Text, TextInput, View,
} from "react-native";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../services/supabase";
import { colors } from "../theme";
import { ExperiencePhotosField } from "../features/experiences/components/ExperiencePhotosField";

type Role = "worker" | "contractor" | "hirer";
type Profile = { id: string; full_name: string; headline: string; location: string; bio: string; is_public: boolean };
type Experience = { id: string; role_title: string; organization_name: string; description: string; period: string };
type Skill = { id: string; skill_name: string; level: string; evidence: string };
type Opportunity = { id: string; type: "employment" | "service"; title: string; description: string; location: string; skills: string[]; people_needed: number; publisher_id: string };
type Reference = { id: string; relationship: string; message: string; status: string; public_profile_accepted: boolean };
type Education = { id: string; institution: string; program: string; description: string; period: string; evidence_status: string };

const roleLabels: Record<Role, string> = { worker: "Trabajador", contractor: "Contratista", hirer: "Contratante" };
const tabs = ["Inicio", "Experiencia", "Habilidades", "Formación", "Oportunidades", "Referencias"] as const;
type Tab = typeof tabs[number];

export function AppRoot() {
  const [session, setSession] = useState<Session | null>(null);
  const [booting, setBooting] = useState(true);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<Tab>("Inicio");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [references, setReferences] = useState<Reference[]>([]);
  const [education, setEducation] = useState<Education[]>([]);
  const [applications, setApplications] = useState<string[]>([]);
  const [authMode, setAuthMode] = useState<"login" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [headline, setHeadline] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [experienceTitle, setExperienceTitle] = useState("");
  const [experienceOrg, setExperienceOrg] = useState("");
  const [experienceDescription, setExperienceDescription] = useState("");
  const [experiencePeriod, setExperiencePeriod] = useState("");
  const [skillName, setSkillName] = useState("");
  const [skillLevel, setSkillLevel] = useState("Intermedio");
  const [educationProgram, setEducationProgram] = useState("");
  const [educationInstitution, setEducationInstitution] = useState("");
  const [educationPeriod, setEducationPeriod] = useState("");
  const [educationDescription, setEducationDescription] = useState("");
  const [opportunityType, setOpportunityType] = useState<"employment" | "service">("employment");
  const [opportunityTitle, setOpportunityTitle] = useState("");
  const [opportunityDescription, setOpportunityDescription] = useState("");
  const [opportunityLocation, setOpportunityLocation] = useState("");
  const [opportunitySkills, setOpportunitySkills] = useState("");
  const [peopleNeeded, setPeopleNeeded] = useState("1");
  const [applyMessage, setApplyMessage] = useState("");
  const loadRequestId = useRef(0);

  const userId = session?.user.id;

  useEffect(() => {
    let mounted = true;
    let authEventVersion = 0;
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      authEventVersion += 1;
      if (mounted) setSession(next);
    });
    const versionAtRequest = authEventVersion;

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted || authEventVersion !== versionAtRequest) return;
      if (error) throw error;
      setSession(data.session);
    }).catch(() => {
      if (mounted && authEventVersion === versionAtRequest) setSession(null);
    }).finally(() => {
      if (mounted) setBooting(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (userId) {
      void loadData(userId);
    } else {
      loadRequestId.current += 1;
      setBusy(false);
      setProfile(null); setRoles([]); setExperiences([]); setSkills([]);
      setOpportunities([]); setReferences([]); setApplications([]); setEducation([]);
    }
  }, [userId]);

  async function loadData(id: string) {
    const requestId = ++loadRequestId.current;
    setBusy(true);
    try {
      const [p, r, e, s, o, refs, apps] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
        supabase.from("profile_roles").select("role").eq("profile_id", id),
        supabase.from("experiences").select("id,role_title,organization_name,description,period").eq("profile_id", id).order("created_at", { ascending: false }),
        supabase.from("profile_skills").select("id,skill_name,level,evidence").eq("profile_id", id).order("created_at", { ascending: false }),
        supabase.from("opportunities").select("id,type,title,description,location,skills,people_needed,publisher_id").eq("status", "published").order("created_at", { ascending: false }).limit(40),
        supabase.from("work_references").select("id,relationship,message,status,public_profile_accepted").eq("worker_id", id).order("created_at", { ascending: false }),
        supabase.from("applications").select("opportunity_id").eq("applicant_id", id),
      ]);
      const error = [p.error,r.error,e.error,s.error,o.error,refs.error,apps.error].find(Boolean);
      if (error) throw error;
      if (requestId !== loadRequestId.current) return;
      setProfile(p.data as Profile | null);
      setFullName((p.data as Profile | null)?.full_name ?? "");
      setHeadline((p.data as Profile | null)?.headline ?? "");
      setLocation((p.data as Profile | null)?.location ?? "");
      setBio((p.data as Profile | null)?.bio ?? "");
      setRoles((r.data ?? []).map((x: any) => x.role));
      setExperiences((e.data ?? []) as Experience[]);
      setSkills((s.data ?? []) as Skill[]);
      setOpportunities((o.data ?? []) as Opportunity[]);
      setReferences((refs.data ?? []) as Reference[]);
      setApplications((apps.data ?? []).map((x: any) => x.opportunity_id));
      const educationResult = await supabase.from("profile_education").select("id,institution,program,description,period,evidence_status").eq("profile_id", id).order("created_at", { ascending: false });
      if (educationResult.error) throw educationResult.error;
      if (requestId !== loadRequestId.current) return;
      setEducation((educationResult.data ?? []) as Education[]);
    } catch (error) {
      if (requestId === loadRequestId.current) {
        Alert.alert("No se pudieron cargar los datos", error instanceof Error ? error.message : "Intentá nuevamente.");
      }
    } finally {
      if (requestId === loadRequestId.current) setBusy(false);
    }
  }

  async function signOut() {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error) {
      Alert.alert("No se pudo cerrar la sesión", error instanceof Error ? error.message : "Intentá nuevamente.");
    }
  }

  async function signInOrUp() {
    if (!email.trim() || password.length < 8) {
      Alert.alert("Revisá tus datos", "Ingresá un correo y una contraseña de al menos 8 caracteres.");
      return;
    }
    setBusy(true);
    try {
      if (authMode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { full_name: fullName.trim() } } });
        if (error) throw error;
        if (!data.session) {
          Alert.alert("Revisá tu correo", "Supabase solicitó confirmar el correo antes de iniciar sesión.");
        } else {
          await ensureProfile(data.session, fullName.trim());
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        if (data.session) await ensureProfile(data.session, data.user.user_metadata?.full_name ?? "");
      }
    } catch (error) {
      Alert.alert("No se pudo completar el acceso", error instanceof Error ? error.message : "Intentá nuevamente.");
    } finally { setBusy(false); }
  }

  async function ensureProfile(current: Session, name: string) {
    const { error } = await supabase.from("profiles").upsert({
      id: current.user.id, full_name: name || current.user.email?.split("@")[0] || "",
    }, { onConflict: "id" });
    if (error) throw error;
    await loadData(current.user.id);
  }

  async function toggleRole(role: Role) {
    if (!userId) return;
    setBusy(true);
    try {
      if (roles.includes(role)) {
        const { error } = await supabase.from("profile_roles").delete().eq("profile_id", userId).eq("role", role);
        if (error) throw error;
        setRoles((current) => current.filter((item) => item !== role));
      } else {
        const { error } = await supabase.from("profile_roles").insert({ profile_id: userId, role });
        if (error) throw error;
        setRoles((current) => current.includes(role) ? current : [...current, role]);
      }
    } catch (error) { Alert.alert("No se pudo actualizar el rol", error instanceof Error ? error.message : "Intentá nuevamente."); }
    finally { setBusy(false); }
  }

  async function saveProfile() {
    if (!userId) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.from("profiles").upsert({
        id: userId, full_name: fullName.trim(), headline: headline.trim(),
        location: location.trim(), bio: bio.trim(), is_public: profile?.is_public ?? false,
      }).select().single();
      if (error) throw error;
      setProfile(data as Profile);
      Alert.alert("Perfil guardado", "Tus datos se actualizaron correctamente.");
    } catch (error) { Alert.alert("No se pudo guardar el perfil", error instanceof Error ? error.message : "Intentá nuevamente."); }
    finally { setBusy(false); }
  }

  async function togglePublic(value: boolean) {
    if (!userId) return;
    try {
      const { data, error } = await supabase.from("profiles").update({ is_public: value }).eq("id", userId).select().single();
      if (error) throw error;
      setProfile(data as Profile);
    } catch (error) { Alert.alert("No se pudo cambiar la visibilidad", error instanceof Error ? error.message : "Intentá nuevamente."); }
  }

  async function addExperience() {
    if (!userId || !experienceTitle.trim()) { Alert.alert("Falta el puesto o actividad", "Completá el título de la experiencia."); return; }
    setBusy(true);
    try {
      const { data, error } = await supabase.from("experiences").insert({
        profile_id: userId, role_title: experienceTitle.trim(),
        organization_name: experienceOrg.trim(), description: experienceDescription.trim(),
        period: experiencePeriod.trim(),
      }).select("id,role_title,organization_name,description,period").single();
      if (error) throw error;
      setExperiences((current) => [data as Experience, ...current]);
      setExperienceTitle(""); setExperienceOrg(""); setExperienceDescription(""); setExperiencePeriod("");
      Alert.alert("Experiencia guardada", "Ahora podés adjuntar fotos como evidencia.");
    } catch (error) { Alert.alert("No se pudo guardar la experiencia", error instanceof Error ? error.message : "Intentá nuevamente."); }
    finally { setBusy(false); }
  }

  async function addSkill() {
    if (!userId || !skillName.trim()) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.from("profile_skills").insert({
        profile_id: userId, skill_name: skillName.trim(), level: skillLevel, evidence: "declared",
      }).select("id,skill_name,level,evidence").single();
      if (error) throw error;
      setSkills((current) => [data as Skill, ...current]); setSkillName("");
    } catch (error) { Alert.alert("No se pudo guardar la habilidad", error instanceof Error ? error.message : "Intentá nuevamente."); }
    finally { setBusy(false); }
  }


  async function addEducation() {
    if (!userId || !educationProgram.trim()) {
      Alert.alert("Falta el estudio o curso", "Completá el nombre de la formación.");
      return;
    }
    setBusy(true);
    try {
      const { data, error } = await supabase.from("profile_education").insert({
        profile_id: userId, program: educationProgram.trim(),
        institution: educationInstitution.trim(), period: educationPeriod.trim(),
        description: educationDescription.trim(), evidence_status: "declared",
      }).select("id,institution,program,description,period,evidence_status").single();
      if (error) throw error;
      setEducation((current) => [data as Education, ...current]);
      setEducationProgram(""); setEducationInstitution(""); setEducationPeriod(""); setEducationDescription("");
    } catch (error) {
      Alert.alert("No se pudo guardar la formación", error instanceof Error ? error.message : "Intentá nuevamente.");
    } finally { setBusy(false); }
  }

  async function publishOpportunity() {
    if (!userId || !opportunityTitle.trim() || !opportunityDescription.trim() || !opportunityLocation.trim()) {
      Alert.alert("Completá la publicación", "Título, descripción y ubicación son obligatorios."); return;
    }
    if (!roles.includes("hirer") && !roles.includes("contractor")) {
      Alert.alert("Activá un rol", "Para publicar una oportunidad necesitás activar Contratante o Contratista en Inicio."); return;
    }
    setBusy(true);
    try {
      const { data, error } = await supabase.from("opportunities").insert({
        publisher_id: userId, organization_id: null, type: opportunityType, status: "published",
        title: opportunityTitle.trim(), description: opportunityDescription.trim(),
        location: opportunityLocation.trim(),
        skills: opportunitySkills.split(",").map((x) => x.trim()).filter(Boolean),
        people_needed: Math.max(1, Number.parseInt(peopleNeeded, 10) || 1),
      }).select("id,type,title,description,location,skills,people_needed,publisher_id").single();
      if (error) throw error;
      setOpportunities((current) => [data as Opportunity, ...current]);
      setOpportunityTitle(""); setOpportunityDescription(""); setOpportunityLocation(""); setOpportunitySkills("");
      Alert.alert("Publicación activa", "Tu oportunidad ya aparece en el listado.");
    } catch (error) { Alert.alert("No se pudo publicar", error instanceof Error ? error.message : "Intentá nuevamente."); }
    finally { setBusy(false); }
  }

  async function applyToOpportunity(opportunityId: string) {
    if (!userId || applications.includes(opportunityId)) return;
    setBusy(true);
    try {
      const { error } = await supabase.from("applications").insert({
        opportunity_id: opportunityId, applicant_id: userId, message: applyMessage.trim(),
      });
      if (error) throw error;
      setApplications((current) => current.includes(opportunityId) ? current : [...current, opportunityId]); setApplyMessage("");
      Alert.alert("Postulación enviada", "El responsable de la oportunidad podrá verla.");
    } catch (error) { Alert.alert("No se pudo postular", error instanceof Error ? error.message : "Intentá nuevamente."); }
    finally { setBusy(false); }
  }

  async function setReferencePublication(referenceId: string, accepted: boolean) {
    try {
      const { error } = await supabase.from("work_references").update({
        public_profile_accepted: accepted, status: accepted ? "accepted" : "declined",
      }).eq("id", referenceId);
      if (error) throw error;
      setReferences((current) => current.map((item) => item.id === referenceId ? { ...item, public_profile_accepted: accepted, status: accepted ? "accepted" : "declined" } : item));
    } catch (error) { Alert.alert("No se pudo actualizar la referencia", error instanceof Error ? error.message : "Intentá nuevamente."); }
  }

  if (booting) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;

  if (!session) return (
    <KeyboardAvoidingView style={styles.authScreen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.authContent} keyboardShouldPersistTaps="handled">
        <Text style={styles.brand}>Formalizate</Text>
        <Text style={styles.tagline}>Tu trabajo habla por vos.</Text>
        <Text style={styles.sectionTitle}>{authMode === "signup" ? "Crear cuenta" : "Ingresar"}</Text>
        {authMode === "signup" && <Field label="Nombre y apellido" value={fullName} onChangeText={setFullName} placeholder="Tu nombre" />}
        <Field label="Correo electrónico" value={email} onChangeText={setEmail} placeholder="nombre@correo.com" keyboardType="email-address" autoCapitalize="none" />
        <Field label="Contraseña" value={password} onChangeText={setPassword} placeholder="Mínimo 8 caracteres" secureTextEntry />
        <ActionButton title={authMode === "signup" ? "Crear mi cuenta" : "Ingresar"} onPress={signInOrUp} loading={busy} />
        <Pressable onPress={() => setAuthMode(authMode === "signup" ? "login" : "signup")}>
          <Text style={styles.switchAuth}>{authMode === "signup" ? "Ya tengo una cuenta · Ingresar" : "Todavía no tengo cuenta · Registrarme"}</Text>
        </Pressable>
        <Text style={styles.legal}>Al continuar, tus datos se gestionan según las políticas de privacidad de Formalizate.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.topBar}>
        <View><Text style={styles.brandSmall}>Formalizate</Text><Text style={styles.topSubtitle}>Trabajo, experiencia y oportunidades</Text></View>
        <Pressable accessibilityRole="button" onPress={() => void signOut()}><Text style={styles.logout}>Salir</Text></Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs}>
        {tabs.map((item) => <Pressable key={item} onPress={() => setTab(item)} style={[styles.tab, tab === item && styles.tabActive]}><Text style={[styles.tabText, tab === item && styles.tabTextActive]}>{item}</Text></Pressable>)}
      </ScrollView>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {busy && <View style={styles.loading}><ActivityIndicator color={colors.primary} /><Text style={styles.muted}>Actualizando…</Text></View>}
        {tab === "Inicio" && <>
          <Text style={styles.heading}>Tu perfil profesional</Text>
          <Text style={styles.muted}>Una misma cuenta puede cumplir distintos roles.</Text>
          <Card>
            <Text style={styles.cardTitle}>Mis roles</Text>
            {(Object.keys(roleLabels) as Role[]).map((role) => <View key={role} style={styles.roleRow}><Text style={styles.body}>{roleLabels[role]}</Text><Switch value={roles.includes(role)} onValueChange={() => void toggleRole(role)} trackColor={{ true: colors.primary }} /></View>)}
          </Card>
          <Card>
            <Text style={styles.cardTitle}>Presentación</Text>
            <Field label="Nombre y apellido" value={fullName || profile?.full_name || ""} onChangeText={setFullName} placeholder="Tu nombre" />
            <Field label="Título profesional" value={headline || profile?.headline || ""} onChangeText={setHeadline} placeholder="Ej. Electricista matriculado" />
            <Field label="Ubicación" value={location || profile?.location || ""} onChangeText={setLocation} placeholder="Ciudad, provincia" />
            <Field label="Sobre mí" value={bio || profile?.bio || ""} onChangeText={setBio} placeholder="Contá qué sabés hacer y qué trabajos realizás" multiline />
            <ActionButton title="Guardar perfil" onPress={saveProfile} loading={busy} />
            <View style={styles.roleRow}><Text style={styles.body}>Perfil público</Text><Switch value={profile?.is_public ?? false} onValueChange={togglePublic} trackColor={{ true: colors.primary }} /></View>
            <Text style={styles.helper}>Si activás esta opción, tu perfil y la información permitida por las políticas de acceso podrán ser visibles públicamente.</Text>
          </Card>
          <Card><Text style={styles.cardTitle}>Resumen</Text><Text style={styles.body}>{experiences.length} experiencias · {skills.length} habilidades · {applications.length} postulaciones</Text></Card>
        </>}
        {tab === "Experiencia" && <>
          <Text style={styles.heading}>Experiencia laboral</Text>
          <Text style={styles.muted}>Registrá empleos, trabajos independientes y tareas informales. No necesitás un empleador formal.</Text>
          <Card>
            <Text style={styles.cardTitle}>Agregar experiencia</Text>
            <Field label="Puesto o actividad *" value={experienceTitle} onChangeText={setExperienceTitle} placeholder="Ej. Instalación eléctrica domiciliaria" />
            <Field label="Empresa, cliente o particular" value={experienceOrg} onChangeText={setExperienceOrg} placeholder="Podés dejarlo vacío" />
            <Field label="Período" value={experiencePeriod} onChangeText={setExperiencePeriod} placeholder="Ej. 2023 – 2025" />
            <Field label="Descripción del trabajo" value={experienceDescription} onChangeText={setExperienceDescription} placeholder="Tareas realizadas, herramientas y resultados" multiline />
            <ActionButton title="Guardar experiencia" onPress={addExperience} loading={busy} />
          </Card>
          {experiences.map((item) => <Card key={item.id}><Text style={styles.cardTitle}>{item.role_title}</Text><Text style={styles.body}>{item.organization_name || "Trabajo independiente"} · {item.period || "Período no indicado"}</Text><Text style={styles.body}>{item.description}</Text><ExperiencePhotosField experienceId={item.id} supabase={supabase} /></Card>)}
          {experiences.length === 0 && <Empty text="Todavía no cargaste experiencias." />}
        </>}
        {tab === "Habilidades" && <>
          <Text style={styles.heading}>Habilidades</Text><Text style={styles.muted}>Podés declarar lo que sabés hacer sin presentar certificados. La evidencia se distingue de la habilidad declarada.</Text>
          <Card><Text style={styles.cardTitle}>Agregar habilidad</Text><Field label="Habilidad u oficio" value={skillName} onChangeText={setSkillName} placeholder="Ej. Mampostería, electricidad, soldadura" />
            <Text style={styles.label}>Nivel</Text><View style={styles.choiceRow}>{["Inicial","Intermedio","Avanzado"].map((v) => <Choice key={v} label={v} active={skillLevel===v} onPress={() => setSkillLevel(v)} />)}</View>
            <ActionButton title="Agregar habilidad" onPress={addSkill} loading={busy} /></Card>
          {skills.map((item) => <Card key={item.id}><Text style={styles.cardTitle}>{item.skill_name}</Text><Text style={styles.body}>{item.level} · {item.evidence === "declared" ? "Declarada por vos" : item.evidence}</Text></Card>)}
          {skills.length===0 && <Empty text="Todavía no agregaste habilidades." />}
        </>}

        {tab === "Formación" && <>
          <Text style={styles.heading}>Formación</Text>
          <Text style={styles.muted}>Registrá estudios, cursos y capacitaciones. Podés declararlos aunque todavía no tengas un certificado para adjuntar.</Text>
          <Card>
            <Text style={styles.cardTitle}>Agregar formación</Text>
            <Field label="Estudio o curso *" value={educationProgram} onChangeText={setEducationProgram} placeholder="Ej. Curso de instalaciones eléctricas" />
            <Field label="Institución" value={educationInstitution} onChangeText={setEducationInstitution} placeholder="Nombre de la institución" />
            <Field label="Período" value={educationPeriod} onChangeText={setEducationPeriod} placeholder="Ej. 2024 – 2025" />
            <Field label="Descripción" value={educationDescription} onChangeText={setEducationDescription} placeholder="Temas, especialidad o conocimientos adquiridos" multiline />
            <ActionButton title="Guardar formación" onPress={addEducation} loading={busy} />
          </Card>
          {education.map((item) => <Card key={item.id}><Text style={styles.cardTitle}>{item.program}</Text><Text style={styles.body}>{item.institution || "Institución no indicada"} · {item.period || "Período no indicado"}</Text><Text style={styles.body}>{item.description}</Text><Text style={styles.helper}>Declarada por vos</Text></Card>)}
          {education.length===0 && <Empty text="Todavía no agregaste estudios o cursos." />}
        </>}
        {tab === "Oportunidades" && <>
          <Text style={styles.heading}>Oportunidades</Text><Text style={styles.muted}>Búsquedas de empleo y contrataciones para obras o servicios.</Text>
          <Card><Text style={styles.cardTitle}>Publicar una oportunidad</Text><View style={styles.choiceRow}><Choice label="Empleo" active={opportunityType==="employment"} onPress={() => setOpportunityType("employment")} /><Choice label="Obra o servicio" active={opportunityType==="service"} onPress={() => setOpportunityType("service")} /></View>
            <Field label="Título" value={opportunityTitle} onChangeText={setOpportunityTitle} placeholder="Ej. Oficial albañil para obra" />
            <Field label="Descripción" value={opportunityDescription} onChangeText={setOpportunityDescription} placeholder="Detalle del trabajo y condiciones" multiline />
            <Field label="Ubicación" value={opportunityLocation} onChangeText={setOpportunityLocation} placeholder="Barrio, ciudad o modalidad remota" />
            <Field label="Habilidades requeridas (separadas por coma)" value={opportunitySkills} onChangeText={setOpportunitySkills} placeholder="Mampostería, revoque…" />
            <Field label="Cantidad de personas" value={peopleNeeded} onChangeText={setPeopleNeeded} keyboardType="number-pad" />
            <ActionButton title="Publicar" onPress={publishOpportunity} loading={busy} /></Card>
          {opportunities.map((item) => <Card key={item.id}><Text style={styles.pill}>{item.type==="employment" ? "BÚSQUEDA DE EMPLEO" : "OBRA / SERVICIO"}</Text><Text style={styles.cardTitle}>{item.title}</Text><Text style={styles.body}>{item.location} · {item.people_needed} persona(s)</Text><Text style={styles.body}>{item.description}</Text>{item.skills?.length>0 && <Text style={styles.muted}>Habilidades: {item.skills.join(", ")}</Text>}
            {item.publisher_id !== userId && <><Field label="Mensaje para quien publica (opcional)" value={applyMessage} onChangeText={setApplyMessage} placeholder="Presentate brevemente" multiline /><ActionButton title={applications.includes(item.id) ? "Ya te postulaste" : "Postularme"} onPress={() => void applyToOpportunity(item.id)} disabled={applications.includes(item.id) || busy} /></>}
            {item.publisher_id === userId && <Text style={styles.helper}>Publicada por vos</Text>}
          </Card>)}
          {opportunities.length===0 && <Empty text="Todavía no hay oportunidades publicadas. Podés crear la primera." />}
        </>}
        {tab === "Referencias" && <>
          <Text style={styles.heading}>Referencias laborales</Text><Text style={styles.muted}>Las referencias emitidas por otras personas aparecen acá. Solo se publican en tu perfil si aceptás compartirlas.</Text>
          {references.map((item) => <Card key={item.id}><Text style={styles.cardTitle}>{item.relationship}</Text><Text style={styles.body}>{item.message}</Text><Text style={styles.muted}>Estado: {item.status==="pending" ? "Pendiente de tu decisión" : item.status==="accepted" ? "Aceptada" : "No publicada"}</Text>{item.status==="pending" && <View style={styles.choiceRow}><Choice label="Aceptar publicación" active={false} onPress={() => void setReferencePublication(item.id,true)} /><Choice label="No publicar" active={false} onPress={() => void setReferencePublication(item.id,false)} /></View>}</Card>)}
          {references.length===0 && <Empty text="Todavía no recibiste referencias." />}
        </>}
      </ScrollView>
    </View>
  );
}

function Field(props: {label:string;value:string;onChangeText:(v:string)=>void;placeholder?:string;multiline?:boolean;secureTextEntry?:boolean;keyboardType?: "default"|"email-address"|"number-pad";autoCapitalize?: "none"|"sentences"|"words"|"characters"}) {
  const { label, ...inputProps } = props;
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput {...inputProps} placeholderTextColor="#929BAD" style={[styles.input,props.multiline&&styles.multiline]} /></View>;
}
function Card({children}:{children:ReactNode}) { return <View style={styles.card}>{children}</View>; }
function ActionButton({title,onPress,loading,disabled}:{title:string;onPress:()=>void;loading?:boolean;disabled?:boolean}) {
  return <Pressable disabled={disabled||loading} onPress={onPress} style={[styles.button,(disabled||loading)&&styles.disabled]}><Text style={styles.buttonText}>{loading?"Procesando…":title}</Text></Pressable>;
}
function Choice({label,active,onPress}:{label:string;active:boolean;onPress:()=>void}) { return <Pressable onPress={onPress} style={[styles.choice,active&&styles.choiceActive]}><Text style={[styles.choiceText,active&&styles.choiceTextActive]}>{label}</Text></Pressable>; }
function Empty({text}:{text:string}) { return <View style={styles.empty}><Text style={styles.muted}>{text}</Text></View>; }

const styles = StyleSheet.create({
  center:{flex:1,alignItems:"center",justifyContent:"center",backgroundColor:colors.background},
  authScreen:{flex:1,backgroundColor:colors.background},authContent:{flexGrow:1,justifyContent:"center",padding:24,paddingTop:64,paddingBottom:48},
  brand:{fontSize:38,fontWeight:"800",letterSpacing:-1.2,color:colors.text},tagline:{fontSize:16,color:colors.primary,marginTop:8,marginBottom:42},
  sectionTitle:{fontSize:24,fontWeight:"700",color:colors.text,marginBottom:18},
  switchAuth:{color:colors.primary,textAlign:"center",fontWeight:"700",marginTop:22},legal:{color:colors.mutedText,fontSize:11,textAlign:"center",marginTop:32,lineHeight:17},
  screen:{flex:1,backgroundColor:colors.background},topBar:{paddingHorizontal:20,paddingTop:16,paddingBottom:12,flexDirection:"row",justifyContent:"space-between",alignItems:"center"},
  brandSmall:{fontSize:23,fontWeight:"800",color:colors.text,letterSpacing:-.6},topSubtitle:{fontSize:11,color:colors.mutedText,marginTop:2},logout:{color:colors.primary,fontWeight:"700",padding:8},
  tabs:{maxHeight:50,paddingHorizontal:12,flexGrow:0},tab:{paddingVertical:11,paddingHorizontal:14,marginHorizontal:3,borderRadius:18,backgroundColor:"#E9EDF3"},tabActive:{backgroundColor:colors.primary},tabText:{fontSize:13,fontWeight:"600",color:colors.mutedText},tabTextActive:{color:"#FFFFFF"},
  content:{padding:16,paddingBottom:48,gap:12},heading:{fontSize:25,fontWeight:"800",color:colors.text,letterSpacing:-.5},muted:{color:colors.mutedText,fontSize:13,lineHeight:19},body:{color:colors.text,fontSize:14,lineHeight:21},helper:{fontSize:11,color:colors.mutedText,lineHeight:16},
  card:{backgroundColor:colors.surface,borderRadius:16,padding:16,gap:12,borderWidth:1,borderColor:"#E7EAF0"},cardTitle:{fontSize:17,fontWeight:"700",color:colors.text},roleRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",minHeight:40},field:{gap:6},label:{fontSize:12,fontWeight:"700",color:colors.mutedText},input:{borderWidth:1,borderColor:"#DCE1E9",borderRadius:10,paddingHorizontal:12,paddingVertical:11,fontSize:15,color:colors.text,backgroundColor:"#FFFFFF"},multiline:{minHeight:84,textAlignVertical:"top"},
  button:{backgroundColor:colors.primary,borderRadius:10,paddingVertical:13,paddingHorizontal:16,alignItems:"center",justifyContent:"center",marginTop:4},buttonText:{color:"#FFFFFF",fontWeight:"700",fontSize:14},disabled:{opacity:.55},
  choiceRow:{flexDirection:"row",flexWrap:"wrap",gap:8},choice:{borderWidth:1,borderColor:"#DCE1E9",borderRadius:20,paddingVertical:8,paddingHorizontal:12},choiceActive:{backgroundColor:"#EAF1FC",borderColor:colors.primary},choiceText:{fontSize:12,color:colors.mutedText,fontWeight:"600"},choiceTextActive:{color:colors.primary},pill:{alignSelf:"flex-start",fontSize:10,fontWeight:"800",color:colors.primary,letterSpacing:.6},empty:{padding:22,alignItems:"center"},loading:{flexDirection:"row",alignItems:"center",gap:8},
});
