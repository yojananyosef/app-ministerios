# Arquitectura de App Ministerios

## Vision general

La aplicacion usa Next.js con rutas App Router, APIs server-side y Supabase (Postgres) para persistencia y trazabilidad.

## ER Diagram (Entidad-Relacion)

## ER Diagram (ASCII - Consola)

```text
+-----------------------------+
|          ministries         |
+-----------------------------+
| PK id                       |
| name                        |
| username                    |
| shared_password             |
| leader_pin                  |
| leader_detailed_enabled     |
| created_at                  |
+-----------------------------+
    | 1
    |----------------------+
    |                      |
    | N                    | N
+----------------------+   +--------------------------+
|      app_users       |   |    survey_submissions    |
+----------------------+   +--------------------------+
| PK id                |   | PK id                    |
| FK ministry_id       |   | FK ministry_id           |
| display_name         |   | ministry_name            |
| role                 |   | role                     |
| created_at           |   | participant              |
+----------------------+   | demographics (jsonb)     |
         | answers (jsonb)          |
         | dimension_scores (jsonb) |
         | total_score              |
         | total_max                |
         | created_at               |
         +--------------------------+

    ministries (1) ------------------------- (N) audit_logs

+-----------------------------+
|          audit_logs         |
+-----------------------------+
| PK id                       |
| actor_name                  |
| actor_role                  |
| ministry_id                 |
| action                      |
| details (jsonb)             |
| created_at                  |
+-----------------------------+
```

## DFD Nivel 1 (ASCII - Consola)

```text
[Usuario Ministerio] --------------------+
           |
           v
        +---------------------+
        |  API auth login     |
        |  (paso 1 y paso 2)  |
        +---------------------+
           |
      +----------------+----------------+
      |                                 |
      v                                 v
         [Cookie sesion HttpOnly]         [Supabase Postgres]
               |
               v
               [audit_logs]

[Usuario Ministerio] --> [Encuesta 24 preguntas] --> [API survey submit]
              |
              v
            [Motor scoring]
              |
            +-------+------+
            |              |
            v              v
          [survey_submissions] [audit_logs]

[Usuario Ministerio] --> [Pantalla resultados] --> [API results me] --> [survey_submissions]
                      --> [audit_logs]

[Admin Fundacion Fe] --> [Dashboard admin] --> [API dashboard summary] --> [survey_submissions]
[Admin Fundacion Fe] --> [Permisos lider] --> [API admin ministries access]
                 |                     |
                 v                     v
            [ministries]          [audit_logs]

[Admin/Lider] --> [Exportacion CSV/XLSX] --> [API admin export] --> [survey_submissions]
                   --> [audit_logs]
```

## DFD Nivel 2 (ASCII - Consola: Resultados y Comparacion)

```text
[Usuario autenticado]
  |
  v
[API /results/me?startDate&endDate]
  |
  v
{Sesion valida?} -- no --> [401]
  |
       si
  v
[Query: ministry_id + participant + role]
  |
  v
[Filtro por periodo]
  |
  v
[Reconstruccion SurveyResult desde dimension_scores]
  |
  v
[Historial ordenado desc por fecha]
  |
  v
[UI resultados]
   |                 \
   |                  \
   v                   v
[Intento actual]   [Intento base]
  \             /
   \           /
    v         v
      [Comparador de intentos]
    |
    v
    [Delta total + delta por dimension]
```

## Version Mermaid (opcional)

```mermaid
erDiagram
  ministries {
    text id PK
    text name
    text username
    text shared_password
    text leader_pin
    boolean leader_detailed_enabled
    timestamptz created_at
  }

  app_users {
    uuid id PK
    text ministry_id FK
    text display_name
    text role
    timestamptz created_at
  }

  survey_submissions {
    uuid id PK
    text ministry_id FK
    text ministry_name
    text role
    text participant
    jsonb demographics
    jsonb answers
    jsonb dimension_scores
    int total_score
    int total_max
    timestamptz created_at
  }

  audit_logs {
    uuid id PK
    text actor_name
    text actor_role
    text ministry_id
    text action
    jsonb details
    timestamptz created_at
  }

  ministries ||--o{ app_users : "contains"
  ministries ||--o{ survey_submissions : "receives"
  ministries ||--o{ audit_logs : "scope"
```

## DFD Nivel 1 (Flujo de Datos)

```mermaid
flowchart TD
  U1[Usuario ministerio] --> A1[Login paso 1 usuario y clave principal]
  U1 --> A2[Login paso 2 categoria miembro/lider]
  U2[Admin Fundacion Fe] --> A1

  A1 --> APIAuth[/API auth login/]
  A2 --> APIAuth
  APIAuth --> C1[(Cookies de sesion HttpOnly)]
  APIAuth --> DB[(Supabase Postgres)]
  APIAuth --> AUD[(audit_logs)]

  U1 --> ENC[Formulario encuesta 24 preguntas]
  ENC --> APISubmit[/API survey submit/]
  APISubmit --> Engine[Motor de scoring e inversion]
  Engine --> DB
  APISubmit --> AUD

  U1 --> RES[Pantalla resultados + historial + comparacion]
  RES --> APIRes[/API results me/]
  APIRes --> DB
  APIRes --> AUD

  U2 --> ADM[Dashboard administrador]
  ADM --> APIDash[/API dashboard summary/]
  APIDash --> DB

  U2 --> Perm[Gestion permiso detalle lider]
  Perm --> APIPerm[/API admin ministries access/]
  APIPerm --> DB
  APIPerm --> AUD

  U2 --> Exp[Exportacion CSV/XLSX]
  Exp --> APIExp[/API admin export/]
  APIExp --> DB
  APIExp --> AUD

  U3[Lider ministerio] --> LDR[Panel lider]
  LDR --> APIDash
```

## DFD Nivel 2 (Resultados y comparacion)

```mermaid
flowchart LR
  R1[Usuario autenticado] --> R2[/API results me?startDate&endDate/]
  R2 --> V1{Sesion valida}
  V1 -- No --> E1[401]
  V1 -- Si --> Q1[Query por ministry_id + participant + role]
  Q1 --> Q2[Filtrar por periodo]
  Q2 --> Q3[Mapear dimension_scores a SurveyResult]
  Q3 --> O1[Historial ordenado por fecha]
  O1 --> UI[UI resultado]
  UI --> CMP[Comparador intento actual vs intento base]
  CMP --> OUT[Delta total y delta por dimension]
```
