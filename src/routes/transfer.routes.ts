import { Router } from "express";
import {
  getTransfers,
  getTransfer,
  createTransfer,
  updateTransfer,
  deleteTransfer,
} from "../controllers/transfer.controller.js";

const router = Router();

router.get("/", getTransfers);
router.get("/:id", getTransfer);
router.post("/", createTransfer);
router.put("/:id", updateTransfer);
router.delete("/:id", deleteTransfer);

export default router;
