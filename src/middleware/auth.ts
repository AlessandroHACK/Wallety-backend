import { Request, Response, NextFunction } from 'express'
import User from '../models/User'
import { decodedToken } from '../utils/jwt'

declare global {
    namespace Express {
        interface Request {
            user?: User
        }
    }
}


export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
    const token = req.cookies.access_token
    if (!token) {
        const error = new Error('No autorizado')
        res.status(401).json({ error: error.message })
        return
    }

    try {
        const decoded = decodedToken(token)

        if (typeof decoded !== 'object' || !decoded.id) {
            throw new Error('Token inválido')
        }
        const user = await User.findByPk(decoded.id, {
            attributes: ['id', 'username', 'email']
        })
        if (!user) {
            res.status(401).json({ error: 'No autorizado' })
            return
        }
        req.user = user
        return next()


    } catch (error) {
        res.clearCookie('token', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            path: '/',
        })
        const errorMessage = error instanceof Error ? error.message : 'Error de autenticación'
        res.status(401).json({ error: errorMessage })
        return
    }

}

