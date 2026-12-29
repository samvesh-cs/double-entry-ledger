import { Router } from "express"
import { authMiddleware } from "../middlewares/auth.middleware.js"
import { createAccountController, getUserAccountsController, getAccountBalance } from "../controllers/account.controller.js"
import asyncHandler from "../utils/asyncHandler.js"

const router = Router()

/**
 * POST /api/accounts/
 * Create Account
 */
router.post("/", authMiddleware, asyncHandler(createAccountController))

/**
 * GET /api/accounts/
 * Get all accounts of loggedin user
 */
router.get("/", authMiddleware, asyncHandler(getUserAccountsController))

/**
 * GET /api/accounts/balance/:accountId
 * Get balance of account
 */
router.get("/balance/:accountId", authMiddleware, asyncHandler(getAccountBalance))

export default router