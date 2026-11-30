import { StyleSheet } from "react-native";
import { colors } from "../theme";

export const styles = StyleSheet.create({
  center:{flex:1,alignItems:"center",justifyContent:"center",backgroundColor:colors.background},
  authScreen:{flex:1,backgroundColor:colors.background},authContent:{flexGrow:1,justifyContent:"center",padding:24,paddingTop:64,paddingBottom:48},
  brand:{fontSize:38,fontWeight:"800",letterSpacing:-1.2,color:colors.text},tagline:{fontSize:16,color:colors.primary,marginTop:8,marginBottom:42},
  sectionTitle:{fontSize:24,fontWeight:"700",color:colors.text,marginBottom:18},
  switchAuth:{color:colors.primary,textAlign:"center",fontWeight:"700",marginTop:22},legal:{color:colors.mutedText,fontSize:11,textAlign:"center",marginTop:32,lineHeight:17},
  screen:{flex:1,backgroundColor:colors.background},topBar:{paddingHorizontal:20,paddingTop:16,paddingBottom:12,flexDirection:"row",justifyContent:"space-between",alignItems:"center"},
  brandSmall:{fontSize:23,fontWeight:"800",color:colors.text,letterSpacing:-.6},topSubtitle:{fontSize:11,color:colors.mutedText,marginTop:2},logout:{color:colors.primary,fontWeight:"700",padding:8},
  tabs:{maxHeight:50,paddingHorizontal:12,flexGrow:0},tab:{paddingVertical:11,paddingHorizontal:14,marginHorizontal:3,borderRadius:18,backgroundColor:"#E9EDF3"},tabActive:{backgroundColor:colors.primary},tabText:{fontSize:13,fontWeight:"600",color:colors.mutedText},tabTextActive:{color:"#FFFFFF"},
  content:{padding:16,paddingBottom:48,gap:12},heading:{fontSize:25,fontWeight:"800",color:colors.text,letterSpacing:-.5},muted:{color:colors.mutedText,fontSize:13,lineHeight:19},body:{color:colors.text,fontSize:14,lineHeight:21},helper:{fontSize:11,color:colors.mutedText,lineHeight:16},
  card:{backgroundColor:colors.surface,borderRadius:16,padding:16,gap:12,borderWidth:1,borderColor:"#E7EAF0"},cardTitle:{fontSize:17,fontWeight:"700",color:colors.text},roleRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",minHeight:40},field:{gap:6},label:{fontSize:12,fontWeight:"700",color:colors.mutedText},input:{borderWidth:1,borderColor:"#DCE1E9",borderRadius:10,paddingHorizontal:12,paddingVertical:11,fontSize:15,color:colors.text,backgroundColor:"#FFFFFF"},multiline:{minHeight:84,textAlignVertical:"top"},
  button:{backgroundColor:colors.primary,borderRadius:10,paddingVertical:13,paddingHorizontal:16,alignItems:"center",justifyContent:"center",marginTop:4},buttonText:{color:"#FFFFFF",fontWeight:"700",fontSize:14},disabled:{opacity:.55},
  choiceRow:{flexDirection:"row",flexWrap:"wrap",gap:8},choice:{borderWidth:1,borderColor:"#DCE1E9",borderRadius:20,paddingVertical:8,paddingHorizontal:12},choiceActive:{backgroundColor:"#EAF1FC",borderColor:colors.primary},choiceText:{fontSize:12,color:colors.mutedText,fontWeight:"600"},choiceTextActive:{color:colors.primary},pill:{alignSelf:"flex-start",fontSize:10,fontWeight:"800",color:colors.primary,letterSpacing:.6},empty:{padding:22,alignItems:"center"},loading:{flexDirection:"row",alignItems:"center",gap:8},
});
