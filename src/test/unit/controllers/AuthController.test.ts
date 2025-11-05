import e from "express"
import { createRequest, createResponse } from "node-mocks-http"
import { AuthController } from "../../../controllers/AuthController"
import User from "../../../models/User"
import { AuthEmail } from "../../../emails/AuthEmail"
import { checkPassword, hashPassword } from "../../../utils/auth"
import { generateToken } from "../../../utils/token"
import { generateJWT } from "../../../utils/jwt"


jest.mock("../../../models/User")
jest.mock('../../../utils/auth')
jest.mock('../../../utils/token')
jest.mock('../../../utils/jwt')

describe('AuthController.createAccount', () => {
    // Reset mocks before each test
    beforeEach(() => {
        jest.resetAllMocks()
    })
    it('should return 409 status if the email already exists', async () => {
        (User.findOne as jest.Mock).mockResolvedValue(true)
        const req = createRequest({
            method: 'POST',
            url: '/api/auth/create-account',
            body: {
                email: 'test@test.com',
                password: 'passwordtest'
            }
        })
        const res = createResponse()
        await AuthController.createAccount(req, res)
        const data = res._getJSONData()

        expect(res.statusCode).toBe(409)
        expect(data).toHaveProperty('error', 'El usuario ya existe')
        expect(User.findOne).toHaveBeenCalled()
        expect(User.findOne).toHaveBeenCalledTimes(1)

    })

    it('should register a new user and return a success message', async () => {
        const req = createRequest({
            method: 'POST',
            url: '/api/auth/create-account',
            body: {
                email: "test@test.com",
                password: "testpassword",
                username: "Test Name"
            }
        })
        const res = createResponse()
        const mockUser = { ...req.body, save: jest.fn() };

        (User.create as jest.Mock).mockResolvedValue(mockUser);
        (hashPassword as jest.Mock).mockReturnValue('hashedpassword');
        (generateToken as jest.Mock).mockReturnValue('123456');
        jest.spyOn(AuthEmail, "sednConfirmation").mockImplementation(() => Promise.resolve());

        await AuthController.createAccount(req, res)

        expect(User.create).toHaveBeenCalledWith(req.body)
        expect(User.create).toHaveBeenCalledTimes(1)
        expect(mockUser.save).toHaveBeenCalled()
        expect(mockUser.password).toBe('hashedpassword')
        expect(mockUser.token).toBe('123456')
        expect(AuthEmail.sednConfirmation).toHaveBeenCalledWith({
            email: req.body.email,
            name: req.body.username,
            token: '123456'
        })
        expect(AuthEmail.sednConfirmation).toHaveBeenCalledTimes(1)
        expect(res.statusCode).toBe(201)
    })
})

describe('AuthController.login', () => {
    it('should return 404 if user is not found', async () => {
        (User.findOne as jest.Mock).mockResolvedValue(null)
        const req = createRequest({
            method: 'POST',
            url: '/api/auth/login',
            body: {
                email: 'test@test.com',
                password: 'passwordtest'
            }
        })
        const res = createResponse()
        await AuthController.login(req, res)
        const data = res._getJSONData()

        expect(res.statusCode).toBe(404)
        expect(data).toEqual({ error: 'Usuario no encotrado' })

    })

    it('should return 403 if the account has not been confirmed', async () => {
        // 1. Mock del usuario con método save()
        const mockUser = {
            id: 1,
            email: "test@test.com",
            password: "password",
            confirmed: false,
            username: "testuser",
            token: "",
            save: jest.fn().mockResolvedValue(true) // ¡IMPORTANTE!
        };

        (User.findOne as jest.Mock).mockResolvedValue(mockUser);
        (generateToken as jest.Mock).mockReturnValue('123456');

        // 2. Mock de la función sednConfirmation
        jest.spyOn(AuthEmail, 'sednConfirmation').mockImplementation(() => Promise.resolve());

        const req = createRequest({
            method: 'POST',
            url: '/api/auth/login',
            body: {
                email: "test@test.com",
                password: "testpassword"
            }
        });

        const res = createResponse();

        await AuthController.login(req, res);

        const data = res._getJSONData();

        // 3. Ajusta el mensaje esperado para que coincida con el controlador
        expect(res.statusCode).toBe(403);
        expect(data).toEqual({ error: 'Cuenta no confirmada, revisa tu email' });

        // Verificaciones adicionales
        expect(mockUser.save).toHaveBeenCalled();
        expect(AuthEmail.sednConfirmation).toHaveBeenCalledWith({
            email: mockUser.email,
            name: mockUser.username,
            token: '123456'
        });
    });

    it('should return 401 if the password is incorrect', async () => {
        const mockUser = {
            id: 1,
            email: "test@test.com",
            password: "password",
            confirmed: true
        };
        (User.findOne as jest.Mock).mockResolvedValue(mockUser);

        const req = createRequest({
            method: 'POST',
            url: '/api/auth/login',
            body: {
                email: "test@test.com",
                password: "testpassword"
            }
        })
        const res = createResponse();
        (checkPassword as jest.Mock).mockResolvedValue(false)
        await AuthController.login(req, res)
        const data =  res._getJSONData()
        expect(res.statusCode).toBe(401)
        expect(data).toEqual({ error: 'Password incorrecto' })
        expect(checkPassword).toHaveBeenCalledWith(req.body.password, mockUser.password)
        expect(checkPassword).toHaveBeenCalledTimes(1)
    })

    it('should return 200 and a JWT if the login is successful', async () => {
         const mockUser = {
            id: 1,
            email: "test@test.com",
            password: "password",
            confirmed: true
        };
        const req = createRequest({
            method: 'POST',
            url: '/api/auth/login',
            body: {
                email: "test@test.com",
                password: "password"
            }
        })
        const res = createResponse();
        const fakejwt = 'fake_jwt';

        (User.findOne as jest.Mock).mockResolvedValue(mockUser);
        (checkPassword as jest.Mock).mockResolvedValue(true);
        (generateJWT as jest.Mock).mockReturnValue(fakejwt);

        await AuthController.login(req, res)

        const data = res._getJSONData()
        expect(res.statusCode).toBe(200)
        expect(data).toEqual({message :'Login exitoso'})
        expect(generateJWT).toHaveBeenCalledWith(mockUser.id)
        expect(generateJWT).toHaveBeenCalledTimes(1)
    })
})