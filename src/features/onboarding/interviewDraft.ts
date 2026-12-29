import { requireSupabase } from "../../lib/supabase";
import { normalizeAnswers, preview, type Answers } from "./adaptiveInterview";

const version = "adaptive-v1";
export type Draft = { owner: string; revision: number | null; answers: Answers; questionId: string; stage: "interview" | "review" };
const selection = "profile_id,revision,answers,question_id,stage";
export async function loadDraft(): Promise<Draft> {
  const client = requireSupabase();
  const { data: auth, error: authError } = await client.auth.getUser();
  if (authError || !auth.user) throw new Error("Iniciá sesión para recuperar tu entrevista.");
  const { data, error } = await client.from("worker_interview_drafts").select(selection)
    .eq("profile_id", auth.user.id).eq("script_version", version).maybeSingle();
  if (error) throw new Error("No pudimos recuperar tu borrador privado.");
  return data ? {
    owner: auth.user.id, revision: Number(data.revision), answers: normalizeAnswers(data.answers),
    questionId: data.question_id, stage: data.stage === "review" ? "review" : "interview",
  } : { owner: auth.user.id, revision: null, answers: {}, questionId: "oficio", stage: "interview" };
}

export async function saveDraft(draft: Draft): Promise<Draft> {
  const client = requireSupabase();
  const { data: auth, error: authError } = await client.auth.getUser();
  if (authError || auth.user?.id !== draft.owner) throw new Error("La sesión cambió. Volvé a iniciar sesión.");
  const answers = normalizeAnswers(draft.answers);
  const payload = {
    answers, question_id: draft.questionId, stage: draft.stage,
    introduction: Array.from(preview(answers).description).slice(0, 2000).join(""),
  };
  const result = draft.revision === null
    ? await client.from("worker_interview_drafts").insert({ ...payload, profile_id: draft.owner, script_version: version }).select(selection).single()
    : await client.from("worker_interview_drafts").update(payload)
      .eq("profile_id", draft.owner).eq("script_version", version).eq("revision", draft.revision).select(selection).maybeSingle();
  if (result.error?.code === "23505" || (!result.error && !result.data))
    throw new Error("El borrador cambió en otro dispositivo. Recuperá la última versión antes de seguir.");
  if (result.error || !result.data) throw new Error("No pudimos guardar el borrador. Tus cambios siguen en esta pantalla.");
  return { ...draft, answers, revision: Number(result.data.revision) };
}

export async function deleteDraft(draft: Draft): Promise<void> {
  if (draft.revision === null) return;
  const client = requireSupabase();
  const { data, error } = await client.auth.getUser();
  if (error || data.user?.id !== draft.owner) throw new Error("La sesión cambió. Volvé a iniciar sesión.");
  const result = await client.from("worker_interview_drafts").delete()
    .eq("profile_id", draft.owner).eq("script_version", version)
    .eq("revision", draft.revision).select("profile_id").maybeSingle();
  if (result.error) throw new Error("No pudimos borrar tu entrevista. Volvé a intentarlo.");
  if (!result.data) throw new Error("El borrador cambió. Recuperá la última versión antes de borrarlo.");
}
