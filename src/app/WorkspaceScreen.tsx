import { Pressable, ScrollView, StatusBar, Switch, Text, View } from "react-native";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../services/supabase";
import { colors } from "../theme";
import { ExperiencePhotosField } from "../features/experiences/components/ExperiencePhotosField";
import { Field, Card, ActionButton, Choice, Empty } from "../components/ui/FormPrimitives";
import { styles } from "./appStyles";

type Role = "worker" | "contractor" | "hirer";
type Tab = "Inicio" | "Experiencia" | "Habilidades" | "Formación" | "Oportunidades" | "Referencias";
type Profile = { id: string; full_name: string; headline: string; location: string; bio: string; is_public: boolean };
type Experience = { id: string; role_title: string; organization_name: string; description: string; period: string };
type Skill = { id: string; skill_name: string; level: string; evidence: string };
type Opportunity = { id: string; type: "employment" | "service"; title: string; description: string; location: string; skills: string[]; people_needed: number; publisher_id: string };
type Reference = { id: string; relationship: string; message: string; status: string; public_profile_accepted: boolean };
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
  const { session, userId, signOut, tab, setTab, busy, roles, toggleRole, fullName, setFullName, profile, headline, setHeadline, location, setLocation, bio, setBio, saveProfile, togglePublic, experiences, skills, applications, experienceTitle, setExperienceTitle, experienceOrg, setExperienceOrg, experiencePeriod, setExperiencePeriod, experienceDescription, setExperienceDescription, addExperience, supabase, skillName, setSkillName, skillLevel, setSkillLevel, addSkill, educationProgram, setEducationProgram, educationInstitution, setEducationInstitution, educationPeriod, setEducationPeriod, educationDescription, setEducationDescription, addEducation, opportunityType, setOpportunityType, opportunityTitle, setOpportunityTitle, opportunityDescription, setOpportunityDescription, opportunityLocation, setOpportunityLocation, opportunitySkills, setOpportunitySkills, peopleNeeded, setPeopleNeeded, publishOpportunity, opportunities, applyMessage, setApplyMessage, applyToOpportunity, references, setReferencePublication } = props;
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
