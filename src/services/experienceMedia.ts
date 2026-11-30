import type { ImagePickerAsset } from "expo-image-picker";

export const EXPERIENCE_MEDIA_API_URL =
  "https://formalizate-r2-api.formalizate-api.workers.dev";
export const MAX_EXPERIENCE_PHOTO_SIZE_BYTES = 5 * 1024 * 1024;

export type ExperienceMedia = {
  id: string;
  experience_id: string;
  storage_path: string;
  caption: string | null;
  visibility: "public" | "private";
  created_at: string;
};

export type SupabaseSessionProvider = {
  auth: {
    getSession: () => Promise<{
      data: {
        session: { access_token: string } | null;
      };
      error: { message: string } | null;
    }>;
  };
};

async function getAccessToken(client: SupabaseSessionProvider) {
  const { data, error } = await client.auth.getSession();

  if (error) throw new Error(error.message);
  if (!data.session?.access_token) {
    throw new Error("Iniciá sesión para administrar las fotos de tu experiencia.");
  }

  return data.session.access_token;
}

async function readApiError(response: Response) {
  const payload = (await response.json().catch(() => null)) as
    | { error?: string }
    | null;

  return payload?.error ?? `La operación falló (HTTP ${response.status}).`;
}

export function getExperienceMediaUrl(mediaId: string) {
  return `${EXPERIENCE_MEDIA_API_URL}/media/${encodeURIComponent(mediaId)}`;
}

export async function uploadExperiencePhoto(
  client: SupabaseSessionProvider,
  experienceId: string,
  asset: ImagePickerAsset,
): Promise<ExperienceMedia> {
  if (!experienceId) {
    throw new Error("La experiencia debe estar guardada antes de adjuntar fotos.");
  }

  const mimeType = asset.mimeType ?? "image/jpeg";
  if (
    asset.fileSize !== undefined &&
    asset.fileSize > MAX_EXPERIENCE_PHOTO_SIZE_BYTES
  ) {
    throw new Error("Cada foto debe pesar 5 MB o menos.");
  }
  if (!["image/jpeg", "image/png", "image/webp"].includes(mimeType)) {
    throw new Error("La foto debe estar en formato JPG, PNG o WebP.");
  }

  const accessToken = await getAccessToken(client);
  const fileResponse = await fetch(asset.uri);

  if (!fileResponse.ok) {
    throw new Error("No se pudo leer la foto seleccionada.");
  }

  const file = await fileResponse.blob();
  if (file.size < 1 || file.size > MAX_EXPERIENCE_PHOTO_SIZE_BYTES) {
    throw new Error("Cada foto debe pesar entre 1 byte y 5 MB.");
  }

  const formData = new FormData();
  formData.append("experience_id", experienceId);
  formData.append("visibility", "private");
  formData.append(
    "file",
    new Blob([file], { type: mimeType }),
    asset.fileName ?? `experience-${Date.now()}.jpg`,
  );

  const response = await fetch(`${EXPERIENCE_MEDIA_API_URL}/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: formData,
  });

  if (!response.ok) throw new Error(await readApiError(response));

  const payload: unknown = await response.json();
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("media" in payload) ||
    typeof payload.media !== "object" ||
    payload.media === null
  ) {
    throw new Error("El servidor devolvió una respuesta inválida al guardar la foto.");
  }

  const candidate = payload.media as Record<string, unknown>;
  if (
    typeof candidate.id !== "string" ||
    typeof candidate.experience_id !== "string" ||
    typeof candidate.storage_path !== "string" ||
    !(candidate.caption === null || typeof candidate.caption === "string") ||
    !(candidate.visibility === "public" || candidate.visibility === "private") ||
    typeof candidate.created_at !== "string"
  ) {
    throw new Error("El servidor devolvió datos incompletos para la foto.");
  }

  return candidate as unknown as ExperienceMedia;
}

export async function deleteExperiencePhoto(
  client: SupabaseSessionProvider,
  mediaId: string,
) {
  const accessToken = await getAccessToken(client);
  const response = await fetch(getExperienceMediaUrl(mediaId), {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) throw new Error(await readApiError(response));
}
