import { Text, View } from "react-native";
import { Field, Card, ActionButton, Choice, Empty } from "../../../components/ui/FormPrimitives";
import { styles } from "../../../app/appStyles";
import type { Opportunity } from "../../../app/types";
interface Props { userId:string|undefined; opportunityType:"employment"|"service"; setOpportunityType:(v:"employment"|"service")=>void; opportunityTitle:string; setOpportunityTitle:(v:string)=>void; opportunityDescription:string; setOpportunityDescription:(v:string)=>void; opportunityLocation:string; setOpportunityLocation:(v:string)=>void; opportunitySkills:string; setOpportunitySkills:(v:string)=>void; peopleNeeded:string; setPeopleNeeded:(v:string)=>void; publishOpportunity:()=>Promise<void>; opportunities:Opportunity[]; applyMessage:string; setApplyMessage:(v:string)=>void; applyToOpportunity:(id:string)=>Promise<void>; applications:string[]; busy:boolean; }
export function OpportunitiesSection(p:Props) { return (<>
 <Text style={styles.heading}>Oportunidades</Text><Text style={styles.muted}>Búsquedas de empleo y contrataciones para obras o servicios.</Text>
 <Card><Text style={styles.cardTitle}>Publicar una oportunidad</Text><View style={styles.choiceRow}><Choice label="Empleo" active={p.opportunityType==="employment"} onPress={()=>p.setOpportunityType("employment")}/><Choice label="Obra o servicio" active={p.opportunityType==="service"} onPress={()=>p.setOpportunityType("service")}/></View>
 <Field label="Título" value={p.opportunityTitle} onChangeText={p.setOpportunityTitle} placeholder="Ej. Oficial albañil para obra"/>
 <Field label="Descripción" value={p.opportunityDescription} onChangeText={p.setOpportunityDescription} placeholder="Detalle del trabajo y condiciones" multiline/>
 <Field label="Ubicación" value={p.opportunityLocation} onChangeText={p.setOpportunityLocation} placeholder="Barrio, ciudad o modalidad remota"/>
 <Field label="Habilidades requeridas (separadas por coma)" value={p.opportunitySkills} onChangeText={p.setOpportunitySkills} placeholder="Mampostería, revoque…"/>
 <Field label="Cantidad de personas" value={p.peopleNeeded} onChangeText={p.setPeopleNeeded} keyboardType="number-pad"/>
 <ActionButton title="Publicar" onPress={p.publishOpportunity} loading={p.busy}/></Card>
 {p.opportunities.map(item=><Card key={item.id}><Text style={styles.pill}>{item.type==="employment"?"BÚSQUEDA DE EMPLEO":"OBRA / SERVICIO"}</Text><Text style={styles.cardTitle}>{item.title}</Text><Text style={styles.body}>{item.location} · {item.people_needed} persona(s)</Text><Text style={styles.body}>{item.description}</Text>{item.skills?.length>0&&<Text style={styles.muted}>Habilidades: {item.skills.join(", ")}</Text>}
 {item.publisher_id!==p.userId&&<><Field label="Mensaje para quien publica (opcional)" value={p.applyMessage} onChangeText={p.setApplyMessage} placeholder="Presentate brevemente" multiline/><ActionButton title={p.applications.includes(item.id)?"Ya te postulaste":"Postularme"} onPress={()=>void p.applyToOpportunity(item.id)} disabled={p.applications.includes(item.id)||p.busy}/></>}
 {item.publisher_id===p.userId&&<Text style={styles.helper}>Publicada por vos</Text>}</Card>)}
 {p.opportunities.length===0&&<Empty text="Todavía no hay oportunidades publicadas. Podés crear la primera."/>}
 </>); }
