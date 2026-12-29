import { Router } from "express"
import {
    userRegistrationController,
    userLoginController,
    userLogoutController
} from "../controllers/auth.controller.js"
import authLimiter from "../middlewares/rateLimiter.middleware.js"

const router = Router()

/**
 * User registration controller
 * POST /api/auth/register
 */
router.post("/register", authLimiter, userRegistrationController)

/**
 * User login controller
 * POST /api/auth/login
 */
router.post("/login", authLimiter, userLoginController)

/**
 * User logout controller
 * POST /api/auth/logout
 */
router.post("/logout", authLimiter, userLogoutController)

export default router