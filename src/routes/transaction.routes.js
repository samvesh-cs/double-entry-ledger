import { Router } from "express"
import { authMiddleware, authSystemUserMiddleware } from "../middlewares/auth.middleware.js"
import {
    createTransactionController,
    createInitialFundsTransaction
} from "../controllers/transaction.controller.js"
import asyncHandler from "../utils/asyncHandler.js"
import { validate } from "../middlewares/validate.middleware.js"
import { transferSchema,initialFundsSchema } from "../validators/transaction.validator.js"
const router = Router()

/**
 * - POST /api/transactions/
 * - Create new transaction
 */

router.post("/", authMiddleware,validate(transferSchema), asyncHandler(createTransactionController))

/**
 * - POST /api/transactions/system/initial-funds
 * - Create initial funds transaction from system user
 */
router.post("/system/initial-funds", authSystemUserMiddleware,validate(initialFundsSchema), asyncHandler(createInitialFundsTransaction))

export default router