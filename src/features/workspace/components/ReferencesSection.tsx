import { Text, View } from "react-native";
import { Card, Choice, Empty } from "../../../components/ui/FormPrimitives";
import { styles } from "../../../app/appStyles";
import type { Reference } from "../../../app/types";
interface Props { references:Reference[]; setReferencePublication:(id:string,accepted:boolean)=>Promise<void>; }
export function ReferencesSection({references,setReferencePublication}:Props) { return (<>
 <Text style={styles.heading}>Referencias laborales</Text><Text style={styles.muted}>Las referencias emitidas por otras personas aparecen acá. Solo se publican en tu perfil si aceptás compartirlas.</Text>
 {references.map(item=><Card key={item.id}><Text style={styles.cardTitle}>{item.relationship}</Text><Text style={styles.body}>{item.message}</Text><Text style={styles.muted}>Estado: {item.status==="pending"?"Pendiente de tu decisión":item.status==="accepted"?"Aceptada":"No publicada"}</Text>{item.status==="pending"&&<View style={styles.choiceRow}><Choice label="Aceptar publicación" active={false} onPress={()=>void setReferencePublication(item.id,true)}/><Choice label="No publicar" active={false} onPress={()=>void setReferencePublication(item.id,false)}/></View>}</Card>)}
 {references.length===0&&<Empty text="Todavía no recibiste referencias."/>}
 </>); }
