import mongoose from "mongoose";
import Transaction from "../models/transaction.model.js";
import Ledger from "../models/ledger.model.js";
import Account from "../models/account.model.js";
import AppError from "../utils/AppError.js";
import ApiResponse from "../utils/ApiResponse.js";
import { sendTransactionEmail, sendTransactionFailureEmail } from "../services/email.service.js";

function validateTransferInput(fromAccount, toAccount, amount, idempotencyKey) {
    if (!fromAccount || !toAccount || !amount || !idempotencyKey) {
        throw new AppError(400, "fromAccount, toAccount, amount and idempotency key are required");
    }

    if (typeof amount !== "number" || amount <= 0) {
        throw new AppError(400, "Amount must be greater than 0");
    }
}

function accountCheck(fromUserAccount, toUserAccount, user) {
    if (!fromUserAccount || !toUserAccount) {
        throw new AppError(400, "Invalid From Account or To Account");
    }

    /*ownership check*/
    if (fromUserAccount.user.toString() !== user._id.toString()) {
        throw new AppError(403, "Not authorized to make request");
    }

    /*Avoid self transfer*/
    if (fromUserAccount._id.toString() === toUserAccount._id.toString()) {
        throw new AppError(400, "Cannot transfer funds to the same account");
    }

    /**Check account status */
    if (fromUserAccount.status !== "ACTIVE" || toUserAccount.status !== "ACTIVE") {
        throw new AppError(400, "Both From Account and To Account must be ACTIVE to process transaction");
    }
}

async function getExistingTransaction(fromUserAccount, idempotencyKey) {
    const existing = await Transaction.findOne({
        fromAccount: fromUserAccount._id,
        idempotencyKey
    });

    if (!existing) return null;

    if (existing.status === "FAILED") {
        throw new AppError(500, "Transaction processing failed. Try again");
    }
    if (existing.status === "REVERSED") {
        throw new AppError(500, "Transaction reversed");
    }
    return existing; // COMPLETED or PENDING
}

async function createTransactionController(req, res, next) {

    const { fromAccount, toAccount, amount, idempotencyKey } = req.body;

    /*Validate Request */
    validateTransferInput(fromAccount, toAccount, amount, idempotencyKey)

    const fromUserAccount = await Account.findById(fromAccount);
    const toUserAccount = await Account.findById(toAccount);

    accountCheck(fromUserAccount, toUserAccount, req.user)

    /*Idempotency Key Check */
    const existing = await getExistingTransaction(fromUserAccount, idempotencyKey);
    if (existing) {
        const message = existing.status === "COMPLETED"
            ? "Transaction already processed"
            : "Transaction is still processing";

        return res.status(200).json(
            new ApiResponse(
                200,
                { transaction: existing },
                message
            ));
    }

    /**Create Transaction (PENDING) */
    const session = await mongoose.startSession();

    try {
        session.startTransaction();
        /*balance check */
        const balance = await fromUserAccount.getBalance(session)

        if (balance < amount) {
            throw new AppError(400, `Insufficient Balance. Current Balance is ${balance} and the amount to be transferred is ${amount}`);
        }

        const [transaction] = await Transaction.create([{
            fromAccount,
            toAccount,
            amount,
            idempotencyKey,
            status: "PENDING"
        }], { session });

        await Ledger.create([
            {
                account: fromAccount,
                amount,
                transaction: transaction._id,
                type: "DEBIT"
            },
            {
                account: toAccount,
                amount,
                transaction: transaction._id,
                type: "CREDIT"
            }
        ], { session, ordered: true });

        transaction.status = "COMPLETED";
        await transaction.save({ session });
        await session.commitTransaction();

        res.status(201).json(
            new ApiResponse(
                201,
                transaction,
                "Transaction completed successfully"
            )
        );
    } catch (error) {
        if (session.inTransaction()) {
            await session.abortTransaction().catch(() => { });
        } throw error
    }
    finally {
        await session.endSession();
    }

    /*send email */
    try {
        await sendTransactionEmail(req.user.email, req.user.name, amount, toUserAccount._id);
    } catch (error) {
        console.error("Failed to send transaction confirmation email:", error);
    }

}

async function createInitialFundsTransaction(req, res, next) {
    const { toAccount, amount, idempotencyKey } = req.body;

    if (!toAccount || !amount || !idempotencyKey) {
        throw new AppError(400, "toAccount, amount and idempotency key are required");
    }

    if (typeof amount !== "number" || amount <= 0) {
        throw new AppError(400, "Amount must be greater than 0");
    }

    const toUserAccount = await Account.findById(toAccount);
    if (!toUserAccount) {
        throw new AppError(400, "Invalid Account");
    }

    const fromUserAccount = await Account.findOne({
        user: req.user._id
    });
    if (!fromUserAccount) {
        throw new AppError(400, "System user account not found");
    }

    accountCheck(fromUserAccount, toUserAccount, req.user)

    /*Idempotency Key Check */
    const existing = await getExistingTransaction(fromUserAccount, idempotencyKey);
    if (existing) {
        const message = existing.status === "COMPLETED"
            ? "Transaction already processed"
            : "Transaction is still processing";

        return res.status(200).json(
            new ApiResponse(
                200,
                { transaction: existing },
                message
            ));
    }

    const session = await mongoose.startSession()
    try {
        session.startTransaction()

        const [transaction] = await Transaction.create([{
            fromAccount: fromUserAccount._id,
            toAccount: toUserAccount._id,
            status: "PENDING",
            amount: amount,
            idempotencyKey: idempotencyKey

        }], { session })

        await Ledger.create([
            {
                transaction: transaction._id,
                account: fromUserAccount._id,
                type: "DEBIT",
                amount: amount
            },
            {
                transaction: transaction._id,
                account: toUserAccount._id,
                type: "CREDIT",
                amount: amount
            }
        ], { session, ordered: true })

        transaction.status = "COMPLETED"
        await transaction.save({ session })
        await session.commitTransaction()

        return res.status(201).json(
            new ApiResponse(
                201,
                transaction,
                "Initial fund transfer completed successfully"
            )
        );
    } catch (error) {
        if (session.inTransaction()) {
            await session.abortTransaction().catch(() => { });
        } 
        throw error
    }
    finally {
        await session.endSession()
    }
}

export {
    createTransactionController,
    createInitialFundsTransaction
};
