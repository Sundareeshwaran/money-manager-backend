import { Request, Response, NextFunction } from "express";
import Transaction from "../models/Transaction.js";
import mongoose from "mongoose";

// Get summary (total income, expense, balance)
export const getSummary = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { startDate, endDate, division } = req.query;

    const matchStage: Record<string, unknown> = {};

    if (division) matchStage.division = division;

    if (startDate || endDate) {
      matchStage.date = {};
      if (startDate)
        (matchStage.date as Record<string, Date>).$gte = new Date(
          startDate as string,
        );
      if (endDate)
        (matchStage.date as Record<string, Date>).$lte = new Date(
          endDate as string,
        );
    }

    const result = await Transaction.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: "$type",
          total: { $sum: "$amount" },
        },
      },
    ]);

    const income = result.find((r) => r._id === "income")?.total || 0;
    const expense = result.find((r) => r._id === "expense")?.total || 0;

    res.json({
      income,
      expense,
      balance: income - expense,
    });
  } catch (error) {
    next(error);
  }
};

// Get analytics by period (weekly/monthly/yearly)
export const getByPeriod = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { period = "monthly", year, division } = req.query;

    const currentYear = year ? Number(year) : new Date().getFullYear();
    const startOfYear = new Date(currentYear, 0, 1);
    const endOfYear = new Date(currentYear, 11, 31, 23, 59, 59);

    const matchStage: Record<string, unknown> = {
      date: { $gte: startOfYear, $lte: endOfYear },
    };

    if (division) matchStage.division = division;

    let groupBy: Record<string, unknown>;

    switch (period) {
      case "weekly":
        groupBy = {
          year: { $year: "$date" },
          week: { $isoWeek: "$date" },
        };
        break;
      case "yearly":
        groupBy = {
          year: { $year: "$date" },
        };
        break;
      case "monthly":
      default:
        groupBy = {
          year: { $year: "$date" },
          month: { $month: "$date" },
        };
    }

    const result = await Transaction.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: {
            period: groupBy,
            type: "$type",
          },
          total: { $sum: "$amount" },
        },
      },
      {
        $sort: {
          "_id.period.year": 1,
          "_id.period.month": 1,
          "_id.period.week": 1,
        },
      },
    ]);

    // Transform result
    const dataMap = new Map<string, { income: number; expense: number }>();

    for (const item of result) {
      let key: string;
      const p = item._id.period;

      if (period === "weekly") {
        key = `Week ${p.week}`;
      } else if (period === "yearly") {
        key = `${p.year}`;
      } else {
        const monthNames = [
          "Jan",
          "Feb",
          "Mar",
          "Apr",
          "May",
          "Jun",
          "Jul",
          "Aug",
          "Sep",
          "Oct",
          "Nov",
          "Dec",
        ];
        key = monthNames[p.month - 1];
      }

      if (!dataMap.has(key)) {
        dataMap.set(key, { income: 0, expense: 0 });
      }

      const entry = dataMap.get(key)!;
      if (item._id.type === "income") {
        entry.income = item.total;
      } else {
        entry.expense = item.total;
      }
    }

    const data = Array.from(dataMap.entries()).map(([name, values]) => ({
      name,
      income: values.income,
      expense: values.expense,
      balance: values.income - values.expense,
    }));

    res.json({ period, year: currentYear, data });
  } catch (error) {
    next(error);
  }
};

// Get analytics by category
export const getByCategory = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { startDate, endDate, type, division } = req.query;

    const matchStage: Record<string, unknown> = {};

    if (type) matchStage.type = type;
    if (division) matchStage.division = division;

    if (startDate || endDate) {
      matchStage.date = {};
      if (startDate)
        (matchStage.date as Record<string, Date>).$gte = new Date(
          startDate as string,
        );
      if (endDate)
        (matchStage.date as Record<string, Date>).$lte = new Date(
          endDate as string,
        );
    }

    const result = await Transaction.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: "$category",
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: "categories",
          localField: "_id",
          foreignField: "_id",
          as: "categoryInfo",
        },
      },
      { $unwind: "$categoryInfo" },
      {
        $project: {
          _id: 1,
          name: "$categoryInfo.name",
          icon: "$categoryInfo.icon",
          color: "$categoryInfo.color",
          total: 1,
          count: 1,
        },
      },
      { $sort: { total: -1 } },
    ]);

    const totalAmount = result.reduce((sum, item) => sum + item.total, 0);

    const data = result.map((item) => ({
      ...item,
      percentage:
        totalAmount > 0 ? Math.round((item.total / totalAmount) * 100) : 0,
    }));

    res.json({ data, totalAmount });
  } catch (error) {
    next(error);
  }
};

// Get analytics by division
export const getByDivision = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { startDate, endDate, type } = req.query;

    const matchStage: Record<string, unknown> = {};

    if (type) matchStage.type = type;

    if (startDate || endDate) {
      matchStage.date = {};
      if (startDate)
        (matchStage.date as Record<string, Date>).$gte = new Date(
          startDate as string,
        );
      if (endDate)
        (matchStage.date as Record<string, Date>).$lte = new Date(
          endDate as string,
        );
    }

    const result = await Transaction.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: {
            division: "$division",
            type: "$type",
          },
          total: { $sum: "$amount" },
        },
      },
    ]);

    const divisions = {
      office: { income: 0, expense: 0 },
      personal: { income: 0, expense: 0 },
    };

    for (const item of result) {
      const div = item._id.division as "office" | "personal";
      const type = item._id.type as "income" | "expense";
      divisions[div][type] = item.total;
    }

    res.json({
      office: {
        ...divisions.office,
        balance: divisions.office.income - divisions.office.expense,
      },
      personal: {
        ...divisions.personal,
        balance: divisions.personal.income - divisions.personal.expense,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Get analytics by account
export const getByAccount = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { startDate, endDate } = req.query;

    const matchStage: Record<string, unknown> = {};

    if (startDate || endDate) {
      matchStage.date = {};
      if (startDate)
        (matchStage.date as Record<string, Date>).$gte = new Date(
          startDate as string,
        );
      if (endDate)
        (matchStage.date as Record<string, Date>).$lte = new Date(
          endDate as string,
        );
    }

    const result = await Transaction.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: {
            account: "$account",
            type: "$type",
          },
          total: { $sum: "$amount" },
        },
      },
      {
        $lookup: {
          from: "accounts",
          localField: "_id.account",
          foreignField: "_id",
          as: "accountInfo",
        },
      },
      { $unwind: "$accountInfo" },
    ]);

    const accountsMap = new Map<
      string,
      {
        name: string;
        type: string;
        icon: string;
        color: string;
        income: number;
        expense: number;
      }
    >();

    for (const item of result) {
      const accountId = item._id.account.toString();

      if (!accountsMap.has(accountId)) {
        accountsMap.set(accountId, {
          name: item.accountInfo.name,
          type: item.accountInfo.type,
          icon: item.accountInfo.icon,
          color: item.accountInfo.color,
          income: 0,
          expense: 0,
        });
      }

      const account = accountsMap.get(accountId)!;
      if (item._id.type === "income") {
        account.income = item.total;
      } else {
        account.expense = item.total;
      }
    }

    const data = Array.from(accountsMap.entries()).map(([id, acc]) => ({
      _id: id,
      ...acc,
      net: acc.income - acc.expense,
    }));

    res.json(data);
  } catch (error) {
    next(error);
  }
};
