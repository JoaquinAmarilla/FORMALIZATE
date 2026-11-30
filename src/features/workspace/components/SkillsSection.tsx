import { Text, View } from "react-native";
import { Field, Card, ActionButton, Choice, Empty } from "../../../components/ui/FormPrimitives";
import { styles } from "../../../app/appStyles";
import type { Skill } from "../../../app/types";
interface Props { skills: Skill[]; skillName: string; setSkillName: (value: string)=>void; skillLevel: string; setSkillLevel: (value:string)=>void; addSkill: ()=>Promise<void>; busy:boolean; }
export function SkillsSection({skills,skillName,setSkillName,skillLevel,setSkillLevel,addSkill,busy}:Props) { return (<>
 <Text style={styles.heading}>Habilidades</Text><Text style={styles.muted}>Podés declarar lo que sabés hacer sin presentar certificados. La evidencia se distingue de la habilidad declarada.</Text>
 <Card><Text style={styles.cardTitle}>Agregar habilidad</Text><Field label="Habilidad u oficio" value={skillName} onChangeText={setSkillName} placeholder="Ej. Mampostería, electricidad, soldadura" />
 <Text style={styles.label}>Nivel</Text><View style={styles.choiceRow}>{["Inicial","Intermedio","Avanzado"].map(v=><Choice key={v} label={v} active={skillLevel===v} onPress={()=>setSkillLevel(v)} />)}</View>
 <ActionButton title="Agregar habilidad" onPress={addSkill} loading={busy}/></Card>
 {skills.map(item=><Card key={item.id}><Text style={styles.cardTitle}>{item.skill_name}</Text><Text style={styles.body}>{item.level} · {item.evidence==="declared"?"Declarada por vos":item.evidence}</Text></Card>)}
 {skills.length===0 && <Empty text="Todavía no agregaste habilidades."/>}
 </>); }
