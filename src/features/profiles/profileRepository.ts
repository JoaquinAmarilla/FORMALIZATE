import { requireSupabase } from "../../lib/supabase";
import type { UserRole } from "../../domain/types";

export interface ProfileInput {
  fullName: string;
  headline?: string;
  location?: string;
  bio?: string;
  phone?: string;
  isPublic?: boolean;
}

export async function saveMyProfile(input: ProfileInput) {
  const client = requireSupabase();
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error("Iniciá sesión para guardar tu perfil.");

  const userId = authData.user.id;
  const { error: profileError } = await client.from("profiles").upsert({
    id: userId,
    full_name: input.fullName.trim(),
    headline: input.headline?.trim() ?? "",
    location: input.location?.trim() ?? "",
    bio: input.bio?.trim() ?? "",
    is_public: input.isPublic ?? false
  });
  if (profileError) throw profileError;

  if (input.phone !== undefined) {
    const { error } = await client.from("profile_private").upsert({
      profile_id: userId,
      phone: input.phone.trim() || null
    });
    if (error) throw error;
  }
  return userId;
}

export async function setMyRoles(roles: UserRole[]) {
  const client = requireSupabase();
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error("Iniciá sesión para configurar tus roles.");

  const { error: deleteError } = await client
    .from("profile_roles")
    .delete()
    .eq("profile_id", authData.user.id);
  if (deleteError) throw deleteError;

  if (roles.length) {
    const { error } = await client.from("profile_roles").insert(
      roles.map(role => ({ profile_id: authData.user.id, role }))
    );
    if (error) throw error;
  }
}

export async function getPublicProfile(profileId: string) {
  const { data, error } = await requireSupabase()
    .from("profiles")
    .select("id, full_name, headline, location, bio, is_public, profile_roles(role), profile_skills(id, skill_name, level, evidence), experiences(id, role_title, organization_name, description, period), activity_posts(id, description, created_at), work_references(id, author_id, relationship, message, status, public_profile_accepted, created_at)")
    .eq("id", profileId)
    .eq("is_public", true)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function addProfileSkill(skillName: string, level: "Inicial" | "Intermedio" | "Avanzado") {
  const client = requireSupabase();
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error("Iniciá sesión para agregar habilidades.");

  const { error } = await client.from("profile_skills").insert({
    profile_id: authData.user.id,
    skill_name: skillName.trim(),
    level,
    evidence: "declared"
  });
  if (error) throw error;
}
