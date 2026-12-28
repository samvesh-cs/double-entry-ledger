import { Router } from "express"
import { authMiddleware } from "../middlewares/auth.middleware.js"
import { createAccountController, getUserAccountsController, getAccountBalance } from "../controllers/account.controller.js"

const router = Router()

/**
 * POST /api/accounts/
 * Create Account
 */
router.post("/", authMiddleware, createAccountController)

/**
 * GET /api/accounts/
 * Get all accounts of loggedin user
 */
router.get("/", authMiddleware, getUserAccountsController)

/**
 * GET /api/accounts/balance/:accountId
 * Get balance of account
 */
router.get("/balance/:accountId", authMiddleware, getAccountBalance)

export default router