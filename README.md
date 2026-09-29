# Wallety — Backend

API REST de **Wallety**, una aplicación para administrar presupuestos personales y registrar los gastos de cada uno. Este repositorio contiene el backend; el frontend está hecho con Next.js (`wallety-frontend`).

## Funcionalidades

- **Cuentas de usuario:** registro, confirmación de cuenta por email con un código de 6 dígitos, inicio y cierre de sesión.
- **Recuperación de contraseña:** envío de código por email, validación y restablecimiento.
- **Perfil:** consultar y actualizar datos del usuario, cambiar y verificar contraseña.
- **Presupuestos:** crear, listar, consultar, editar y eliminar. Cada usuario solo accede a los suyos.
- **Gastos:** crear, consultar, editar y eliminar gastos dentro de un presupuesto.

## Tecnologías

- **Node.js + TypeScript** con **Express 5**
- **PostgreSQL 17** (en Docker) con **Sequelize** (`sequelize-typescript`)
- **JWT** en cookie `httpOnly` para la autenticación y **bcrypt** para las contraseñas
- **express-validator** para validar peticiones y **express-rate-limit** para limitar peticiones
- **Nodemailer** para los emails
- **Jest + Supertest** para las pruebas

## Requisitos

- Node.js 18 o superior
- Docker Desktop

## Instalación

```bash
npm install
```

Crea un archivo `.env` en la raíz del proyecto:

```env
# Conexión de la app a la base de datos
DATABASE_URL=postgresql://<usuario>:<password>@localhost:5433/<base_de_datos>

# Base de datos en Docker (deben coincidir con DATABASE_URL)
POSTGRES_USER=<usuario>
POSTGRES_PASSWORD=<password>
POSTGRES_DB=<base_de_datos>

# URL del frontend (se usa en los enlaces de los emails)
FRONTEND_URL=http://localhost:3000

# Servidor SMTP para enviar emails
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=

# Seguridad
JWT_SECRET=
API_KEY_SECRET=

# development | production
NODE_ENV=development

# Opcional, por defecto 4000
PORT=4000
```

## Uso

1. Levanta la base de datos:

   ```bash
   docker compose up -d
   ```

   Esto crea el contenedor `wallety` con PostgreSQL, expuesto en el puerto `5433`. Los datos se guardan en `./postgres/data`.

2. Inicia el servidor en modo desarrollo:

   ```bash
   npm run dev
   ```

   La API queda en `http://localhost:4000`. Al arrancar, Sequelize crea las tablas si no existen.

3. Para detener la base de datos:

   ```bash
   docker compose stop   # la pausa
   docker compose down   # elimina el contenedor (los datos se conservan)
   ```

## Scripts

| Script | Descripción |
| --- | --- |
| `npm run dev` | Servidor en desarrollo con recarga automática (nodemon) |
| `npm run build` | Compila TypeScript a `dist/` |
| `npm start` | Ejecuta la versión compilada |
| `npm test` | Ejecuta las pruebas |
| `npm run test:coverage` | Ejecuta las pruebas con reporte de cobertura |

> ⚠️ `npm test` y `npm run test:coverage` ejecutan antes `src/data --clear`, que **borra y recrea todas las tablas** de la base configurada en `DATABASE_URL`.

## Autenticación

Todas las rutas requieren el header `x-api-key` con el valor de `API_KEY_SECRET`.

Las rutas protegidas requieren además la cookie `access_token`, que el servidor envía al hacer login.

Las rutas de `/api/auth` tienen un límite de peticiones por minuto: 100 en desarrollo y 5 en producción.

## Endpoints

### Auth — `/api/auth`

| Método | Ruta | Descripción | Sesión |
| --- | --- | --- | :---: |
| POST | `/create-account` | Registrar usuario | |
| POST | `/confirm-account` | Confirmar cuenta con el código recibido | |
| POST | `/login` | Iniciar sesión | |
| POST | `/logout` | Cerrar sesión | ✅ |
| POST | `/forgot-password` | Solicitar código para restablecer contraseña | |
| POST | `/validate-token` | Validar el código de restablecimiento | |
| POST | `/reset-password/:token` | Definir nueva contraseña | |
| GET | `/user` | Obtener el usuario autenticado | ✅ |
| PUT | `/user` | Actualizar nombre y email | ✅ |
| POST | `/update-password` | Cambiar contraseña | ✅ |
| POST | `/check-password` | Verificar la contraseña actual | ✅ |

### Presupuestos y gastos — `/api/budgets`

Todas requieren sesión.

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/` | Listar presupuestos del usuario |
| POST | `/` | Crear presupuesto |
| GET | `/:budgetId` | Obtener un presupuesto con sus gastos |
| PUT | `/:budgetId` | Actualizar presupuesto |
| DELETE | `/:budgetId` | Eliminar presupuesto y sus gastos |
| POST | `/:budgetId/expenses` | Crear gasto |
| GET | `/:budgetId/expenses/:expenseId` | Obtener un gasto |
| PUT | `/:budgetId/expenses/:expenseId` | Actualizar gasto |
| DELETE | `/:budgetId/expenses/:expenseId` | Eliminar gasto |

## Modelo de datos

- **User:** `username`, `email`, `password`, `token`, `confirmed`
- **Budget:** `name`, `amount`, `userId`. Pertenece a un usuario.
- **Expense:** `name`, `amount`, `budgetId`. Pertenece a un presupuesto.

Al eliminar un usuario o un presupuesto, se eliminan en cascada sus presupuestos o gastos.

## Estructura

```
src/
├── config/        # Base de datos, rate limiter y nodemailer
├── controllers/   # Lógica de auth, presupuestos y gastos
├── data/          # Script para limpiar la base de datos
├── emails/        # Plantillas de emails
├── middleware/    # API key, autenticación y validaciones
├── models/        # Modelos de Sequelize
├── routes/        # Definición de rutas
├── test/          # Pruebas unitarias y de integración
├── utils/         # JWT, hash de contraseñas y generación de códigos
├── server.ts      # Configuración de Express
└── index.ts       # Punto de entrada
```


