# Supabase client

The client is intentionally nullable until the local Expo environment has both public Supabase variables configured. Import `requireSupabase()` from app services to fail with a clear configuration message rather than silently falling back to demo data.

Only the Supabase publishable/anon key belongs in the mobile app. Never expose the service-role key.
