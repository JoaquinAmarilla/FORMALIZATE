import { Text } from "react-native";
import { Field, Card, ActionButton, Empty } from "../../../components/ui/FormPrimitives";
import { styles } from "../../../app/appStyles";
import type { Education } from "../../../app/types";
interface Props { education:Education[]; educationProgram:string; setEducationProgram:(v:string)=>void; educationInstitution:string; setEducationInstitution:(v:string)=>void; educationPeriod:string; setEducationPeriod:(v:string)=>void; educationDescription:string; setEducationDescription:(v:string)=>void; addEducation:()=>Promise<void>; busy:boolean; }
export function EducationSection({education,educationProgram,setEducationProgram,educationInstitution,setEducationInstitution,educationPeriod,setEducationPeriod,educationDescription,setEducationDescription,addEducation,busy}:Props) { return (<>
 <Text style={styles.heading}>Formación</Text><Text style={styles.muted}>Registrá estudios, cursos y capacitaciones. Podés declararlos aunque todavía no tengas un certificado para adjuntar.</Text>
 <Card><Text style={styles.cardTitle}>Agregar formación</Text>
 <Field label="Estudio o curso *" value={educationProgram} onChangeText={setEducationProgram} placeholder="Ej. Curso de instalaciones eléctricas"/>
 <Field label="Institución" value={educationInstitution} onChangeText={setEducationInstitution} placeholder="Nombre de la institución"/>
 <Field label="Período" value={educationPeriod} onChangeText={setEducationPeriod} placeholder="Ej. 2024 – 2025"/>
 <Field label="Descripción" value={educationDescription} onChangeText={setEducationDescription} placeholder="Temas, especialidad o conocimientos adquiridos" multiline/>
 <ActionButton title="Guardar formación" onPress={addEducation} loading={busy}/></Card>
 {education.map(item=><Card key={item.id}><Text style={styles.cardTitle}>{item.program}</Text><Text style={styles.body}>{item.institution||"Institución no indicada"} · {item.period||"Período no indicado"}</Text><Text style={styles.body}>{item.description}</Text><Text style={styles.helper}>Declarada por vos</Text></Card>)}
 {education.length===0 && <Empty text="Todavía no agregaste estudios o cursos."/>}
 </>); }
