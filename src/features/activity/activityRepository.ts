import { requireSupabase } from "../../lib/supabase";

export async function publishActivity(description: string) {
  const client = requireSupabase();
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error("Iniciá sesión para publicar actividad.");

  const { data, error } = await client.from("activity_posts").insert({
    profile_id: authData.user.id,
    description: description.trim()
  }).select().single();
  if (error) throw error;
  return data;
}

export async function uploadProfileMedia(uri: string, fileName: string, contentType: string) {
  const client = requireSupabase();
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error("Iniciá sesión para cargar archivos.");

  const response = await fetch(uri);
  if (!response.ok) throw new Error("No se pudo leer el archivo seleccionado.");
  const file = await response.blob();
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${authData.user.id}/${Date.now()}-${safeName}`;

  const { data, error } = await client.storage
    .from("profile-media")
    .upload(path, file, { contentType, upsert: false });
  if (error) throw error;
  return data;
}
