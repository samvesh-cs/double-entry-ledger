import { env } from "./env.js";
import mongoose from "mongoose"

export default async function connectDB() {
    try {
        await mongoose.connect(env.MONGODB_URI)
        console.log("DB connected sucessfully");
    } catch (error) {
        console.error("Error connecting to DB:", error.message);
        process.exit(1)
    }
}