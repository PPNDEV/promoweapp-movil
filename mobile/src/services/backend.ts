import { httpsCallable } from 'firebase/functions';
import { Platform } from 'react-native';
import { functions, useFirebaseEmulators, emulatorHost, firebaseProjectId } from './firebase';

export const siteOrigin = process.env.EXPO_PUBLIC_WEB_ORIGIN || 'https://promoweapp.web.app';
export const usesPortalWebFlows = Platform.OS === 'web' && !useFirebaseEmulators &&
  typeof window !== 'undefined' && window.location.protocol === 'https:' &&
  window.location.origin === siteOrigin.replace(/\/+$/, '');

const endpoints = {
  reviews: process.env.EXPO_PUBLIC_REVIEWS_API_URL,
  contact: process.env.EXPO_PUBLIC_CONTACT_API_URL,
  survey: process.env.EXPO_PUBLIC_SURVEY_API_URL,
};

export async function postPublicForm(endpoint: keyof typeof endpoints, payload: object) {
  const handlerNames = { reviews: 'submitReview', contact: 'submitContactMessage', survey: 'submitSurvey' };
  const url = useFirebaseEmulators
    ? `http://${emulatorHost}:22001/${firebaseProjectId}/us-central1/${handlerNames[endpoint]}`
    : endpoints[endpoint] || `${siteOrigin}/api/${endpoint}`;
  const response = await fetch(url, {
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
