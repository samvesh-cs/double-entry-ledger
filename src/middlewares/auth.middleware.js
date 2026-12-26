import jwt from "jsonwebtoken";
import AppError from "../utils/AppError.js";
import User from "../models/user.model.js";

async function authMiddleware(req, res, next) {
    const token = req.cookies?.token;

    if (!token) {
        return next(new AppError(401, "Unauthorized: access token is missing"));
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        const user = await User.findById(decoded._id)
        if (!user) {
            return next(new AppError(401, "Unauthorized: user no longer exists"));
        }

        req.user = user;
        next();
    } catch (err) {
        return next(new AppError(401, "Unauthorized: access token is invalid"));
    }
}

export default authMiddleware;
