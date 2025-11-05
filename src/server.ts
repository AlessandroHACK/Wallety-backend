// src/server.ts
import express from 'express';
import colors from 'colors';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { db } from './config/db';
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
const app = express();
// Middlewares
app.use(cookieParser());
app.use(morgan('dev'));
app.use(express.json());

// Routers
app.use('/api/budgets', budgetRoute);
app.use('/api/auth', authRoute);

export default app;