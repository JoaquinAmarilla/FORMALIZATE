export const levels = ["aprendiendo", "con ayuda", "autónomo", "enseña"] as const;
export type Level = typeof levels[number];
export type Answers = { oficio?: string; habilidades?: string[]; niveles?: Record<string, Level>; antiguedad?: string; obras?: string[]; herramientas?: string[]; modalidades?: string[]; referencias?: string; fotos?: string; preferencias?: string[]; zonas?: string[]; formacion?: string };
export type Question = { id: string; prompt: string; kind: "text" | "multi" | "single"; options?: readonly string[] };
const catalogs: Record<string, { habilidades: string[]; obras: string[]; herramientas: string[] }> = {
  albañilería: { habilidades: ["Mampostería", "Revoque", "Colocación de cerámicas", "Hormigón", "Contrapisos", "Reparaciones"], obras: ["Obra nueva", "Refacciones y reparaciones"], herramientas: ["Mezcladora de cemento", "Nivel", "Cuchara de albañil"] },
  electricidad: { habilidades: ["Cableado", "Tableros", "Iluminación", "Diagnóstico"], obras: ["Instalaciones nuevas", "Mantenimiento"], herramientas: ["Multímetro", "Pinza", "Buscapolo"] },
  plomería: { habilidades: ["Instalación de cañerías", "Reparación de pérdidas", "Desagües"], obras: ["Instalaciones nuevas", "Reparaciones"], herramientas: ["Llave Stillson", "Cortatubos"] },
};
export function questions(a: Answers): Question[] {
  const c = catalogs[(a.oficio ?? "").trim().toLocaleLowerCase("es")];
  return [
    {id:"oficio", prompt:"¿Cuál es tu oficio?",kind:"text"},
    {id:"habilidades",prompt:"¿Qué sabés hacer?",kind:"multi",options:c?.habilidades ?? []},
    ...Array.from(new Set(a.habilidades ?? [])).map((h): Question => ({id:"nivel:"+h,prompt:"¿Qué nivel tenés en "+h+"?",kind:"single",options:levels})),
    {id:"antiguedad",prompt:"¿Hace cuánto trabajás en esto?",kind:"text"},
    {id:"obras",prompt:"¿En qué tipos de obras trabajaste?",kind:"multi",options:c?.obras ?? []},
    {id:"herramientas",prompt:"¿Qué herramientas sabés usar?",kind:"multi",options:c?.herramientas ?? []},
    {id:"modalidades",prompt:"¿Cómo trabajaste?",kind:"multi",options:["Por mi cuenta","Para una empresa","Para un contratista","Como ayudante","Con familiares o conocidos"]},
    {id:"referencias",prompt:"¿Podés aportar referencias?",kind:"single",options:["Sí","No","Más adelante"]},
    {id:"fotos",prompt:"¿Tenés fotos de trabajos?",kind:"single",options:["Sí","No","Más adelante"]},
    {id:"preferencias",prompt:"¿Qué trabajo buscás?",kind:"multi",options:["Changas","Trabajo fijo","Trabajo por obra","Como ayudante"]},
    {id:"zonas",prompt:"¿En qué zonas podés trabajar?",kind:"multi",options:[]},
    {id:"formacion",prompt:"¿Qué formación tenés?",kind:"text"},
  ];
}
export function preview(a: Answers) {
  const lines: string[] = [];
  const add = (label: string, value?: string | string[]) => { const s = Array.isArray(value) ? value.map(x=>x.trim()).filter(Boolean).join(", ") : value?.trim(); if(s) lines.push(label+": "+s); };
  add("Oficio",a.oficio);
  add("Habilidades",a.habilidades?.filter(h=>h.trim()).map(h=>{const l=a.niveles?.[h];return l && levels.includes(l) ? h+" ("+l+")" : h;}));
  add("Antigüedad",a.antiguedad); add("Obras",a.obras); add("Herramientas",a.herramientas); add("Modalidades",a.modalidades); add("Preferencias",a.preferencias); add("Zonas",a.zonas); add("Formación",a.formacion);
  return { description: lines.join("\n"), source: "autodeclarado" as const, verifiedEvidence: [] as never[] };
}
