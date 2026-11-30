import { ActivityIndicator, Pressable, ScrollView, StatusBar, Switch, Text, View } from "react-native";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../services/supabase";
import { colors } from "../theme";
import { Field, Card, ActionButton, Choice, Empty } from "../components/ui/FormPrimitives";
import { styles } from "./appStyles";
import { ExperiencesSection } from "../features/workspace/components/ExperiencesSection";
import { SkillsSection } from "../features/workspace/components/SkillsSection";
import { EducationSection } from "../features/workspace/components/EducationSection";
import { OpportunitiesSection } from "../features/workspace/components/OpportunitiesSection";
import { ReferencesSection } from "../features/workspace/components/ReferencesSection";

import type { Role, Tab, Profile, Experience, Skill, Opportunity, Reference, Education } from "./types";
const roleLabels: Record<Role, string> = { worker: "Trabajador", contractor: "Contratista", hirer: "Contratante" };
const tabs: Tab[] = ["Inicio", "Experiencia", "Habilidades", "Formación", "Oportunidades", "Referencias"];

interface WorkspaceScreenProps {
  session: Session;
  userId: string | undefined;
  signOut: () => Promise<void>;
  tab: Tab;
  setTab: (value: Tab) => void;
  busy: boolean;
  roles: Role[];
  toggleRole: (role: Role) => Promise<void>;
  fullName: string;
  setFullName: (value: string) => void;
  profile: Profile | null;
  headline: string;
  setHeadline: (value: string) => void;
  location: string;
  setLocation: (value: string) => void;
  bio: string;
  setBio: (value: string) => void;
  saveProfile: () => Promise<void>;
  togglePublic: (value: boolean) => Promise<void>;
  experiences: Experience[];
  skills: Skill[];
  education: Education[];
  applications: string[];
  experienceTitle: string;
  setExperienceTitle: (value: string) => void;
  experienceOrg: string;
  setExperienceOrg: (value: string) => void;
  experiencePeriod: string;
  setExperiencePeriod: (value: string) => void;
  experienceDescription: string;
  setExperienceDescription: (value: string) => void;
  addExperience: () => Promise<void>;
  supabase: typeof supabase;
  skillName: string;
  setSkillName: (value: string) => void;
  skillLevel: string;
  setSkillLevel: (value: string) => void;
  addSkill: () => Promise<void>;
  educationProgram: string;
  setEducationProgram: (value: string) => void;
  educationInstitution: string;
  setEducationInstitution: (value: string) => void;
  educationPeriod: string;
  setEducationPeriod: (value: string) => void;
  educationDescription: string;
  setEducationDescription: (value: string) => void;
  addEducation: () => Promise<void>;
  opportunityType: "employment" | "service";
  setOpportunityType: (value: "employment" | "service") => void;
  opportunityTitle: string;
  setOpportunityTitle: (value: string) => void;
  opportunityDescription: string;
  setOpportunityDescription: (value: string) => void;
  opportunityLocation: string;
  setOpportunityLocation: (value: string) => void;
  opportunitySkills: string;
  setOpportunitySkills: (value: string) => void;
  peopleNeeded: string;
  setPeopleNeeded: (value: string) => void;
  publishOpportunity: () => Promise<void>;
  opportunities: Opportunity[];
  applyMessage: string;
  setApplyMessage: (value: string) => void;
  applyToOpportunity: (id: string) => Promise<void>;
  references: Reference[];
  setReferencePublication: (id: string, accepted: boolean) => Promise<void>;
}

export function WorkspaceScreen(props: WorkspaceScreenProps) {
  const { session, userId, signOut, tab, setTab, busy, roles, toggleRole, fullName, setFullName, profile, headline, setHeadline, location, setLocation, bio, setBio, saveProfile, togglePublic, experiences, skills, education, applications, experienceTitle, setExperienceTitle, experienceOrg, setExperienceOrg, experiencePeriod, setExperiencePeriod, experienceDescription, setExperienceDescription, addExperience, supabase, skillName, setSkillName, skillLevel, setSkillLevel, addSkill, educationProgram, setEducationProgram, educationInstitution, setEducationInstitution, educationPeriod, setEducationPeriod, educationDescription, setEducationDescription, addEducation, opportunityType, setOpportunityType, opportunityTitle, setOpportunityTitle, opportunityDescription, setOpportunityDescription, opportunityLocation, setOpportunityLocation, opportunitySkills, setOpportunitySkills, peopleNeeded, setPeopleNeeded, publishOpportunity, opportunities, applyMessage, setApplyMessage, applyToOpportunity, references, setReferencePublication } = props;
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
        {tab === "Experiencia" && <ExperiencesSection experiences={experiences} experienceTitle={experienceTitle} setExperienceTitle={setExperienceTitle} experienceOrg={experienceOrg} setExperienceOrg={setExperienceOrg} experiencePeriod={experiencePeriod} setExperiencePeriod={setExperiencePeriod} experienceDescription={experienceDescription} setExperienceDescription={setExperienceDescription} addExperience={addExperience} busy={busy} supabaseClient={supabase} />}
        {tab === "Habilidades" && <SkillsSection skills={skills} skillName={skillName} setSkillName={setSkillName} skillLevel={skillLevel} setSkillLevel={setSkillLevel} addSkill={addSkill} busy={busy} />}
        {tab === "Formación" && <EducationSection education={education} educationProgram={educationProgram} setEducationProgram={setEducationProgram} educationInstitution={educationInstitution} setEducationInstitution={setEducationInstitution} educationPeriod={educationPeriod} setEducationPeriod={setEducationPeriod} educationDescription={educationDescription} setEducationDescription={setEducationDescription} addEducation={addEducation} busy={busy} />}
        {tab === "Oportunidades" && <OpportunitiesSection userId={userId} opportunityType={opportunityType} setOpportunityType={setOpportunityType} opportunityTitle={opportunityTitle} setOpportunityTitle={setOpportunityTitle} opportunityDescription={opportunityDescription} setOpportunityDescription={setOpportunityDescription} opportunityLocation={opportunityLocation} setOpportunityLocation={setOpportunityLocation} opportunitySkills={opportunitySkills} setOpportunitySkills={setOpportunitySkills} peopleNeeded={peopleNeeded} setPeopleNeeded={setPeopleNeeded} publishOpportunity={publishOpportunity} opportunities={opportunities} applyMessage={applyMessage} setApplyMessage={setApplyMessage} applyToOpportunity={applyToOpportunity} applications={applications} busy={busy} />}
        {tab === "Referencias" && <ReferencesSection references={references} setReferencePublication={setReferencePublication} />}
      </ScrollView>
    </View>
  );
}
