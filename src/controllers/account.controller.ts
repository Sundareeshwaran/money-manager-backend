import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import Account from "../models/Account.js";

// Validation schemas
const createAccountSchema = z.object({
  name: z.string().min(1).max(50),
  type: z.enum(["cash", "bank", "wallet"]),
  balance: z.number().optional(),
  icon: z.string().optional(),
  color: z.string().optional(),
  isDefault: z.boolean().optional(),
});

const updateAccountSchema = createAccountSchema.partial();

// Get all accounts
export const getAccounts = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const accounts = await Account.find().sort({ type: 1, name: 1 });
    res.json(accounts);
  } catch (error) {
    next(error);
  }
};

// Get single account
export const getAccount = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const account = await Account.findById(req.params.id);
    if (!account) {
      return res.status(404).json({ error: "Account not found" });
    }
    res.json(account);
  } catch (error) {
    next(error);
  }
};

// Create account
export const createAccount = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const validated = createAccountSchema.parse(req.body);
    const account = await Account.create(validated);
    res.status(201).json(account);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res
        .status(400)
        .json({ error: "Validation failed", details: error.issues });
    }
    next(error);
  }
};

// Update account
export const updateAccount = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const validated = updateAccountSchema.parse(req.body);
    const account = await Account.findByIdAndUpdate(req.params.id, validated, {
      new: true,
      runValidators: true,
    });
    if (!account) {
      return res.status(404).json({ error: "Account not found" });
    }
    res.json(account);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res
        .status(400)
        .json({ error: "Validation failed", details: error.issues });
    }
    next(error);
  }
};

// Delete account
export const deleteAccount = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const account = await Account.findByIdAndDelete(req.params.id);
    if (!account) {
      return res.status(404).json({ error: "Account not found" });
    }
    res.json({ message: "Account deleted successfully" });
  } catch (error) {
    next(error);
  }
};

// Seed default accounts
export const seedAccounts = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const defaultAccounts = [
      {
        name: "Cash",
        type: "cash",
        icon: "Banknote",
        color: "#10b981",
        balance: 50000,
        isDefault: true,
      },
      {
        name: "Bank Account",
        type: "bank",
        icon: "Building2",
        color: "#3b82f6",
        balance: 50000,
        isDefault: true,
      },
      {
        name: "Digital Wallet",
        type: "wallet",
        icon: "Wallet",
        color: "#8b5cf6",
        balance: 50000,
        isDefault: true,
      },
    ];

    for (const acc of defaultAccounts) {
      await Account.findOneAndUpdate({ name: acc.name }, acc, {
        upsert: true,
        new: true,
      });
    }

    const accounts = await Account.find().sort({ type: 1 });
    res.json({ message: "Default accounts seeded", accounts });
  } catch (error) {
    next(error);
  }
};

// Get account summary
export const getAccountSummary = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const accounts = await Account.find();
    const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);

    res.json({
      accounts,
      totalBalance,
      summary: {
        cash: accounts
          .filter((a) => a.type === "cash")
          .reduce((sum, a) => sum + a.balance, 0),
        bank: accounts
          .filter((a) => a.type === "bank")
          .reduce((sum, a) => sum + a.balance, 0),
        wallet: accounts
          .filter((a) => a.type === "wallet")
          .reduce((sum, a) => sum + a.balance, 0),
      },
    });
  } catch (error) {
    next(error);
  }
};
