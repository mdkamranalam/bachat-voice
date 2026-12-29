import { Router } from "express";
import { expenseController } from "./expense.controller.js";
import multer from "multer";
import { HttpError } from "../../lib/http-error.js";

export const expenseRouter = Router();

const receiptUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "application/pdf"];
    if (!allowed.includes(file.mimetype)) {
      cb(new HttpError(400, "Only JPG, PNG, and PDF files are supported"));
      return;
    }
    cb(null, true);
  },
});

expenseRouter.post("/extract", expenseController.extract);
expenseRouter.post("/confirm", expenseController.confirm);
expenseRouter.get("/", expenseController.list);
expenseRouter.patch("/:id", expenseController.update);
expenseRouter.delete("/:id", expenseController.remove);
expenseRouter.post("/scan-receipt", receiptUpload.single("receipt"), expenseController.scanReceipt,);
