import { CorsOptions } from "cors";

export const corsConfig: CorsOptions = {
    origin: function(origin, callback) {
        const whiteList = [process.env.FRONTEND_URL];

        // Permite solicitudes desde Postman y Server Actions de Next.js
        if(process.argv[2] === '--api' && origin === undefined) {
            whiteList.push(undefined);
        }

        if(whiteList.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Error de CORS'));
        }
    },
    credentials: true, // Esto es crucial para permitir el envío y recepción de cookies
    exposedHeaders: ['set-cookie'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization']
};