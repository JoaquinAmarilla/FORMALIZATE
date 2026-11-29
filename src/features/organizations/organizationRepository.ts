import { requireSupabase } from "../../lib/supabase";

export interface CreateOrganizationInput {
  name: string;
  organizationType?: "company" | "independent_team" | "institution";
  description?: string;
  location?: string;
}

export async function createOrganization(input: CreateOrganizationInput) {
  const client = requireSupabase();
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error("Iniciá sesión para crear una organización.");

  const { data, error } = await client.from("organizations").insert({
    name: input.name.trim(),
    organization_type: input.organizationType ?? "company",
    description: input.description?.trim() ?? "",
    location: input.location?.trim() ?? "",
    created_by: authData.user.id
  }).select().single();

  if (error) throw error;
  // The database trigger grants the creator the owner role.
  return data;
}

export async function listMyOrganizations() {
  const { data, error } = await requireSupabase()
    .from("organizations")
    .select("id, name, organization_type, description, location, created_at, organization_members!inner(profile_id, member_role)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function addOrganizationMember(organizationId: string, profileId: string, role: "admin" | "member" = "member") {
  const { data, error } = await requireSupabase()
    .from("organization_members")
    .insert({
      organization_id: organizationId,
      profile_id: profileId,
      member_role: role
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}
