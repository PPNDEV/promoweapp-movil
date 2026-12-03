function getRtdb(admin) {
  if (!process.env.FIREBASE_DATABASE_EMULATOR_HOST) {
    return admin.database();
  }

  // Functions puede apuntar a project.firebaseio.com en el emulador mientras
  // RTDB usa project-default-rtdb. Esta app nombrada alinea ambos namespaces y
  // no altera la configuracion empleada en produccion.
  const projectId =
    admin.app().options.projectId || process.env.GCLOUD_PROJECT || "demo-project";
  const expectedDatabaseUrl = `https://${projectId}-default-rtdb.firebaseio.com`;
  const defaultDatabaseUrl = String(admin.app().options.databaseURL || "");

  if (defaultDatabaseUrl.includes(`${projectId}-default-rtdb`)) {
    return admin.database();
  }

  const emulatorAppName = "rtdb-emulator-default-instance";
  let emulatorApp = admin.apps.find((app) => app.name === emulatorAppName);
  if (!emulatorApp) {
    emulatorApp = admin.initializeApp(
      { projectId, databaseURL: expectedDatabaseUrl },
      emulatorAppName,
    );
  }
  return admin.database(emulatorApp);
}

module.exports = {
  getRtdb,
};
