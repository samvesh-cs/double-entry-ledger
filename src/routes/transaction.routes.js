import {Router} from "express"
import { authMiddleware,authSystemUserMiddleware } from "../middlewares/auth.middleware.js"
import { createInitialFundsTransaction } from "../controllers/transaction.controller.js"

const router = Router()

/**
 * 
 */
// router.post("/",authMiddleware,createAccountController)
/**
 * - POST /api/transactions/system/initial-funds
 * - Create initial funds transaction from system user
 */
router.post("/system/initial-funds",authSystemUserMiddleware,createInitialFundsTransaction)

export default router