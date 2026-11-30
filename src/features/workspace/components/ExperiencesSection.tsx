import { Text } from "react-native";
import { ExperiencePhotosField } from "../../experiences/components/ExperiencePhotosField";
import { Field, Card, ActionButton, Empty } from "../../../components/ui/FormPrimitives";
import { styles } from "../../../app/appStyles";
import type { Experience } from "../../../app/types";
import type { supabase } from "../../../services/supabase";

interface Props {
  experiences: Experience[]; experienceTitle: string; setExperienceTitle: (value: string) => void;
  experienceOrg: string; setExperienceOrg: (value: string) => void;
  experiencePeriod: string; setExperiencePeriod: (value: string) => void;
  experienceDescription: string; setExperienceDescription: (value: string) => void;
  addExperience: () => Promise<void>; busy: boolean; supabaseClient: typeof supabase;
}
export function ExperiencesSection({ experiences, experienceTitle, setExperienceTitle, experienceOrg, setExperienceOrg, experiencePeriod, setExperiencePeriod, experienceDescription, setExperienceDescription, addExperience, busy, supabaseClient }: Props) {
 return (<>
  <Text style={styles.heading}>Experiencia laboral</Text>
  <Text style={styles.muted}>Registrá empleos, trabajos independientes y tareas informales. No necesitás un empleador formal.</Text>
  <Card><Text style={styles.cardTitle}>Agregar experiencia</Text>
   <Field label="Puesto o actividad *" value={experienceTitle} onChangeText={setExperienceTitle} placeholder="Ej. Instalación eléctrica domiciliaria" />
   <Field label="Empresa, cliente o particular" value={experienceOrg} onChangeText={setExperienceOrg} placeholder="Podés dejarlo vacío" />
   <Field label="Período" value={experiencePeriod} onChangeText={setExperiencePeriod} placeholder="Ej. 2023 – 2025" />
   <Field label="Descripción del trabajo" value={experienceDescription} onChangeText={setExperienceDescription} placeholder="Tareas realizadas, herramientas y resultados" multiline />
   <ActionButton title="Guardar experiencia" onPress={addExperience} loading={busy} />
  </Card>
  {experiences.map(item => <Card key={item.id}><Text style={styles.cardTitle}>{item.role_title}</Text><Text style={styles.body}>{item.organization_name || "Trabajo independiente"} · {item.period || "Período no indicado"}</Text><Text style={styles.body}>{item.description}</Text><ExperiencePhotosField experienceId={item.id} supabase={supabaseClient} /></Card>)}
  {experiences.length===0 && <Empty text="Todavía no cargaste experiencias." />}
 </>);
}
