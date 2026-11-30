import * as Linking from "expo-linking";
import { requireSupabase } from "../../lib/supabase";

export const AUTH_REDIRECT_URL = Linking.createURL("auth/callback", {
  scheme: "formalizate",
});

export async function signUpWithEmail(email: string, password: string, fullName: string) {
  const { data, error } = await requireSupabase().auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: {
      data: { full_name: fullName.trim() },
      emailRedirectTo: AUTH_REDIRECT_URL,
    },
  });
  if (error) throw error;
  return data;
}

export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await requireSupabase().auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) throw error;
  return data;
}

export async function resendConfirmation(email: string) {
  const { error } = await requireSupabase().auth.resend({
    type: "signup",
    email: email.trim().toLowerCase(),
    options: { emailRedirectTo: AUTH_REDIRECT_URL },
  });
  if (error) throw error;
}
