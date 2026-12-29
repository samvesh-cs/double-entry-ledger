import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema({
    fromAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Account",
        required: [true, "Transaction must be associated with a From Account"],
        index: true
    },
    toAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Account",
        required: [true, "Transaction must be associated with a To Account"],
        index: true
    },
    status: {
        type: String,
        enum: {
            values: ["PENDING", "COMPLETED", "FAILED", "REVERSED"],
            message: "Status can be either PENDING, COMPLETED, FAILED or REVERSED",
        },
        default: "PENDING"
    },
    amount: {
        type: Number,
        required: [true, "Amount  is required for creating transaction"],
        min: [0, "Transaction amount must be more than 0"]
    },
    idempotencyKey: {
        type: String,
        required: [true, "Idempotency key is required for creating transaction"],
        unique: true,
        index: true,
    },


}, { timestamps: true })

transactionSchema.index(
    { fromAccount: 1, idempotencyKey: 1 },
    { unique: true }
);

const Transaction = mongoose.model("Transaction", transactionSchema)

export default Transaction