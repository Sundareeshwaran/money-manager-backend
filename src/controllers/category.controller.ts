import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import Category from "../models/Category.js";

// Validation schemas
const createCategorySchema = z.object({
  name: z.string().min(1).max(50),
  type: z.enum(["income", "expense", "both"]).optional(),
  icon: z.string().optional(),
  color: z.string().optional(),
  isDefault: z.boolean().optional(),
});

const updateCategorySchema = createCategorySchema.partial();

// Get all categories
export const getCategories = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    res.json(categories);
  } catch (error) {
    next(error);
  }
};

// Get single category
export const getCategory = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }
    res.json(category);
  } catch (error) {
    next(error);
  }
};

// Create category
export const createCategory = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const validated = createCategorySchema.parse(req.body);
    const category = await Category.create(validated);
    res.status(201).json(category);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res
        .status(400)
        .json({ error: "Validation failed", details: error.issues });
    }
    next(error);
  }
};

// Update category
export const updateCategory = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const validated = updateCategorySchema.parse(req.body);
    const category = await Category.findByIdAndUpdate(
      req.params.id,
      validated,
      { new: true, runValidators: true },
    );
    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }
    res.json(category);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res
        .status(400)
        .json({ error: "Validation failed", details: error.issues });
    }
    next(error);
  }
};

// Delete category
export const deleteCategory = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }
    res.json({ message: "Category deleted successfully" });
  } catch (error) {
    next(error);
  }
};

// Seed default categories
export const seedCategories = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const defaultCategories = [
      {
        name: "Salary",
        type: "income",
        icon: "Banknote",
        color: "#10b981",
        isDefault: true,
      },
      {
        name: "Freelance",
        type: "income",
        icon: "Laptop",
        color: "#06b6d4",
        isDefault: true,
      },
      {
        name: "Investment",
        type: "income",
        icon: "TrendingUp",
        color: "#8b5cf6",
        isDefault: true,
      },
      {
        name: "Food",
        type: "expense",
        icon: "Utensils",
        color: "#f97316",
        isDefault: true,
      },
      {
        name: "Fuel",
        type: "expense",
        icon: "Fuel",
        color: "#ef4444",
        isDefault: true,
      },
      {
        name: "Transport",
        type: "expense",
        icon: "Car",
        color: "#64748b",
        isDefault: true,
      },
      {
        name: "Shopping",
        type: "expense",
        icon: "ShoppingCart",
        color: "#ec4899",
        isDefault: true,
      },
      {
        name: "Medical",
        type: "expense",
        icon: "Heart",
        color: "#dc2626",
        isDefault: true,
      },
      {
        name: "Entertainment",
        type: "expense",
        icon: "Film",
        color: "#a855f7",
        isDefault: true,
      },
      {
        name: "Bills",
        type: "expense",
        icon: "Receipt",
        color: "#0ea5e9",
        isDefault: true,
      },
      {
        name: "Loan",
        type: "both",
        icon: "HandCoins",
        color: "#facc15",
        isDefault: true,
      },
      {
        name: "Other",
        type: "both",
        icon: "MoreHorizontal",
        color: "#6b7280",
        isDefault: true,
      },
    ];

    for (const cat of defaultCategories) {
      await Category.findOneAndUpdate({ name: cat.name }, cat, {
        upsert: true,
        new: true,
      });
    }

    const categories = await Category.find().sort({ name: 1 });
    res.json({ message: "Default categories seeded", categories });
  } catch (error) {
    next(error);
  }
};
