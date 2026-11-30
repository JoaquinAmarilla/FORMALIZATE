import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";

import { colors } from "../../../theme";
import {
  deleteExperiencePhoto,
  getExperienceMediaUrl,
  uploadExperiencePhoto,
  type ExperienceMedia,
  type SupabaseSessionProvider,
} from "../../../services/experienceMedia";

const MAX_PHOTOS_PER_EXPERIENCE = 10;

type ExperiencePhotosFieldProps = {
  experienceId: string;
  supabase: SupabaseSessionProvider;
  initialMedia?: ExperienceMedia[];
  onMediaChange?: (media: ExperienceMedia[]) => void;
};

export function ExperiencePhotosField({
  experienceId,
  supabase,
  initialMedia,
  onMediaChange,
}: ExperiencePhotosFieldProps) {
  const [media, setMedia] = useState<ExperienceMedia[]>(initialMedia ?? []);
  const mediaRef = useRef<ExperienceMedia[]>(initialMedia ?? []);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [deletingIds, setDeletingIds] = useState<string[]>([]);
  const remainingSlots = Math.max(0, MAX_PHOTOS_PER_EXPERIENCE - media.length);

  useEffect(() => {
    const nextMedia = initialMedia ?? [];
    mediaRef.current = nextMedia;
    setMedia(nextMedia);
  }, [experienceId, initialMedia]);

  useEffect(() => {
    let isMounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (isMounted) setAccessToken(data.session?.access_token ?? null);
    }).catch(() => {
      if (isMounted) setAccessToken(null);
    });

    return () => {
      isMounted = false;
    };
  }, [supabase]);

  function updateMedia(nextMedia: ExperienceMedia[]) {
    mediaRef.current = nextMedia;
    setMedia(nextMedia);
    onMediaChange?.(nextMedia);
  }

  async function selectAndUploadPhotos() {
    if (remainingSlots === 0) {
      Alert.alert("Límite alcanzado", "Podés agregar hasta 10 fotos por experiencia.");
      return;
    }

    setIsUploading(true);

    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permiso necesario",
          "Formalizate necesita acceso a tus fotos para adjuntar imágenes a esta experiencia.",
        );
        return;
      }

      const selection = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        quality: 0.85,
      });

      if (selection.canceled || selection.assets.length === 0) return;

      const assets = selection.assets.slice(0, remainingSlots);
      if (selection.assets.length > remainingSlots) {
        Alert.alert(
          "Límite de fotos",
          `Podés agregar ${remainingSlots} foto(s) más. Vamos a cargar las primeras ${remainingSlots} seleccionadas.`,
        );
      }

      const { data, error } = await supabase.auth.getSession();
      if (error) throw new Error(error.message);
      if (!data.session?.access_token) {
        throw new Error("Iniciá sesión para subir fotos.");
      }

      setAccessToken(data.session.access_token);
      let nextMedia = mediaRef.current;
      const failed: string[] = [];

      for (const asset of assets) {
        try {
          const photo = await uploadExperiencePhoto(supabase, experienceId, asset);
          nextMedia = [...mediaRef.current, photo];
          updateMedia(nextMedia);
        } catch (error) {
          failed.push(
            error instanceof Error ? error.message : "No se pudo subir una foto.",
          );
        }
      }

      if (failed.length > 0) {
        Alert.alert(
          nextMedia.length > media.length ? "Carga parcial" : "No se pudieron subir las fotos",
          nextMedia.length > media.length
            ? `${nextMedia.length - media.length} foto(s) se guardaron. ${failed.length} no se pudieron subir: ${failed[0]}`
            : failed[0],
        );
      }
    } catch (error) {
      Alert.alert(
        "No se pudieron subir las fotos",
        error instanceof Error ? error.message : "Intentá nuevamente.",
      );
    } finally {
      setIsUploading(false);
    }
  }

  function confirmDelete(photo: ExperienceMedia) {
    Alert.alert("Eliminar foto", "Esta foto se eliminará de la experiencia.", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: () => {
          void (async () => {
            setDeletingIds((current) => current.includes(photo.id) ? current : [...current, photo.id]);
            try {
              await deleteExperiencePhoto(supabase, photo.id);
              updateMedia(mediaRef.current.filter((item) => item.id !== photo.id));
            } catch (error) {
              Alert.alert(
                "No se pudo eliminar",
                error instanceof Error ? error.message : "Intentá nuevamente.",
              );
            } finally {
              setDeletingIds((current) => current.filter((id) => id !== photo.id));
            }
          })();
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <View style={styles.heading}>
        <Text style={styles.title}>Fotos de la experiencia</Text>
        <Text style={styles.counter}>{media.length}/{MAX_PHOTOS_PER_EXPERIENCE}</Text>
      </View>
      <Text style={styles.description}>
        Mostrá trabajos realizados y resultados concretos. Las fotos se guardan
        de forma privada y podés eliminarlas cuando quieras.
      </Text>

      {media.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.gallery}>
            {media.map((photo) => (
              <View key={photo.id} style={styles.photoContainer}>
                <Image
                  source={{
                    uri: getExperienceMediaUrl(photo.id),
                    headers: accessToken
                      ? { Authorization: `Bearer ${accessToken}` }
                      : undefined,
                  }}
                  style={styles.photo}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Eliminar foto"
                  disabled={deletingIds.includes(photo.id)}
                  onPress={() => confirmDelete(photo)}
                  style={styles.removeButton}
                >
                  {deletingIds.includes(photo.id) ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={styles.removeText}>×</Text>
                  )}
                </Pressable>
              </View>
            ))}
          </View>
        </ScrollView>
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>Todavía no agregaste fotos.</Text>
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        disabled={isUploading || remainingSlots === 0}
        onPress={() => void selectAndUploadPhotos()}
        style={({ pressed }) => [
          styles.addButton,
          pressed && styles.addButtonPressed,
          (isUploading || remainingSlots === 0) && styles.addButtonDisabled,
        ]}
      >
        {isUploading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.addButtonText}>
            {remainingSlots === 0 ? "Límite de fotos alcanzado" : "＋ Agregar fotos"}
          </Text>
        )}
      </Pressable>
      <Text style={styles.helper}>
        JPG, PNG o WebP · Hasta 5 MB por foto · {remainingSlots} disponibles
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 10 },
  heading: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { color: colors.text, fontSize: 16, fontWeight: "700" },
  counter: { color: colors.mutedText, fontSize: 13 },
  description: { color: colors.mutedText, fontSize: 13, lineHeight: 19 },
  gallery: { flexDirection: "row", gap: 10, paddingVertical: 4 },
  photoContainer: { position: "relative" },
  photo: {
    width: 112,
    height: 112,
    borderRadius: 10,
    backgroundColor: "#E8ECF2",
  },
  removeButton: {
    position: "absolute",
    top: 5,
    right: 5,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(23, 32, 51, 0.82)",
  },
  removeText: { color: "#FFFFFF", fontSize: 20, lineHeight: 22 },
  emptyState: {
    minHeight: 76,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#D9DFE8",
    borderStyle: "dashed",
    borderRadius: 10,
  },
  emptyText: { color: colors.mutedText, fontSize: 13 },
  addButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
    backgroundColor: colors.primary,
  },
  addButtonPressed: { opacity: 0.85 },
  addButtonDisabled: { opacity: 0.65 },
  addButtonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "600" },
  helper: { color: colors.mutedText, fontSize: 11 },
});
