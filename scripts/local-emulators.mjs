import fs from "node:fs";
const config = JSON.parse(fs.readFileSync(new URL("../firebase.emulators.json", import.meta.url), "utf8"));
export const emulatorProjectId = "demo-promoweapp";
export const emulatorPorts = Object.fromEntries(
  ["auth", "firestore", "database", "functions", "storage"].map(name => {
    const service = config.emulators[name];
    if (service.host !== "127.0.0.1" || !Number.isInteger(service.port)) throw new Error("Solo se permiten emuladores locales configurados.");
    return [name, service.port];
  }),
);
export const emulatorAddress = name => `127.0.0.1:${emulatorPorts[name]}`;
export const emulatorUrl = name => `http://${emulatorAddress(name)}`;
export function configureLocalEmulators() {
  Object.assign(process.env, {
    GCLOUD_PROJECT: emulatorProjectId,
    FIREBASE_AUTH_EMULATOR_HOST: emulatorAddress("auth"),
    FIRESTORE_EMULATOR_HOST: emulatorAddress("firestore"),
    FIREBASE_DATABASE_EMULATOR_HOST: emulatorAddress("database"),
    FIREBASE_STORAGE_EMULATOR_HOST: emulatorAddress("storage"),
  });
}
