import { Router } from "express"
import { authMiddleware, authSystemUserMiddleware } from "../middlewares/auth.middleware.js"
import {
    createTransactionController,
    createInitialFundsTransaction
} from "../controllers/transaction.controller.js"
import asyncHandler from "../utils/asyncHandler.js"

const router = Router()

/**
 * - POST /api/transactions/
 * - Create new transaction
 */

router.post("/", authMiddleware, asyncHandler(createTransactionController))

/**
 * - POST /api/transactions/system/initial-funds
 * - Create initial funds transaction from system user
 */
router.post("/system/initial-funds", authSystemUserMiddleware, asyncHandler(createInitialFundsTransaction))

export default router