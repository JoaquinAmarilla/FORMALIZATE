import { requireSupabase } from "../../lib/supabase";

export async function issueReference(input: {
  workerId: string;
  relationship: string;
  message: string;
}) {
  const client = requireSupabase();
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error("Iniciá sesión para emitir una referencia.");

  const { data, error } = await client.from("work_references").insert({
    worker_id: input.workerId,
    author_id: authData.user.id,
    relationship: input.relationship.trim(),
    message: input.message.trim()
  }).select().single();
  if (error) throw error;
  return data;
}

export async function respondToReference(referenceId: string, acceptedForPublication: boolean) {
  const { data, error } = await requireSupabase()
    .from("work_references")
    .update({
      status: acceptedForPublication ? "accepted" : "declined",
      public_profile_accepted: acceptedForPublication,
      responded_at: new Date().toISOString()
    })
    .eq("id", referenceId)
    .select()
    .single();
  if (error) throw error;
  return data;
}
