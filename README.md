# Promoweapp web y móvil

Este repositorio incluye la app Expo en [mobile/](mobile/), el frontend web actual reconstruido en [frontend/](frontend/) y el backend Firebase común en [functions/](functions/). Clona el repositorio completo: la app conserva imports de catálogo compartido en [src/](src/). Esa carpeta heredada se preserva como código compartido; ya no es el punto de entrada de la web actual.

## Web actual y entorno común de verificación

La entrega del 3 de diciembre de 2026 integra la web reconstruida y la app Expo con el backend canónico. En producción, [el portal](https://promoweapp.web.app/) y [la app para navegador](https://promoweapp.web.app/app/) comparten Firebase Hosting. `npm run dev`, `npm run build` y `npm run preview` delegan a Vite. `npm run build:hosting` prepara ambos clientes web para Firebase.

Con Node.js 22.12 o posterior:

```sh
npm ci --ignore-scripts
npm run install:web
npm --prefix functions ci --ignore-scripts
npm run build
npm run dev
```

Para preparar un entorno ficticio `demo-promoweapp`, primero ejecuta:

```sh
npm run prepare:demo
npm run emulators
```

`prepare:demo` crea secretos aleatorios exclusivamente locales y conserva los que ya existen. No crea configuración de producción ni imprime sus valores. El arranque usa Java 21 y la configuración común `firebase.emulators.json`.

En otra terminal, únicamente cuando quieras poblar un entorno de ensayo nuevo:

```sh
npm run seed:emulators
```

El sembrado utiliza seis módulos y cuentas ficticias. No lo repitas durante una sesión de QA existente: reemplaza el catálogo de ensayo y puede invalidar las evidencias en curso. Las cuentas locales quedan fuera de Git en `recovery/private/`.

En PowerShell, la web de ensayo se abre con una variable limitada al proceso local:

```powershell
$env:VITE_USE_FIREBASE_EMULATORS='true'
npm --prefix frontend run dev -- --port 5187 --strictPort
# Al terminar el servidor y antes de compilar para producción:
Remove-Item Env:VITE_USE_FIREBASE_EMULATORS -ErrorAction SilentlyContinue
```

Abre `http://127.0.0.1:5187`. El cliente rechaza utilizar emuladores fuera de loopback. Opcionalmente puedes poner `VITE_USE_FIREBASE_EMULATORS=true` en `frontend/.env.development.local`, que no se versiona y Vite solo carga en desarrollo; no uses un `.env.local` genérico para fijar este indicador ni lo añadas al comando de compilación de producción.

La app Expo activa el mismo entorno mediante `EXPO_PUBLIC_USE_FIREBASE_EMULATORS=true`, limitado al proceso de desarrollo; el host local se configura según `mobile/.env.example`. Un dispositivo físico necesita la dirección LAN del ordenador de pruebas y emuladores expuestos expresamente a esa red; loopback corresponde al propio dispositivo y no acredita una conexión física. El catálogo normal utiliza la configuración Firebase pública del entorno acordado; las pruebas descritas aquí requieren el proyecto demo.

```powershell
$env:EXPO_PUBLIC_USE_FIREBASE_EMULATORS='true'
npm --prefix mobile start
# Al terminar Expo:
Remove-Item Env:EXPO_PUBLIC_USE_FIREBASE_EMULATORS -ErrorAction SilentlyContinue
```

Los parámetros públicos de reCAPTCHA y Web Push se documentan en [frontend/.env.example](frontend/.env.example). Sus secretos pertenecen a Functions; no deben copiarse al cliente. Los archivos `.env`, credenciales y datos privados de ensayo quedan excluidos de esta entrega.

```sh
npm run test:web
npm run test:backend
npm run test:mobile
npm run typecheck:mobile
```

Los recorridos editoriales, reglas, servicios y evidencias están en [docs/shared-flows/](docs/shared-flows/). `test:shared-services` y `test:rule-hardening` requieren emuladores preparados y cuentas ficticias locales; no ejecutan pruebas contra producción. Los scripts heredados `test:unit`, `test:rules` y `test:e2e` se conservan para sus consumidores anteriores y no sustituyen la matriz de integración de esta entrega.

La app Expo usa su propio paquete `mobile/`. La envoltura Capacitor heredada se conserva por compatibilidad y ahora toma el mismo resultado `frontend/dist`; no acredita builds ni recepción push en Android o iOS. Los siguientes apartados históricos describen la versión anterior y deben contrastarse con el contrato común actual antes de utilizarlos para desplegar.

## Ejecutar la app móvil

1. Usa Node.js 22 o posterior y una versión de Expo Go compatible con el SDK indicado en [mobile/package.json](mobile/package.json).
2. La configuración pública de Promoweapp se carga por defecto. Para usar otro entorno, copia [mobile/.env.example](mobile/.env.example) a `mobile/.env.local` y completa sus valores. Activa los emuladores para trabajar con cuentas y contenido ficticios.
3. En la carpeta mobile, ejecuta:

   ~~~sh
   npm ci
   npm start
   ~~~

   Escanea el QR con Expo Go desde la misma red o pulsa «a» si tienes un emulador Android abierto. Para la vista de desarrollo en navegador, ejecuta npm run web.

Para coordinar los cambios en Firebase y los recorridos de publicación, consulta el [plan de integración web y móvil](docs/analisis/prompt-backend-promoweapp.md).

## Guía de la web y Firebase

Bienvenido al repositorio oficial del proyecto **Turismo Santa Rosa**, una plataforma web moderna, rápida y escalable desarrollada para potenciar el turismo en el archipiélago de Jambelí, cantón Santa Rosa, Ecuador.

## 🚀 Características Principales

*   **🌍 Mapa Turístico Interactivo**: Desarrollado con `Leaflet` y `react-leaflet`, permite visualizar rutas y destinos destacados de manera dinámica y optimizada.
*   **🐶 Los 4 Fantásticos (Animaciones Interactivas)**: Integración de mascotas animadas (`framer-motion`) que nadan o saltan aleatoriamente por la pantalla. ¡Totalmente configurables desde el panel de administrador en tiempo real!
*   **🛠️ Sistema de Gestión de Contenidos (CMS)**:
    *   Arquitectura basada en `Realtime Database` de Firebase para permitir ediciones instantáneas en textos, destinos e imágenes del portal.
    *   **RBAC (Control de Acceso Basado en Roles)**: Diferenciación estricta entre Administradores, Editores y Visitantes para restringir y proteger las modificaciones a través de reglas de seguridad avanzadas en Firebase.
*   **📊 Analítica y Tráfico**:
    *   Contador de visitas deduplicado a nivel de servidor utilizando **Cloud Functions** y **Firestore**.
    *   Dashboard analítico que visualiza tráfico real e interacciones del sitio.
*   **📩 Sistema de Contacto y Encuestas**:
    *   Bandejas de entrada administrativas para recepcionar peticiones de negocios, mensajes de turistas y encuestas de satisfacción.
*   **🌐 Internacionalización (i18n)**: Sistema robusto con soporte nativo de multi-idioma integrado desde la arquitectura (`LanguageContext`).

## 🛠️ Stack Tecnológico

**Frontend:**
- **[React 19](https://react.dev/)** + **[Vite 8](https://vitejs.dev/)** (Máximo rendimiento en desarrollo y construcción)
- **CSS Vanilla / Variables CSS** (Arquitectura limpia y libre de frameworks pesados de utilidades)
- **Framer Motion** (Animaciones de UI complejas y físicas)
- **Leaflet** (Mapas)

**Backend & Cloud (Firebase):**
- **Firebase Auth** (Autenticación y manejo de sesión).
- **Firestore** (Datos seguros, analítica, mensajería).
- **Realtime Database** (CMS hiperrápido de contenido público).
- **Cloud Functions (Node 22)** (API segura, moderación y conteos de visitas).
- **Firebase Hosting** (Despliegue de frontend y redirecciones al backend).

## 💻 Desarrollo Local

### Prerrequisitos
- Node.js versión v20+
- Firebase CLI (`npm install -g firebase-tools`)

### 1. Clonar e Instalar Frontend
```bash
git clone <URL_DEL_REPOSITORIO>
cd turismoSantarosa
npm install
```

### 2. Configurar Firebase / Funciones
El backend local de Cloud Functions permite emular el contador de visitas:
```bash
cd functions
npm install
```

### 3. Ejecución
Para iniciar el proyecto completo en tu entorno de desarrollo, lo más óptimo es utilizar el emulador de backend junto al frontend.

Abre dos terminales:

**Terminal 1 (Emulador de Cloud Functions):**
```bash
cd functions
npm run serve
```

**Terminal 2 (Frontend React):**
```bash
npm run dev
```
> El proxy de Vite se encargará de redirigir los llamados de la API (`/api/visits`) directamente hacia tu emulador local para que la experiencia de desarrollo sea perfecta y libre de CORS.

## 🔒 Reglas de Seguridad y Acceso
Todo el backend está protegido mediante `firestore.rules` y `database.rules.json`.
- **Colección `/settings`**: El estado de la plataforma (como las mascotas flotantes) es de lectura pública, pero su modificación requiere estatus de `isAdmin()`.
- **Colección `/content` (RTDB)**: Totalmente público para lectura, modificable solo si el usuario tiene rol `canEditContent()`.

## 📦 Despliegue a Producción

La plataforma se despliega fácilmente en Firebase. Desde la raíz del proyecto:

1. Compila la versión de producción del frontend:
```bash
npm run build
```
2. Despliega todas las funciones, reglas de seguridad y la página web:
```bash
firebase deploy --only functions,firestore:rules,database:rules,hosting
```

---
*Desarrollado con ❤️ para el turismo de Santa Rosa y el Archipiélago de Jambelí.*
> Requisitos actuales: Node.js 22 y JDK 21 o superior para los emuladores de
> Firebase.
## Desarrollo con emuladores

Configura `VITE_USE_FIREBASE_EMULATORS=true` y ejecuta
`firebase emulators:start`. El frontend conectará Auth, Firestore, Realtime
Database, Storage y Functions a los puertos de `firebase.json`.
