import jwt from "jsonwebtoken";
import AppError from "../utils/AppError.js";
import User from "../models/user.model.js";
import TokenBlackList from "../models/blacklist.model.js";

async function authMiddleware(req, res, next) {
    console.log("token");
    const token = req.cookies?.bank_ledger_token;

    if (!token) {
        throw new AppError(401, "Unauthorized: access token is missing");
    }

    const isBlackListed = await TokenBlackList.findOne({ token })

    if (isBlackListed) {
        throw new AppError(401, "Unauthorized: token is invalid");
    }

    let decoded
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);

    } catch (err) {
        throw new AppError(401, "Unauthorized: access token is invalid");
    }
    const user = await User.findById(decoded._id)

    if (!user) {
        throw new AppError(401, "Unauthorized: user no longer exists");
    }

    req.user = user;
    next();
}

async function authSystemUserMiddleware(req, res, next) {
    const token = req.cookies?.bank_ledger_token;

    if (!token) {
        throw new AppError(401, "Unauthorized: access token is missing");

    }

    const isBlackListed = await TokenBlackList.findOne({ token })

    if (isBlackListed) {
        throw new AppError(401, "Unauthorized: token is invalid");
    }

    let decoded
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
        throw new AppError(401, "Unauthorized: access token is invalid");
    }

    const user = await User.findById(decoded._id).select("+systemUser")
    if (!user) {
        throw new AppError(401, "Unauthorized: user no longer exists");
    }

    if (!user.systemUser) {
        throw new AppError(403, "Forbidden access, not a system user");
    }

    req.user = user;
    next();
}

export {
    authMiddleware,
    authSystemUserMiddleware
};
