import { ActivityIndicator, Pressable, ScrollView, StatusBar, Switch, Text, View } from "react-native";
import { supabase } from "../services/supabase";
import { colors } from "../theme";
import { Field, Card, ActionButton, Empty } from "../components/ui/FormPrimitives";
import { styles } from "./appStyles";
import { ExperiencesSection } from "../features/workspace/components/ExperiencesSection";
import { SkillsSection } from "../features/workspace/components/SkillsSection";
import { EducationSection } from "../features/workspace/components/EducationSection";
import { OpportunitiesSection } from "../features/workspace/components/OpportunitiesSection";
import { ReferencesSection } from "../features/workspace/components/ReferencesSection";
import type { Role, Tab, Profile, Experience, Skill, Opportunity, Reference, Education } from "./types";

const roleLabels: Record<Role, string> = { worker: "Trabajador", contractor: "Contratista", hirer: "Contratante" };
const navigation: { key: Tab; label: string }[] = [
  { key: "Inicio", label: "Inicio" }, { key: "Empleos", label: "Empleos" },
  { key: "Publicar", label: "Publicar" }, { key: "Perfil", label: "Perfil" },
];
const profileSections: { key: Tab; title: string; detail: string }[] = [
  { key: "Experiencia", title: "Experiencia", detail: "Contá los trabajos y tareas que realizaste" },
  { key: "Habilidades", title: "Lo que sabés hacer", detail: "Tus oficios y habilidades" },
  { key: "Formación", title: "Cursos y formación", detail: "Aprendizajes y capacitaciones" },
  { key: "Referencias", title: "Referencias", detail: "Opiniones de personas que trabajaron con vos" },
];

interface WorkspaceScreenProps {
  userId: string | undefined; signOut: () => Promise<void>; tab: Tab; setTab: (value: Tab) => void;
  busy: boolean; roles: Role[]; toggleRole: (role: Role) => Promise<void>; profile: Profile | null;
  headline: string; setHeadline: (value: string) => void; location: string; setLocation: (value: string) => void;
  bio: string; setBio: (value: string) => void; saveProfile: () => Promise<void>; togglePublic: (value: boolean) => Promise<void>;
  experiences: Experience[]; skills: Skill[]; education: Education[]; applications: string[];
  experienceTitle: string; setExperienceTitle: (value: string) => void; experienceOrg: string; setExperienceOrg: (value: string) => void;
  experiencePeriod: string; setExperiencePeriod: (value: string) => void; experienceDescription: string; setExperienceDescription: (value: string) => void;
  addExperience: () => Promise<void>; supabase: typeof supabase; skillName: string; setSkillName: (value: string) => void;
  skillLevel: string; setSkillLevel: (value: string) => void; addSkill: () => Promise<void>;
  educationProgram: string; setEducationProgram: (value: string) => void; educationInstitution: string; setEducationInstitution: (value: string) => void;
  educationPeriod: string; setEducationPeriod: (value: string) => void; educationDescription: string; setEducationDescription: (value: string) => void;
  addEducation: () => Promise<void>; opportunityType: "employment" | "service"; setOpportunityType: (value: "employment" | "service") => void;
  opportunityTitle: string; setOpportunityTitle: (value: string) => void; opportunityDescription: string; setOpportunityDescription: (value: string) => void;
  opportunityLocation: string; setOpportunityLocation: (value: string) => void; opportunitySkills: string; setOpportunitySkills: (value: string) => void;
  peopleNeeded: string; setPeopleNeeded: (value: string) => void; publishOpportunity: () => Promise<void>; opportunities: Opportunity[];
  applyMessage: string; setApplyMessage: (value: string) => void; applyToOpportunity: (id: string) => Promise<void>;
  references: Reference[]; setReferencePublication: (id: string, accepted: boolean) => Promise<void>;
}

export function WorkspaceScreen(p: WorkspaceScreenProps) {
  const activeNavigation: Tab = ["Experiencia", "Habilidades", "Formación", "Referencias"].includes(p.tab) ? "Perfil" : p.tab;
  const canPublish = p.roles.includes("contractor") || p.roles.includes("hirer");
  const profileComplete = [p.profile?.headline, p.profile?.location, p.profile?.bio, p.experiences.length > 0, p.skills.length > 0].filter(value => typeof value === "boolean" ? value : Boolean(value?.trim())).length;
  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.topBar}>
        <View><Text style={styles.brandSmall}>Formalizate</Text><Text style={styles.topSubtitle}>Tu trabajo merece ser reconocido</Text></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Cerrar sesión" onPress={() => void p.signOut()}><Text style={styles.logout}>Salir</Text></Pressable>
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {p.busy && <View style={styles.loading}><ActivityIndicator color={colors.primary} /><Text style={styles.muted}>Actualizando…</Text></View>}
        {p.tab === "Inicio" && <>
          <Text style={styles.heading}>Hola{p.profile?.full_name ? `, ${p.profile.full_name.split(" ")[0]}` : ""}</Text>
          <Text style={styles.muted}>Este es tu espacio para mostrar lo que sabés hacer y encontrar nuevas oportunidades.</Text>
          <Card>
            <Text style={styles.cardTitle}>Tu perfil</Text>
            <Text style={styles.body}>{p.profile?.headline || "Todavía no agregaste qué trabajo hacés."}</Text>
            <Text style={styles.muted}>{profileComplete} de 5 aspectos completados</Text>
            <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${(profileComplete / 5) * 100}%` }]} /></View>
            <ActionButton title="Completar mi perfil" onPress={() => p.setTab("Perfil")} />
          </Card>
          <Text style={styles.cardTitle}>¿Qué querés hacer?</Text>
          <Pressable accessibilityRole="button" onPress={() => p.setTab("Experiencia")} style={styles.actionRow}><View style={styles.actionIcon}><Text style={styles.actionIconText}>EX</Text></View><View style={styles.actionCopy}><Text style={styles.actionTitle}>Agregar un trabajo</Text><Text style={styles.muted}>Formal, informal, independiente o por encargo</Text></View><Text style={styles.actionArrow}>›</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => p.setTab("Habilidades")} style={styles.actionRow}><View style={styles.actionIcon}><Text style={styles.actionIconText}>HA</Text></View><View style={styles.actionCopy}><Text style={styles.actionTitle}>Contar qué sé hacer</Text><Text style={styles.muted}>Sumá tus oficios y habilidades</Text></View><Text style={styles.actionArrow}>›</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => p.setTab("Empleos")} style={styles.actionRow}><View style={styles.actionIcon}><Text style={styles.actionIconText}>TR</Text></View><View style={styles.actionCopy}><Text style={styles.actionTitle}>Buscar trabajo</Text><Text style={styles.muted}>Mirá oportunidades de empleo y servicios</Text></View><Text style={styles.actionArrow}>›</Text></Pressable>
          <Card><Text style={styles.cardTitle}>Tu actividad</Text><Text style={styles.body}>{p.experiences.length} trabajos · {p.skills.length} habilidades · {p.applications.length} postulaciones</Text></Card>
        </>}
        {p.tab === "Empleos" && <OpportunitiesSection {...opportunityProps(p)} showPublisher={false} showListings />}
        {p.tab === "Publicar" && (canPublish ? <OpportunitiesSection {...opportunityProps(p)} showPublisher showListings={false} /> : <Card><Text style={styles.cardTitle}>Publicar un trabajo o servicio</Text><Text style={styles.body}>Activá el rol Contratista o Contratante desde tu perfil para publicar búsquedas o contratar personas para una obra o servicio.</Text><ActionButton title="Configurar mis roles" onPress={() => p.setTab("Perfil")} /></Card>)}
        {p.tab === "Perfil" && <>
          <Text style={styles.heading}>Mi perfil</Text>
          <Text style={styles.muted}>Vos decidís qué información compartir.</Text>
          <Card>
            <Text style={styles.cardTitle}>{p.profile?.full_name || "Tu nombre"}</Text>
            <Field label="¿A qué te dedicás?" value={p.headline} onChangeText={p.setHeadline} placeholder="Ej. Electricista, albañil, cocinera" />
            <Field label="¿Dónde trabajás?" value={p.location} onChangeText={p.setLocation} placeholder="Localidad, provincia" />
            <Field label="Contá brevemente sobre vos" value={p.bio} onChangeText={p.setBio} placeholder="Qué trabajos hacés y qué experiencia tenés" multiline />
            <ActionButton title="Guardar cambios" onPress={p.saveProfile} loading={p.busy} />
            <View style={styles.roleRow}><Text style={styles.body}>Mostrar mi perfil públicamente</Text><Switch value={p.profile?.is_public ?? false} onValueChange={p.togglePublic} trackColor={{ true: colors.primary }} /></View>
            <Text style={styles.helper}>Tu perfil empieza siendo privado. Podés hacerlo público cuando quieras.</Text>
          </Card>
          <Text style={styles.cardTitle}>Mi información</Text>
          {profileSections.map(section => <Pressable key={section.key} accessibilityRole="button" onPress={() => p.setTab(section.key)} style={styles.actionRow}><View style={styles.actionCopy}><Text style={styles.actionTitle}>{section.title}</Text><Text style={styles.muted}>{section.detail}</Text></View><Text style={styles.actionArrow}>›</Text></Pressable>)}
          <Card><Text style={styles.cardTitle}>Mis roles</Text><Text style={styles.muted}>Podés usar una misma cuenta para trabajar, ofrecer servicios o contratar.</Text>
            {(Object.keys(roleLabels) as Role[]).map(role => <View key={role} style={styles.roleRow}><Text style={styles.body}>{roleLabels[role]}</Text><Switch value={p.roles.includes(role)} onValueChange={() => void p.toggleRole(role)} trackColor={{ true: colors.primary }} /></View>)}
          </Card>
        </>}
        {p.tab === "Experiencia" && <><Pressable accessibilityRole="button" onPress={() => p.setTab("Perfil")}><Text style={styles.backLink}>‹ Volver a mi perfil</Text></Pressable><ExperiencesSection experiences={p.experiences} experienceTitle={p.experienceTitle} setExperienceTitle={p.setExperienceTitle} experienceOrg={p.experienceOrg} setExperienceOrg={p.setExperienceOrg} experiencePeriod={p.experiencePeriod} setExperiencePeriod={p.setExperiencePeriod} experienceDescription={p.experienceDescription} setExperienceDescription={p.setExperienceDescription} addExperience={p.addExperience} busy={p.busy} supabaseClient={p.supabase} /></>}
        {p.tab === "Habilidades" && <><Pressable accessibilityRole="button" onPress={() => p.setTab("Perfil")}><Text style={styles.backLink}>‹ Volver a mi perfil</Text></Pressable><SkillsSection skills={p.skills} skillName={p.skillName} setSkillName={p.setSkillName} skillLevel={p.skillLevel} setSkillLevel={p.setSkillLevel} addSkill={p.addSkill} busy={p.busy} /></>}
        {p.tab === "Formación" && <><Pressable accessibilityRole="button" onPress={() => p.setTab("Perfil")}><Text style={styles.backLink}>‹ Volver a mi perfil</Text></Pressable><EducationSection education={p.education} educationProgram={p.educationProgram} setEducationProgram={p.setEducationProgram} educationInstitution={p.educationInstitution} setEducationInstitution={p.setEducationInstitution} educationPeriod={p.educationPeriod} setEducationPeriod={p.setEducationPeriod} educationDescription={p.educationDescription} setEducationDescription={p.setEducationDescription} addEducation={p.addEducation} busy={p.busy} /></>}
        {p.tab === "Referencias" && <><Pressable accessibilityRole="button" onPress={() => p.setTab("Perfil")}><Text style={styles.backLink}>‹ Volver a mi perfil</Text></Pressable><ReferencesSection references={p.references} setReferencePublication={p.setReferencePublication} /></>}
      </ScrollView>
      <View style={styles.bottomNav}>
        {navigation.map(item => <Pressable key={item.key} accessibilityRole="button" accessibilityState={{ selected: activeNavigation === item.key }} onPress={() => p.setTab(item.key)} style={styles.navItem}>
          <Text style={[styles.navLabel, activeNavigation === item.key && styles.navLabelActive]}>{item.label}</Text>
          {activeNavigation === item.key && <View style={styles.navIndicator} />}
        </Pressable>)}
      </View>
    </View>
  );
}

function opportunityProps(p: WorkspaceScreenProps) {
  return {
    userId:p.userId, opportunityType:p.opportunityType, setOpportunityType:p.setOpportunityType,
    opportunityTitle:p.opportunityTitle, setOpportunityTitle:p.setOpportunityTitle,
    opportunityDescription:p.opportunityDescription, setOpportunityDescription:p.setOpportunityDescription,
    opportunityLocation:p.opportunityLocation, setOpportunityLocation:p.setOpportunityLocation,
    opportunitySkills:p.opportunitySkills, setOpportunitySkills:p.setOpportunitySkills,
    peopleNeeded:p.peopleNeeded, setPeopleNeeded:p.setPeopleNeeded, publishOpportunity:p.publishOpportunity,
    opportunities:p.opportunities, applyMessage:p.applyMessage, setApplyMessage:p.setApplyMessage,
    applyToOpportunity:p.applyToOpportunity, applications:p.applications, busy:p.busy,
  };
}
