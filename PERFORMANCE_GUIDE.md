# Performance guide

Última auditoría: 2026-07-28 (Lighthouse 12.8.2)

## Objetivos
- LCP < 2.5s (mobile)
- CLS < 0.1
- TBT < 200ms

## Herramientas
- Lighthouse (Chrome DevTools)
- WebPageTest (opcional)

## Flujo recomendado
1) Ejecutar build: `npm run build`.
2) Preview: `npm run preview`.
3) Correr Lighthouse en Home e Información Turística.
4) Registrar resultados y ajustar.

Ojo al comparar: `vite preview` sirve los assets **sin comprimir y sin HTTP/2**.
Firebase Hosting sí los comprime (124 KB de CSS → 24 KB gzip), así que el
Performance de móvil en local sale ~10 puntos por debajo del de producción. El
CLS y el TBT sí son comparables.

---

## Reglas que no se pueden romper

Estas cuatro reglas son las que produjeron las regresiones de la auditoría de
julio de 2026 (Performance 69 en móvil). Cada una tiene un comentario en el
código apuntando aquí.

### 1. Todo bloque above-the-fold que dependa de RTDB reserva su altura

El contenido del CMS llega **después** del primer render. Si un bloque alto se
pinta solo cuando llegan los datos, empuja toda la página y el CLS se dispara.

- `HeroCarousel` mide 100vh. Mientras `loading` es true pinta
  `.hero-skeleton`, que reserva exactamente el mismo alto. Devolver `null` ahí
  costaba **CLS 1.0 en móvil** (≈24 puntos de Performance).
- La franja `.quick-stats` es opcional y configurable desde el panel. `Home.jsx`
  memoriza su altura medida por tramo de viewport y reserva ese hueco mientras
  carga. Hoy no hay estadísticas configuradas (`content/siteSettings` es null),
  así que no reserva nada; si un editor las activa, la primera visita en frío de
  cada dispositivo puede tener un salto y a partir de la segunda ya no.

**Si añades una sección nueva arriba del pliegue**, dale altura reservada o
móntala por debajo del hero.

### 2. `firebase/auth` nunca se importa de forma estática desde la ruta pública

`getAuth()` en el ámbito de un módulo de la ruta crítica hacía que cada visita
anónima descargara el chunk de auth **más** `promoweapp.firebaseapp.com/__/auth/iframe.js`
(95 KB, cross-origin) **más** una llamada encadenada a `identitytoolkit`. Era la
cadena crítica más larga de la portada: 2 881 ms.

- Usa siempre `services/authLazy.js` (`loadAuth()`), que importa el SDK a
  demanda.
- Para un visitante **anónimo en una ruta pública el SDK no se carga en
  absoluto** (29 KB y una petición menos). `AuthContext` decide en el estado
  inicial (`deferAuth`) y arranca ya con `authReady`/`profileReady` en true,
  porque no hay ninguna sesión que resolver. Si navega a /login o /admin,
  `startAuthRef` lo carga al vuelo. Quien sí tuvo sesión lo carga de inmediato
  gracias a la pista en localStorage, así que la cabecera no parpadea.
- `initializeAuth` se configura **sin** `popupRedirectResolver`. Ese resolver es
  lo único que carga el iframe de gapi y solo hace falta para
  `signInWithPopup`/`signInWithRedirect`, que esta app no usa. Si algún día se
  añade login con Google, habrá que pasar el resolver y se recuperará el coste.

### 3. El grupo `firebase-core` va primero en `vite.config.js`

Rolldown asigna los módulos compartidos al primer grupo que los referencia. Con
`firebase-auth` declarado primero, el chunk "firebase-auth" acababa conteniendo
`@firebase/app`, así que **database, firestore, storage y functions colgaban de
él** y los 124 KB de autenticación se precargaban en la portada aunque el código
de auth fuese dinámico. El grupo `firebase-core`
(`app|util|component|logger`) tiene que quedar declarado antes que los demás.

Verificación tras cualquier cambio de chunking:

```bash
npm run build && grep modulepreload dist/index.html
```

No debe aparecer `firebase-auth`, `firebase-firestore` ni `firebase-storage`.

### 4. Las imágenes se validan al subir, no después

Ni `browser-image-compression` ni `sharp` amplían una imagen
(`withoutEnlargement`), así que un original pequeño se queda pequeño y luego se
estira. La portada llegó a producción con un original de **279x209 px mostrado a
pantalla completa**. `services/uploadService.js` valida ahora el ancho mínimo:

| Destino | Ancho mínimo |
|---|---|
| `heroSlides` / `portada` | 1600 px |
| Resto de contenido | 800 px |

El editor recibe un mensaje explícito en el panel. **No bajes estos mínimos**:
es el único punto donde se puede evitar el problema, porque después ya no hay
píxeles que recuperar.

### 5. El `srcset` del hero vive en `utils/heroImage.js` y nadie lo duplica

El LCP de la portada es la foto del hero, que solo se descubría al final de la
cadena `HTML → JS → WebSocket de RTDB → Storage`. `scripts/generate-public-pages.mjs`
emite ahora un `<link rel="preload" as="image">` con la primera diapositiva, leída
de RTDB en tiempo de build, así que la descarga arranca en paralelo con el
bundle. Bajó el Speed Index de móvil de ~4-7 s a ~2,1-2,7 s.

El preload y el `<img>` **tienen que resolver al mismo candidato**, o el
navegador descarga dos imágenes y el LCP empeora. Por eso `heroSrcSet` y
`HERO_SIZES` están en `src/utils/heroImage.js` y los importan tanto
`HeroCarousel.jsx` como el script. Si tocas uno, no copies la lógica: cambia el
módulo compartido.

Comprobación tras cualquier cambio del hero:

```bash
npm run build && grep -c 'as="image"' dist/index.html   # debe ser 1
```

Y en el navegador, con la pestaña Red abierta, la primera diapositiva debe
aparecer **una sola vez**.

Si un editor cambia la portada sin reconstruir, el preload apunta a la imagen
anterior: se desperdicia una descarga, no se rompe nada. Un `npm run build`
lo corrige.

### 6. El sitio público no abre WebSocket; el panel sí

`services/contentSource.js` decide de dónde sale el contenido:

| Contexto | Transporte | SDK de RTDB |
|---|---|---|
| Rutas públicas | REST, una lectura por nodo | **no se carga** |
| `/admin/*` | WebSocket con `onValue` | importación dinámica |
| Dev con emuladores | WebSocket | importación dinámica |

Un turista no necesita tiempo real; un editor sí. Lo que se gana quitando el
WebSocket del sitio público:

- **bf-cache desbloqueado.** `Pages with WebSocket cannot enter back/forward
  cache` era el último motivo que quedaba; la auditoría pasa de 0 a 1.
- **Se acaba el fallback a long-polling.** Cuando el WebSocket no conecta —cosa
  que en el entorno de PageSpeed pasa siempre, y en redes con proxy también—
  Firebase cae a `/.lp?dframe=t`, y ese transporte trae listeners `unload`
  obsoletos servidos por Google, errores en consola y ~81 KB sin caché. Sin
  WebSocket no hay a qué caer.
- **LCP de 2,7-2,9 s a 2,4 s** y el chunk `firebase-database` (142 KB) fuera del
  bundle público.

El precio, aceptado a conciencia: quien tenga la página abierta no verá una
publicación nueva hasta recargar.

**Si tocas esto, comprueba que sigue sin haber WebSocket:**

```bash
npm run build && grep modulepreload dist/index.html   # sin firebase-database
```

Basta con que un módulo del árbol público importe `firebase/database` —aunque
sea de forma dinámica y diferida— para que vuelva el chunk y, con él, el
WebSocket.

#### Lo que NO funcionó, para no repetirlo

Antes de llegar aquí se probó una variante intermedia: leer por REST **y además**
abrir el WebSocket al quedar el navegador ocioso. Midió unos 10 puntos peor:

| Variante | Perf (mediana) | TBT (mediana) | TTI |
|---|---|---|---|
| Solo WebSocket al montar | 91 | 199 ms | 3,4 s |
| REST + WebSocket diferido, SDK dinámico | 82 | 335 ms | 6,8 s |
| REST + WebSocket diferido, SDK estático | 82 | 443 ms | 4,4 s |
| **Solo REST (actual)** | **93** | **155 ms** | — |

*Comparables solo porque se midieron con `benchmarkIndex` equivalente
(~840-1270). Ver más abajo.*

La lección: **diferir trabajo no lo elimina, lo mueve**. El TBT se mide entre FCP
y TTI; al retrasar el SDK y el WebSocket, `interactive` se iba de 2,6 s a
4,4-6,8 s y arrastraba hacia dentro parseos que antes caían fuera. Un perfil de
CPU con throttling x4 lo confirmó: el coste dominante era `(program)`, o sea
compilación de V8, no lógica propia.

Eliminar el trabajo sí funciona; diferirlo, no. Antes de diferir algo pesado,
comprueba si ya se evaluaba antes del FCP: si es así, diferirlo empeora el TBT.

Por motivo parecido tampoco se emite `preconnect` a Realtime Database: la
precarga del hero ya satura el enlace en la ventana crítica.

### Higiene de medición: mira siempre `benchmarkIndex`

Lighthouse guarda en cada informe un índice de CPU de la máquina que midió:

```bash
node -e "console.log(require('./informe.json').environment.benchmarkIndex)"
```

Durante esta auditoría ese índice cayó de ~4000 a ~900 en la misma sesión, y con
él la puntuación de 95-97 a 89-93 **sin ningún cambio de código**. Dos informes
con índices muy distintos no son comparables: parecerá que una optimización
funcionó o falló cuando lo único que cambió fue la carga de la máquina.

Regla: al comparar variantes, ejecútalas seguidas y descarta la comparación si
los `benchmarkIndex` difieren en más de ~30 %. Descarta también el primer run
tras cada despliegue: la caché de borde de Firebase Hosting está fría y da
sistemáticamente 5-10 puntos menos.

### 6 bis. Respeta el ahorro de datos

`HeroCarousel` no precarga las diapositivas siguientes cuando
`navigator.connection.saveData` está activo o la red es 2G: son ~60 KB cada una
y quien va justo de datos quizá ni las vea. La activa se pinta igual; solo se
renuncia a que la transición sea instantánea.

Medido en la portada: 23 peticiones y 712 KB en una conexión normal, 22 y
660 KB con ahorro de datos.

### 7. El `crossorigin` de un `preconnect` tiene que coincidir con quien lo usa

Chrome guarda los sockets en pools separados según el modo de credenciales, así
que **un `preconnect` con `crossorigin` solo lo reutiliza una petición CORS
anónima**. Si no coinciden, la conexión queda abierta sin que nadie la use y el
recurso renegocia DNS+TCP+TLS igual: PageSpeed lo reporta como *"Conexión previa
no utilizada. Comprueba que el atributo crossorigin se use correctamente"*.

| Origen | Cómo se pide | `crossorigin` en el preconnect |
|---|---|---|
| `firebasestorage.googleapis.com` | `<img>` sin atributo → no-CORS | **NO** |
| `<VITE_FIREBASE_DATABASE_URL>` | `fetch()` cross-origin → CORS anónimo | **SÍ** |

Se midió con CDP sobre la conexión real antes de corregirlo: la imagen del LCP
pagaba 52 ms de DNS + 187 de TCP + 129 de TLS **teniendo** preconnect.

Comprobación (`connectionReused` debe ser `true` a partir de la primera):

```js
cdp.on('Network.responseReceived', e => console.log(
  e.response.url, e.response.connectionReused, e.response.protocol));
```

La URL de RTDB no se escribe a mano: `index.html` usa `%VITE_FIREBASE_DATABASE_URL%`,
que Vite sustituye en build y en dev.

### 8. El REST de Realtime Database habla HTTP/1.1: agrupa las lecturas

Medido con CDP: `firebaseio.com` responde con `http/1.1`, no h2. Las 26 rutas que
necesita la portada se repartían en **5 conexiones**, cada una pagando su TCP+TLS,
y en tandas de 6 por el límite de HTTP/1.1. En una red lenta eso son segundos.

`ContentContext` agrupa: si una ruta necesita `BULK_THRESHOLD` (8) rutas o más,
pide `content.json` entero en **una** petición y lo reparte en memoria. Los bytes
son los mismos —el árbol completo pesa lo que la suma de sus nodos— pero en una
sola conexión. Las rutas estrechas (`/eventos`, `/galeria`) siguen pidiendo nodo
a nodo, que para 1-3 nodos es más barato.

Si la lectura completa falla, reintenta nodo a nodo antes de dar la página por
vacía.

Comprobación:

```
portada      → 1 petición
/eventos     → 3 peticiones
```

### 9. Los archivos que deben servirse tal cual van en `public/`

El `rewrite` comodín de `firebase.json` (`** → /index.html`) se traga cualquier
ruta que no exista como archivo estático. `/llms.txt` devolvía el HTML del SPA
con `Content-Type: text/html`, y por eso la auditoría de accesibilidad para
agentes se quejaba de que "no tiene H1 ni enlaces": estaba leyendo el shell de
React, no un markdown.

Firebase Hosting sirve los estáticos **antes** de aplicar rewrites, así que basta
con que el archivo exista en `public/`. No hace falta tocar la configuración.

Comprobación de cualquier archivo que deba servirse crudo:

```bash
curl -s -o /dev/null -w "%{http_code} %{content_type}\n" https://promoweapp.web.app/llms.txt
```

Si responde `text/html`, el archivo no existe y lo está atendiendo el SPA.

---

## Variantes de imagen

Cada imagen del CMS guarda cuatro anchos, y `ContentImage` los declara como
`srcset` para que el navegador elija según el hueco real y la densidad:

| Variante | Ancho | Campo en RTDB | Para qué |
|---|---|---|---|
| `detail` | 1600 px (1920 en portadas) | el propio campo de imagen | fichas y portada |
| `wide` | 1152 px | `wide` | **portadas** en móvil DPR ≥ 2,6 |
| `card` | 1024 px | `card` | tarjetas en móvil retina |
| `thumbnail` | 640 px | `thumbnail` | escalón intermedio |
| `small` | 400 px | `small` | tarjetas en escritorio DPR 1 |

Cada variante existe porque se midió un salto concreto en el `srcset`:

- `small` — en escritorio DPR 1 una tarjeta ocupa ~373 px y se servía la de
  640 px. No se genera para portadas (son a sangre completa).
- `wide` — un móvil de 412 px con DPR 2,6 necesita ~1081 px: sin este escalón
  saltaba de 1024 a la variante grande y pagaba un 28 % más **por diapositiva**
  (81/90/70 KB → 60/65/52 KB). Solo se genera para portadas.

Regla general: cuando añadas una anchura, calcula antes qué densidad de pantalla
la va a pedir (`ancho CSS × DPR`) y comprueba en el navegador qué candidato
elige de verdad. Un escalón que nadie selecciona es peso muerto en Storage.

Las genera tanto el panel (`services/uploadService.js`) como el reprocesador
(`scripts/optimize-storage-images.mjs`), con los mismos presupuestos. Si añades
una variante hay que tocar **los dos**, más `ContentImage`, el normalizador y los
tres puntos de guardado del panel, o el contenido nuevo y el reprocesado dejarán
de tener los mismos escalones.

### Declarar `sizes` con anchos medidos, no estimados

Una variante nueva no sirve de nada si `sizes` miente. La galería declaraba
`640px` para todas sus celdas cuando siete de las ocho miden 373 px en
escritorio, así que seguían bajando la variante de 640w teniéndola de 400w. Las
constantes están en `ContentImage.jsx` (`GALLERY_TILE_SIZES`,
`GALLERY_FEATURED_SIZES`) con los anchos medidos en 412/768/1100/1350/1920 px.

Si cambias una rejilla, vuelve a medir:

```js
document.querySelectorAll('.galeria-item')  // .getBoundingClientRect().width
```

### Regenerar variantes que falten

El script solo genera las que faltan, así que se puede relanzar sin recomprimir
nada:

```bash
node scripts/optimize-storage-images.mjs            # simulación
node scripts/optimize-storage-images.mjs --apply    # aplica
```

`--apply` necesita `GOOGLE_OAUTH_ACCESS_TOKEN` o una sesión de `gcloud`. **Haz
respaldo de `content` antes**; basta con lo que se va a tocar:

```bash
curl -s "$VITE_FIREBASE_DATABASE_URL/content.json" -o backups/content-$(date +%Y%m%d-%H%M%S).json
```

### Lo que NO funciona: recodificar lo existente

Bajar la calidad de las variantes ya generadas **no compensa**. Se midió sobre
las imágenes reales: están a 0,068-0,075 bytes/píxel, que ya es eficiente, y
reencodar a q60 ahorra un 8-15 % *degradando* (es WebP sobre WebP, con pérdida
generacional). El aviso de PageSpeed "aumentar el factor de compresión" no
aplica aquí; estima contra un objetivo genérico que estas imágenes ya cumplen.

Transcodificar a AVIF tampoco: los originales ya no están en Storage para la
mayoría, así que sería otra pasada con pérdida sobre WebP. Valdría la pena solo
si se regenerase desde originales.

---

## Puntos abiertos y por qué

Diagnósticos de Lighthouse que siguen en ámbar. Ninguno tiene peso en la
puntuación (son *diagnostics*, no *metrics*), así que se documentan en vez de
forzarlos.

### `image-delivery` en móvil — 193 KiB que en su mayoría no son un defecto

En escritorio esto ya está resuelto con la variante `small`:
`uses-responsive-images` pasó de 144 KiB a **0** e `image-delivery` de 147 a
18 KiB.

En móvil la cifra no se mueve, y es esperado. La métrica compara el tamaño
natural con el tamaño **CSS**, ignorando la densidad de pantalla: dice que una
imagen de 1024x768 sobra para un hueco de 377x283, pero en el móvil que emula
—DPR 2,625— ese hueco necesita 990 px reales. El navegador está eligiendo bien;
servirle algo menor se vería borroso.

O sea: no persigas ese número en móvil. Si algún día baja de verdad será porque
se sirvió peor calidad, no porque se optimizó.

### `unused-css-rules` — ~19 KB de 124 KB

Solo el 15 % del CSS no se usa en la portada, así que el monolito está bastante
aprovechado. La solución habitual —inline del CSS crítico y carga asíncrona del
resto— **está bloqueada por la CSP**: `style-src 'self'` prohíbe los `<style>`
inline, y `script-src 'self'` prohíbe el `onload="this.media='all'"` que carga el
resto. Habría que generar un hash SHA-256 por build e inyectarlo en la CSP de
`firebase.json`, que es estática. Coste alto, beneficio ~40 ms.

### `bf-cache` — 1 motivo

`Pages with WebSocket cannot enter back/forward cache`. Lo provoca el WebSocket
de Realtime Database, que es lo que hace que el contenido del CMS se actualice en
vivo. Es una limitación del navegador (`Pending browser support`), no del código:
no se arregla sin renunciar al tiempo real. Los otros dos motivos —
`cache-control: no-store` en el documento — sí se corrigieron pasando el HTML a
`no-cache` en `firebase.json`.

---

## Cabeceras de caché (`firebase.json`)

| Ruta | Cache-Control | Motivo |
|---|---|---|
| `**/*.html`, `/` | `no-cache` | El shell debe revalidar siempre. `no-store` bloqueaba el bfcache y servía HTML rancio tras un deploy, que es justo lo que parchea el handler de `vite:preloadError` en `main.jsx`. |
| `/assets/**`, `/fonts/**` | `max-age=31536000, immutable` | Nombres con hash de contenido. |
| Imágenes de `public/` | `max-age=2592000` | No llevan hash: si reemplazas una, **renómbrala** o los navegadores servirán la vieja hasta 30 días. |
| Storage (`cms/optimized/**`) | `max-age=2592000, immutable` | Cada subida genera un token nuevo, así que la URL cambia. |

## Checklist técnico
- Comprimir imágenes (WebP) y definir tamaños responsivos.
- Lazy load en imágenes y galerías.
- Evitar bundles grandes (code-splitting por rutas).
- Caché correcta de assets estáticos.
- Evitar renders innecesarios en componentes pesados.
- Mantener el bundle por debajo de 250 KB gzip por ruta principal.
