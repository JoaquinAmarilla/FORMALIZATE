import type { ReactNode } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { styles } from "../../app/appStyles";

export function Field(props: {label:string;value:string;onChangeText:(v:string)=>void;placeholder?:string;multiline?:boolean;secureTextEntry?:boolean;keyboardType?: "default"|"email-address"|"number-pad";autoCapitalize?: "none"|"sentences"|"words"|"characters"}) {
  const { label, ...inputProps } = props;
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput {...inputProps} placeholderTextColor="#929BAD" style={[styles.input,props.multiline&&styles.multiline]} /></View>;
}
export function Card({children}:{children:ReactNode}) { return <View style={styles.card}>{children}</View>; }
export function ActionButton({title,onPress,loading,disabled}:{title:string;onPress:()=>void;loading?:boolean;disabled?:boolean}) {
  return <Pressable disabled={disabled||loading} onPress={onPress} style={[styles.button,(disabled||loading)&&styles.disabled]}><Text style={styles.buttonText}>{loading?"Procesando…":title}</Text></Pressable>;
}
export function Choice({label,active,onPress}:{label:string;active:boolean;onPress:()=>void}) { return <Pressable onPress={onPress} style={[styles.choice,active&&styles.choiceActive]}><Text style={[styles.choiceText,active&&styles.choiceTextActive]}>{label}</Text></Pressable>; }
export function Empty({text}:{text:string}) { return <View style={styles.empty}><Text style={styles.muted}>{text}</Text></View>; }
