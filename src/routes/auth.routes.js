import {Router} from "express"
import { userRegistrationController,userLoginController } from "../controllers/auth.controller.js"

const router = Router()

router.post("/register",userRegistrationController)
router.post("/login",userLoginController)

export default router