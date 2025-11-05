import request from 'supertest'
import server, { connectDB } from '../../server'
import { AuthController } from '../../controllers/AuthController'
import e, { response } from 'express'
import User from '../../models/User'
import { AuthEmail } from '../../emails/AuthEmail'
import * as authUtils from '../../utils/auth'
import * as jwtUttils from '../../utils/jwt'

describe('Authentication - Create Account', () => {
    it('Should display validation errors when form is empty', async () => {
        const response = await request(server).post('/api/auth/create-account').send({})

        const createAccountMock = jest.spyOn(AuthController, 'createAccount')

        expect(response.status).toBe(400)
        expect(response.body).toHaveProperty('errors')
        expect(response.body.errors).toHaveLength(3)

        expect(response.status).not.toBe(201)
        expect(createAccountMock).not.toHaveBeenCalled()
    })

    it('Should return 400 when email is invalid', async () => {
        const response = await request(server)
            .post('/api/auth/create-account')
            .send(
                {
                    "username": "rey de los bow",
                    "email": "not_valid",
                    "password": "12345678"
                }
            )

        const createAccountMock = jest.spyOn(AuthController, 'createAccount')

        expect(response.status).toBe(400)
        expect(response.body).toHaveProperty('errors')
        expect(response.body.errors).toHaveLength(1)

        expect(response.status).not.toBe(201)
        expect(createAccountMock).not.toHaveBeenCalled()
    })

    it('Should return 400 when the password is less than 8 characters', async () => {
        const response = await request(server)
            .post('/api/auth/create-account')
            .send(
                {
                    "username": "user_test",
                    "email": "test@test.com",
                    "password": "1234567"
                }
            )

        const createAccountMock = jest.spyOn(AuthController, 'createAccount')

        expect(response.status).toBe(400)
        expect(response.body).toHaveProperty('errors')
        expect(response.body.errors).toHaveLength(1)
        expect(response.body.errors[0].msg).toBe('El password es muy corto, mínimo 8 caracteres')

        expect(response.status).not.toBe(201)
        expect(createAccountMock).not.toHaveBeenCalled()
    })

    it('Should return 201 when the account is created', async () => {
        const userData = {
            "username": "user_test",
            "email": "test@test.com",
            "password": "12345678"
        }

        const response = await request(server)
            .post('/api/auth/create-account').send(userData)

        expect(response.status).toBe(201)

        expect(response.status).not.toBe(400)
        expect(response.body).not.toHaveProperty('errors')

    })

    it('Should return 409 when the user alredy registerd ', async () => {
        const userData = {
            "username": "user_test",
            "email": "test@test.com",
            "password": "12345678"
        }

        const response = await request(server)
            .post('/api/auth/create-account').send(userData)

        expect(response.status).toBe(409)
        expect(response.body).toHaveProperty('error')
        expect(response.body.error).toBe('El usuario ya existe')
        expect(response.status).not.toBe(201)
        expect(response.status).not.toBe(400)
        expect(response.body).not.toHaveProperty('errors')

    })
})

describe('Authentication - Confirm Account with token', () => {

    it('should dilspay an error if token is empty or token is not valid', async () => {
        const response = await request(server)
            .post('/api/auth/confirm-account')
            .send({
                token: 'not-valid'
            })
        const confirmAccountMock = jest.spyOn(AuthController, 'confirmAccount')

        expect(response.status).toBe(400)
        expect(response.body).toHaveProperty('errors')
        expect(response.body.errors).toHaveLength(1)
        expect(response.body.errors[0].msg).toBe('Token no válido')
        expect(confirmAccountMock).not.toHaveBeenCalled()
    })

    it('should dilspay an error 401 if token is not valid', async () => {
        const response = await request(server)
            .post('/api/auth/confirm-account')
            .send({
                token: '123456'
            })
        const confirmAccountMock = jest.spyOn(AuthController, 'confirmAccount')

        expect(response.status).toBe(401)
        expect(response.body).toHaveProperty('error')
        expect(response.body.error).toBe('Token no válido')
        expect(confirmAccountMock).not.toHaveBeenCalled()
        expect(response.status).not.toBe(201)
    })


    it('should confirm account with a valoid token', async () => {
        const token = globalThis.walletyConfirmationToken
        const response = await request(server)
            .post('/api/auth/confirm-account')
            .send({ token: token })

        expect(response.status).toBe(200)
        expect(response.body).toBe('Cuenta confirmada correctamente')
        expect(response.status).not.toBe(401)
    })
})

describe('Authentication - Login ', () => {
    beforeEach(() => {
        jest.clearAllMocks()
    })

    it('sholuld display validation errors when fotm is empty', async () => {
        const response = await request(server).post('/api/auth/login').send({})
        const LoginMock = jest.spyOn(AuthController, 'login')

        expect(response.status).toBe(400)
        expect(response.body).toHaveProperty('errors')
        expect(response.body.errors).toHaveLength(2)

        expect(response.status).not.toBe(200)
        expect(LoginMock).not.toHaveBeenCalled()
    })

    it('sholuld return 400 bad request when the email is invalid', async () => {
        const userData = {
            "email": "not_valid",
            "password": "12345678"
        }
        const response = await request(server)
            .post('/api/auth/login')
            .send(userData)
        const LoginMock = jest.spyOn(AuthController, 'login')

        expect(response.status).toBe(400)
        expect(response.body).toHaveProperty('errors')
        expect(response.body.errors).toHaveLength(1)
        expect(response.body.errors[0].msg).toBe('E-mail no válido')
        expect(response.status).not.toBe(200)
        expect(LoginMock).not.toHaveBeenCalled()
    })

    it('sholuld return 404 error when the user is not found', async () => {
        const userData = {
            "email": "testnot@test.com",
            "password": "12345678"
        }
        const response = await request(server)
            .post('/api/auth/login')
            .send(userData)


        expect(response.status).toBe(404)
        expect(response.body).toHaveProperty('error')
        expect(response.body.error).toBe('Usuario no encotrado')
        expect(response.status).not.toBe(200)

    })

    it('should return a 403 error if the user account is not confirmed', async () => {
        (jest.spyOn(User, 'findOne') as jest.Mock)
            .mockResolvedValue({
                id: 1,
                confirmed: false,
                password: "hashedPassword",
                email: "user_not_confirmed@test.com",
                save: jest.fn()
            })

        jest.spyOn(AuthEmail, 'sednConfirmation').mockResolvedValue(undefined);

        const response = await request(server)
            .post('/api/auth/login')
            .send({
                password: "password",
                email: "user_not_confirmed@test.com"
            });

        expect(response.status).toBe(403);
        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toBe('Cuenta no confirmada, revisa tu email');
    })

    it('should return a 403 error if the user account is not confirmed', async () => {
        const userData = {
            name: 'test',
            password: "password",
            email: "user_not_confirmed@test.com"
        }

        await request(server).post('/api/auth/create-account').send(userData)

        jest.spyOn(AuthEmail, 'sednConfirmation').mockResolvedValue(undefined);

        const response = await request(server)
            .post('/api/auth/login')
            .send({
                password: userData.password,
                email: userData.email
            });

        expect(response.status).toBe(403);
        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toBe('Cuenta no confirmada, revisa tu email');
    })

    it('should return a 401 if the password is incorrect', async () => {
        const findOne = (jest.spyOn(User, 'findOne') as jest.Mock)
            .mockResolvedValue({
                id: 1,
                confirmed: true,
                password: "hashedPassword",
                email: "user@test.com",
            })
        const checkPassword = jest.spyOn(authUtils, 'checkPassword').mockResolvedValue(false);

        const response = await request(server)
            .post('/api/auth/login')
            .send({
                password: "password-incorrect",
                email: "user_not_confirmed@test.com"
            });

        expect(response.status).toBe(401);
        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toBe('Password incorrecto');
        expect(response.status).not.toBe(200);
        expect(response.status).not.toBe(403);
        expect(findOne).toHaveBeenCalledTimes(1)
        expect(checkPassword).toHaveBeenCalledTimes(1)
    })

    it('should return a 401 if the password is incorrect', async () => {
        const findOne = (jest.spyOn(User, 'findOne') as jest.Mock)
            .mockResolvedValue({
                id: 1,
                confirmed: true,
                password: "hashedPassword",
                email: "user@test.com",
            })
        const checkPassword = jest.spyOn(authUtils, 'checkPassword').mockResolvedValue(true);
        const generateJWT = jest.spyOn(jwtUttils, 'generateJWT').mockReturnValue('jwt_token');
        const response = await request(server)
            .post('/api/auth/login')
            .send({
                password: "password-correect",
                email: "user_not_confirmed@test.com"
            });

        expect(response.status).toBe(200)
        expect(findOne).toHaveBeenCalled()
        expect(findOne).toHaveBeenCalledTimes(1)
        expect(generateJWT).toHaveBeenCalled()
        expect(generateJWT).toHaveBeenCalledTimes(1)
        expect(generateJWT).toHaveBeenCalledWith(1)
        expect(checkPassword).toHaveBeenCalled()
        expect(checkPassword).toHaveBeenCalledTimes(1)
        expect(checkPassword).toHaveBeenCalledWith('password-correect', 'hashedPassword')
        expect(response.status).not.toBe(400)
        expect(response.body).not.toHaveProperty('error')
    })
})

let jwt: string

async function authenticateUser() {
    const response = await request(server)
        .post('/api/auth/login')
        .send({
            email: 'test@test.com',
            password: '12345678'
        })

    // Extract the token from the HTTP Only cookie
    const cookieHeader = response.headers['set-cookie']

    if (cookieHeader) {
        // Convert to array if it is string
        const cookies = Array.isArray(cookieHeader) ? cookieHeader : [cookieHeader]

        const accessTokenCookie = cookies.find((cookie: string) =>
            cookie.startsWith('access_token=')
        )

        if (accessTokenCookie) {
            // Extract the token value from the cookie
            jwt = accessTokenCookie.split(';')[0].split('=')[1]
        }
    }
    //onsole.log(jwt)
    expect(response.status).toBe(200)
}

describe('GET /api/budgets', () => {
    beforeAll(() => {
        jest.restoreAllMocks() //restores jest.spy functions to their original implementation
    })

    beforeAll(async () => {
        await authenticateUser()
    })

    it('Should reject unauthenticated access to budgets without a jwt', async () => {
        const response = await request(server).get('/api/budgets')
        expect(response.status).toBe(401)
        expect(response.body.error).toBe('No autorizado')
    })

    it('Should allow access with valid JWT', async () => {
        const response = await request(server)
            .get('/api/budgets')
            .set('Cookie', [`access_token=${jwt}`])

        expect(response.status).toBe(200)
    })

    it('Should reject unauthenticated access to budgets without a valid jwt', async () => {
        const response = await request(server)
            .get('/api/budgets')
            .set('Cookie', [`access_token=not_valid`])
        expect(response.status).toBe(401)
        expect(response.body.error).toBe('jwt malformed')
    })
})

describe('POST /api/budgets', () => {

    beforeAll(async () => {
        await authenticateUser()
    })

    it('Should reject unauthenticated post request to budgets without a jwt', async () => {
        const response = await request(server)
            .post('/api/budgets')
            .send({
                "name": "test",
                "amount": "10000"
            })
        expect(response.status).toBe(401)
        expect(response.body.error).toBe('No autorizado')
    })

    it('sholud display valdation when the form is submited with inalid data', async () => {
        const response = await request(server)
            .post('/api/budgets')
            .set('Cookie', [`access_token=${jwt}`])
            .send({})

        expect(response.status).toBe(400)
        expect(response.body.errors).toHaveLength(4)
    })

    it('should create a new budget with valid data and authentication jwt', async () => {
        const response = await request(server)
            .post('/api/budgets')
            .set('Cookie', [`access_token=${jwt}`])
            .send({
                "name": "test",
                "amount": "10000"
            })

        expect(response.status).toBe(201)
        expect(response.body).toBe('Presupuesto creado correctamente')
    })
})

describe('GET /api/budgets/:id', () => {
    beforeAll(async () => {
        await authenticateUser()
    })

    it('Should reject unauthenticated get request to budget id without a jwt', async () => {
        const response = await request(server)
            .get('/api/budgets/1')
        expect(response.status).toBe(401)
        expect(response.body.error).toBe('No autorizado')
    })

    it('Should return 400 bad request when is is not valid', async () => {
        const response = await request(server)
            .get('/api/budgets/not_valid')
            .set('Cookie', [`access_token=${jwt}`])
        expect(response.status).toBe(400)
        expect(response.status).not.toBe(401)
        expect(response.body.errors).toBeDefined()
        expect(response.body.errors[0].msg).toBe('ID no válido')
    })

    it('Should return 404 not found when a budget dosnt exists', async () => {
        const response = await request(server)
            .get('/api/budgets/4000')
            .set('Cookie', [`access_token=${jwt}`])
        expect(response.status).toBe(404)
        expect(response.body.error).toBe('Presupuesto no encontrado')
        expect(response.status).not.toBe(401)
        expect(response.status).not.toBe(400)
        expect(response.body.error).toBeDefined()

    })

    it('Should return a single budget by id', async () => {
        const response = await request(server)
            .get('/api/budgets/1')
            .set('Cookie', [`access_token=${jwt}`])
        expect(response.status).toBe(200)
        expect(response.status).not.toBe(401)
        expect(response.status).not.toBe(400)
        expect(response.status).not.toBe(404)

    })
})

describe('PUT /api/budgets/:id', () => {
    beforeAll(async () => {
        await authenticateUser()
    })

    it('Should reject unauthenticated put request to budget id without a jwt', async () => {
        const response = await request(server)
            .put('/api/budgets/1')
        expect(response.status).toBe(401)
        expect(response.body.error).toBe('No autorizado')
    })


    it('Should display validation errors if the form is empty', async () => {
        const response = await request(server)
            .put('/api/budgets/1')
            .set('Cookie', [`access_token=${jwt}`])
            .send({})
        expect(response.status).toBe(400)
        expect(response.body.errors).toHaveLength(4)
        expect(response.body.errors).toBeTruthy()
        expect(response.status).not.toBe(401)

    })

    it('Should update a nudget by id and return a success message', async () => {
        const response = await request(server)
            .put('/api/budgets/1')
            .set('Cookie', [`access_token=${jwt}`])
            .send({
                "name": "test-update",
                "amount": 1000
            })
        expect(response.status).toBe(200)
        expect(response.body).toBe('Presupuesto actualizado correctamente')
        expect(response.status).not.toBe(400)
        expect(response.status).not.toBe(401)

    })
})

describe('DELETE /api/budgets/:id', () => {
    beforeAll(async () => {
        await authenticateUser()
    })

    it('Should reject unauthenticated put request to budget id without a jwt', async () => {
        const response = await request(server)
            .delete('/api/budgets/1')
        expect(response.status).toBe(401)
        expect(response.body.error).toBe('No autorizado')
    })


    it('Sholud return 404 not found when a budget dosnt exists', async () => {
        const response = await request(server)
            .delete('/api/budgets/30000')
            .set('Cookie', [`access_token=${jwt}`])
    
        expect(response.status).toBe(404)
        expect(response.body.error).toBe('Presupuesto no encontrado')
        expect(response.status).not.toBe(401)

    })
    it('Sholud delete a budget and return a success message', async () => {
        const response = await request(server)
            .delete('/api/budgets/1')
            .set('Cookie', [`access_token=${jwt}`])
    
        expect(response.status).toBe(200)
        expect(response.body).toBe('Presupuesto eliminado correctamente')
        expect(response.status).not.toBe(401)
        expect(response.status).not.toBe(404)

    })


})