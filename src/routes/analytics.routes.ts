import { Router } from "express";
import {
  getSummary,
  getByPeriod,
  getByCategory,
  getByDivision,
  getByAccount,
} from "../controllers/analytics.controller.js";

const router = Router();

router.get("/summary", getSummary);
router.get("/by-period", getByPeriod);
router.get("/by-category", getByCategory);
router.get("/by-division", getByDivision);
router.get("/by-account", getByAccount);

export default router;
