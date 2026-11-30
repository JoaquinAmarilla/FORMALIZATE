import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../../../services/supabase";

export function useAuthSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    let mounted = true;
    let authEventVersion = 0;
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      authEventVersion += 1;
      if (mounted) setSession(next);
    });
    const versionAtRequest = authEventVersion;

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted || authEventVersion !== versionAtRequest) return;
      if (error) throw error;
      setSession(data.session);
    }).catch(() => {
      if (mounted && authEventVersion === versionAtRequest) setSession(null);
    }).finally(() => {
      if (mounted) setBooting(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  return { session, booting };
}
