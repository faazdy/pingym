# PinGym — Documentación completa

**v1.1.0 · Backend + Frontend**

API REST para gestión de gimnasios: autenticación, clientes, membresías, rutinas, asistencia, casilleros, progreso, posts y más. Frontend en Vue 3 + Vite.

> **Backend:** `http://localhost:3000` · **Frontend:** `http://localhost:5173`

---

## Índice

- [Stack tecnológico](#stack-tecnológico)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Iniciar el proyecto desde la raíz](#iniciar-el-proyecto-desde-la-raíz)
- [API Reference](#api-reference)
  - [Autenticación — /api/auth](#auth----apiauth)
  - [Superadmin — /api/superadmin](#superadmin----apisuperadmin)
  - [Clients — /api/clients](#clients----apiclients)
  - [Memberships — /api/memberships](#memberships----apimemberships)
  - [Routines — /api/routines](#routines----apiroutines)
  - [Attendance — /api/attendance](#attendance----apiattendance)
  - [Lockers — /api/lockers](#lockers----apilockers)
  - [Progress — /api/progress](#progress----apiprogress)
  - [Posts — /api/posts](#posts----apiposts)
  - [Exercises — /api/exercises](#exercises----apiexercises)
  - [QR — /api/qr](#qr----apiqr)
  - [Trainers — /api/trainers](#trainers----apitrainers)
- [Autenticación con JWT](#autenticación-con-jwt)
- [Frontend (Vue 3 + Vite)](#frontend-vue-3--vite)
- [Ejemplos de uso de la API](#ejemplos-de-uso-de-la-api)
- [Códigos de error](#códigos-de-error)

---

## Stack tecnológico

| Área | Tecnología |
|------|------------|
| Backend | Node.js + Express 5 (ESM) |
| Base de datos | PostgreSQL (postgres.js) |
| Auth | JWT + bcrypt |
| Frontend | Vue 3 + Vite 7 |
| Estado | Pinia |
| HTTP cliente | Axios |

---

## Estructura del proyecto
Arquitectura por capas.

```
gymsaas/
├── package.json           # Scripts raíz: build, start backend/frontend
├── docker-compose.yml     # Postgres local + init sql
├── backend/
│   ├── app.js             # Express, CORS, rutas API
│   ├── .env               # Variables de entorno (no subir a Git)
│   ├── config/db.js       # Conexión PostgreSQL
│   ├── src/server.js      # Arranque del servidor
│   ├── routes/            # auth, clients, memberships, routines, attendance,
│   │                      #   lockers, progress, posts, exercises, qr,
│   │                      #   trainers, superadmin
│   ├── controllers/
│   ├── utils/             # permisos, cuentas, fechas, salida y borrado de gyms
│   └── middleware/auth.middleware.js
├── frontend/
│   ├── src/
│   │   ├── main.js
│   │   ├── App.vue
│   │   ├── services/api.js  # Axios con baseURL e interceptores
│   │   ├── stores/auth.store.js
│   │   ├── router/routes.js
│   │   ├── components/      # shared/ y una carpeta por área: client/, staff/, superadmin/
│   │   └── pages/           # Login, Register, client/*, dashboard/* (staff), superadmin/*
│   ├── .env
│   └── vite.config.js
├── sql/
│   ├── init.sql            # Schema de la base de datos
│   └── migration_*.sql     # Cambios para bases ya creadas, se ejecutan a mano
└── docs/
    ├── index.html          # Documentación (HTML)
    └── README.md           # Esta documentación (Markdown)
```

---

## Iniciar el proyecto desde la raíz

En la **carpeta raíz del proyecto** (donde está el `package.json` principal).

### 1. Instalar dependencias (backend y frontend)

```bash
# Instala en backend y frontend a la vez
npm run start:project
```

O por separado:

```bash
npm run build:backend   # cd backend && npm install
npm run build:frontend  # cd frontend && npm install
```

### 2. Configurar variables de entorno

Crea `backend/.env` con al menos:

```env
# Conexión PostgreSQL (si usas Docker local → ver paso 3 Opción A; si usas producción → tu URL)
DATABASE_URL=postgresql://usuario:password@host:puerto/nombre_base

# Servidor
PORT=3000

# JWT (string largo aleatorio, recomendable un UUID)
JWT_SECRET=tu-secreto-superseguro

# Opcional: URL del frontend (para QR de registro)
FRONTEND_URL=http://localhost:5173
```

> ⚠️ No subas `.env` a Git. Debe estar en `.gitignore`.

### 3. Crear la base de datos

Puedes usar una base de datos **local con Docker** (recomendado para desarrollo) o una base **en producción** (Supabase, etc.).

#### Opción A — Base de datos local con Docker Compose (recomendado)

Desde la **carpeta raíz del proyecto**, levanta PostgreSQL con el `docker-compose.yml`. El contenedor monta la carpeta `sql/` como scripts de inicialización, así que `sql/init.sql` se ejecuta solo la primera vez. No necesitas credenciales de producción.

```bash
# En la raíz del proyecto (donde está docker-compose.yml)
npm run docker:init
```

Esto ejecuta `docker compose up -d`: Postgres queda en `localhost:5432`, usuario `postgres`, contraseña `gymsaaspass123`, base de datos `gymsaas`. En `backend/.env` usa:

```env
DATABASE_URL=postgresql://postgres:gymsaaspass123@localhost:5432/gymsaas
```

Comandos útiles:

```bash
npm run docker:stop    # Detener contenedores
npm run docker:restart # Reiniciar (down + up -d)
```

> ✅ Con esta opción no necesitas configurar Supabase ni ninguna DB en la nube para empezar a desarrollar.

#### Opción B — Base de datos en producción

Si prefieres usar una base de datos ya desplegada (por ejemplo Supabase): crea el proyecto y la base, luego ejecuta manualmente el contenido de `sql/init.sql` en el SQL Editor del proveedor. En `backend/.env` configura `DATABASE_URL` con las credenciales que te proporcione el servicio (usuario, contraseña, host, puerto y nombre de la base).

```env
DATABASE_URL=postgresql://usuario:password@host:puerto/nombre_base
```

Si la base ya existía, ejecuta las migraciones de `sql/` que le falten **antes** de desplegar el backend. Sin `migration_account_access.sql` no funciona el inicio de sesión.

### 4. Arrancar backend y frontend

```bash
# Terminal 1 — Backend
npm run start:backend

# Terminal 2 — Frontend
npm run start:frontend
```

Backend quedará en `http://localhost:3000`, frontend en `http://localhost:5173`.

> ✅ En la consola del backend deberías ver: `Servidor corriendo en puerto 3000` y `DB conectada: [...]`

### 5. Ejecutar las pruebas del backend

Requiere Node 21 o superior, Docker y las dependencias del backend instaladas. Las pruebas usan un Postgres desechable en `127.0.0.1:55432`, sin tocar tu base de desarrollo.

```bash
cd backend
npm run test:db                # levanta el contenedor pingym_test_db (tarda unos segundos)
npm test
docker stop pingym_test_db     # al terminar; el contenedor y sus datos se eliminan
```

La suite **borra y recrea el esquema** de la base que use. Puedes indicar otra con `TEST_DATABASE_URL`, pero solo se acepta si el host es `localhost` o `127.0.0.1`, el nombre termina en `_test` y la URL no lleva parámetros.

---

## API Reference

Base URL: `http://localhost:3000/api`

---

### Auth — `/api/auth`

Registro, login y CRUD de usuarios y gyms.

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | `/api/auth/register` | Público | Registro de cliente. (1) Sin `gym`: usuario independiente sin gym. (2) Con `gym` = UUID string: cliente vinculado a gym existente (registro por QR) |
| POST | `/api/auth/login` | Público | Login. Body: `{ email, password }`. No distingue mayúsculas en el correo. Devuelve `{ token, user }`. JWT 7 días. 403 si la cuenta o su gym están desactivados |
| GET | `/api/auth/gym-info/:gym_id` | Público | Datos básicos del gym para la pantalla de registro por QR (`id`, `name`). 404 si el gym está desactivado |
| POST | `/api/auth/register-user` | 🔒 Admin | Registrar trainer o client. Body: `name`, `email`, `password`, `role` (trainer \| client), opc. `phone`, `address`, `eps`, `emergency_contact` |
| PUT | `/api/auth/gym/:id_gym` | 🔒 Admin | Actualizar gym. Body: `name_gym`, `address`, `phone` |
| DELETE | `/api/auth/gym/:id_gym` | 🔒 Admin | Eliminar gym (cascada) |
| PUT | `/api/auth/user/:id_user` | 🔒 Admin | Actualizar usuario. Body: `name`, `email` |
| DELETE | `/api/auth/user/:id_user` | 🔒 Admin | Eliminar usuario. 409 si tiene progreso, asistencia, rutinas o noticias |

> ⚠️ La creación de un nuevo gym con su admin ya **no** se realiza desde `/api/auth/register`. Esta operación es exclusiva del módulo [Superadmin](#superadmin----apisuperadmin).

**Register — Body (usuario independiente, sin gym):**

```json
{
  "name": "Juan Pérez",
  "email": "juan@example.com",
  "password": "secret123"
}
```

**Register — Body (cliente vinculado a gym por QR):**

```json
{
  "name": "Juan Pérez",
  "email": "juan@example.com",
  "password": "secret123",
  "gym": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Login — Respuesta 200:**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "...",
    "name": "...",
    "email": "...",
    "role": "client",
    "gym_id": null,
    "gym_name": null,
    "client_profile_id": "..."
  }
}
```

---

### Superadmin — `/api/superadmin`

Exclusivo para el rol `superadmin`. Permite gestionar los gyms, los usuarios y los demás superadmins.

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | `/api/superadmin/create-gym` | 🔒 Superadmin | Crear un nuevo gym junto con su admin. Body: `gym` (`name`, `address?`, `phone?`) y `admin` (`name`, `email`, `password`) |
| GET | `/api/superadmin/gyms` | 🔒 Superadmin | Listar todos los gyms con su estado y su admin principal |
| PUT | `/api/superadmin/gyms/:id` | 🔒 Superadmin | Cambia solo lo que recibe: `name`, `address`, `phone`, `is_active` y el administrador, con `admin_id` (alguien del equipo del gym) o `admin` (`name`, `email`, `password`). El admin anterior pasa a trainer |
| DELETE | `/api/superadmin/gyms/:id` | 🔒 Superadmin | Eliminar el gym con su gente y todos sus datos |
| GET | `/api/superadmin/stats` | 🔒 Superadmin | Totales: `gyms`, `active_gyms`, `users`, `clients`, `routines` |
| GET | `/api/superadmin/users` | 🔒 Superadmin | Todos los usuarios menos los superadmins, con `gym_name`, `phone` e `is_active` |
| PUT | `/api/superadmin/users/:id` | 🔒 Superadmin | Cambia solo lo que recibe: `name`, `email`, `phone` (clientes), `role` (admin \| trainer \| client), `gym_id` (null = independiente, solo client), `is_active`, `password` |
| DELETE | `/api/superadmin/users/:id` | 🔒 Superadmin | Eliminar un usuario. 409 si tiene rutinas, progreso, asistencia o noticias |
| GET | `/api/superadmin/superadmins` | 🔒 Superadmin | Listar los superadmins |
| POST | `/api/superadmin/superadmins` | 🔒 Superadmin | Crear otro. Body: `name`, `email`, `password` |
| DELETE | `/api/superadmin/superadmins/:id` | 🔒 Superadmin | Quitar el acceso (borra la cuenta). 409 si es la propia |

Las contraseñas que se definen aquí tienen al menos 8 caracteres.

**create-gym — Body:**

```json
{
  "gym": {
    "name": "Iron Gym",
    "address": "Calle 72 #10-30",
    "phone": "601 456 7890"
  },
  "admin": {
    "name": "Admin Iron",
    "email": "admin@irongym.com",
    "password": "secret123"
  }
}
```

**create-gym — Respuesta 201:**

```json
{
  "gym": { "id": "...", "name": "Iron Gym", "address": "...", "phone": "...", "is_active": true, "created_at": "..." },
  "admin": { "id": "...", "name": "Admin Iron", "email": "...", "role": "admin", "gym_id": "..." }
}
```

**gyms — Respuesta 200:**

```json
[
  {
    "id": "...",
    "name": "Iron Gym",
    "address": "...",
    "phone": "...",
    "is_active": true,
    "created_at": "...",
    "admin": { "id": "...", "name": "Admin Iron", "email": "admin@irongym.com" }
  }
]
```

---

### Clients — `/api/clients`

Todos requieren JWT. Admin o trainer: mismo gym. Cliente: solo su propio perfil donde aplique.

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/api/clients/:gym_id` | Admin/Trainer | Clientes del gym con perfil, plan vigente (`membership_name`, `days_remaining`), `locker_number` y `progress_count` |
| GET | `/api/clients/detail/:id_client` | JWT | Un cliente por ID de perfil. Cliente solo el suyo |
| PUT | `/api/clients/detail/:id_client` | Admin | Actualizar perfil. Body: `phone`, `address`, `eps`, `emergency_contact` y, opcional, `name` con `email` |
| DELETE | `/api/clients/:id_user` | Admin | Eliminar cliente (parámetro es `user_id`). 409 si tiene historial |

---

### Memberships — `/api/memberships`

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/api/memberships/gym/:gym_id` | Admin/Trainer | Lista de planes del gym |
| POST | `/api/memberships` | Admin | Crear membresía. Body: `name`, `duration_days` |
| POST | `/api/memberships/assign` | Admin | Asignar a cliente. Body: `client_id`, `membership_id`, `start_date?` (por defecto hoy; como máximo, el día en que vence el plan vigente) |
| GET | `/api/memberships/client/:client_id` | Propio cliente o staff de su gym | Membresías del cliente (días restantes) |
| PUT | `/api/memberships/:id` | Admin | Actualizar. Body: `name`, `duration_days` |
| DELETE | `/api/memberships/:id` | Admin | Eliminar membresía. 409 si algún cliente la tiene o la tuvo |

---

### Routines — `/api/routines`

Los usuarios de gym y los usuarios independientes pueden gestionar rutinas. Un usuario sin gym gestiona solo sus propias rutinas (`gym_id = null`).

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/api/routines/gym/:gym_id` | Admin/Trainer + gym | Rutinas del gym, con `assigned_count` (clientes que la tienen asignada) |
| GET | `/api/routines/my` | JWT | Mis rutinas (asignadas a mí o creadas por mí) |
| GET | `/api/routines/exercises` | JWT | Igual que `GET /api/exercises` (globales, propios y del gym) |
| POST | `/api/routines` | JWT | Crear rutina. Body: `name`, `description?`, `trainer_id?`, `exercises?` (array `{ exercise_id, sets?, reps?, suggested_weight? }`). Solo el staff puede indicar en `trainer_id` a otra persona, que debe ser staff de su gym. La rutina y sus ejercicios se guardan en una sola transacción |
| GET | `/api/routines/:routine_id/exercises` | JWT | Ejercicios de una rutina (con acceso válido), con el último progreso propio |
| POST | `/api/routines/assign` | Admin/Trainer + gym | Asignar rutina a cliente. Body: `client_id`, `routine_id` |
| DELETE | `/api/routines/unassign` | Admin/Trainer | Desasignar rutina de cliente. Body: `client_id`, `routine_id` |
| GET | `/api/routines/client/:client_id` | JWT + gym | Rutinas asignadas a un cliente |
| POST | `/api/routines/:routine_id/exercises` | Staff del gym o creador | Añadir ejercicio a rutina. Body: `exercise_id`, `sets?`, `reps?`, `suggested_weight?` |
| DELETE | `/api/routines/:routine_id/exercises/:exercise_id` | Staff del gym o creador | Quitar ejercicio de rutina (`:exercise_id` = ID en `routine_exercises`) |
| PUT | `/api/routines/:routine_id` | Staff del gym o creador | Cambiar nombre y descripción. Body: `name`, `description?` (texto; si falta, queda vacía) |
| DELETE | `/api/routines/:routine_id` | Staff del gym o creador | Eliminar rutina. El staff la elimina con sus asignaciones; para su creador responde 409 si está asignada a un cliente |

**Permisos de acceso a rutinas:**

- Rutinas de gym: solo usuarios del mismo gym.
- Rutinas independientes (`gym_id = null`): solo el usuario que las creó (`trainer_id === user.id`) o clientes que las tienen asignadas.

**Ejercicios no visibles:** `POST /api/routines` y `POST /api/routines/:routine_id/exercises` responden 404 `{ "message": "Ejercicio no encontrado" }`, sin guardar nada, si algún `exercise_id` no existe o el usuario no puede verlo (ver [Exercises](#exercises----apiexercises)). Los errores 400 y los de la rutina (404/403) se informan antes.

**Ejercicios de la rutina — `GET /api/routines/:routine_id/exercises`:** salen en el orden en que se agregaron (`sort_order`). Una base creada antes de esa columna necesita `sql/migration_routine_exercise_order.sql`; sin ella, este endpoint responde 500. Cada fila incluye `last_progress_id`, `last_weight`, `last_reps` y `last_recorded_at`, tomados del registro más reciente del propio cliente en ese ejercicio. Son `null` si no hay registros o el usuario no tiene perfil de cliente (staff). `last_weight` llega como texto (columna `NUMERIC`), igual que `weight` en el historial de progreso.

```json
[
  {
    "id": "...",
    "routine_id": "...",
    "exercise_id": "...",
    "sets": 4,
    "reps": 10,
    "suggested_weight": "40",
    "exercise_name": "Sentadilla",
    "muscle_group": "Piernas",
    "exercise_description": "...",
    "last_weight": "42.5",
    "last_reps": 8,
    "last_recorded_at": "2026-12-30T15:04:05.000Z"
  }
]
```

---

### Attendance — `/api/attendance`

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | `/api/attendance/check-in` | Admin/Trainer | Registrar entrada. Body: `client_id` |
| GET | `/api/attendance/my` | JWT | Mi historial de asistencia |
| GET | `/api/attendance/:gym_id?from=&to=` | Admin/Trainer | Historial del gym entre dos momentos ISO (`to` no incluido). También admite `day=YYYY-MM-DD` o `week=YYYY-Wnn`. Sin query: últimos 30 días |

---

### Lockers — `/api/lockers`

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/api/lockers/my` | JWT + gym | Mi casillero asignado |
| GET | `/api/lockers/:gym_id` | Admin | Lista de casilleros del gym, con `client_name` si está ocupado |
| POST | `/api/lockers` | Admin | Crear casillero. Body: `locker_number` |
| POST | `/api/lockers/assign` | Admin | Asignar. Body: `client_id`, `locker_id`, `start_date?` (hoy o antes) |
| POST | `/api/lockers/release` | Admin | Liberar. Body: `client_id`, `locker_id` |
| DELETE | `/api/lockers/:id` | Admin | Eliminar. 409 si está ocupado o ya se ha usado |

---

### Progress — `/api/progress`

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | `/api/progress` | JWT | Registrar progreso. Un registro por ejercicio. Body: `client_id`, `exercise_id`, `weight?`, `reps?`. Cliente solo su propio `client_id`. Devuelve 201 con el registro |
| GET | `/api/progress/client/:client_id?exercise_id=uuid` | Propio cliente o staff de su gym | Progreso de un cliente (query opcional `exercise_id`) |
| PUT | `/api/progress/:id` | Propio cliente o staff de su gym | Corregir un registro. Body: `weight?`, `reps?`; el campo que no se envía (o llega `null`) se conserva. Devuelve 200 con el registro |
| DELETE | `/api/progress/:id` | Propio cliente o staff de su gym | Borrar un registro. Devuelve 200 `{ "message": "Registro eliminado" }` |

**Validación (POST y PUT):** se requiere al menos uno de `weight` (número finito >= 0) o `reps` (entero >= 0). Deben enviarse como números JSON, no como texto. Si no, 400 con `message`.

**Errores:** `POST` responde 404 `Ejercicio no encontrado` si el ejercicio no existe o el usuario no puede verlo. `PUT` y `DELETE` responden 404 `Registro no encontrado` si no existe y 403 si es de otro cliente.

**Registro — ejemplo:** `weight` es texto en las respuestas (columna `NUMERIC`).

```json
{ "id": "...", "client_id": "...", "exercise_id": "...", "weight": "42.5", "reps": 8, "created_at": "..." }
```

---

### Posts — `/api/posts`

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/api/posts/gym/:gym_id` | JWT + mismo gym | Posts del gym, con `author_role` |
| GET | `/api/posts/detail/:id` | JWT | Un post por ID |
| POST | `/api/posts` | Admin/Trainer | Crear. Body: `title`, `content?`, `image?` |
| PUT | `/api/posts/:id` | Admin/Trainer | Actualizar. Body: `title`, `content`, `image` |
| DELETE | `/api/posts/:id` | Admin/Trainer | Eliminar post |

---

### Exercises — `/api/exercises`

Los ejercicios ahora son propios de cada usuario o gym. Un usuario sin gym puede crear sus propios ejercicios.

**Visibilidad:**
- Usuario **con gym**: ve los ejercicios del gym + los creados por él + ejercicios globales (sin `created_by` ni `gym_id`).
- Usuario **sin gym (independiente)**: ve solo los creados por él + ejercicios globales.

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/api/exercises` | JWT | Lista de ejercicios visibles para el usuario autenticado. Incluye `created_by_name` |
| POST | `/api/exercises` | JWT | Crear ejercicio. Body: `name`, `muscle_group?`, `description?`. Se asigna `created_by = userId` y `gym_id` del token |
| PUT | `/api/exercises/:id` | JWT | Actualizar ejercicio. Solo el creador o admin/trainer del mismo gym |
| DELETE | `/api/exercises/:id` | JWT | Eliminar ejercicio. Solo el creador o admin del mismo gym |

**Permisos de edición/eliminación:**

| Acción | ¿Quién puede? |
|--------|---------------|
| Editar | Creador del ejercicio, o admin/trainer del mismo gym |
| Eliminar | Creador del ejercicio, o admin del mismo gym |

---

### QR — `/api/qr`

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/api/qr/register/:gym_id` | Público | Datos para QR: `gym_id`, `gym_name`, `register_url` |
| GET | `/api/qr/register/:gym_id/secure` | Admin | Mismo payload con token |

---

### Trainers — `/api/trainers`

Solo admin (gym_id del token).

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/api/trainers` | Admin | Lista de trainers del gym |
| POST | `/api/trainers` | Admin | Registrar. Body: `name`, `email`, `password` |
| PUT | `/api/trainers/:id` | Admin | Actualizar. Body: `name`, `email` |
| DELETE | `/api/trainers/:id` | Admin | Eliminar trainer. 409 si creó rutinas o noticias |

---

## Autenticación con JWT

Endpoints protegidos requieren el header:

```
Authorization: Bearer <token>
```

El token se obtiene con `POST /api/auth/login`. Contiene `id`, `role`, `gym_id`, `client_profile_id`. Expira en 7 días.

Cada petición comprueba en la base que la cuenta y su gym siguen activos y que el rol, el gym y la contraseña no han cambiado. Si algo cambió, responde 401 y hay que iniciar sesión de nuevo.

| Código | Motivo |
|--------|--------|
| 401 | Falta token, token inválido/expirado o sesión que ya no es válida |
| 403 | Rol insuficiente o recurso de otro gym |

---

## Frontend (Vue 3 + Vite)

El frontend usa `VITE_API_URL` (por defecto `http://localhost:3000/api`).

### Servicio API

`frontend/src/services/api.js`: instancia de Axios con `baseURL`, interceptor de request que añade `Authorization: Bearer <token>` desde `localStorage`, e interceptor de response que ante 401 limpia token y redirige a `/login`.

```javascript
import api from '@/services/api.js'

const { data } = await api.get('/clients/' + gymId)
const { data } = await api.post('/auth/register', body)
```

### Rutas y roles

| Ruta | Vista | Requisitos |
|------|-------|------------|
| `/login`, `/register` | Login, Register | Invitado (si ya hay sesión → dashboard o superadmin) |
| `/dashboard` | client/HomeView (cliente) o Dashboard (staff) | Auth |
| `/clients` | ClientPage | Auth, gym, admin o trainer |
| `/trainers` | TrainersView | Auth, gym, admin |
| `/memberships` | MembershipsView | Auth, gym, admin |
| `/routines` | client/RoutinesView o RoutinesView | Auth |
| `/routines/:routine_id` | client/RoutineDetailView o RoutineDetailView | Auth |
| `/exercises` | client/ExercisesView; con `?routine=<id>` agrega a esa rutina | Auth, cliente |
| `/my-gym` | client/MyGymView | Auth, gym, cliente |
| `/attendance` | AttendanceView | Auth, gym, staff (cliente → `/my-gym`) |
| `/lockers` | LockersView | Auth, gym, admin (cliente → `/my-gym`) |
| `/progress` | client/ProgressView o ProgressView | Auth |
| `/progress/:exercise_id` | client/ExerciseProgressView | Auth, cliente |
| `/posts` | PostsView | Auth, gym, staff (cliente → `/my-gym`) |
| `/qr` | QrView | Auth, gym, admin |
| `/superadmin` | superadmin/OverviewView | Auth, superadmin |
| `/superadmin/gyms` | superadmin/GymsView; `?new=1` crea y `?edit=<id>` edita | Auth, superadmin |
| `/superadmin/users` | superadmin/UsersView | Auth, superadmin |
| `/superadmin/superadmins` | superadmin/SuperadminsView | Auth, superadmin |

**Lógica del router (`routes.js`):**

- Si no hay sesión y la ruta requiere auth → redirige a `/login`.
- Si hay sesión y la ruta es guest → redirige a `/dashboard` (o `/superadmin` si el role es `superadmin`).
- Si la ruta es `superadminOnly` y el rol no es `superadmin` → redirige a `/dashboard`.
- Si la ruta requiere gym y el usuario no tiene gym → redirige a `/dashboard`.
- Si la ruta requiere roles específicos y el usuario no cumple → redirige a `/dashboard`.

El store `auth.store.js` guarda usuario y token; el router comprueba `requiresAuth`, `requiresGym`, `superadminOnly` y `roles` antes de entrar a cada ruta.

---

## Ejemplos de uso de la API

### 1. Login (fetch)

```javascript
const res = await fetch('http://localhost:3000/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'admin@gym.com', password: 'secret123' })
})
const data = await res.json()
localStorage.setItem('token', data.token)
```

### 2. Registrar gym + admin (superadmin)

```javascript
const res = await fetch('http://localhost:3000/api/superadmin/create-gym', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${superadminToken}`
  },
  body: JSON.stringify({
    gym: { name: 'Iron Gym', address: 'Calle 1', phone: '600 111 2222' },
    admin: { name: 'Admin Iron', email: 'admin@irongym.com', password: 'pass123' }
  })
})
const { gym, admin } = await res.json()
```

### 3. Registro público de cliente (independiente)

```javascript
const res = await fetch('http://localhost:3000/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'Juan Pérez',
    email: 'juan@example.com',
    password: 'secret123'
  })
})
const user = await res.json()
```

### 4. Registro público de cliente vinculado a gym (por QR)

```javascript
const res = await fetch('http://localhost:3000/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'Juan Pérez',
    email: 'juan@example.com',
    password: 'secret123',
    gym: gymId   // UUID del gym
  })
})
```

### 5. Obtener clientes del gym (con token)

```javascript
const token = localStorage.getItem('token')
const res = await fetch(`http://localhost:3000/api/clients/${gymId}`, {
  headers: { 'Authorization': `Bearer ${token}` }
})
const clientes = await res.json()
```

### 6. Crear ejercicio (cualquier usuario autenticado)

```javascript
await fetch('http://localhost:3000/api/exercises', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({ name: 'Press banca', muscle_group: 'Pecho', description: '...' })
})
```

### 7. Actualizar / eliminar ejercicio

```javascript
// Actualizar
await fetch(`http://localhost:3000/api/exercises/${exerciseId}`, {
  method: 'PUT',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({ name: 'Press banca inclinado' })
})

// Eliminar
await fetch(`http://localhost:3000/api/exercises/${exerciseId}`, {
  method: 'DELETE',
  headers: { 'Authorization': `Bearer ${token}` }
})
```

### 8. Crear rutina con ejercicios

```javascript
const res = await fetch('http://localhost:3000/api/routines', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    name: 'Rutina fuerza',
    description: '3 días por semana',
    exercises: [
      { exercise_id: exerciseUuid1, sets: 3, reps: 10, suggested_weight: 60 },
      { exercise_id: exerciseUuid2, sets: 3, reps: 12 }
    ]
  })
})
const rutina = await res.json()
```

### 9. Eliminar rutina

```javascript
await fetch(`http://localhost:3000/api/routines/${routineId}`, {
  method: 'DELETE',
  headers: { 'Authorization': `Bearer ${token}` }
})
```

### 10. Desasignar rutina de un cliente

```javascript
await fetch('http://localhost:3000/api/routines/unassign', {
  method: 'DELETE',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({ client_id: clientId, routine_id: routineId })
})
```

### 11. Registrar progreso

```javascript
await fetch('http://localhost:3000/api/progress', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    client_id: clientId,
    exercise_id: exerciseId,
    weight: 70,
    reps: 8
  })
})
```

### 12. Obtener datos para QR de registro (público)

```javascript
const res = await fetch(`http://localhost:3000/api/qr/register/${gymId}`)
const { gym_id, gym_name, register_url } = await res.json()
// register_url = frontend + ?gym_id=...
```

---

## Códigos de error

| Código | Significado | Cuándo |
|--------|-------------|--------|
| 400 | Bad Request | Campos requeridos faltantes o formato inválido |
| 401 | Unauthorized | Sin token o token inválido/expirado |
| 403 | Forbidden | Rol insuficiente o recurso de otro gym |
| 404 | Not Found | Recurso no existe |
| 409 | Conflict | Email/gym duplicado, casillero ocupado, rutina ya asignada, etc. |
| 500 | Server Error | Error interno (mensaje en `error` o `message`) |

Las respuestas de error suelen ser JSON con `message` o `error`.
