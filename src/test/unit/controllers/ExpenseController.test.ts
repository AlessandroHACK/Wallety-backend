import { createRequest, createResponse } from 'node-mocks-http'
import Expense from "../../../models/Expense"
import { ExpensesController } from "../../../controllers/ExpenseController"
import { expenses } from '../../mocks/expenses'
import e from 'express'
jest.mock('../../../models/Expense', () => ({
    create: jest.fn(),
}))

describe('ExpenseController.createExpense', () => {
    it('should create a new expense', async () => {
        const mockExpense = {
            save: jest.fn().mockResolvedValue(true)
        };

        (Expense.create as jest.Mock).mockResolvedValue(mockExpense)
        const req = createRequest({
            method: 'POST',
            url: '/api/budgets/:budgetId/expenses',
            user: { id: 1 },
            body: { name: 'Test Expense', amount: 500 },
            budget: { id: 1 }
        })

        const res = createResponse();
        await ExpensesController.createExpense(req, res)
        const data = res._getJSONData()
        expect(res.statusCode).toBe(201)
        expect(data).toBe('Gasto agregado correctamente')
        expect(mockExpense.save).toHaveBeenCalled()
        expect(mockExpense.save).toHaveBeenCalledTimes(1)
        expect(Expense.create).toHaveBeenCalledWith(req.body)
    })


    it('should handle expense creation error', async () => {
        const mockExpense = {
            save: jest.fn().mockResolvedValue(true)
        };

        (Expense.create as jest.Mock).mockRejectedValue(new Error)
        const req = createRequest({
            method: 'POST',
            url: '/api/budgets/:budgetId/expenses',
            user: { id: 1 },
            body: { name: 'Test Expense', amount: 500 },
            budget: { id: 1 }
        })

        const res = createResponse();
        await ExpensesController.createExpense(req, res)
        const data = res._getJSONData()
        expect(res.statusCode).toBe(500)
        expect(data).toEqual({ error: 'Hubo un error' })
        expect(mockExpense.save).not.toHaveBeenCalled()
        expect(Expense.create).toHaveBeenCalledWith(req.body)
    })

})

describe('ExpenseController.getExpenseById', () => {
    it('should return an expense by ID 1', async () => {

        const req = createRequest({
            method: 'GET',
            url: '/api/budgets/:budgetId/expenses/:expenseId',
            expense: expenses[0]
        })
        const res = createResponse();
        await ExpensesController.getExpenseById(req, res)
        const data = res._getJSONData()
        expect(res.statusCode).toBe(200)
        expect(data).toEqual(expenses[0])

    })
})

describe('ExpenseController.updateExpense', () => {
    it('should update an expense', async () => {
        const expenseMock = {
            ...expenses[0],
            update: jest.fn()

        }
        const req = createRequest({
            method: 'PUT',
            url: '/api/budgets/:budgetId/expenses/:expenseId',
            expense: expenseMock,
            body: { name: 'Updated Expense', amount: 600 }
        })
        const res = createResponse();

        await ExpensesController.updateExpense(req, res)

        const data = res._getJSONData()
        expect(res.statusCode).toBe(200)
        expect(data).toBe('Gasto actualizado correctamente')
        expect(expenseMock.update).toHaveBeenCalledWith(req.body)
        expect(expenseMock.update).toHaveBeenCalledTimes(1)


    })
})

describe('ExpensesController.deleteExpense', () => {
    it('Should delete an expense', async () => {
        const expenseMock = {
            ...expenses[0],
            destroy: jest.fn()

        }
         const req = createRequest({
            method: 'DELETE',
            url: '/api/budgets/:budgetId/expenses/:expenseId',
            expense: expenseMock,
        })
        const res = createResponse();
        await ExpensesController.deleteExpense(req, res)
        const data = res._getJSONData()
        expect(res.statusCode).toBe(200)
        expect(data).toBe('Gasto eliminado correctamente')
        expect(expenseMock.destroy).toHaveBeenCalled()
        expect(expenseMock.destroy).toHaveBeenCalledTimes(1)
    })
})