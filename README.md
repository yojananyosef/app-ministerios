# App Ministerios

Aplicacion de diagnostico integral para Ministerios de Apoyo, con trazabilidad y control de acceso por roles.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS
- Bun como runtime y gestor de paquetes

## Estado de implementacion

Ya implementado en esta iteracion:

- Flujo de acceso personalizado por usuario predefinido:
	- Paso 1: usuario + contrasena principal (ministerio o fundacion)
	- Paso 2 (solo ministerios): seleccion de categoria miembro/lider
	- Si elige lider: activacion con PIN de lider
- Rol principal admin (Fundacion Fe) con visibilidad total y control de permisos de detalle para lideres por ministerio
- Pre-encuesta demografica (5 preguntas iniciales)
- Instrumento completo con 24 preguntas oficiales y escala Likert
- Logica de puntuacion con inversion en los 5 items negativos definidos
- Resultado por dimension (0-24) y total global (0-96)
- Mensajes de reforzamiento positivo por nivel
- Panel inicial de lider (vista macro por ministerio)
- Dashboard inicial de admin
- Exportacion CSV y XLSX desde API backend (con fallback local)
- Modo offline con cola de pendientes y sincronizacion automatica al reconectar
- API de envio de encuesta con validacion server-side
- Sesion segura con cookie HttpOnly firmada (login/logout/session)
- Catalogo de ministerios servido por API (Supabase o fallback)
- Proteccion de rutas con middleware (rol admin/lider y APIs sensibles)
- Paneles admin/lider consumen datos desde API + Supabase (sin lectura local)
- Trazabilidad de eventos en audit_logs (login, activacion de rol, envios, exportaciones, cambios de permisos)
- Historial de resultados con filtros por periodo y comparacion entre intentos del mismo usuario

## Credenciales demo

- Admin Fundacion Fe:
	- Usuario: fundacionfe
	- Clave: admin2026

- Ministerios (usuario + clave principal + PIN de lider):
	- Aproas:
		- Usuario: aproas
		- Clave principal: aproas123
		- PIN lider: 9090
	- Manos a la Obra:
		- Usuario: manosalaobra
		- Clave principal: manos123
		- PIN lider: 8080
	- Mapu:
		- Usuario: mapu
		- Clave principal: mapu123
		- PIN lider: 7070
	- Aromos:
		- Usuario: aromos
		- Clave principal: aromos123
		- PIN lider: 6060
	- Consultorio Biblico:
		- Usuario: consultoriobiblico
		- Clave principal: cb123
		- PIN lider: 5050
	- Puma:
		- Usuario: puma
		- Clave principal: puma123
		- PIN lider: 4040

Nota: si defines ADMIN_PASSWORD en variables de entorno, ese valor reemplaza la clave admin anterior.

## Rutas principales

- Inicio: /
- Acceso: /acceso
- Encuesta: /encuesta
- Resultado: /resultado
- Panel lider: /lider
- Dashboard admin: /admin

## API incluidas

- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/session
- GET /api/ministries
- GET /api/dashboard/summary
- GET /api/admin/ministries-access
- POST /api/admin/ministries-access
- GET /api/results/me

- POST /api/survey/submit
	- Calcula resultado en servidor
	- Usa identidad de la cookie de sesion (no confia en rol/ministerio enviados por cliente)
	- Persiste en Supabase cuando hay variables configuradas
	- Si no hay Supabase, devuelve resultado sin persistencia
- GET /api/admin/export?format=csv
- GET /api/admin/export?format=xlsx

## Variables de entorno

- SESSION_SECRET (obligatoria para firma de sesion en servidor)
- CRON_SECRET (opcional; si se define, el endpoint keep-alive exige `Authorization: Bearer <valor>`)
- ADMIN_PASSWORD (clave de rol admin en servidor)
- ADMIN_USERNAME (usuario admin de fundacion, por defecto fundacionfe)
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY
- SUPABASE_SERVICE_ROLE_KEY

## Base de datos en pausa

Supabase pausa los proyectos del plan gratuito tras una ventana de inactividad. El proyecto
debe recibir trafico al menos una vez al dia para no entrar en ese estado.

El keep-alive vive en `GET /api/cron/keep-alive` y funciona en dos capas:

1. **Cron de Vercel** (`vercel.json`): una vez al dia a las 12:00 UTC. El plan Hobby solo
   permite una ejecucion diaria, asi que por si solo es insuficiente.
2. **Workflow de GitHub Actions** (`.github/workflows/keep-supabase-awake.yml`): cada 6 horas.
   Es la capa que realmente sostiene el proyecto, ya que no depende del limite de Vercel.

Detalles importantes del endpoint:

- Responde siempre HTTP 200 e informa el resultado en el cuerpo (`ok`, `schemaReady`).
  Asi un monitor externo distingue "endpoint caido" de "base de datos pausada".
- Hace hasta 3 intentos con backoff y timeout de 8s por intento, porque un proyecto
  pausado tarda varios segundos en responder al despertar.
- Sondea la raiz de PostgREST y no una tabla, para que siga funcionando aunque el schema
  este vacio o la cache de esquema este fria.
- `schemaReady: false` indica que la base responde pero le faltan las tablas. En ese caso
  hay que ejecutar `supabase/restore.sql` en el SQL Editor.

Verificacion rapida:

```bash
curl -s https://appministerios.vercel.app/api/cron/keep-alive
```

## Ejecucion

1. Instalar dependencias:

```bash
bun install
```

2. Levantar entorno local:

```bash
bun dev
```

3. Abrir en navegador:

http://localhost:3000

## Nota importante

Esta version opera con backend API, cookies HttpOnly firmadas, trazabilidad auditada y persistencia Supabase para flujos principales.
La app prioriza historial y resultados desde backend, manteniendo fallback local solo para continuidad operativa offline de encuestas cuando hay interrupciones de conectividad.

Fallback offline actual:
- Miembro/encuesta: permitido (cola local pendiente/synced).
- Panel admin/lider: no usan fallback local, dependen de backend/Supabase.
- Resultado personal: prioriza historial backend por usuario/fecha y solo usa fallback local si backend no responde.

Politica de visibilidad lider:
- Vista general: siempre disponible (promedios y estado global del ministerio).
- Vista detallada: solo si el admin de Fundacion Fe la habilita para ese ministerio.

## Arquitectura visual

- Diagrama ER y DFD detallado: [docs/arquitectura.md](docs/arquitectura.md)
