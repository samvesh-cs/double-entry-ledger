import Account from "../models/account.model.js";
import ApiResponse from "../utils/ApiResponse.js";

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

export {
    createAccountController,
    getUserAccountsController

}