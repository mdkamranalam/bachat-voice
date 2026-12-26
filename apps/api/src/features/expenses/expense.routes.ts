import { Router } from "express";
import { expenseController } from "./expense.controller.js";

export const expenseRouter = Router();

expenseRouter.post("/extract", expenseController.extract);
expenseRouter.post("/confirm", expenseController.confirm);
expenseRouter.get("/", expenseController.list);
expenseRouter.patch("/:id", expenseController.update);
expenseRouter.delete("/:id", expenseController.remove);