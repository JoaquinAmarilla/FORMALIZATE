import type { EmailOtpType } from "@supabase/supabase-js";
import { requireSupabase } from "../../lib/supabase";

function readParams(url: string) {
  const parsed = new URL(url);
  const query = new URLSearchParams(parsed.search);
  const fragment = new URLSearchParams(parsed.hash.replace(/^#/, ""));
  return {
    get: (key: string) => query.get(key) ?? fragment.get(key),
  };
}

export async function handleAuthDeepLink(url: string) {
  if (!url.startsWith("formalizate://auth/callback")) return false;

  const params = readParams(url);
  const errorDescription = params.get("error_description") ?? params.get("error");
  if (errorDescription) throw new Error(decodeURIComponent(errorDescription.replace(/\+/g, " ")));

  const tokenHash = params.get("token_hash");
  const type = params.get("type");
  if (tokenHash && type) {
    const { error } = await requireSupabase().auth.verifyOtp({
      token_hash: tokenHash,
      type: type as EmailOtpType,
    });
    if (error) throw error;
    return true;
  }

  const accessToken = params.get("access_token");
  const refreshToken = params.get("refresh_token");
  if (accessToken && refreshToken) {
    const { error } = await requireSupabase().auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (error) throw error;
    return true;
  }

  throw new Error("El enlace llegó a Formalizate, pero no contiene los datos de verificación esperados. Solicitá un nuevo correo.");
}
