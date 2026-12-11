const { spawnSync } = require('node:child_process');
const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { parseEnv } = require('node:util');

const projectRoot = path.resolve(__dirname, '..');
const env = { ...process.env, NODE_ENV: 'development' };
const localEnv = {};
const envFiles = ['.env', '.env.development', '.env.local', '.env.development.local'];

for (const file of envFiles) {
  const filename = path.join(projectRoot, file);
  if (existsSync(filename)) Object.assign(localEnv, parseEnv(readFileSync(filename, 'utf8')));
}

const webEnvPath = path.join(projectRoot, '..', '.env');
const webEnv = existsSync(webEnvPath) ? parseEnv(readFileSync(webEnvPath, 'utf8')) : {};
const required = ['FIREBASE_API_KEY', 'FIREBASE_PROJECT_ID', 'FIREBASE_DATABASE_URL', 'FIREBASE_APP_ID'];
const optional = [
  'FIREBASE_AUTH_DOMAIN', 'FIREBASE_STORAGE_BUCKET', 'FIREBASE_MESSAGING_SENDER_ID',
  'FIREBASE_MEASUREMENT_ID', 'CAPTCHA_SITE_KEY', 'CONTACT_API_URL', 'SURVEY_API_URL', 'REVIEWS_API_URL',
];

for (const key of [...required, ...optional]) {
  const name = `EXPO_PUBLIC_${key}`;
  // Keep the Expo CLI's normal .env precedence. Only inherit public client values from the web app.
  if (env[name] === undefined && localEnv[name] === undefined && webEnv[`VITE_${key}`] !== undefined) {
    env[name] = webEnv[`VITE_${key}`];
  }
}

const missing = required.map((key) => `EXPO_PUBLIC_${key}`).filter((name) => !(env[name] ?? localEnv[name]));
const emulatorMode = (env.EXPO_PUBLIC_USE_FIREBASE_EMULATORS ?? localEnv.EXPO_PUBLIC_USE_FIREBASE_EMULATORS) === 'true';
if (missing.length && !emulatorMode) {
  console.error(`Falta la configuración pública de Firebase: ${missing.join(', ')}. Revisa mobile/.env.local o ../.env.`);
  process.exit(1);
}

const expo = require.resolve('expo/bin/cli');
const result = spawnSync(process.execPath, [expo, 'start', '--go', ...process.argv.slice(2)], {
  cwd: projectRoot,
  env,
  stdio: 'inherit',
});

if (result.error) throw result.error;
process.exitCode = result.status ?? (result.signal === 'SIGINT' ? 130 : 1);
