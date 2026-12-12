import { useCallback, useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";
import type { Session } from "@supabase/supabase-js";
import {
  ActivityIndicator, Alert, View,
} from "react-native";
import { useAuthSession } from "../features/auth/hooks/useAuthSession";
import { useWorkspaceData } from "../features/workspace/hooks/useWorkspaceData";
import { AuthScreen } from "../features/auth/components/AuthScreen";
import { WorkerInterviewScreen, type WorkerInterviewAnswers } from "../features/onboarding/components/WorkerInterviewScreen";
import { WorkerProfileReviewScreen } from "../features/onboarding/components/WorkerProfileReviewScreen";
import { supabase } from "../services/supabase";
import { ensureUserProfile, setUserRole, saveUserProfile, setUserProfileVisibility, createExperience, createSkill, createEducation, createOpportunity, createApplication, updateReferencePublication } from "../services/workspaceMutations";
import { colors } from "../theme";
import { WorkspaceScreen } from "./WorkspaceScreen";
import { styles } from "./appStyles";
import type { Role, Tab, Profile } from "./types";

function pruneSkillLevels(answers: WorkerInterviewAnswers): WorkerInterviewAnswers {
  const selected = new Set((answers.tasks ?? "").split("\n").map(skill => skill.trim()).filter(Boolean));
  return Object.fromEntries(Object.entries(answers).filter(([key]) => !key.startsWith("level:") || selected.has(key.slice(6))));
}

export function AppRoot() {
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<Tab>("Inicio");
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
  const [onboardingStage, setOnboardingStage] = useState<"interview" | "review" | null>(null);
  const [draftOwner, setDraftOwner] = useState<string | null>(null);
  const [interviewAnswers, setInterviewAnswers] = useState<WorkerInterviewAnswers>({});
  const [profileIntroduction, setProfileIntroduction] = useState("");
  const [interviewQuestionIndex, setInterviewQuestionIndex] = useState(0);
  const { session, booting } = useAuthSession();
  const userId = session?.user.id;
  const onboardingStorageKey = userId ? `formalizate.onboarding.${userId}` : null;

  useEffect(() => {
    let active = true;
    setDraftOwner(null);
    setOnboardingStage(null);
    setInterviewAnswers({});
    setProfileIntroduction("");
    setInterviewQuestionIndex(0);
    const pending = session?.user.user_metadata?.formalizate_onboarding_pending === true;
    if (!userId || !onboardingStorageKey || !pending) {
      setOnboardingStage(null);
      return () => { active = false; };
    }
    void SecureStore.getItemAsync(onboardingStorageKey).then((raw) => {
      if (!active) return;
      setDraftOwner(userId);
      if (raw) {
        try {
          const draft = JSON.parse(raw) as { answers?: WorkerInterviewAnswers; introduction?: string; stage?: "interview" | "review"; questionIndex?: number };
          if (draft.answers && typeof draft.answers === "object") setInterviewAnswers(pruneSkillLevels(draft.answers));
          if (typeof draft.introduction === "string") setProfileIntroduction(draft.introduction);
          if (Number.isInteger(draft.questionIndex) && draft.questionIndex! >= 0 && draft.questionIndex! < 40) setInterviewQuestionIndex(draft.questionIndex!);
          setOnboardingStage(draft.stage === "review" ? "review" : "interview");
        } catch {
          setOnboardingStage("interview");
        }
      } else {
        setOnboardingStage("interview");
      }
    }).catch(() => { if (active) { setDraftOwner(userId); setOnboardingStage("interview"); } });
    return () => { active = false; };
  }, [userId, onboardingStorageKey, session?.user.user_metadata?.formalizate_onboarding_pending]);

  useEffect(() => {
    if (!onboardingStorageKey || !onboardingStage || draftOwner !== userId) return;
    void SecureStore.setItemAsync(onboardingStorageKey, JSON.stringify({ answers: interviewAnswers, introduction: profileIntroduction, stage: onboardingStage, questionIndex: interviewQuestionIndex })).catch(() => {
      Alert.alert("No se pudo guardar el avance", "Tus respuestas siguen en pantalla, pero no se pudo guardar una copia segura en este dispositivo.");
    });
  }, [onboardingStorageKey, onboardingStage, interviewAnswers, profileIntroduction, interviewQuestionIndex, draftOwner, userId]);

  const syncProfileForm = useCallback((loaded: Profile | null) => {
    setFullName(loaded?.full_name ?? "");
    setHeadline(loaded?.headline ?? "");
    setLocation(loaded?.location ?? "");
    setBio(loaded?.bio ?? "");
  }, []);
  const workspaceData = useWorkspaceData(userId, syncProfileForm);
  const { profile, setProfile, roles, setRoles, experiences, setExperiences, skills, setSkills, opportunities, setOpportunities, references, setReferences, education, setEducation, applications, setApplications, loading: dataLoading, loadData } = workspaceData;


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
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { full_name: fullName.trim(), formalizate_onboarding_pending: true } } });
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

  async function ensureProfile(current: Session, name: string) { await ensureUserProfile(current.user.id, name || current.user.email?.split("@")[0] || ""); await loadData(current.user.id); }

  async function toggleRole(role: Role) { if (!userId) return; setBusy(true); try { const enabled=!roles.includes(role); await setUserRole(userId,role,enabled); setRoles(current=>enabled?(current.includes(role)?current:[...current,role]):current.filter(item=>item!==role)); } catch(error) { Alert.alert("No se pudo actualizar el rol",error instanceof Error?error.message:"Intentá nuevamente."); } finally { setBusy(false); } }

  async function saveProfile() { if(!userId)return; setBusy(true); try { const updated=await saveUserProfile({id:userId,full_name:fullName.trim(),headline:headline.trim(),location:location.trim(),bio:bio.trim(),is_public:profile?.is_public??false}); setProfile(updated); Alert.alert("Perfil guardado","Tus datos se actualizaron correctamente."); } catch(error) { Alert.alert("No se pudo guardar el perfil",error instanceof Error?error.message:"Intentá nuevamente."); } finally { setBusy(false); } }

  async function togglePublic(value:boolean) { if(!userId)return; try { setProfile(await setUserProfileVisibility(userId,value)); } catch(error) { Alert.alert("No se pudo cambiar la visibilidad",error instanceof Error?error.message:"Intentá nuevamente."); } }

  async function addExperience() { if(!userId||!experienceTitle.trim()){Alert.alert("Falta el puesto o actividad","Completá el título de la experiencia.");return;} setBusy(true); try { const created=await createExperience({profile_id:userId,role_title:experienceTitle.trim(),organization_name:experienceOrg.trim(),description:experienceDescription.trim(),period:experiencePeriod.trim()}); setExperiences(current=>[created,...current]); setExperienceTitle("");setExperienceOrg("");setExperienceDescription("");setExperiencePeriod(""); Alert.alert("Experiencia guardada","Ahora podés adjuntar fotos como evidencia."); } catch(error) { Alert.alert("No se pudo guardar la experiencia",error instanceof Error?error.message:"Intentá nuevamente."); } finally { setBusy(false); } }

  async function addSkill() { if(!userId||!skillName.trim())return; setBusy(true); try { const created=await createSkill({profile_id:userId,skill_name:skillName.trim(),level:skillLevel}); setSkills(current=>[created,...current]);setSkillName(""); } catch(error) { Alert.alert("No se pudo guardar la habilidad",error instanceof Error?error.message:"Intentá nuevamente."); } finally { setBusy(false); } }

  async function addEducation() { if(!userId||!educationProgram.trim()){Alert.alert("Falta el estudio o curso","Completá el nombre de la formación.");return;} setBusy(true); try { const created=await createEducation({profile_id:userId,program:educationProgram.trim(),institution:educationInstitution.trim(),period:educationPeriod.trim(),description:educationDescription.trim()}); setEducation(current=>[created,...current]);setEducationProgram("");setEducationInstitution("");setEducationPeriod("");setEducationDescription(""); } catch(error) { Alert.alert("No se pudo guardar la formación",error instanceof Error?error.message:"Intentá nuevamente."); } finally { setBusy(false); } }

  async function publishOpportunity() { if(!userId||!opportunityTitle.trim()||!opportunityDescription.trim()||!opportunityLocation.trim()){Alert.alert("Completá la publicación","Título, descripción y ubicación son obligatorios.");return;} if(!roles.includes("hirer")&&!roles.includes("contractor")){Alert.alert("Activá un rol","Para publicar una oportunidad necesitás activar Contratante o Contratista en Inicio.");return;} setBusy(true); try { const created=await createOpportunity({publisher_id:userId,type:opportunityType,title:opportunityTitle.trim(),description:opportunityDescription.trim(),location:opportunityLocation.trim(),skills:opportunitySkills.split(",").map(x=>x.trim()).filter(Boolean),people_needed:Math.max(1,Number.parseInt(peopleNeeded,10)||1)}); setOpportunities(current=>[created,...current]);setOpportunityTitle("");setOpportunityDescription("");setOpportunityLocation("");setOpportunitySkills("");Alert.alert("Publicación activa","Tu oportunidad ya aparece en el listado."); } catch(error) { Alert.alert("No se pudo publicar",error instanceof Error?error.message:"Intentá nuevamente."); } finally { setBusy(false); } }

  async function applyToOpportunity(opportunityId:string,message:string) { if(!userId||applications.includes(opportunityId))return; setBusy(true); try { await createApplication(opportunityId,userId,message.trim());setApplications(current=>current.includes(opportunityId)?current:[...current,opportunityId]);Alert.alert("Postulación enviada","El responsable de la oportunidad podrá verla."); } catch(error) { Alert.alert("No se pudo postular",error instanceof Error?error.message:"Intentá nuevamente."); } finally { setBusy(false); } }

  async function setReferencePublication(referenceId:string,accepted:boolean) { try { await updateReferencePublication(referenceId,accepted);setReferences(current=>current.map(item=>item.id===referenceId?{...item,public_profile_accepted:accepted,status:accepted?"accepted":"declined"}:item)); } catch(error) { Alert.alert("No se pudo actualizar la referencia",error instanceof Error?error.message:"Intentá nuevamente."); } }

  if (booting) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;

  if (!session) return <AuthScreen busy={busy} authMode={authMode} setAuthMode={setAuthMode} fullName={fullName} setFullName={setFullName} email={email} setEmail={setEmail} password={password} setPassword={setPassword} onSubmit={() => void signInOrUp()} />;

  if (session.user.user_metadata?.formalizate_onboarding_pending === true && draftOwner !== userId) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;

  if (onboardingStage === "interview") return <WorkerInterviewScreen answers={interviewAnswers} currentIndex={interviewQuestionIndex} onChangeIndex={setInterviewQuestionIndex} onChangeAnswer={(questionId, value) => setInterviewAnswers(current => pruneSkillLevels({ ...current, [questionId]: value }))} onFinish={(answers) => {
    setInterviewAnswers(pruneSkillLevels(answers));
    const sections = [
      ["Sobre mí", answers.intro],
      ["Tareas que realizo (autodeclaradas)", (answers.tasks ?? "").split("\n").filter(Boolean).map(skill => skill + (answers["level:"+skill] ? " — " + answers["level:"+skill] : "")).join("\n")],
      ["Antigüedad", answers.duration],
      ["Tipos de trabajos", answers.projects],
      ["Modalidades", answers.modality],
      ["Zona", answers.zone],
      ["Cómo aprendí", answers.learning],
      ["Herramientas y materiales", answers.tools],
      ["Qué trabajo busco", answers.next_step],
    ] as const;
    const intro = sections
      .filter(([, value]) => typeof value === "string" && value.trim())
      .map(([label, value]) => `${label}:\n${value.trim()}`)
      .join("\n\n");
    setProfileIntroduction(intro.slice(0, 2000));
    setOnboardingStage("review");
  }} onExit={() => Alert.alert("Salir de la entrevista", "Antes de cerrar la sesión vamos a guardar tus respuestas en este dispositivo. Al volver a ingresar, vas a poder continuar.", [{ text: "Seguir", style: "cancel" }, { text: "Salir", onPress: () => { void (async () => { if (onboardingStorageKey) { try { await SecureStore.setItemAsync(onboardingStorageKey, JSON.stringify({ answers: interviewAnswers, introduction: profileIntroduction, stage: "interview", questionIndex: interviewQuestionIndex })); } catch { Alert.alert("No se pudo guardar el avance", "No cerramos la sesión para evitar que pierdas tus respuestas. Revisá el espacio disponible e intentá nuevamente."); return; } } await signOut(); })(); } }])} saving={busy} />;

  if (onboardingStage === "review") return <WorkerProfileReviewScreen fullName={fullName || profile?.full_name || ""} introduction={profileIntroduction} onChangeIntroduction={setProfileIntroduction} onBack={() => setOnboardingStage("interview")} saving={busy} onConfirm={() => {
    if (!userId) return;
    if (!profileIntroduction.trim()) { Alert.alert("Falta tu presentación", "Contá brevemente qué trabajos sabés hacer."); return; }
    setBusy(true);
    void (async () => {
      try {
        const updated = await saveUserProfile({ id: userId, full_name: fullName || profile?.full_name || "", headline: headline.trim(), location: location.trim(), bio: profileIntroduction.trim(), is_public: false });
        setProfile(updated);
        if (!roles.includes("worker")) await setUserRole(userId, "worker", true);
        const { error } = await supabase.auth.updateUser({ data: { ...session.user.user_metadata, formalizate_onboarding_pending: false } });
        if (error) throw error;
        if (onboardingStorageKey) await SecureStore.deleteItemAsync(onboardingStorageKey);
        setRoles(current => current.includes("worker") ? current : [...current, "worker"]);
        setBio(profileIntroduction.trim());
        setOnboardingStage(null);
        await loadData(userId);
        Alert.alert("Tu perfil está listo", "Guardamos tu presentación. Podés completar experiencias y habilidades cuando quieras.");
      } catch (error) {
        Alert.alert("No se pudo guardar el perfil", error instanceof Error ? error.message : "Intentá nuevamente.");
      } finally { setBusy(false); }
    })();
  }} />;

  return <WorkspaceScreen {...{
    userId,
    signOut,
    tab,
    setTab,
    busy: busy || dataLoading,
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
    applyToOpportunity,
    references,
    setReferencePublication
  }} />;

}
