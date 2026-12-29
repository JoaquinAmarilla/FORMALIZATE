import type { SupabaseClient } from "@supabase/supabase-js";
import type { UserRole } from "../../domain/types";

const fields = "id,full_name,headline,is_public";
const allowed = new Set<UserRole>(["worker", "contractor", "hirer"]);

async function checkOwner(db: SupabaseClient, owner: string) {
  const { data, error } = await db.auth.getUser();
  if (error || !owner || data.user?.id !== owner) throw new Error("session");
}

export async function readProfile(db: SupabaseClient, owner: string) {
  await checkOwner(db, owner);
  const [row, memberships] = await Promise.all([
    db.from("profiles").select(fields).eq("id", owner).single(),
    db.from("profile_roles").select("role").eq("profile_id", owner).order("created_at")
  ]);
  if (row.error || row.data?.id !== owner || memberships.error || !memberships.data) throw new Error("profile");
  const roles: UserRole[] = [];
  for (const { role } of memberships.data) {
    if (allowed.has(role) && !roles.includes(role)) roles.push(role);
  }
  return { fullName: String(row.data.full_name ?? ""), headline: String(row.data.headline ?? ""),
    isPublic: row.data.is_public === true, roles };
}

export async function saveProfile(db: SupabaseClient, owner: string, name: string, headline: string, role: UserRole) {
  if (!name.trim() || !allowed.has(role)) throw new Error("invalid profile");
  await checkOwner(db, owner);
  const profile = await db.from("profiles").update({
    full_name: name.trim(), headline: headline.trim()
  }).eq("id", owner).select("id").single();
  if (profile.error || profile.data?.id !== owner) throw new Error("profile");
  const membership = await db.from("profile_roles").upsert(
    { profile_id: owner, role }, { onConflict: "profile_id,role", ignoreDuplicates: true });
  if (membership.error) throw new Error("role");
  const saved = await readProfile(db, owner);
  if (!saved.roles.includes(role)) throw new Error("role");
  return saved;
}
