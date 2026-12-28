import {Router} from "express"
import { userRegistrationController,userLoginController,userLogoutController } from "../controllers/auth.controller.js"

const router = Router()

/**
 * User registration controller
 * POST /api/auth/register
 */
router.post("/register",userRegistrationController)

/**
 * User login controller
 * POST /api/auth/login
 */
router.post("/login",userLoginController)

/**
 * User logout controller
 * POST /api/auth/logout
 */
router.post("/logout",userLogoutController)

export default router