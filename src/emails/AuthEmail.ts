import { transporter } from "../config/nodemailer"

interface IEmail {
    email: string
    name: string
    token: string
}

export class AuthEmail {
    static sednConfirmation = async (user: IEmail) => {
        await transporter.sendMail({
            from: 'Wallety <adminwallety@Wallety.com>',
            to: user.email,
            subject: 'Wallety - Confirma tu email para activar tu cuenta',
            text: 'Wallety - Confirma tu cuenta',
            html: `<p>Hola ${user.name}, has creado tu cuenta en Wallety, confirma tu cuenta para continuar</p>
                    <p>Entra al siguiente enlace</p>
                    <a href="${process.env.FRONTEND_URL}/auth/confirm-account">Confirmar cuenta</a>
                    <p>E ingresa el codigo: <b>${user.token}</b></p>
                    
            `
        })
        console.log('mensaje enviado')
    }

    static sendPasswordResetToken = async (user: IEmail) => {
        await transporter.sendMail({
            from: 'Wallety <adminwallety@Wallety.com>',
            to: user.email,
            subject: 'Wallety - Restablece tu password',
            text: 'Wallety - Restablece tu password',
            html: `<p>Hola ${user.name}, has solicitado restablecer tu password.</p>
                    <p>Entra al siguiente enlace</p>
                    <a href="${process.env.FRONTEND_URL}/auth/new-password">Restablecer password</a>
                    <p>E ingresa el codigo: <b>${user.token}</b></p>
                    
            `
        })
        console.log('mensaje enviado')
    }
}