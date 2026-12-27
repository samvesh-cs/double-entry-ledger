import mongoose from "mongoose";
import Transaction from "../models/transaction.model.js";
import Ledger from "../models/ledger.model.js";
import Account from "../models/account.model.js";
import AppError from "../utils/AppError.js";
import ApiResponse from "../utils/ApiResponse.js"; 

async function createInitialFundsTransaction(req, res, next) {
    const { toAccount, amount, idempotencyKey } = req.body;

    if (!toAccount || !amount || !idempotencyKey) {
        return next(new AppError(400, "toAccount, amount and idempotency key are required"));
    }

    if (amount <= 0) {
        return next(new AppError(400, "Amount must be greater than 0"));
    }

    const toUserAccount = await Account.findById(toAccount);
    if (!toUserAccount) {
        return next(new AppError(400, "Invalid Account"));
    }

    const fromUserAccount = await Account.findOne({
        user: req.user._id
    });
    if (!fromUserAccount) {
        return next(new AppError(400, "System user account not found"));
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const transaction = new Transaction({
            fromAccount: fromUserAccount._id,
            toAccount,
            amount,
            idempotencyKey,
            status: "PENDING"
        });

        await Ledger.create([{
            account: fromUserAccount._id,
            amount,
            transaction: transaction._id,
            type: "DEBIT"
        }], { session });

        await Ledger.create([{
            account: toAccount,
            amount,
            transaction: transaction._id,
            type: "CREDIT"
        }], { session });

        transaction.status = "COMPLETED";
        await transaction.save({ session });

        await session.commitTransaction();

        return res.status(201).json(
            new ApiResponse(
                201,
                transaction,
                "Initial funds transaction completed successfully"
            )
        );
    } catch (err) {
        await session.abortTransaction();
        return next(err);
    } finally {
        await session.endSession();
    }
}

export {
    createInitialFundsTransaction
};
