import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { supabase } from "../../../services/supabase";
import type { Role, Profile, Experience, Skill, Opportunity, Reference, Education } from "../../../app/types";

export function useWorkspaceData(userId: string | undefined, onProfileLoaded: (profile: Profile | null) => void) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [references, setReferences] = useState<Reference[]>([]);
  const [education, setEducation] = useState<Education[]>([]);
  const [applications, setApplications] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const loadRequestId = useRef(0);

  const loadData = useCallback(async (id: string) => {
    const requestId = ++loadRequestId.current;
    setLoading(true);
    try {
      const [p, r, e, s, o, refs, apps, edu] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
        supabase.from("profile_roles").select("role").eq("profile_id", id),
        supabase.from("experiences").select("id,role_title,organization_name,description,period").eq("profile_id", id).order("created_at", { ascending: false }),
        supabase.from("profile_skills").select("id,skill_name,level,evidence").eq("profile_id", id).order("created_at", { ascending: false }),
        supabase.from("opportunities").select("id,type,title,description,location,skills,people_needed,publisher_id").eq("status", "published").order("created_at", { ascending: false }).limit(40),
        supabase.from("work_references").select("id,relationship,message,status,public_profile_accepted").eq("worker_id", id).order("created_at", { ascending: false }),
        supabase.from("applications").select("opportunity_id").eq("applicant_id", id),
        supabase.from("profile_education").select("id,institution,program,description,period,evidence_status").eq("profile_id", id).order("created_at", { ascending: false }),
      ]);
      const error = [p.error, r.error, e.error, s.error, o.error, refs.error, apps.error, edu.error].find(Boolean);
      if (error) throw error;
      if (requestId !== loadRequestId.current) return null;
      const loadedProfile = p.data as Profile | null;
      setProfile(loadedProfile);
      onProfileLoaded(loadedProfile);
      setRoles((r.data ?? []).map((item: { role: Role }) => item.role));
      setExperiences((e.data ?? []) as Experience[]);
      setSkills((s.data ?? []) as Skill[]);
      setOpportunities((o.data ?? []) as Opportunity[]);
      setReferences((refs.data ?? []) as Reference[]);
      setApplications((apps.data ?? []).map((item: { opportunity_id: string }) => item.opportunity_id));
      setEducation((edu.data ?? []) as Education[]);
      return loadedProfile;
    } catch (error) {
      if (requestId === loadRequestId.current) {
        Alert.alert("No se pudieron cargar los datos", error instanceof Error ? error.message : "Intentá nuevamente.");
      }
      return null;
    } finally {
      if (requestId === loadRequestId.current) setLoading(false);
    }
  }, [onProfileLoaded]);

  useEffect(() => {
    if (userId) {
      void loadData(userId);
    } else {
      loadRequestId.current += 1;
      setLoading(false);
      setProfile(null); setRoles([]); setExperiences([]); setSkills([]);
      setOpportunities([]); setReferences([]); setApplications([]); setEducation([]);
    }
  }, [userId, loadData]);

  return { profile, setProfile, roles, setRoles, experiences, setExperiences, skills, setSkills, opportunities, setOpportunities, references, setReferences, education, setEducation, applications, setApplications, loading, loadData };
}
