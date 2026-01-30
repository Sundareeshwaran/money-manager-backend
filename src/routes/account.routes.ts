import { Router } from "express";
import {
  getAccounts,
  getAccount,
  createAccount,
  updateAccount,
  deleteAccount,
  seedAccounts,
  getAccountSummary,
} from "../controllers/account.controller.js";

const router = Router();

router.get("/", getAccounts);
router.get("/summary", getAccountSummary);
router.get("/:id", getAccount);
router.post("/", createAccount);
router.post("/seed", seedAccounts);
router.put("/:id", updateAccount);
router.delete("/:id", deleteAccount);

export default router;
