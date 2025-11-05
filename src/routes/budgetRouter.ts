import { Router } from "express";
import { BudgetController } from "../controllers/BudgetController";
import { ExpensesController } from "../controllers/ExpenseController";
import { body, param } from "express-validator";
import { handleInputErrors } from "../middleware/validation";
import { hasAccess, validateBudgetExist, validateBudgetId, validateBudgetInput } from "../middleware/budget";
import { belongsToBudget, validateExpenseExist, validateExpenseId, validateExpenseInput } from "../middleware/expense";
import { authenticate } from "../middleware/auth";
import { apiKeyAuth } from "../middleware/apiKeyAuth";

const router = Router()
router.use(apiKeyAuth)
router.use(authenticate)

router.param('budgetId', validateBudgetId) // Middleware to validate budget ID
router.param('budgetId', validateBudgetExist) // Middleware to check if budget exists
router.param('budgetId', hasAccess) // Middleware to check if user has access to the budget

router.param('expenseId', validateExpenseId) // Middleware to validate expense ID
router.param('expenseId', validateExpenseExist) // Middleware to check if budget exists for expense
router.param('expenseId', belongsToBudget)

router.get('/', BudgetController.getAllBudgets)

router.post('/',
    validateBudgetInput,
    handleInputErrors,
    BudgetController.createBudget
)

router.get('/:budgetId', BudgetController.getBudgetById)

router.put('/:budgetId',
    validateBudgetInput,
    handleInputErrors,
    BudgetController.updateBudget
)

router.delete('/:budgetId', BudgetController.deleteBudget)

// Routes for expenses

router.post('/:budgetId/expenses',
    validateExpenseInput,
    handleInputErrors,
    ExpensesController.createExpense
)
router.get('/:budgetId/expenses/:expenseId', ExpensesController.getExpenseById)
router.put('/:budgetId/expenses/:expenseId',
    validateExpenseInput,
    handleInputErrors,
    ExpensesController.updateExpense
)
router.delete('/:budgetId/expenses/:expenseId', ExpensesController.deleteExpense)

export default router