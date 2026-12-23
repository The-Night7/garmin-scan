// Deux variantes : l'APK distribué sur GitHub (app.json tel quel) et la version Google Play.
module.exports = ({ config }) => {
  if (process.env.EXPO_PUBLIC_DISTRIBUTION !== 'play') return config;
  const name = process.env.PLAY_APP_NAME;
  const id = process.env.PLAY_PACKAGE;
  if (!name || !id) throw new Error('PLAY_APP_NAME et PLAY_PACKAGE sont obligatoires pour la version Play.');
  return {
    ...config,
    name,
    android: {
      ...config.android,
      package: id,
      permissions: [],
      // Google Play interdit l'auto-installation ; les autres permissions ne servent pas.
      blockedPermissions: [
        'android.permission.REQUEST_INSTALL_PACKAGES',
        'android.permission.SYSTEM_ALERT_WINDOW',
        'android.permission.READ_EXTERNAL_STORAGE',
        'android.permission.WRITE_EXTERNAL_STORAGE',
      ],
    },
  };
};
