import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import Transaction from "../models/Transaction.js";
import Account from "../models/Account.js";

// Validation schemas
const createTransactionSchema = z.object({
  amount: z.number().positive(),
  type: z.enum(["income", "expense"]),
  category: z.string().min(1),
  account: z.string().min(1),
  division: z.enum(["office", "personal"]).optional(),
  description: z.string().optional(),
  date: z.string().optional(),
});

const updateTransactionSchema = createTransactionSchema.partial();

// Get all transactions with filters
export const getTransactions = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const {
      category,
      account,
      division,
      type,
      startDate,
      endDate,
      limit = 50,
      page = 1,
    } = req.query;

    const filter: Record<string, unknown> = {};

    if (category) filter.category = category;
    if (account) filter.account = account;
    if (division) filter.division = division;
    if (type) filter.type = type;

    if (startDate || endDate) {
      filter.date = {};
      if (startDate)
        (filter.date as Record<string, Date>).$gte = new Date(
          startDate as string,
        );
      if (endDate)
        (filter.date as Record<string, Date>).$lte = new Date(
          endDate as string,
        );
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .populate("category", "name icon color")
        .populate("account", "name type icon color")
        .sort({ date: -1, createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Transaction.countDocuments(filter),
    ]);

    res.json({
      transactions,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
};

// Get single transaction
export const getTransaction = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate("category", "name icon color")
      .populate("account", "name type icon color");

    if (!transaction) {
      return res.status(404).json({ error: "Transaction not found" });
    }
    res.json(transaction);
  } catch (error) {
    next(error);
  }
};

// Create transaction
export const createTransaction = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const validated = createTransactionSchema.parse(req.body);

    // Check account exists
    const account = await Account.findById(validated.account);
    if (!account) {
      return res.status(400).json({ error: "Account not found" });
    }

    // Create transaction
    const transactionData = {
      ...validated,
      date: validated.date ? new Date(validated.date) : new Date(),
    };

    const transaction = await Transaction.create(transactionData);

    // Update account balance
    if (validated.type === "income") {
      account.balance += validated.amount;
    } else {
      account.balance -= validated.amount;
    }
    await account.save();

    // Populate and return
    const populatedTransaction = await Transaction.findById(transaction._id)
      .populate("category", "name icon color")
      .populate("account", "name type icon color");

    res.status(201).json(populatedTransaction);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res
        .status(400)
        .json({ error: "Validation failed", details: error.issues });
    }
    next(error);
  }
};

// Update transaction (with 12-hour restriction)
export const updateTransaction = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
      return res.status(404).json({ error: "Transaction not found" });
    }

    // Check 12-hour restriction
    const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);
    if (transaction.createdAt < twelveHoursAgo) {
      return res.status(403).json({
        error: "Cannot edit transaction",
        message: "Transactions can only be edited within 12 hours of creation",
      });
    }

    const validated = updateTransactionSchema.parse(req.body);

    // Revert old balance if amount or type changed
    const oldAccount = await Account.findById(transaction.account);
    if (oldAccount) {
      if (transaction.type === "income") {
        oldAccount.balance -= transaction.amount;
      } else {
        oldAccount.balance += transaction.amount;
      }
      await oldAccount.save();
    }

    // Update transaction
    Object.assign(transaction, {
      ...validated,
      date: validated.date ? new Date(validated.date) : transaction.date,
    });
    await transaction.save();

    // Apply new balance
    const newAccount = await Account.findById(transaction.account);
    if (newAccount) {
      if (transaction.type === "income") {
        newAccount.balance += transaction.amount;
      } else {
        newAccount.balance -= transaction.amount;
      }
      await newAccount.save();
    }

    const populatedTransaction = await Transaction.findById(transaction._id)
      .populate("category", "name icon color")
      .populate("account", "name type icon color");

    res.json(populatedTransaction);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res
        .status(400)
        .json({ error: "Validation failed", details: error.issues });
    }
    next(error);
  }
};

// Delete transaction
export const deleteTransaction = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
      return res.status(404).json({ error: "Transaction not found" });
    }

    // Revert balance
    const account = await Account.findById(transaction.account);
    if (account) {
      if (transaction.type === "income") {
        account.balance -= transaction.amount;
      } else {
        account.balance += transaction.amount;
      }
      await account.save();
    }

    await Transaction.findByIdAndDelete(req.params.id);

    res.json({ message: "Transaction deleted successfully" });
  } catch (error) {
    next(error);
  }
};

// Get recent transactions
export const getRecentTransactions = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const limit = Number(req.query.limit) || 10;

    const transactions = await Transaction.find()
      .populate("category", "name icon color")
      .populate("account", "name type icon color")
      .sort({ date: -1, createdAt: -1 })
      .limit(limit);

    res.json(transactions);
  } catch (error) {
    next(error);
  }
};
