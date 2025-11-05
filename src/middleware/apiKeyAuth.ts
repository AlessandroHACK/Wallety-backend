import { Request, Response, NextFunction } from 'express';

const EXPECTED_API_KEY: string | undefined = process.env.API_KEY_SECRET; 

export const apiKeyAuth = (req: Request, res: Response, next: NextFunction): void => {
    if (!EXPECTED_API_KEY) {
         res.status(500).json({ message: 'Error de configuración del servidor (API Key faltante).' });
            return
        }
    
    const apiKey = req.header('x-api-key');

    if (!apiKey) {
         res.status(401).json({ 
            message: 'Acceso denegado' 
        });
        return
    }

    if (apiKey !== EXPECTED_API_KEY) {
        res.status(403).json({ 
            message: 'Clave de API no válida.' 
        });
        return
    }

    next(); 
    
};