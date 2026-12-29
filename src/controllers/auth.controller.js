import User from "../models/user.model.js";
import ApiResponse from "../utils/ApiResponse.js";
import AppError from "../utils/AppError.js";
import jwt from "jsonwebtoken";
import { sendRegisterEmail } from "../services/email.service.js";
import TokenBlackList from "../models/blacklist.model.js";
import { isProduction } from "../config/env.js";
import { env } from "../config/env.js";

const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
    maxAge: TOKEN_TTL_SECONDS * 1000
};

function createSession(user, res) {
    const token = jwt.sign(
        { _id: user._id.toString() },
        env.JWT_SECRET,
        { expiresIn: TOKEN_TTL_SECONDS }
    );

    res.cookie("bank_ledger_token", token, cookieOptions);
}

async function userRegistrationController(req, res) {
    const { email, password, name } = req.body;

    if (!email || !password || !name) {
        throw new AppError(400, "Name, email, and password are required");
    }

    const normalizedEmail = email.trim().toLowerCase();

    const isExist = await User.findOne({
        email: normalizedEmail
    });

    if (isExist) {
        throw new AppError(409, "User already exists with this email");
    }

    const user = await User.create({
        email: normalizedEmail,
        password,
        name: name.trim()
    });

    createSession(user, res);

    res.status(201).json(
        new ApiResponse(
            201,
            {
                _id: user._id,
                email: user.email,
                name: user.name
            },
            "User registration successful"
        )
    );

    sendRegisterEmail(user.email, user.name)
}

async function userLoginController(req, res) {
    const { email, password } = req.body;

    if (!email || !password) {
        throw new AppError(400, "Email, and password are required");
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
        email: normalizedEmail
    }).select("+password");

    if (!user) {
        throw new AppError(401, "Invalid credentials");
    }

    const isValidPassword = await user.comparePassword(password);

    if (!isValidPassword) {
        throw new AppError(401, "Invalid credentials");
    }

    createSession(user, res);

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                _id: user._id,
                email: user.email,
                name: user.name
            },
            "User login successful"
        )
    );
}

async function userLogoutController(req, res) {
    const token = req.cookies.bank_ledger_token;

    if (!token) {
        return res.status(200).json(
            new ApiResponse(
                200,
                null,
                "User logged out successfully"
            )
        );
    }

    res.clearCookie("bank_ledger_token", {
        httpOnly: cookieOptions.httpOnly,
        secure: cookieOptions.secure,
        sameSite: cookieOptions.sameSite,
        path: cookieOptions.path,
    });

    //adds token if it does not exist avoids duplicate entries error
    await TokenBlackList.updateOne(
        { token },
        { $setOnInsert: { token } }, //set only when new doc is created
        { upsert: true }
    );


    return res.status(200).json(
        new ApiResponse(
            200,
            null,
            "User logged out successfully"
        )
    );
}

export {
    userRegistrationController,
    userLoginController,
    userLogoutController
};
