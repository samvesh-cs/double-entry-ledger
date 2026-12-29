import { z } from "zod"

const positiveMoney = z
    .number()
    .finite("Amount must be finite")
    .positive("Amount must be greater than 0")
    .refine((val) => Math.round(val * 100) === val * 100, {
        message: "Amount can have at most 2 decimal places",
    });

export const transferSchema = z.object({
    fromAccount: z.string().min(1, "fromAccount is required"),
    toAccount: z.string().min(1, "toAccount is required"),
    amount: positiveMoney,
    idempotencyKey: z.string().min(1, "idempotencyKey is required")
})


export const initialFundsSchema = transferSchema.omit({ fromAccount: true })