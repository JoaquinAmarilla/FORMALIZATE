#!/usr/bin/env node

/**
 * End-to-end checks for the authenticated experience-photo API.
 *
 * Required environment:
 *   SUPABASE_URL, SUPABASE_ANON_KEY, OWNER_EMAIL, OWNER_PASSWORD,
 *   OWNER_EXPERIENCE_ID, OTHER_EMAIL, OTHER_PASSWORD
 *   EXPERIENCE_MEDIA_API_URL, EXPERIENCE_MEDIA_TEST_ISOLATED=1
 * Both endpoints must be local loopback HTTP origins. Run the Worker with
 * local R2 storage and local Supabase bindings; never use remote bindings.
 *
 * Use a dedicated owner experience with no existing photos. The script uploads
 * temporary objects and removes every object it creates, including on failure.
 */

if (process.env.EXPERIENCE_MEDIA_TEST_ISOLATED !== "1") {
  throw new Error("Explicit local test isolation required");
}
const supabaseUrl = localOrigin("SUPABASE_URL");
const anonKey = required("SUPABASE_ANON_KEY");
const ownerExperienceId = required("OWNER_EXPERIENCE_ID");
const apiUrl = localOrigin("EXPERIENCE_MEDIA_API_URL");

const checks = [];
const createdMediaIds = [];
const png = Uint8Array.from(
  atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p6cAAAAASUVORK5CYII="),
  (character) => character.charCodeAt(0),
);

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function localOrigin(name) {
  const url = new URL(required(name));
  if (url.protocol !== "http:" || !["127.0.0.1", "[::1]"].includes(url.hostname) ||
      url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error(name + " must be an explicit local loopback HTTP origin");
  }
  return url.origin;
}

function check(name, condition, details = "") {
  if (!condition) {
    throw new Error(`${name} failed${details ? `: ${details}` : ""}`);
  }
  checks.push(name);
  console.log(`PASS ${name}`);
}

function isolatedFetch(url, options) {
  return fetch(url, { ...options, redirect: "error" });
}

async function signIn(email, password) {
  const response = await isolatedFetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: anonKey, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload.access_token) {
    throw new Error(`Supabase sign-in failed (HTTP ${response.status})`);
  }
  return payload.access_token;
}

function photoForm(experienceId, bytes = png, type = "image/png") {
  const form = new FormData();
  form.set("experience_id", experienceId);
  form.set("visibility", "private");
  form.set("file", new Blob([bytes], { type }), "integration.png");
  return form;
}

async function upload(token, experienceId, bytes = png, type = "image/png") {
  return isolatedFetch(`${apiUrl}/upload`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: photoForm(experienceId, bytes, type),
  });
}

async function apiRequest(token, mediaId, method) {
  return isolatedFetch(`${apiUrl}/media/${encodeURIComponent(mediaId)}`, {
    method,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

async function listOwnerMedia(token) {
  const url = new URL(`${supabaseUrl}/rest/v1/experience_media`);
  url.searchParams.set("experience_id", `eq.${ownerExperienceId}`);
  url.searchParams.set("select", "id");
  const response = await isolatedFetch(url, {
    headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(`Could not inspect photo count (HTTP ${response.status})`);
  }
  return response.json();
}

async function main() {
  const [ownerToken, otherToken] = await Promise.all([
    signIn(required("OWNER_EMAIL"), required("OWNER_PASSWORD")),
    signIn(required("OTHER_EMAIL"), required("OTHER_PASSWORD")),
  ]);

  const startingMedia = await listOwnerMedia(ownerToken);
  if (startingMedia.length !== 0) {
    throw new Error(
      `OWNER_EXPERIENCE_ID must be dedicated and empty; found ${startingMedia.length} existing photo(s)`,
    );
  }

  const unauthenticatedUpload = await upload(null, ownerExperienceId);
  check("upload requires authentication", unauthenticatedUpload.status === 401,
    `received HTTP ${unauthenticatedUpload.status}`);

  const expiredSessionUpload = await upload("invalid.expired.session", ownerExperienceId);
  check("expired or invalid session is rejected", expiredSessionUpload.status === 401,
    `received HTTP ${expiredSessionUpload.status}`);

  const wrongOwnerUpload = await upload(otherToken, ownerExperienceId);
  check("upload requires experience ownership", wrongOwnerUpload.status === 403,
    `received HTTP ${wrongOwnerUpload.status}`);

  const unsupportedType = await upload(ownerToken, ownerExperienceId, png, "image/gif");
  check("unsupported image type is rejected", unsupportedType.status === 415,
    `received HTTP ${unsupportedType.status}`);

  const oversized = await upload(
    ownerToken,
    ownerExperienceId,
    new Uint8Array(5 * 1024 * 1024 + 1),
    "image/png",
  );
  check("images over 5 MB are rejected", oversized.status === 413,
    `received HTTP ${oversized.status}`);

  const firstUpload = await upload(ownerToken, ownerExperienceId);
  const firstPayload = await firstUpload.json().catch(() => ({}));
  check("owner can upload a private photo", firstUpload.status === 201 && firstPayload.media?.id,
    `received HTTP ${firstUpload.status}`);
  createdMediaIds.push(firstPayload.media.id);
  const firstId = firstPayload.media.id;

  const ownerRead = await apiRequest(ownerToken, firstId, "GET");
  check("owner can read the uploaded photo", ownerRead.status === 200,
    `received HTTP ${ownerRead.status}`);
  check("photo is served as a PNG", ownerRead.headers.get("Content-Type")?.includes("image/png"));
  check("private photo responses are not cached", ownerRead.headers.get("Cache-Control") === "private, no-store");
  await ownerRead.arrayBuffer();

  const otherRead = await apiRequest(otherToken, firstId, "GET");
  check("another account cannot read a private photo", otherRead.status === 404,
    `received HTTP ${otherRead.status}`);

  const otherDelete = await apiRequest(otherToken, firstId, "DELETE");
  check("another account cannot delete the photo", otherDelete.status === 404,
    `received HTTP ${otherDelete.status}`);

  const remainingSlots = 10 - createdMediaIds.length;
  for (let index = 0; index < remainingSlots; index += 1) {
    const response = await upload(ownerToken, ownerExperienceId);
    const payload = await response.json().catch(() => ({}));
    check(`owner can upload photo ${index + 2} of 10`, response.status === 201 && payload.media?.id,
      `received HTTP ${response.status}`);
    createdMediaIds.push(payload.media.id);
  }

  const eleventhPhoto = await upload(ownerToken, ownerExperienceId);
  check("eleventh photo is rejected", eleventhPhoto.status === 409,
    `received HTTP ${eleventhPhoto.status}`);

  const ownerDelete = await apiRequest(ownerToken, firstId, "DELETE");
  check("owner can delete a photo", ownerDelete.ok,
    `received HTTP ${ownerDelete.status}`);
  createdMediaIds.splice(createdMediaIds.indexOf(firstId), 1);

  const deletedRead = await apiRequest(ownerToken, firstId, "GET");
  check("deleted photo is no longer readable", deletedRead.status === 404,
    `received HTTP ${deletedRead.status}`);
}

try {
  await main();
} catch (error) {
  console.error(`FAIL ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  const cleanupToken = createdMediaIds.length > 0 && process.env.OWNER_EMAIL && process.env.OWNER_PASSWORD
    ? await signIn(process.env.OWNER_EMAIL, process.env.OWNER_PASSWORD).catch(() => null)
    : null;
  if (cleanupToken) {
    for (const mediaId of createdMediaIds.reverse()) {
      const response = await apiRequest(cleanupToken, mediaId, "DELETE").catch(() => null);
      if (!response || (!response.ok && response.status !== 404)) {
        console.error(`CLEANUP WARNING media ${mediaId}: ${response ? `HTTP ${response.status}` : "network request failed"}`);
        process.exitCode = 1;
      }
    }
  } else if (createdMediaIds.length > 0) {
    console.error("CLEANUP WARNING: could not sign in to remove temporary photos");
    process.exitCode = 1;
  }
  console.log(`Completed ${checks.length} integration checks.`);
}

