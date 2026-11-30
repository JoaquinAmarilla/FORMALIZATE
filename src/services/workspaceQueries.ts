import { supabase } from "./supabase";

export async function fetchWorkspaceRecords(userId: string) {
  const [profile, roles, experiences, skills, opportunities, references, applications, education] = await Promise.all([
    supabase.from("profiles").select("id,full_name,headline,location,bio,is_public").eq("id", userId).maybeSingle(),
    supabase.from("profile_roles").select("role").eq("profile_id", userId),
    supabase.from("experiences").select("id,role_title,organization_name,description,period").eq("profile_id", userId).order("created_at", { ascending: false }),
    supabase.from("profile_skills").select("id,skill_name,level,evidence").eq("profile_id", userId).order("created_at", { ascending: false }),
    supabase.from("opportunities").select("id,type,title,description,location,skills,people_needed,publisher_id").eq("status", "published").order("created_at", { ascending: false }).limit(40),
    supabase.from("work_references").select("id,relationship,message,status,public_profile_accepted").eq("worker_id", userId).order("created_at", { ascending: false }),
    supabase.from("applications").select("opportunity_id").eq("applicant_id", userId),
    supabase.from("profile_education").select("id,institution,program,description,period,evidence_status").eq("profile_id", userId).order("created_at", { ascending: false }),
  ]);
  const error = [profile.error, roles.error, experiences.error, skills.error, opportunities.error, references.error, applications.error, education.error].find(Boolean);
  if (error) throw new Error(error.message);
  return {
    profile: profile.data as unknown,
    roles: roles.data as unknown,
    experiences: experiences.data as unknown,
    skills: skills.data as unknown,
    opportunities: opportunities.data as unknown,
    references: references.data as unknown,
    applications: applications.data as unknown,
    education: education.data as unknown,
  };
}
