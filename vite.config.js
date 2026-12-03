import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  const functionsProjectId =
    env.VITE_FIREBASE_FUNCTIONS_PROJECT_ID ||
    env.VITE_FIREBASE_PROJECT_ID ||
    "promoweapp";

  return {
    plugins: [react()],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            minSize: 20_000,
            groups: [
              // El núcleo compartido va primero (ver PERFORMANCE_GUIDE.md,
              // regla 3), o rolldown lo absorbe dentro del primer grupo que lo
              // referencia: así el chunk "firebase-auth" acababa conteniendo
              // @firebase/app y todos los demás módulos colgaban de él, lo que
              // precargaba 156 KB de autenticación en la portada pública aunque
              // allí nadie inicie sesión.
              {
                name: "firebase-core",
                test: /node_modules[\\/]@firebase[\\/](?:app|util|component|logger)[\\/]/,
              },
              {
                name: "firebase-auth",
                test: /node_modules[\\/]@firebase[\\/]auth/,
              },
              {
                name: "firebase-firestore",
                test: /node_modules[\\/]@firebase[\\/]firestore/,
              },
              {
                name: "firebase-database",
                test: /node_modules[\\/]@firebase[\\/]database/,
              },
              {
                name: "firebase-storage",
                test: /node_modules[\\/]@firebase[\\/]storage/,
              },
              {
                name: "firebase-functions",
                test: /node_modules[\\/]@firebase[\\/]functions/,
              },
              {
                name: "react-vendor",
                test: /node_modules[\\/](?:react|react-dom|react-router|react-router-dom)[\\/]/,
              },
              {
                name: "ui-vendor",
                test: /node_modules[\\/](?:framer-motion|react-icons)[\\/]/,
              },
            ],
          },
        },
      },
    },
    server: {
      proxy: {
        "/api": {
          target: `http://127.0.0.1:5001/${functionsProjectId}/us-central1`,
          changeOrigin: true,
          rewrite: (path) => path
            .replace(/^\/api\/visits$/, "/countVisit")
            .replace(/^\/api\/contact$/, "/submitContactMessage")
            .replace(/^\/api\/survey$/, "/submitSurvey")
            .replace(/^\/api\/reviews$/, "/submitReview"),
        },
      },
    },
  };
});
