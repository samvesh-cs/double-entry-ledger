import mongoose from "mongoose";
import Transaction from "../models/transaction.model.js";
import Ledger from "../models/ledger.model.js";
import Account from "../models/account.model.js";
import AppError from "../utils/AppError.js";
import ApiResponse from "../utils/ApiResponse.js";
import { sendTransactionEmail, sendTransactionFailureEmail } from "../services/email.service.js";

async function createTransactionController(req, res, next) {

    /**Validate Request */
    const { fromAccount, toAccount, amount, idempotencyKey } = req.body;

    if (!fromAccount || !toAccount || !amount || !idempotencyKey) {
        return next(new AppError(400, "fromAccount, toAccount, amount and idempotency key are required"));
    }

    if (amount <= 0) {
        return next(new AppError(400, "Amount must be greater than 0"));
    }

    const fromUserAccount = await Account.findById(fromAccount);

    const toUserAccount = await Account.findById(toAccount);

    if (!fromUserAccount || !toUserAccount) {
        return next(new AppError(400, "Invalid From Account or To Account"));
    }

    /**Validate idempotency key */

    const isTrasactionIsAlreadyExist = await Transaction.findOne({ idempotencyKey: idempotencyKey })

    if (isTrasactionIsAlreadyExist) {
        if (isTrasactionIsAlreadyExist.status === "COMPLETED") {
            return res.status(200).json(
                new ApiResponse(
                    200,
                    { transaction: isTrasactionIsAlreadyExist },
                    "Transaction already processed"
                )
            );
        }

        if (isTrasactionIsAlreadyExist.status === "PENDING") {
            return res.status(200).json(
                new ApiResponse(
                    200,
                    null, "Transaction is still processing"
                )
            );
        }

        if (isTrasactionIsAlreadyExist.status === "FAILED") {
            return next(new AppError(500, "Transaction processing failed"));
        }

        if (isTrasactionIsAlreadyExist.status === "REVERSED") {
            return next(new AppError(500, "Transaction was reversed"));
        }
    }

    /**Check account status */
    if (fromUserAccount.status !== "ACTIVE" || toUserAccount.status !== "ACTIVE") {
        return next(new AppError(400, "Both From Account and To Account must be ACTIVE to process transaction"));
    }

    /**Derive sender balance from ledger */

    const balance = await fromUserAccount.getBalance()

    if (balance < amount) {
        return next(new AppError(400, `Insufficient Balance. Current Balance is ${balance} and the amount to be transferred is ${amount}`));

    }

    /**Create Transaction (PENDING) */
    const session = await mongoose.startSession();
    session.startTransaction();

    const transaction = new Transaction({
        fromAccount,
        toAccount,
        amount,
        idempotencyKey,
        status: "PENDING"
    });

    const debitLedgerEntry = await Ledger.create([{
        account: fromAccount,
        amount,
        transaction: transaction._id,
        type: "DEBIT"
    }], { session });

    await (()=>{
        return new Promise((resolve)=> setTimeout(resolve,100*1000))
    })()

    const creditLedgerEntry = await Ledger.create([{
        account: toAccount,
        amount,
        transaction: transaction._id,
        type: "CREDIT"
    }], { session });

    transaction.status = "COMPLETED";
    await transaction.save({ session });

    await session.commitTransaction();
    session.endSession();

    await sendTransactionEmail(fromUserAccount.user.email, fromUserAccount.user.name, amount, toUserAccount._id);

    return res.status(201).json(
        new ApiResponse(
            201,
            transaction,
            "Transaction completed successfully"
        )
    );

}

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

    if (fromUserAccount._id.toString() === toUserAccount._id.toString()) {
        return next(new AppError(400, "Cannot transfer funds to the same account"));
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
    createTransactionController,
    createInitialFundsTransaction
};
