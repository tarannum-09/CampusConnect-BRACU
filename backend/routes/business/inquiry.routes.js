// URLs for inquiries sent to business owners and their reply threads.
import { Router } from "express";
import * as inquiry from "../../controllers/business/inquiry.controller.js";

const router = Router();

router.post("/inquiries", inquiry.createInquiry);              // user: ask a business
router.get("/inquiries", inquiry.getInquiries);                // ?box=sent or ?box=received
router.get("/inquiries/:id", inquiry.getInquiry);              // one full thread
router.post("/inquiries/:id/replies", inquiry.replyToInquiry); // customer or owner replies
router.patch("/inquiries/:id/close", inquiry.closeInquiry);    // close the thread

export default router;
