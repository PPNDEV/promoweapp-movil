const projectId =
  import.meta.env.VITE_FIREBASE_FUNCTIONS_PROJECT_ID ||
  import.meta.env.VITE_FIREBASE_PROJECT_ID ||
  "promoweapp";

export function getApiUrl(relativePath, functionName, explicitUrl = "") {
  if (explicitUrl) return explicitUrl;
  return `https://us-central1-${projectId}.cloudfunctions.net/${functionName}`;
}
