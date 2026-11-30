import { supabase } from "./supabase";
import { parseProfile, parseExperience, parseSkill, parseEducation, parseOpportunity } from "../app/types";
import type { Role, Profile, Experience, Skill, Opportunity, Education } from "../app/types";

function unwrap<T>(data: T | null, error: { message: string } | null): T {
  if (error) throw new Error(error.message);
  if (data === null) throw new Error("La operación no devolvió datos.");
  return data;
}

export async function ensureUserProfile(userId: string, name: string) {
  const { error } = await supabase.from("profiles").upsert({ id: userId, full_name: name }, { onConflict: "id" });
  if (error) throw new Error(error.message);
}

export async function setUserRole(userId: string, role: Role, enabled: boolean) {
  if (enabled) {
    const { error } = await supabase.from("profile_roles").insert({ profile_id: userId, role });
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from("profile_roles").delete().eq("profile_id", userId).eq("role", role);
    if (error) throw new Error(error.message);
  }
}

export async function saveUserProfile(input: { id: string; full_name: string; headline: string; location: string; bio: string; is_public: boolean }): Promise<Profile> {
  const { data, error } = await supabase.from("profiles").upsert(input).select("id,full_name,headline,location,bio,is_public").single();
  return parseProfile(unwrap(data as unknown, error)) as Profile;
}

export async function setUserProfileVisibility(userId: string, isPublic: boolean): Promise<Profile> {
  const { data, error } = await supabase.from("profiles").update({ is_public: isPublic }).eq("id", userId).select("id,full_name,headline,location,bio,is_public").single();
  return parseProfile(unwrap(data as unknown, error)) as Profile;
}

export async function createExperience(input: { profile_id: string; role_title: string; organization_name: string; description: string; period: string }): Promise<Experience> {
  const { data, error } = await supabase.from("experiences").insert(input).select("id,role_title,organization_name,description,period").single();
  return parseExperience(unwrap(data as unknown, error));
}

export async function createSkill(input: { profile_id: string; skill_name: string; level: string }): Promise<Skill> {
  const { data, error } = await supabase.from("profile_skills").insert({ ...input, evidence: "declared" }).select("id,skill_name,level,evidence").single();
  return parseSkill(unwrap(data as unknown, error));
}

export async function createEducation(input: { profile_id: string; program: string; institution: string; period: string; description: string }): Promise<Education> {
  const { data, error } = await supabase.from("profile_education").insert({ ...input, evidence_status: "declared" }).select("id,institution,program,description,period,evidence_status").single();
  return parseEducation(unwrap(data as unknown, error));
}

export async function createOpportunity(input: { publisher_id: string; type: "employment" | "service"; title: string; description: string; location: string; skills: string[]; people_needed: number }): Promise<Opportunity> {
  const { data, error } = await supabase.from("opportunities").insert({ ...input, organization_id: null, status: "published" }).select("id,type,title,description,location,skills,people_needed,publisher_id").single();
  return parseOpportunity(unwrap(data as unknown, error));
}

export async function createApplication(opportunityId: string, applicantId: string, message: string) {
  const { error } = await supabase.from("applications").insert({ opportunity_id: opportunityId, applicant_id: applicantId, message });
  if (error) throw new Error(error.message);
}

export async function updateReferencePublication(referenceId: string, accepted: boolean) {
  const { error } = await supabase.from("work_references").update({ public_profile_accepted: accepted, status: accepted ? "accepted" : "declined" }).eq("id", referenceId);
  if (error) throw new Error(error.message);
}
