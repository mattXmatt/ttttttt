import { Router } from "express";
import { VerificationController } from "../controllers/verification.controller";

const router = Router();

router.post("/send", VerificationController.sendVerificationCode);

router.post("/validate", VerificationController.validateCodeAndCompleteOAuth);

export default router;
