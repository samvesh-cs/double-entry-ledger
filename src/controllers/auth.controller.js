
import User from "../models/user.model.js";
import ApiResponse from "../utils/ApiResponse.js";
import AppError from "../utils/AppError.js";
import jwt from "jsonwebtoken";
import { sendRegisterEmail } from "../services/email.service.js";
import TokenBlackList from "../models/blacklist.model.js";
function generateToken(userId) {
    return jwt.sign(
        { _id: userId },
        process.env.JWT_SECRET,
        { expiresIn: "3d" }
    );
}

function setAuthCookie(res, token) {
    res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 3 * 24 * 60 * 60 * 1000
    });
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

    const token = generateToken(user._id);

    setAuthCookie(res, token);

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

    const token = generateToken(user._id);

    setAuthCookie(res, token);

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
    const token = req.cookies.token;
    
    if (!token) {
        throw new AppError(200, "User logged out successfully");
    }

    res.clearCookie("token")

    await TokenBlackList.create({
        token:token
    })

    return res.status(200).json(
        new ApiResponse(
            200,
            null,
            "User logged out successful"
        )
    );
}

export {
    userRegistrationController,
    userLoginController,
    userLogoutController
};
