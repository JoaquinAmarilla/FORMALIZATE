import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable,
  ScrollView, StatusBar, Text, View,
} from "react-native";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../services/supabase";
import { colors } from "../theme";
import { WorkspaceScreen } from "./WorkspaceScreen";
import { Field, ActionButton } from "../components/ui/FormPrimitives";
import { styles } from "./appStyles";
import type { Role, Tab, Profile, Experience, Skill, Opportunity, Reference, Education } from "./types";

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
      const [p, r, e, s, o, refs, apps, edu] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
        supabase.from("profile_roles").select("role").eq("profile_id", id),
        supabase.from("experiences").select("id,role_title,organization_name,description,period").eq("profile_id", id).order("created_at", { ascending: false }),
        supabase.from("profile_skills").select("id,skill_name,level,evidence").eq("profile_id", id).order("created_at", { ascending: false }),
        supabase.from("opportunities").select("id,type,title,description,location,skills,people_needed,publisher_id").eq("status", "published").order("created_at", { ascending: false }).limit(40),
        supabase.from("work_references").select("id,relationship,message,status,public_profile_accepted").eq("worker_id", id).order("created_at", { ascending: false }),
        supabase.from("applications").select("opportunity_id").eq("applicant_id", id),
        supabase.from("profile_education").select("id,institution,program,description,period,evidence_status").eq("profile_id", id).order("created_at", { ascending: false }),
      ]);
      const error = [p.error,r.error,e.error,s.error,o.error,refs.error,apps.error,edu.error].find(Boolean);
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
      setEducation((edu.data ?? []) as Education[]);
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

  return <WorkspaceScreen {...{
    session,
    userId,
    signOut,
    tab,
    setTab,
    busy,
    roles,
    toggleRole,
    fullName,
    setFullName,
    profile,
    headline,
    setHeadline,
    location,
    setLocation,
    bio,
    setBio,
    saveProfile,
    togglePublic,
    experiences,
    skills,
    education,
    applications,
    experienceTitle,
    setExperienceTitle,
    experienceOrg,
    setExperienceOrg,
    experiencePeriod,
    setExperiencePeriod,
    experienceDescription,
    setExperienceDescription,
    addExperience,
    supabase,
    skillName,
    setSkillName,
    skillLevel,
    setSkillLevel,
    addSkill,
    educationProgram,
    setEducationProgram,
    educationInstitution,
    setEducationInstitution,
    educationPeriod,
    setEducationPeriod,
    educationDescription,
    setEducationDescription,
    addEducation,
    opportunityType,
    setOpportunityType,
    opportunityTitle,
    setOpportunityTitle,
    opportunityDescription,
    setOpportunityDescription,
    opportunityLocation,
    setOpportunityLocation,
    opportunitySkills,
    setOpportunitySkills,
    peopleNeeded,
    setPeopleNeeded,
    publishOpportunity,
    opportunities,
    applyMessage,
    setApplyMessage,
    applyToOpportunity,
    references,
    setReferencePublication
  }} />;

}
