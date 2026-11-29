import type { ImagePickerAsset } from "expo-image-picker";

export const EXPERIENCE_MEDIA_API_URL =
  "https://formalizate-r2-api.formalizate-api.workers.dev";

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
        session: {
          access_token: string;
      } | null;
      };
      error: { message: string } | null;
    }>;
  };
};

async function getAccessToken(client: SupabaseSessionProvider) {
  const { data, error } = await client.auth.getSession();

  if (error) {
    throw new Error(error.message);
  }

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

export async function uploadExperiencePhotos(
  client: SupabaseSessionProvider,
  experienceId: string,
  assets: ImagePickerAsset[],
): Promise<ExperienceMedia[]> {
  if (!experienceId) {
    throw new Error("La experiencia debe estar guardada antes de adjuntar fotos.");
  }

  const accessToken = await getAccessToken(client);
  const uploaded: ExperienceMedia[] = [];

  for (const asset of assets) {
    const fileResponse = await fetch(asset.uri);

    if (!fileResponse.ok) {
      throw new Error("No se pudo leer una de las fotos seleccionadas.");
    }

    const file = await fileResponse.blob();
    const mimeType = asset.mimeType ?? file.type ?? "image/jpeg";

    if (!["image/jpeg", "image/png", "image/webp"].includes(mimeType)) {
      throw new Error("La foto debe estar en formato JPG, PNG o WebP.");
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

    if (!response.ok) {
      throw new Error(await readApiError(response));
    }

    const payload = (await response.json()) as { media: ExperienceMedia };
    uploaded.push(payload.media);
  }

  return uploaded;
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

  if (!response.ok) {
    throw new Error(await readApiError(response));
  }
}
