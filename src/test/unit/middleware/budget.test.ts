import { createRequest, createResponse } from 'node-mocks-http'
import { hasAccess, validateBudgetExist } from '../../../middleware/budget'
import Budget from '../../../models/Budget'
import { budgets } from '../../mocks/budgets'

jest.mock('../../../models/Budget', () => ({
    findByPk: jest.fn(),
}))

describe('budget - validateBudgetExists', () => {
    beforeEach(() => {
        (Budget.findByPk as jest.Mock).mockImplementation((id) => {
            const budget = budgets.filter(b => b.id === id)[0] ?? null
            return Promise.resolve(budget)
        })
    })
    
    it('should handle not-existent budget', async () => {

        const req = createRequest({
            params: {budgetId: 120}
        })
        const res = createResponse()
        const next = jest.fn()

        await validateBudgetExist(req, res, next)

        const data = res._getJSONData()
        expect(res.statusCode).toBe(404)
        expect(data).toEqual({ error: 'Presupuesto no encontrado' })
        expect(next).not.toHaveBeenCalled()
    })


    it('should handle not-existent budget error', async () => {
        // Mock the Budget.findByPk method to return null
        (Budget.findByPk as jest.Mock).mockRejectedValue(new Error)

        const req = createRequest({
            params: {
                budgetId: 1
            }
        })
        const res = createResponse()
        const next = jest.fn()

        await validateBudgetExist(req, res, next)

        const data = res._getJSONData()
        expect(res.statusCode).toBe(500)
        expect(data).toEqual({ error: 'Hubo un error' })
        expect(next).not.toHaveBeenCalled()
    })

    it('should handle existent budget', async () => {
        const req = createRequest({
            params: {budgetId: 1}
        })
        const res = createResponse()
        const next = jest.fn()

        await validateBudgetExist(req, res, next)

        expect(next).toHaveBeenCalled()
        expect(next).toHaveBeenCalledTimes(1)
        expect(req.budget).toEqual(budgets[0])
    })
})

describe('validate - hasAccesst', () => {
    it('should handle not access to budget', async () => {
        const req = createRequest({
            budget: budgets[0],
            user: { id: 2 },
        })
        const res = createResponse()
        const next = jest.fn()

        await hasAccess(req, res, next)

        const data = res._getJSONData()
        expect(res.statusCode).toBe(401)
        expect(data).toEqual({ error: 'No tienes acceso a este presupuesto' })
        expect(next).not.toHaveBeenCalled()

        
    })
    
    it('should handle access to budget', async () => {
        const req = createRequest({
            budget: budgets[0],
            user:{ id: 1}
        })

        const res = createResponse()
        const next = jest.fn()


        await hasAccess(req, res, next)
        expect(next).toHaveBeenCalled()
        expect(next).toHaveBeenCalledTimes(1)
    })

}) 