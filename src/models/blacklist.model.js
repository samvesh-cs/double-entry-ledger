import mongoose, { mongo } from "mongoose";

const tokenBlackListSchema = new mongoose.Schema({
    token: {
        type: String,
        required: [true, "Token is required to blacklist"],
        unique: [true, "Token is already blacklisted"],
    },

}, { timestamps: true })

tokenBlackListSchema.index({ createdAt: 1 }, {
    expireAfterSeconds: 7 * 24 * 60 * 60 + 3600
})

const TokenBlackList = mongoose.model("TokenBlackList", tokenBlackListSchema)

export default TokenBlackList