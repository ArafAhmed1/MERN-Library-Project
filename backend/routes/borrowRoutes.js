import express from "express";
import { getBorrowingHistory, getOverdueNotifications } from "../controllers/borrowController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Fetch borrowing history (authenticated)
router.get("/history/:userId", protect, getBorrowingHistory);

// Fetch overdue notifications (authenticated)
router.get("/notifications/:userId", protect, getOverdueNotifications);

export default router;
