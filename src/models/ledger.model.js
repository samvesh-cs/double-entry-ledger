import mongoose from "mongoose";

const ledgerSchema = new mongoose.Schema({
    account: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Account",
        required: [true, "Ledger must be associated with an account"],
        index: true,
        immutable: true
    },
    amount: {
        type: Number,
        required: [true, "Amount is required for creating a ledger entry"],
        min: [0.01, "Amount must be more than 0"],
        immutable: true
    },
    transaction: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Transaction",
        required: [true, "Ledger must be associated with an transaction"],
        index: true,
        immutable: true
    },
    type: {
        type: String,
        enum: {
            values: ["CREDIT", "DEBIT"],
            message: "Type can be either CREDIT or DEBIT",
        },
        required: [true, "Ledger type is required"],
        immutable: true
    },


}, { timestamps: true })

ledgerSchema.index({ transaction: 1, type: 1 }, { unique: true });

function preventLedgerModification() {
    throw new Error("Ledger entries are immutable and cannot be modified or deleted");
}

ledgerSchema.pre(
    [
        "findOneAndUpdate",
        "findOneAndReplace",
        "findOneAndDelete",
        "updateOne",
        "updateMany",
        "replaceOne",
        "deleteOne",
        "deleteMany",
    ],
    preventLedgerModification
);

// block document level delete
ledgerSchema.pre("deleteOne", { document: true, query: false }, preventLedgerModification);


const Ledger = mongoose.model("Ledger", ledgerSchema)

export default Ledger