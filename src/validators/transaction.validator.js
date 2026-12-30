import { z } from "zod"

const positiveMoney = z
    .number()
    .positive("Amount must be greater than 0")
    .refine((val) => {
        const decimals = String(val).split(".")[1];
        return !decimals || decimals.length <= 2;
    }, {
        message: "Amount can have at most 2 decimal places",
    });

export const transferSchema = z.object({
    fromAccount: z.string().min(1, "fromAccount is required"),
    toAccount: z.string().min(1, "toAccount is required"),
    amount: positiveMoney,
    idempotencyKey: z.string().min(1, "idempotencyKey is required")
})


export const initialFundsSchema = transferSchema.omit({ fromAccount: true })