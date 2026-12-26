import mongoose from "mongoose"

export default async function connectDB() {
    try {
        mongoose.connect(process.env.MONGODB_URI)
        console.log("DB connected sucessfully");
    } catch (error) {
        console.log("Error Connecting To DB ");
        process.exit(1)
    }
}