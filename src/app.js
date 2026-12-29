import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/auth.routes.js";
import accountRoutes from "./routes/account.routes.js"
import transactionRoutes from "./routes/transaction.routes.js"
import errorHandler from "./middlewares/error.middleware.js";

const app = express()

// app.set("trust proxy", 1);
// app.use(helmet());

// const allowedOrigins = process.env.FRONTEND_URLS
//     .split(",")
//     .map((url) => url.trim());

// app.use(cors({
//     origin: allowedOrigins,
//     credentials: true,
// }));

app.use(cors())
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "API is running",
    });
});

app.use(express.json({ limit: "20kb" }));
app.use(cookieParser());


app.use("/api/auth", authRoutes)
app.use("/api/accounts", accountRoutes)
app.use("/api/transactions", transactionRoutes)

app.use((req, res, next) => {
    const error = new Error(`Route not found: ${req.originalUrl}`);
    error.statusCode = 404;
    next(error);
});

app.use(errorHandler);


export default app