# Visit Santa Rosa: frontend recuperado

Este proyecto se reconstruyó desde los archivos publicados en `https://promoweapp.web.app/`. Su aspecto, rutas, componentes, traducciones y lógica proceden del despliegue recuperado. El contenido turístico sigue obteniéndose del proyecto real `promoweapp`: no se sustituyó por datos de ejemplo.

## Abrir y compilar

Requiere Node.js 24 o posterior y npm. Desde esta carpeta:

```powershell
npm install
npm run dev
```

La web local queda en `http://127.0.0.1:5173/`. Para generar archivos estáticos:

```powershell
npm run build
npm run preview
```

La compilación queda en `dist/`; la previsualización de esa compilación usa `http://127.0.0.1:4173/`. Compilar no publica ni modifica Firebase. El despliegue debe usar los archivos y reglas de Hosting recuperados por separado en el proyecto principal.

## Qué se recuperó

- 39 módulos de aplicación y servicios en `src/recovered/`, con 1514 elementos React reconstruidos como JSX.
- Los 20 módulos del SDK y bibliotecas del despliegue en `src/vendor/`. Conservan el React, Router, Firebase, Leaflet y utilidades que usaba la publicación.
- Los tres estilos publicados, formateados en `src/styles/`. El CSS de administración y Leaflet se carga con sus módulos.
- Los 29 archivos estáticos complementarios en `public/`: fuentes, banderas, escudos, fondos, manifiesto, service worker, página sin conexión y archivos de descubrimiento del sitio.
- La estructura HTML y sus metadatos, fuentes precargadas y preconexiones originales.

Los 92 archivos públicos propios de la versión vigente de Hosting están representados: 62 módulos/estilos, 29 archivos estáticos e `index.html`. Las dos rutas reservadas `/__/firebase/init.*` corresponden a Firebase; su configuración pública se recuperó en `src/config/firebase.js`. `recovery-map.json` relaciona cada bundle con su archivo editable. Las copias originales y sus hashes permanecen en la carpeta `../recovery/`.

## Dónde editar

| Archivo o carpeta | Contenido |
| --- | --- |
| `src/recovered/App.jsx` | Inicialización, proveedores de autenticación, contenido e idiomas; cabecera, pie, rutas y metadatos. |
| `src/recovered/Home.jsx` | Portada, carrusel, actividades, eventos y carga progresiva de secciones. |
| `src/recovered/Explorar.jsx`, `TourismGridPage.jsx`, `ContentDetail.jsx` | Listados, filtros y detalle de contenido real. |
| `src/recovered/MapaGeoreferencial.jsx` | Mapa y datos geográficos. |
| `src/recovered/Login.jsx`, `RegistroEditor.jsx` | Acceso y solicitud de cuentas de editores. |
| `src/recovered/Admin*.jsx` | Pantallas existentes del panel administrativo. |
| `src/recovered/uploadService.jsx` | Validación, compresión y subida de imágenes recuperadas. |
| `src/styles/` | Estilos públicos, del panel y del mapa. |
| `src/config/firebase.js` | Configuración pública del SDK y detección de preview local. |

La configuración del SDK conserva los valores públicos que ya contenía la web. `.env.example` permite sobrescribirlos mediante variables `VITE_FIREBASE_*`; no contiene cuentas de servicio ni contraseñas. Si se cambia de proyecto, también deben revisarse dominios, nombres de funciones, región `us-central1`, política CORS y dominios autorizados de Firebase Auth del backend.

## Conexiones al backend

El sitio público lee `content/*` y `content/listings/*` de Realtime Database con REST, en `https://promoweapp-default-rtdb.firebaseio.com`. El panel usa el SDK autenticado. La autenticación, perfiles y las demás colecciones de Firestore conservan sus operaciones reales y controles de rol. Las imágenes publicadas siguen referenciando Firebase Storage.

Los nombres `/api/...` que aparecen en el código son los alias originales de Hosting. El helper `functionEndpoint()` recuperado los resuelve a URLs absolutas de Cloud Functions; en este frontend no requieren un proxy Vite:

| Alias original | Cloud Function HTTP |
| --- | --- |
| `/api/contact` | `submitContactMessage` |
| `/api/survey` | `submitSurvey` |
| `/api/reviews` | `submitReview` |
| `/api/visits` | `countVisit` |

La base efectiva es `https://us-central1-promoweapp.cloudfunctions.net/`. También se conservan llamadas callable autenticadas: administración de usuarios y roles, contenido, moderación y solicitudes de editores. Estas funciones se llaman con el SDK original y sus nombres reales; no se implementan simulaciones locales.

Los formularios, el panel y las subidas conservan su capacidad de escribir en los servicios reales cuando el usuario los ejecuta. La verificación de la reconstrucción no envió formularios, subió imágenes ni alteró usuarios o contenido.

Al abrir la recuperación en `localhost`, `127.0.0.1` o `::1`, se omite la contabilización automática de visitas para no alterar métricas. También se omite el registro automático del service worker en esos hosts para que el preview no conserve versiones de desarrollo. En otros hosts se mantiene el comportamiento publicado.

La CSP se configura originalmente mediante cabeceras de Firebase Hosting; el HTML descargado no contiene una política embebida. La configuración de Hosting que acompañe el despliegue debe conservar esas cabeceras y los dominios de Firebase, CAPTCHA, mapas y compresión usados por la aplicación.

## Límites de la recuperación

Esta es una fuente editable derivada del código compilado, no el repositorio fuente original. Se recuperó la lógica que estaba publicada y se reconstituyó JSX cuando podía hacerse sin inventar componentes. Los nombres originales de algunas variables locales, comentarios, organización previa de archivos, historial Git, pruebas y configuración de herramientas no se pueden deducir del bundle. Algunos identificadores conservan nombres cortos o `Icon_*` porque el nombre anterior a la compilación se perdió.

El proceso adaptó imports y exports a nombres estables, quitó las listas de precarga con hashes antiguos y dejó que Vite generase las del nuevo build. El mismo runtime React recuperado vuelve a compilar el JSX; no se instaló una segunda versión de React. Los SDK y bibliotecas conservan su código publicado, con rutas de imports adaptadas. Los nuevos mapas de fuente apuntan a estos archivos reconstruidos.

El generador inicial de recuperación está bloqueado en esta copia porque las fuentes ya contienen correcciones posteriores. Los originales permanecen en recovery/public para una restauración separada; regenerarlos sobre el proyecto actual perdería correcciones de seguridad, interfaz y arranque.

## Validación realizada

Se instaló el proyecto desde su `package.json`, se compiló satisfactoriamente con `npm run build` y se sirvió con Vite. Se comprobó HTTP 200 para la portada, los módulos reconstruidos y los estáticos complementarios. La revisión visual y de rutas del navegador se integra en la verificación del proyecto principal; las operaciones de escritura requieren una prueba autorizada con las cuentas y datos apropiados.
