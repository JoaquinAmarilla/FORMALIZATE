export type UserRole = "worker" | "contractor" | "hirer";
export type OpportunityType = "employment" | "service";
export type PriceMode = "public" | "quote";
export type ReferenceStatus = "pending" | "accepted" | "declined";

export interface Skill {
  id: string;
  name: string;
  level: "Inicial" | "Intermedio" | "Avanzado" | "aprendiendo" | "con ayuda" | "autónomo" | "enseña" | "Sin indicar";
  evidence: "declared" | "supported" | "certified";
}

export interface Experience {
  id: string;
  role: string;
  organization: string;
  description: string;
  period: string;
}

export interface ActivityPost {
  id: string;
  description?: string;
  mediaLabel?: string;
  createdAt: string;
}

export interface Reference {
  id: string;
  authorName: string;
  relationship: string;
  message: string;
  status: ReferenceStatus;
  publicProfileAccepted: boolean;
}

export interface ProfessionalProfile {
  id: string;
  fullName: string;
  headline: string;
  location: string;
  bio: string;
  roles: UserRole[];
  skills: Skill[];
  experiences: Experience[];
  activity: ActivityPost[];
  references: Reference[];
  phone: string;
}

export interface Opportunity {
  id: string;
  type: OpportunityType;
  title: string;
  description: string;
  location: string;
  skills: string[];
  peopleNeeded: number;
  publisher: string;
  priceMode?: PriceMode;
  publicPrice?: string;
  contactPhone: string;
}

