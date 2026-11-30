import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { fetchWorkspaceRecords } from "../../../services/workspaceQueries";
import { parseProfile, parseRoles, parseExperiences, parseSkills, parseOpportunities, parseReferences, parseEducationList } from "../../../app/types";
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
      const records = await fetchWorkspaceRecords(id);
      if (requestId !== loadRequestId.current) return null;
      const loadedProfile = parseProfile(records.profile);
      const loadedRoles = parseRoles(records.roles);
      const loadedExperiences = parseExperiences(records.experiences);
      const loadedSkills = parseSkills(records.skills);
      const loadedOpportunities = parseOpportunities(records.opportunities);
      const loadedReferences = parseReferences(records.references);
      const loadedEducation = parseEducationList(records.education);
      if (!Array.isArray(records.applications)) throw new Error("Postulaciones inválidas recibidas del servidor.");
      const loadedApplications = records.applications.map((item: unknown) => {
        if (typeof item !== "object" || item === null || !("opportunity_id" in item) || typeof item.opportunity_id !== "string") throw new Error("Postulación inválida recibida del servidor.");
        return item.opportunity_id;
      });
      if (requestId !== loadRequestId.current) return null;
      setProfile(loadedProfile);
      onProfileLoaded(loadedProfile);
      setRoles(loadedRoles);
      setExperiences(loadedExperiences);
      setSkills(loadedSkills);
      setOpportunities(loadedOpportunities);
      setReferences(loadedReferences);
      setApplications(loadedApplications);
      setEducation(loadedEducation);
      return loadedProfile;
    } catch (error) {
      if (requestId === loadRequestId.current) Alert.alert("No se pudieron cargar los datos", error instanceof Error ? error.message : "Intentá nuevamente.");
      return null;
    } finally {
      if (requestId === loadRequestId.current) setLoading(false);
    }
  }, [onProfileLoaded]);

  useEffect(() => {
    if (userId) void loadData(userId);
    else {
      loadRequestId.current += 1;
      setLoading(false);
      setProfile(null); setRoles([]); setExperiences([]); setSkills([]);
      setOpportunities([]); setReferences([]); setApplications([]); setEducation([]);
    }
  }, [userId, loadData]);

  return { profile, setProfile, roles, setRoles, experiences, setExperiences, skills, setSkills, opportunities, setOpportunities, references, setReferences, education, setEducation, applications, setApplications, loading, loadData };
}
