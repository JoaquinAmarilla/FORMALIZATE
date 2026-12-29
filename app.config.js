module.exports = ({ config }) => {
  if (process.env.EXPO_PUBLIC_INTERVIEW_TEST === '1') {
    return { ...config, name: 'Formalizate Prueba', scheme: 'formalizate-test',
      android: { ...config.android, package: config.android.package + '.test' },
      ios: { ...config.ios, bundleIdentifier: config.ios.bundleIdentifier + '.test' } };
  }
  if (process.env.EAS_BUILD_PROFILE === 'candidate' &&
      (!process.env.EXPO_PUBLIC_SUPABASE_URL || !process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY)) {
    throw new Error('Falta la configuración pública de Supabase para la candidata.');
  }
  return config;
};
