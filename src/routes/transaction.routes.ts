import { Router } from "express";
import {
  getTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getRecentTransactions,
} from "../controllers/transaction.controller.js";

const router = Router();

router.get("/", getTransactions);
router.get("/recent", getRecentTransactions);
router.get("/:id", getTransaction);
router.post("/", createTransaction);
router.put("/:id", updateTransaction);
router.delete("/:id", deleteTransaction);

export default router;
