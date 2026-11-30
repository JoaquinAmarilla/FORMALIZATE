type Env = {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  FORMALIZAR: R2Bucket;
};

type AuthenticatedUser = { id: string };

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, apikey",
  "Access-Control-Max-Age": "86400",
};

function json(data: unknown, status = 200, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      ...Object.fromEntries(new Headers(headers).entries()),
    },
  });
}

function hasRequiredBindings(env: Env): boolean {
  return Boolean(env.SUPABASE_URL && env.SUPABASE_ANON_KEY && env.FORMALIZAR);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (!hasRequiredBindings(env)) {
      return json({ error: "Service configuration is incomplete" }, 503);
    }

    try {
      const url = new URL(request.url);
      const authorization = request.headers.get("Authorization") ?? "";
      const token = authorization.startsWith("Bearer ")
        ? authorization.slice("Bearer ".length)
        : "";
      const headers = (extra: Record<string, string> = {}): HeadersInit => ({
        apikey: env.SUPABASE_ANON_KEY,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        "Content-Type": "application/json",
        ...extra,
      });

      let user: AuthenticatedUser | null = null;
      if (token) {
        const authResponse = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
          headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` },
        });
        if (authResponse.ok) {
          const authPayload: unknown = await authResponse.json();
          if (typeof authPayload === "object" && authPayload !== null &&
              "id" in authPayload && typeof authPayload.id === "string") {
            user = { id: authPayload.id };
          }
        }
      }

      if (request.method === "POST" && url.pathname === "/upload") {
        if (!user) return json({ error: "Authentication required" }, 401);
        const form = await request.formData();
        const file = form.get("file");
        const experienceId = form.get("experience_id");
        const caption = String(form.get("caption") ?? "").slice(0, 500);
        const visibility = form.get("visibility") === "public" ? "public" : "private";

        if (!(file instanceof File) || typeof experienceId !== "string" || !experienceId.trim()) {
          return json({ error: "file and experience_id are required" }, 400);
        }
        if (!/^[0-9a-fA-F-]{36}$/.test(experienceId)) {
          return json({ error: "Invalid experience_id" }, 400);
        }
        const allowedTypes: Record<string, string> = {
          "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
        };
        const extension = allowedTypes[file.type];
        if (!extension) return json({ error: "Only JPG, PNG and WebP images are allowed" }, 415);
        if (file.size < 1 || file.size > 5 * 1024 * 1024) {
          return json({ error: "Maximum file size is 5 MB" }, 413);
        }

        const experienceResponse = await fetch(
          `${env.SUPABASE_URL}/rest/v1/experiences?id=eq.${encodeURIComponent(experienceId)}&profile_id=eq.${encodeURIComponent(user.id)}&select=id`,
          { headers: headers() },
        );
        if (!experienceResponse.ok) return json({ error: "Could not validate experience ownership" }, 502);
        const experienceRows: unknown = await experienceResponse.json();
        if (!Array.isArray(experienceRows) || experienceRows.length === 0) {
          return json({ error: "Experience not found or not owned by this user" }, 403);
        }

        const storagePath = `${user.id}/${experienceId}/${crypto.randomUUID()}.${extension}`;
        await env.FORMALIZAR.put(storagePath, file.stream(), {
          httpMetadata: { contentType: file.type },
          customMetadata: { owner: user.id, experience_id: experienceId },
        });
        const metadataResponse = await fetch(`${env.SUPABASE_URL}/rest/v1/experience_media`, {
          method: "POST",
          headers: headers({ Prefer: "return=representation" }),
          body: JSON.stringify({
            experience_id: experienceId, storage_path: storagePath,
            caption: caption || null, visibility,
          }),
        });

        if (!metadataResponse.ok) {
          try {
            await env.FORMALIZAR.delete(storagePath);
          } catch (cleanupError) {
            console.error("R2 cleanup failed after metadata insert error", {
              operation: "upload_cleanup", experienceId,
              error: cleanupError instanceof Error ? cleanupError.message : "Unknown error",
            });
          }
          const conflict = metadataResponse.status === 400 || metadataResponse.status === 409;
          return json({ error: conflict
            ? "This experience already has 10 photos or the upload is invalid"
            : "Could not save media metadata" }, conflict ? 409 : 502);
        }

        const metadataPayload: unknown = await metadataResponse.json();
        const firstRecord = Array.isArray(metadataPayload) ? metadataPayload[0] : null;
        return json({ media: firstRecord ?? null }, 201);
      }

      const mediaMatch = url.pathname.match(/^\/media\/([0-9a-fA-F-]{36})$/);
      if (mediaMatch && request.method === "GET") {
        const metadataResponse = await fetch(
          `${env.SUPABASE_URL}/rest/v1/experience_media?id=eq.${encodeURIComponent(mediaMatch[1])}&select=id,storage_path,visibility`,
          { headers: headers() },
        );
        if (!metadataResponse.ok) return json({ error: "Could not retrieve media metadata" }, 502);
        const rows: unknown = await metadataResponse.json();
        if (!Array.isArray(rows) || rows.length === 0) {
          return json({ error: "Media not found or access denied" }, 404);
        }
        const record = rows[0] as { storage_path?: unknown; visibility?: unknown };
        if (typeof record.storage_path !== "string") return json({ error: "Media metadata is invalid" }, 502);
        const object = await env.FORMALIZAR.get(record.storage_path);
        if (!object) return json({ error: "Stored object not found" }, 404);
        const responseHeaders = new Headers(CORS_HEADERS);
        object.writeHttpMetadata(responseHeaders);
        responseHeaders.set("Cache-Control",
          record.visibility === "public" ? "public, max-age=300" : "private, no-store");
        responseHeaders.set("X-Content-Type-Options", "nosniff");
        return new Response(object.body, { headers: responseHeaders });
      }

      if (mediaMatch && request.method === "DELETE") {
        if (!user) return json({ error: "Authentication required" }, 401);
        const metadataResponse = await fetch(
          `${env.SUPABASE_URL}/rest/v1/experience_media?id=eq.${encodeURIComponent(mediaMatch[1])}&select=id,storage_path`,
          { headers: headers() },
        );
        if (!metadataResponse.ok) return json({ error: "Could not retrieve media metadata" }, 502);
        const rows: unknown = await metadataResponse.json();
        if (!Array.isArray(rows) || rows.length === 0) {
          return json({ error: "Media not found or access denied" }, 404);
        }
        const record = rows[0] as { storage_path?: unknown };
        if (typeof record.storage_path !== "string") return json({ error: "Media metadata is invalid" }, 502);
        const deleteResponse = await fetch(
          `${env.SUPABASE_URL}/rest/v1/experience_media?id=eq.${encodeURIComponent(mediaMatch[1])}`,
          { method: "DELETE", headers: headers({ Prefer: "return=minimal" }) },
        );
        if (!deleteResponse.ok) return json({ error: "Could not delete media metadata" }, 502);
        try {
          await env.FORMALIZAR.delete(record.storage_path);
        } catch (cleanupError) {
          console.error("R2 object cleanup failed after metadata deletion", {
            operation: "delete_cleanup", mediaId: mediaMatch[1],
            error: cleanupError instanceof Error ? cleanupError.message : "Unknown error",
          });
          return json({ deleted: true, storageCleanupPending: true }, 202);
        }
        return json({ deleted: true });
      }
      return json({ error: "Not found" }, 404);
    } catch (error) {
      console.error("Unhandled request failure", {
        operation: "request", method: request.method,
        error: error instanceof Error ? error.message : "Unknown error",
      });
      return json({ error: "An unexpected service error occurred" }, 500);
    }
  },
};
