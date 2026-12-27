import {Router} from "express"
import { authMiddleware } from "../middlewares/auth.middleware.js"
import { createAccountController,getUserAccountsController } from "../controllers/account.controller.js"

const router = Router()

router.post("/",authMiddleware,createAccountController)
router.get("/",authMiddleware,getUserAccountsController)

export default router