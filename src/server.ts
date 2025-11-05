// src/server.ts
import express from 'express';
import colors from 'colors';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { db } from './config/db';
import { corsConfig } from './config/cors';
import budgetRoute from './routes/budgetRouter';
import authRoute from './routes/authRouter';
import 'dotenv/config';

// Conectar a la base de datos
export async function connectDB() {
    try {
        await db.authenticate();
        db.sync();
        console.log(colors.magenta.bold('Conexión exitosa a la BD'));
    } catch (error) {
        console.log(colors.red.bold('Error al conectar la BD'));
    }
}
connectDB();

// Configurar la aplicación de Express
const app = express();

// Middlewares
// CORS debe ser uno de los primeros para gestionar las solicitudes de origen cruzado
//app.use(cors(corsConfig));
// Cookie-parser para que Express pueda leer las cookies
app.use(cookieParser());
// Morgan para registrar las solicitudes HTTP
app.use(morgan('dev'));
// express.json() para que Express pueda leer JSON en el cuerpo de la solicitud (request body)
app.use(express.json());

// Routers
app.use('/api/budgets', budgetRoute);
app.use('/api/auth', authRoute);

export default app;