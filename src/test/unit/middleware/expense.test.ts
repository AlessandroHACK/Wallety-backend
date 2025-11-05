import { createRequest, createResponse } from "node-mocks-http";
import { validateExpenseExist } from "../../../middleware/expense";
import Expense from "../../../models/Expense";
import { expenses } from "../../mocks/expenses";
import { budgets } from "../../mocks/budgets";
import { hasAccess } from "../../../middleware/budget";

jest.mock("../../../models/Expense", () => ({
    findByPk: jest.fn(),
}));

describe('expense - validateExpenseExist', () => {

    //usamos los mocks de expenses en lugar de forsar el error
    beforeEach(() => {
        (Expense.findByPk as jest.Mock).mockImplementation((id) => {
            const expense = expenses.filter(e => e.id === id)[0] ?? null
            return Promise.resolve(expense)
        })
    })

    it('should hande not-existent expense', async () => {
        const req = createRequest({
            params: { expenseId: 120 }
        })
        const res = createResponse()
        const next = jest.fn()

        await validateExpenseExist(req, res, next)

        const data = res._getJSONData()
        expect(res.statusCode).toBe(404)
        expect(data).toEqual({ error: 'Gasto no encontrado' })
        expect(next).not.toHaveBeenCalled()
    })

    it('should handle existent expense', async () => {
        const req = createRequest({
            params: { expenseId: 1 }
        })
        const res = createResponse()
        const next = jest.fn()

        await validateExpenseExist(req, res, next)
        expect(next).toHaveBeenCalled()
        expect(next).toHaveBeenCalledTimes(1)
        expect(req.expense).toEqual(expenses[0])
    })

    it('should handle not-existent expense server error', async () => {
        (Expense.findByPk as jest.Mock).mockRejectedValue(new Error)

        const req = createRequest({
            params: {
                expenseId: 1
            }
        })
        const res = createResponse();
        const next = jest.fn();
        await validateExpenseExist(req, res, next);

        const data = res._getJSONData();
        expect(res.statusCode).toBe(500)
        expect(data).toEqual({ error: "Hubo un error" })
        expect(next).not.toHaveBeenCalled
    })

    it('should prevent unauthorized users from adding expenses', async () => {
        const req = createRequest({
            method: 'POST',
            url: '/api/budgets/:budgetId/expenses',
            budget: budgets[0],
            user: { id: 10 },
            body: { name: 'Test expense', amount: 1000 }
        })
        const res = createResponse()
        const next = jest.fn()
        await hasAccess(req, res, next)

        const data = res._getJSONData()
        expect(res.statusCode).toBe(401)
        expect(data).toEqual({ error: 'No tienes acceso a este presupuesto' })
        expect(next).not.toHaveBeenCalled()

    })

    it('should allow authorized users to add expenses', async () => {
        const req = createRequest({
            method: 'POST',
            url: '/api/budgets/:budgetId/expenses',
            budget: budgets[0],
            user: { id: 1 },
            body: { name: 'Test expense', amount: 1000 }
        })
        const res = createResponse()
        const next = jest.fn()
        await hasAccess(req, res, next)

        expect(next).toHaveBeenCalled()
        expect(next).toHaveBeenCalledTimes(1)
    } )
})