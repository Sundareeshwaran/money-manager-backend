import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import Transfer from "../models/Transfer.js";
import Account from "../models/Account.js";

// Validation schema
const createTransferSchema = z.object({
  fromAccount: z.string().min(1),
  toAccount: z.string().min(1),
  amount: z.number().positive(),
  description: z.string().optional(),
  date: z.string().optional(),
});

// Get all transfers
export const getTransfers = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { startDate, endDate, limit = 50, page = 1 } = req.query;

    const filter: Record<string, unknown> = {};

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

    const [transfers, total, accounts] = await Promise.all([
      Transfer.find(filter)
        .populate("fromAccount", "name type icon color")
        .populate("toAccount", "name type icon color")
        .sort({ date: -1, createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Transfer.countDocuments(filter),
      Account.find(),
    ]);

    const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);

    res.json({
      transfers,
      totalBalance,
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

// Get single transfer
export const getTransfer = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const transfer = await Transfer.findById(req.params.id)
      .populate("fromAccount", "name type icon color")
      .populate("toAccount", "name type icon color");

    if (!transfer) {
      return res.status(404).json({ error: "Transfer not found" });
    }
    res.json(transfer);
  } catch (error) {
    next(error);
  }
};

// Create transfer
export const createTransfer = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  let session: mongoose.ClientSession | null = null;

  try {
    // Check if we are in a replica set
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = mongoose.connection.db as any;
    if (db) {
      // Use 'hello' command for modern MongoDB, fallback to 'isMaster'
      const result = await db
        .command({ hello: 1 })
        .catch(() => db.command({ isMaster: 1 }));
      if (result && result.setName) {
        session = await mongoose.startSession();
        session.startTransaction();
      }
    }
  } catch (err) {
    // If sessions aren't supported (e.g. standalone), proceed without them
    console.warn(
      "Transactions not supported, proceeding without transaction:",
      err,
    );
    if (session) session.endSession();
    session = null;
  }

  try {
    const validated = createTransferSchema.parse(req.body);

    if (validated.fromAccount === validated.toAccount) {
      if (session) {
        await session.abortTransaction();
        session.endSession();
      }
      return res
        .status(400)
        .json({ error: "Cannot transfer to the same account" });
    }

    // Get accounts (pass session if it exists)
    const queryOptions = session ? { session } : {};

    const fromAccount = await Account.findById(
      validated.fromAccount,
      null,
      queryOptions,
    );
    const toAccount = await Account.findById(
      validated.toAccount,
      null,
      queryOptions,
    );

    if (!fromAccount || !toAccount) {
      if (session) {
        await session.abortTransaction();
        session.endSession();
      }
      return res.status(404).json({ error: "One or both accounts not found" });
    }

    // Check sufficient balance
    if (fromAccount.balance < validated.amount) {
      if (session) {
        await session.abortTransaction();
        session.endSession();
      }
      return res
        .status(400)
        .json({ error: "Insufficient balance in source account" });
    }

    // Update balances
    fromAccount.balance -= validated.amount;
    toAccount.balance += validated.amount;

    await fromAccount.save(queryOptions);
    await toAccount.save(queryOptions);

    // Create transfer record
    const transferData = {
      ...validated,
      date: validated.date ? new Date(validated.date) : new Date(),
    };

    const [transfer] = await Transfer.create([transferData], queryOptions);

    if (session) {
      await session.commitTransaction();
      session.endSession();
    }

    const populatedTransfer = await Transfer.findById(transfer._id)
      .populate("fromAccount", "name type icon color")
      .populate("toAccount", "name type icon color");

    res.status(201).json(populatedTransfer);
  } catch (error) {
    if (session) {
      await session.abortTransaction();
      session.endSession();
    }

    if (error instanceof z.ZodError) {
      return res
        .status(400)
        .json({ error: "Validation failed", details: error.issues });
    }
    next(error);
  }
};

const updateTransferSchema = createTransferSchema.partial();

// Update transfer
export const updateTransfer = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  let session: mongoose.ClientSession | null = null;

  try {
    // Check if we are in a replica set
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = mongoose.connection.db as any;
    if (db) {
      const result = await db
        .command({ hello: 1 })
        .catch(() => db.command({ isMaster: 1 }));
      if (result && result.setName) {
        session = await mongoose.startSession();
        session.startTransaction();
      }
    }
  } catch (err) {
    console.warn(
      "Transactions not supported, proceeding without transaction:",
      err,
    );
    if (session) session.endSession();
    session = null;
  }

  try {
    const validated = updateTransferSchema.parse(req.body);
    const queryOptions = session ? { session } : {};

    const transfer = await Transfer.findById(req.params.id, null, queryOptions);

    if (!transfer) {
      if (session) {
        await session.abortTransaction();
        session.endSession();
      }
      return res.status(404).json({ error: "Transfer not found" });
    }

    // 1. Revert old balance changes
    const oldFromAccount = await Account.findById(
      transfer.fromAccount,
      null,
      queryOptions,
    );
    const oldToAccount = await Account.findById(
      transfer.toAccount,
      null,
      queryOptions,
    );

    if (oldFromAccount) {
      oldFromAccount.balance += transfer.amount;
      await oldFromAccount.save(queryOptions);
    }
    if (oldToAccount) {
      oldToAccount.balance -= transfer.amount;
      await oldToAccount.save(queryOptions);
    }

    // 2. Prepare new data
    const newData = {
      ...validated,
      date: validated.date ? new Date(validated.date) : transfer.date,
    };

    // Calculate new values for logic checks
    const newFromId = validated.fromAccount || transfer.fromAccount.toString();
    const newToId = validated.toAccount || transfer.toAccount.toString();
    const newAmount = validated.amount ?? transfer.amount;

    if (newFromId === newToId) {
      if (session) {
        await session.abortTransaction();
        session.endSession();
      }
      return res
        .status(400)
        .json({ error: "Cannot transfer to the same account" });
    }

    // 3. Apply new balance changes
    const newFromAccount = await Account.findById(
      newFromId,
      null,
      queryOptions,
    );
    const newToAccount = await Account.findById(newToId, null, queryOptions);

    if (!newFromAccount || !newToAccount) {
      if (session) {
        await session.abortTransaction();
        session.endSession();
      }
      return res.status(404).json({ error: "One or both accounts not found" });
    }

    if (newFromAccount.balance < newAmount) {
      if (session) {
        await session.abortTransaction();
        session.endSession();
      }
      return res
        .status(400)
        .json({ error: "Insufficient balance in source account" });
    }

    newFromAccount.balance -= newAmount;
    newToAccount.balance += newAmount;

    await newFromAccount.save(queryOptions);
    await newToAccount.save(queryOptions);

    // 4. Update the transfer document
    Object.assign(transfer, newData);
    await transfer.save(queryOptions);

    if (session) {
      await session.commitTransaction();
      session.endSession();
    }

    const populatedTransfer = await Transfer.findById(transfer._id)
      .populate("fromAccount", "name type icon color")
      .populate("toAccount", "name type icon color");

    // Calculate total balance
    const accounts = await Account.find();
    const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);

    res.json({ transfer: populatedTransfer, totalBalance });
  } catch (error) {
    if (session) {
      await session.abortTransaction();
      session.endSession();
    }
    if (error instanceof z.ZodError) {
      return res
        .status(400)
        .json({ error: "Validation failed", details: error.issues });
    }
    next(error);
  }
};

// Delete transfer (reverses the balance changes)
export const deleteTransfer = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  let session: mongoose.ClientSession | null = null;

  try {
    // Check if we are in a replica set
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = mongoose.connection.db as any;
    if (db) {
      const result = await db
        .command({ hello: 1 })
        .catch(() => db.command({ isMaster: 1 }));
      if (result && result.setName) {
        session = await mongoose.startSession();
        session.startTransaction();
      }
    }
  } catch (err) {
    console.warn(
      "Transactions not supported, proceeding without transaction:",
      err,
    );
    if (session) session.endSession();
    session = null;
  }

  try {
    const queryOptions = session ? { session } : {};

    const transfer = await Transfer.findById(req.params.id, null, queryOptions);

    if (!transfer) {
      if (session) {
        await session.abortTransaction();
        session.endSession();
      }
      return res.status(404).json({ error: "Transfer not found" });
    }

    // Reverse balances
    const fromAccount = await Account.findById(
      transfer.fromAccount,
      null,
      queryOptions,
    );
    const toAccount = await Account.findById(
      transfer.toAccount,
      null,
      queryOptions,
    );

    if (fromAccount) {
      fromAccount.balance += transfer.amount;
      await fromAccount.save(queryOptions);
    }

    if (toAccount) {
      toAccount.balance -= transfer.amount;
      await toAccount.save(queryOptions);
    }

    await Transfer.findByIdAndDelete(req.params.id, queryOptions);

    if (session) {
      await session.commitTransaction();
      session.endSession();
    }

    res.json({ message: "Transfer deleted and balances reversed" });
  } catch (error) {
    if (session) {
      await session.abortTransaction();
      session.endSession();
    }
    next(error);
  }
};
