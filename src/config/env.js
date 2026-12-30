import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
    PORT: z.coerce.number().default(5000),

    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),

    MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),

    JWT_SECRET: z.string().min(1, "JWT_SECRET is required"),

    EMAIL_USER: z.string().email().optional(),

    CLIENT_ID: z.string().min(1).optional(),

    CLIENT_SECRET: z.string().min(1).optional(),

    REFRESH_TOKEN: z.string().min(1).optional(),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
    console.error("Invalid environment variables:", z.flattenError(parsed.error).fieldErrors);
    process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === "production";
