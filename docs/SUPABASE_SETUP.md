
## 7. Confirmación de correo en Android/iOS

La app usa el esquema nativo `formalizate://auth/callback`.

1. En Supabase Dashboard → Authentication → URL Configuration → Additional Redirect URLs, agregar exactamente:
   `formalizate://auth/callback`
2. En Authentication → Email Templates → Confirm signup, conservar el enlace de confirmación de Supabase (`{{ .ConfirmationURL }}`) para que respete el `emailRedirectTo` enviado por la app. Si se usa una plantilla personalizada con URL fija, debe redirigir a `{{ .RedirectTo }}` después de confirmar el token.
3. La app captura el callback y acepta tanto la sesión devuelta en el fragmento (`access_token` / `refresh_token`) como `token_hash` + `type` cuando la plantilla personalizada use ese formato.
4. Las variables `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` deben estar configuradas en el entorno Expo/EAS. La clave debe ser publishable/anon, nunca `service_role` ni `sb_secret`.
5. Como se agregó un esquema nativo, generar e instalar una nueva build Android/iOS. Una actualización JavaScript por sí sola no registra el esquema en el sistema operativo.

Callback configurado en el código: `formalizate://auth/callback`.
