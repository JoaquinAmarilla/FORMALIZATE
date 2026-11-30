import { useCallback, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  ActivityIndicator, Alert, StatusBar, View,
} from "react-native";
import { useAuthSession } from "../features/auth/hooks/useAuthSession";
import { useWorkspaceData } from "../features/workspace/hooks/useWorkspaceData";
import { AuthScreen } from "../features/auth/components/AuthScreen";
import { supabase } from "../services/supabase";
import { ensureUserProfile, setUserRole, saveUserProfile, setUserProfileVisibility, createExperience, createSkill, createEducation, createOpportunity, createApplication, updateReferencePublication } from "../services/workspaceMutations";
import { colors } from "../theme";
import { WorkspaceScreen } from "./WorkspaceScreen";
import { styles } from "./appStyles";
import type { Role, Tab, Profile, Experience, Skill, Opportunity, Reference, Education } from "./types";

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
  const [applyMessage, setApplyMessage] = useState("");
  const { session, booting } = useAuthSession();
  const userId = session?.user.id;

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

  async function ensureProfile(current: Session, name: string) { await ensureUserProfile(current.user.id, name || current.user.email?.split("@")[0] || ""); await loadData(current.user.id); }

  async function toggleRole(role: Role) { if (!userId) return; setBusy(true); try { const enabled=!roles.includes(role); await setUserRole(userId,role,enabled); setRoles(current=>enabled?(current.includes(role)?current:[...current,role]):current.filter(item=>item!==role)); } catch(error) { Alert.alert("No se pudo actualizar el rol",error instanceof Error?error.message:"Intentá nuevamente."); } finally { setBusy(false); } }

  async function saveProfile() { if(!userId)return; setBusy(true); try { const updated=await saveUserProfile({id:userId,full_name:fullName.trim(),headline:headline.trim(),location:location.trim(),bio:bio.trim(),is_public:profile?.is_public??false}); setProfile(updated); Alert.alert("Perfil guardado","Tus datos se actualizaron correctamente."); } catch(error) { Alert.alert("No se pudo guardar el perfil",error instanceof Error?error.message:"Intentá nuevamente."); } finally { setBusy(false); } }

  async function togglePublic(value:boolean) { if(!userId)return; try { setProfile(await setUserProfileVisibility(userId,value)); } catch(error) { Alert.alert("No se pudo cambiar la visibilidad",error instanceof Error?error.message:"Intentá nuevamente."); } }

  async function addExperience() { if(!userId||!experienceTitle.trim()){Alert.alert("Falta el puesto o actividad","Completá el título de la experiencia.");return;} setBusy(true); try { const created=await createExperience({profile_id:userId,role_title:experienceTitle.trim(),organization_name:experienceOrg.trim(),description:experienceDescription.trim(),period:experiencePeriod.trim()}); setExperiences(current=>[created,...current]); setExperienceTitle("");setExperienceOrg("");setExperienceDescription("");setExperiencePeriod(""); Alert.alert("Experiencia guardada","Ahora podés adjuntar fotos como evidencia."); } catch(error) { Alert.alert("No se pudo guardar la experiencia",error instanceof Error?error.message:"Intentá nuevamente."); } finally { setBusy(false); } }

  async function addSkill() { if(!userId||!skillName.trim())return; setBusy(true); try { const created=await createSkill({profile_id:userId,skill_name:skillName.trim(),level:skillLevel}); setSkills(current=>[created,...current]);setSkillName(""); } catch(error) { Alert.alert("No se pudo guardar la habilidad",error instanceof Error?error.message:"Intentá nuevamente."); } finally { setBusy(false); } }

  async function addEducation() { if(!userId||!educationProgram.trim()){Alert.alert("Falta el estudio o curso","Completá el nombre de la formación.");return;} setBusy(true); try { const created=await createEducation({profile_id:userId,program:educationProgram.trim(),institution:educationInstitution.trim(),period:educationPeriod.trim(),description:educationDescription.trim()}); setEducation(current=>[created,...current]);setEducationProgram("");setEducationInstitution("");setEducationPeriod("");setEducationDescription(""); } catch(error) { Alert.alert("No se pudo guardar la formación",error instanceof Error?error.message:"Intentá nuevamente."); } finally { setBusy(false); } }

  async function publishOpportunity() { if(!userId||!opportunityTitle.trim()||!opportunityDescription.trim()||!opportunityLocation.trim()){Alert.alert("Completá la publicación","Título, descripción y ubicación son obligatorios.");return;} if(!roles.includes("hirer")&&!roles.includes("contractor")){Alert.alert("Activá un rol","Para publicar una oportunidad necesitás activar Contratante o Contratista en Inicio.");return;} setBusy(true); try { const created=await createOpportunity({publisher_id:userId,type:opportunityType,title:opportunityTitle.trim(),description:opportunityDescription.trim(),location:opportunityLocation.trim(),skills:opportunitySkills.split(",").map(x=>x.trim()).filter(Boolean),people_needed:Math.max(1,Number.parseInt(peopleNeeded,10)||1)}); setOpportunities(current=>[created,...current]);setOpportunityTitle("");setOpportunityDescription("");setOpportunityLocation("");setOpportunitySkills("");Alert.alert("Publicación activa","Tu oportunidad ya aparece en el listado."); } catch(error) { Alert.alert("No se pudo publicar",error instanceof Error?error.message:"Intentá nuevamente."); } finally { setBusy(false); } }

  async function applyToOpportunity(opportunityId:string) { if(!userId||applications.includes(opportunityId))return; setBusy(true); try { await createApplication(opportunityId,userId,applyMessage.trim());setApplications(current=>current.includes(opportunityId)?current:[...current,opportunityId]);setApplyMessage("");Alert.alert("Postulación enviada","El responsable de la oportunidad podrá verla."); } catch(error) { Alert.alert("No se pudo postular",error instanceof Error?error.message:"Intentá nuevamente."); } finally { setBusy(false); } }

  async function setReferencePublication(referenceId:string,accepted:boolean) { try { await updateReferencePublication(referenceId,accepted);setReferences(current=>current.map(item=>item.id===referenceId?{...item,public_profile_accepted:accepted,status:accepted?"accepted":"declined"}:item)); } catch(error) { Alert.alert("No se pudo actualizar la referencia",error instanceof Error?error.message:"Intentá nuevamente."); } }

  if (booting) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;

  if (!session) return <AuthScreen busy={busy} authMode={authMode} setAuthMode={setAuthMode} fullName={fullName} setFullName={setFullName} email={email} setEmail={setEmail} password={password} setPassword={setPassword} onSubmit={() => void signInOrUp()} />;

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
    applyMessage,
    setApplyMessage,
    applyToOpportunity,
    references,
    setReferencePublication
  }} />;

}
