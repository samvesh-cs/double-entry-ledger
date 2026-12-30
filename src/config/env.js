import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
    PORT: z.coerce.number().default(5000),

    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),

    MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),

    JWT_SECRET: z.string().min(1, "JWT_SECRET is required"),

    EMAIL_USER: z.string().min(1, "EMAIL_USER is required"),

    CLIENT_ID: z.string().min(1, "CLIENT_ID is required"),

    CLIENT_SECRET: z.string().min(1, "CLIENT_SECRET is required"),

    REFRESH_TOKEN: z.string().min(1, "REFRESH_TOKEN is required"),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
    console.error("Invalid environment variables:", z.flattenError(parsed.error).fieldErrors);
    process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === "production";
