import mongoose from "mongoose";
import Ledger from "./ledger.model.js";

const accountSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: [true, "Account must be associated with an user"],
        index: true
    },
    status: {
        type: String,
        enum: {
            values: ["ACTIVE", "FROZEN", "CLOSED"],
            message: "Status can be either ACTIVE, FROZEN or CLOSED",
        },
        default: "ACTIVE"
    },
    currency: {
        type: String,
        required: [true, "Currency is required"],
        default: "INR",
    },

}, { timestamps: true })

accountSchema.methods.getBalance = async function () {
    const rawEntries = await Ledger.find({ account: this._id });
    console.log("Raw Ledger Entries:", rawEntries);

    const balanceData = await Ledger.aggregate([
        { $match: { account: this._id } },
        {
            $group: {
                _id: null,
                totalDebit: {
                    $sum: {
                        $cond: [{ $eq: ["$type", "DEBIT"] }, "$amount", 0]
                    }
                },
                totalCredit: {
                    $sum: {
                        $cond: [{ $eq: ["$type", "CREDIT"] }, "$amount", 0]
                    }
                }
            }
        },
        {
            $project: {
                _id: 0,
                balance: { $subtract: ["$totalCredit", "$totalDebit"] } // Fixed here
            }
        }
    ]);
    console.log("Account ID:", this._id);
    console.log("Balance Data:", balanceData);

    if (balanceData.length === 0) {
        return 0;
    }
    return balanceData[0].balance;
};


const Account = mongoose.model("Account", accountSchema)

export default Account