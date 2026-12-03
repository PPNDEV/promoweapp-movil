# Operación segura

## Entornos

- Desarrollo: emuladores con `VITE_USE_FIREBASE_EMULATORS=true`.
- Pruebas: proyecto Firebase independiente y canal preview de Hosting.
- Producción: `promoweapp`; nunca reutilizar secretos de pruebas.

## Respaldo y migraciones

Ejecuta primero la simulación:

```powershell
.\scripts\backup-production.ps1 -ProjectId promoweapp -FirestoreBucket TU_BUCKET
```

Solo después de revisar los destinos, agrega `-Execute`. Las migraciones de
`MIGRATIONS.md` deben ejecutarse después de este respaldo.

## Rollback

1. Hosting: restaura la versión anterior desde Firebase Hosting Releases.
2. Functions: vuelve a desplegar el commit anterior; no borres funciones en el
   mismo incidente.
3. Reglas: despliega el archivo del commit anterior.
4. Datos: importa el export de Firestore y restaura RTDB únicamente después de
   calcular el impacto de escrituras posteriores al respaldo.

## Monitoreo y costos

- Activa alertas de presupuesto al 50 %, 80 % y 100 % en Google Cloud Billing.
- Configura alertas para errores de Functions, latencia y respuestas 5xx.
- Revisa App Check, Authentication y reglas denegadas semanalmente.
- Rota `CAPTCHA_SECRET` e `IP_HASH_SECRET` y documenta la fecha, nunca el valor.
