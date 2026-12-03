import { httpsCallable } from 'firebase/functions';
import { functions } from './firebase';

export const siteOrigin = process.env.EXPO_PUBLIC_WEB_ORIGIN || 'https://promoweapp.web.app';

const endpoints = {
  reviews: process.env.EXPO_PUBLIC_REVIEWS_API_URL,
  contact: process.env.EXPO_PUBLIC_CONTACT_API_URL,
  survey: process.env.EXPO_PUBLIC_SURVEY_API_URL,
};

export async function postPublicForm(endpoint: keyof typeof endpoints, payload: object) {
  const response = await fetch(endpoints[endpoint] || `${siteOrigin}/api/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.ok) {
    throw new Error(result?.error || 'request-failed');
  }
  return result;
}

export async function callBackend<T = unknown>(name: string, data: object = {}) {
  return (await httpsCallable<object, T>(functions, name)(data)).data;
}
