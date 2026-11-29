import { requireSupabase } from "../../lib/supabase";
import type { OpportunityType, PriceMode } from "../../domain/types";

export interface CreateOpportunityInput {
  type: OpportunityType;
  title: string;
  description: string;
  location: string;
  skills: string[];
  peopleNeeded: number;
  organizationId?: string;
  priceMode?: PriceMode;
  publicPrice?: string;
  contactPhone?: string;
}

export async function publishOpportunity(input: CreateOpportunityInput) {
  const client = requireSupabase();
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error("Iniciá sesión para publicar una oportunidad.");

  const { data, error } = await client.from("opportunities").insert({
    publisher_id: authData.user.id,
    organization_id: input.organizationId ?? null,
    type: input.type,
    status: "published",
    title: input.title.trim(),
    description: input.description.trim(),
    location: input.location.trim(),
    skills: input.skills.map(skill => skill.trim()).filter(Boolean),
    people_needed: Math.max(1, Math.floor(input.peopleNeeded)),
    price_mode: input.type === "service" ? input.priceMode ?? "quote" : null,
    public_price: input.type === "service" && input.priceMode === "public" ? input.publicPrice?.trim() : null,
    contact_phone: input.contactPhone?.trim() || null
  }).select().single();

  if (error) throw error;
  return data;
}

export async function listPublishedOpportunities(type?: OpportunityType) {
  let query = requireSupabase()
    .from("opportunities")
    .select("id, publisher_id, organization_id, type, title, description, location, skills, people_needed, price_mode, public_price, contact_phone, created_at")
    .eq("status", "published")
    .order("created_at", { ascending: false });

  if (type) query = query.eq("type", type);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function applyToOpportunity(opportunityId: string, message = "") {
  const client = requireSupabase();
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error("Iniciá sesión para postularte.");

  const { data, error } = await client.from("applications").insert({
    opportunity_id: opportunityId,
    applicant_id: authData.user.id,
    message: message.trim()
  }).select().single();
  if (error) throw error;
  return data;
}

export async function updateApplicationStatus(applicationId: string, status: "reviewing" | "contacted" | "accepted" | "rejected" | "withdrawn") {
  const { data, error } = await requireSupabase()
    .from("applications")
    .update({ status })
    .eq("id", applicationId)
    .select()
    .single();
  if (error) throw error;
  return data;
}
