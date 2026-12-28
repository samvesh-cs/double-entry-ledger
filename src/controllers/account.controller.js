import Account from "../models/account.model.js";
import ApiResponse from "../utils/ApiResponse.js";
import AppError from "../utils/AppError.js";
async function createAccountController(req, res) {
    const user = req.user

    const account = await Account.create({
        user: user._id
    })
    res.status(201).json(
        new ApiResponse(
            201,
            account,
            "Account created successful"
        )
    );

}

async function getUserAccountsController(req, res) {

    const accounts = await Account.find({
        user: req.user._id
    })
    res.status(201).json(
        new ApiResponse(
            201,
            accounts,
            "Accounts fetched successful"
        )
    );

}

async function getAccountBalance(req, res) {

    const { accountId } = req.params
    
    const account = await Account.findOne({
        _id: accountId,
        user: req.user._id
    })
    

    if (!account) {
        throw new AppError(404, "Account not found");
    }
    

    const balance = await account.getBalance()
    res.status(200).json(
        new ApiResponse(
            200,
            {
                accountId: account._id,
                balance
            },
            "Accounts balance fetched successfully"
        )
    );

}

export {
    createAccountController,
    getUserAccountsController,
    getAccountBalance

}