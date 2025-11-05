import type { Request, Response } from 'express'
import User from "../models/User";
import { checkPassword, hashPassword } from '../utils/auth'
import { generateToken } from '../utils/token';
import { AuthEmail } from '../emails/AuthEmail';
import { generateJWT } from '../utils/jwt';

export class AuthController {

    static createAccount = async (req: Request, res: Response) => {
        const { password, email } = req.body

        try {
            const userExist = await User.findOne({ where: { email } })
            if (userExist) {
                const error = new Error('El usuario ya existe')
                res.status(409).json({ error: error.message })
                return
            }

            const user = await User.create(req.body)
            user.password = await hashPassword(password)
            const token = generateToken()
            user.token = token

            // If not in production, store the token globally for testing purposes
            if (process.env.NODE_ENV != 'production') {
                globalThis.walletyConfirmationToken = token
            }
            await user.save()

            // send confirmation email
            await AuthEmail.sednConfirmation({
                email: user.email,
                name: user.username,
                token: user.token
            })

            res.status(201).json('Usuario creado correctamente, revisa tu email para confirmar tu cuenta')

        } catch (error) {
            res.status(500).json({ error: 'Hubo un error' })
        }
    }

    static confirmAccount = async (req: Request, res: Response) => {
        const { token } = req.body
        try {
            const user = await User.findOne({ where: { token } })
            if (!user) {
                const error = new Error('Token no válido')
                res.status(401).json({ error: error.message })
                return
            }
            // confirm user account
            user.confirmed = true
            user.token = null
            await user.save()

            res.json('Cuenta confirmada correctamente')
        } catch (error) {
            res.status(500).json({ error: 'Hubo un error' })
        }
    }

    static login = async (req: Request, res: Response) => {
        const { email, password } = req.body
        try {
            // validate if user exists
            const user = await User.findOne({ where: { email } })
            if (!user) {
                const error = new Error('Usuario no encotrado')
                res.status(404).json({ error: error.message })
                return
            }
            // validate if user is confirmed
            if (!user.confirmed) {
                const token = generateToken()
                user.token = token
                await user.save()

                // send confirmation email
                await AuthEmail.sednConfirmation({
                    email: user.email,
                    name: user.username,
                    token: user.token
                })
                res.status(403).json({ error: 'Cuenta no confirmada, revisa tu email' })
                return
            }

            // validate password
            const isPasswordCorrect = await checkPassword(password, user.password)
            if (!isPasswordCorrect) {
                const error = new Error('Password incorrecto')
                res.status(401).json({ error: error.message })
                return
            }

            //generate JWT
            const token = generateJWT(user.id)
            // set cookie with JWT
            res.cookie('access_token', token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict',
                maxAge: 7 * 24 * 60 * 60 * 1000
            });

            res.status(200).json({ message: 'Login exitoso' });
        } catch (error) {
            res.status(500).json({ error: 'Hubo un error' })
        }
    }

    static logout = async (req: Request, res: Response) => {
        try {
            // Eliminar la cookie de autenticación
            res.clearCookie('access_token', {
                path: '/',
                sameSite: 'strict',
                secure: process.env.NODE_ENV === 'production',
            });

            res.json({ success: true, message: 'Sesión cerrada correctamente' });
            return

        } catch (error) {
            console.error(error);
            res.status(500).json({ error: "Error al cerrar sesión" });
            return
        }
    }

    static forgotPassword = async (req: Request, res: Response) => {
        const { email } = req.body
        try {
            const user = await User.findOne({ where: { email } })
            if (!user) {
                const error = new Error('Usuario no encontrado')
                res.status(404).json({ error: error.message })
                return
            }
            user.token = generateToken()
            await user.save()
            await AuthEmail.sendPasswordResetToken({
                email: user.email,
                name: user.username,
                token: user.token
            })
            res.json('Revisa tu email para restablecer tu contraseña')
        } catch (error) {
            res.status(500).json({ error: 'Hubo un error' })
        }
    }

    static validateToken = async (req: Request, res: Response) => {
        const { token } = req.body
        try {
            const tokenExists = await User.findOne({ where: { token } })
            if (!tokenExists) {
                const error = new Error('Token no válido')
                res.status(404).json({ error: error.message })
                return
            }
            res.json('Token válido, Define tu nuevo password')
        } catch (error) {
            res.status(500).json({ error: 'Hubo un error' })
        }
    }

    static resetPasswordWithToken = async (req: Request, res: Response) => {
        const { token } = req.params
        const { password } = req.body

        try {
            // validate if token exists
            const user = await User.findOne({ where: { token } })
            if (!user) {
                const error = new Error('Token no válido')
                res.status(404).json({ error: error.message })
                return
            }

            // new password
            user.password = await hashPassword(password)
            user.token = null
            await user.save()
            res.json('Password actualizado correctamente')
        } catch (error) {
            res.status(500).json({ error: 'Hubo un error' })
        }
    }

    static user = async (req: Request, res: Response) => {
        try {
            // Check if the user is authenticated
            if (!req.user) {
                const error = new Error('No autorizado');
                res.status(401).json({ error: error.message });
                return
            }
            // Return the authenticated user
            res.json(req.user);
            return

        } catch (error) {
            console.error(error);
            res.status(500).json({ error: "Error en el servidor" });
            return
        }
    }

    static updatePassword = async (req: Request, res: Response) => {
        const { currentPassword, newPassword } = req.body
        try {
            const user = await User.findByPk(req.user.id)
            const isPasswordCorrect = await checkPassword(currentPassword, user.password)
            if (!isPasswordCorrect) {
                const error = new Error('Password incorrecto')
                res.status(401).json({ error: error.message })
                return
            }
            user.password = await hashPassword(newPassword)
            await user.save()
            res.json('Password actualizado correctamente')
        } catch (error) {
            res.status(500).json({ error: "Error en el servidor" });
            return
        }
    }

    static checkPassword = async (req: Request, res: Response) => {
        const { password } = req.body
        try {
            const user = await User.findByPk(req.user.id)

            if (!user) {
                res.status(404).json({ error: "Usuario no encontrado" })
                return
            }

            const isPasswordCorrect = await checkPassword(password, user.password)
            if (!isPasswordCorrect) {
                res.status(401).json({ error: "El Password es incorrecto" })
                return
            }

            res.json('Password Correcto')
        } catch (error) {
            console.error("Error en checkPassword:", error)
            res.status(500).json({ error: "Error interno del servidor" })
        }
    };

      static updateUser = async (req: Request, res: Response) => {

        const {username, email} = req.body

        try {
            const existingUser = await User.findOne({where: {email}})

            if(existingUser && existingUser.id !== req.user.id) {
                const error = new Error('Ese email ya está registrado por otro usuario')
                 res.status(409).json({error : error.message})
                 return
            }

            await User.update({email, username}, {
                where: { id : req.user.id }
            })
            res.json('Perfil actualizado correctamente')
        } catch (error) {
            res.status(500).json('Hubo un error')
        }
    }
}
