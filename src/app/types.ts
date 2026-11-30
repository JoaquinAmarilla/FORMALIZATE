export type Role = "worker" | "contractor" | "hirer";
export type Tab = "Inicio" | "Experiencia" | "Habilidades" | "Formación" | "Oportunidades" | "Referencias";
export type Profile = { id: string; full_name: string; headline: string; location: string; bio: string; is_public: boolean };
export type Experience = { id: string; role_title: string; organization_name: string; description: string; period: string };
export type Skill = { id: string; skill_name: string; level: string; evidence: string };
export type Opportunity = { id: string; type: "employment" | "service"; title: string; description: string; location: string; skills: string[]; people_needed: number; publisher_id: string };
export type Reference = { id: string; relationship: string; message: string; status: string; public_profile_accepted: boolean };
export type Education = { id: string; institution: string; program: string; description: string; period: string; evidence_status: string };
