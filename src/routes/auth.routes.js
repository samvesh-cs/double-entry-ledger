import { Router } from "express"
import {
    userRegistrationController,
    userLoginController,
    userLogoutController
} from "../controllers/auth.controller.js"
import authLimiter from "../middlewares/rateLimiter.middleware.js"
import { validate } from "../middlewares/validate.middleware.js"
import { registerSchema, loginSchema } from "../validators/auth.validator.js"

const router = Router()

/**
 * User registration controller
 * POST /api/auth/register
 */
router.post("/register", authLimiter, validate(registerSchema), userRegistrationController)

/**
 * User login controller
 * POST /api/auth/login
 */
router.post("/login", authLimiter, validate(loginSchema), userLoginController)

/**
 * User logout controller
 * POST /api/auth/logout
 */
router.post("/logout", authLimiter, userLogoutController)

export default router