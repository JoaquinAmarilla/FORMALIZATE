export type Role = "worker" | "contractor" | "hirer";
export type Tab = "Inicio" | "Empleos" | "Publicar" | "Perfil" | "Experiencia" | "Habilidades" | "Formación" | "Referencias";
export type Profile = { id: string; full_name: string; headline: string; location: string; bio: string; is_public: boolean };
export type Experience = { id: string; role_title: string; organization_name: string; description: string; period: string };
export type Skill = { id: string; skill_name: string; level: "Inicial" | "Intermedio" | "Avanzado"; evidence: "declared" | "supported" | "certified" };
export type Opportunity = { id: string; type: "employment" | "service"; title: string; description: string; location: string; skills: string[]; people_needed: number; publisher_id: string };
export type Reference = { id: string; relationship: string; message: string; status: "pending" | "accepted" | "declined"; public_profile_accepted: boolean };
export type Education = { id: string; institution: string; program: string; description: string; period: string; evidence_status: "declared" | "verified" };

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : null;
}
function stringField(row: Record<string, unknown>, key: string): string {
  const value = row[key];
  if (typeof value !== "string") throw new Error(`Dato inválido: ${key}`);
  return value;
}
function booleanField(row: Record<string, unknown>, key: string): boolean {
  const value = row[key];
  if (typeof value !== "boolean") throw new Error(`Dato inválido: ${key}`);
  return value;
}
function enumField<T extends string>(row: Record<string, unknown>, key: string, allowed: readonly T[]): T {
  const value = row[key];
  if (typeof value !== "string" || !allowed.includes(value as T)) throw new Error(`Valor inválido: ${key}`);
  return value as T;
}
function parseRows<T>(value: unknown, parser: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) throw new Error("La respuesta del servidor no es una lista válida.");
  return value.map(parser);
}
export function parseProfile(value: unknown): Profile | null {
  if (value === null) return null;
  const row = record(value); if (!row) throw new Error("Perfil inválido recibido del servidor.");
  return { id:stringField(row,"id"), full_name:stringField(row,"full_name"), headline:stringField(row,"headline"), location:stringField(row,"location"), bio:stringField(row,"bio"), is_public:booleanField(row,"is_public") };
}
export function parseRole(value: unknown): Role {
  const row=record(value); if(!row) throw new Error("Rol inválido recibido del servidor.");
  return enumField(row,"role",["worker","contractor","hirer"] as const);
}
export function parseExperience(value: unknown): Experience {
  const row=record(value); if(!row) throw new Error("Experiencia inválida recibido del servidor.");
  return {id:stringField(row,"id"),role_title:stringField(row,"role_title"),organization_name:stringField(row,"organization_name"),description:stringField(row,"description"),period:stringField(row,"period")};
}
export function parseSkill(value: unknown): Skill {
  const row=record(value); if(!row) throw new Error("Habilidad inválida recibida del servidor.");
  return {id:stringField(row,"id"),skill_name:stringField(row,"skill_name"),level:enumField(row,"level",["Inicial","Intermedio","Avanzado"] as const),evidence:enumField(row,"evidence",["declared","supported","certified"] as const)};
}
export function parseOpportunity(value: unknown): Opportunity {
  const row=record(value); if(!row) throw new Error("Oportunidad inválida recibida del servidor.");
  const skills=row.skills; if(!Array.isArray(skills)||!skills.every(x=>typeof x==="string")) throw new Error("Habilidades de oportunidad inválidas.");
  const people=row.people_needed; if(typeof people!=="number"||!Number.isInteger(people)) throw new Error("Cantidad de personas inválida.");
  return {id:stringField(row,"id"),type:enumField(row,"type",["employment","service"] as const),title:stringField(row,"title"),description:stringField(row,"description"),location:stringField(row,"location"),skills,people_needed:people,publisher_id:stringField(row,"publisher_id")};
}
export function parseReference(value: unknown): Reference {
  const row=record(value); if(!row) throw new Error("Referencia inválida recibida del servidor.");
  return {id:stringField(row,"id"),relationship:stringField(row,"relationship"),message:stringField(row,"message"),status:enumField(row,"status",["pending","accepted","declined"] as const),public_profile_accepted:booleanField(row,"public_profile_accepted")};
}
export function parseEducation(value: unknown): Education {
  const row=record(value); if(!row) throw new Error("Formación inválida recibida del servidor.");
  return {id:stringField(row,"id"),institution:stringField(row,"institution"),program:stringField(row,"program"),description:stringField(row,"description"),period:stringField(row,"period"),evidence_status:enumField(row,"evidence_status",["declared","verified"] as const)};
}
export const parseExperiences = (value: unknown) => parseRows(value, parseExperience);
export const parseSkills = (value: unknown) => parseRows(value, parseSkill);
export const parseOpportunities = (value: unknown) => parseRows(value, parseOpportunity);
export const parseReferences = (value: unknown) => parseRows(value, parseReference);
export const parseEducationList = (value: unknown) => parseRows(value, parseEducation);
export const parseRoles = (value: unknown): Role[] => parseRows(value, parseRole);
