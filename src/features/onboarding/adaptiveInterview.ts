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
  const key = (a.oficio ?? "").trim().toLocaleLowerCase("es");
  const c = Object.prototype.hasOwnProperty.call(catalogs, key) ? catalogs[key] : undefined;
  return [
    {id:"oficio", prompt:"¿Cuál es tu oficio?",kind:"text"},
    {id:"habilidades",prompt:"¿Qué sabés hacer?",kind:"multi",options:c?.habilidades ?? []},
    ...cleanList(a.habilidades).map((h): Question => ({id:"nivel:"+h,prompt:"¿Qué nivel tenés en "+h+"?",kind:"single",options:levels})),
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
  add("Habilidades",cleanList(a.habilidades).map(h=>{const l=a.niveles && Object.prototype.hasOwnProperty.call(a.niveles, h) ? a.niveles[h] : undefined;return l && levels.includes(l) ? h+" ("+l+")" : h;}));
  add("Antigüedad",a.antiguedad); add("Obras",a.obras); add("Herramientas",a.herramientas); add("Modalidades",a.modalidades); add("Preferencias",a.preferencias); add("Zonas",a.zonas); add("Formación",a.formacion);
  return { description: lines.join("\n"), source: "autodeclarado" as const, verifiedEvidence: [] as never[] };
}


// Bound custom values so question IDs fit the private draft schema.
export function cleanList(values: unknown): string[] {
  return Array.isArray(values) ? [...new Set(values.filter((v): v is string => typeof v === "string").map(v => v.trim()).filter(v => v.length > 0 && v.length <= 100))].slice(0, 30) : [];
}

export function normalizeAnswers(raw: unknown): Answers {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const r = raw as Record<string, unknown>;
  const a: Answers = {};
  for (const k of ["oficio", "antiguedad", "referencias", "fotos", "formacion"] as const) {
    if (typeof r[k] === "string") a[k] = r[k].trim().slice(0, 500);
  }
  for (const k of ["habilidades", "obras", "herramientas", "modalidades", "preferencias", "zonas"] as const) {
    if (Array.isArray(r[k])) a[k] = cleanList(r[k]);
  }
  const entries: [string, Level][] = [];
  const source = r.niveles;
  if (source && typeof source === "object") {
    for (const skill of a.habilidades ?? []) {
      const value = Object.prototype.hasOwnProperty.call(source, skill) ? (source as Record<string, unknown>)[skill] : undefined;
      if (typeof value === "string" && levels.includes(value as Level)) entries.push([skill, value as Level]);
    }
  }
  a.niveles = Object.fromEntries(entries);
  return a;
}

export function answerQuestion(a: Answers, q: Question, value: string | string[]): Answers {
  if (q.id.startsWith("nivel:")) {
    const skill = q.id.slice(6);
    if (!cleanList(a.habilidades).includes(skill)) return a;
    const next = { ...a.niveles };
    if (typeof value === "string" && levels.includes(value as Level)) Object.defineProperty(next, skill, {value, enumerable:true, writable:true, configurable:true});
    else delete next[skill];
    return normalizeAnswers({ ...a, niveles: next });
  }
  const changedTrade = q.id === "oficio" && value !== a.oficio;
  const base = changedTrade ? { ...a, habilidades: [], niveles: {}, obras: [], herramientas: [] } : a;
  return normalizeAnswers({ ...base, [q.id]: value });
}

export function questionIndex(a: Answers, id: string): number {
  const i = questions(a).findIndex(q => q.id === id);
  return i < 0 ? 0 : i;
}
