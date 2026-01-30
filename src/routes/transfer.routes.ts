import { Router } from "express";
import {
  getTransfers,
  getTransfer,
  createTransfer,
  deleteTransfer,
} from "../controllers/transfer.controller.js";

const router = Router();

router.get("/", getTransfers);
router.get("/:id", getTransfer);
router.post("/", createTransfer);
router.delete("/:id", deleteTransfer);

export default router;
