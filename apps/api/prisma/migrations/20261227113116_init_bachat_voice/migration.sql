-- CreateEnum
CREATE TYPE "ExpenseCategory" AS ENUM ('Food', 'Groceries', 'Transport', 'Bills', 'Shopping', 'Health', 'Entertainment', 'Education', 'Rent', 'Other');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('UPI', 'Cash', 'Card', 'BankTransfer', 'Unknown');

-- CreateTable
CREATE TABLE "Expense" (
    "id" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "category" "ExpenseCategory" NOT NULL,
    "description" TEXT NOT NULL,
    "merchant" TEXT,
    "paymentMethod" "PaymentMethod" NOT NULL DEFAULT 'Unknown',
    "transactionDate" DATE NOT NULL,
    "sourceText" TEXT,
    "idempotencyKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Expense_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Budget" (
    "id" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "category" "ExpenseCategory",
    "limitAmt" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Budget_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SavingsGoal" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "targetAmt" DECIMAL(12,2) NOT NULL,
    "currentAmt" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "targetDate" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SavingsGoal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Expense_idempotencyKey_key" ON "Expense"("idempotencyKey");

-- CreateIndex
CREATE INDEX "Expense_transactionDate_idx" ON "Expense"("transactionDate");

-- CreateIndex
CREATE INDEX "Expense_category_transactionDate_idx" ON "Expense"("category", "transactionDate");

-- CreateIndex
CREATE UNIQUE INDEX "Budget_month_category_key" ON "Budget"("month", "category");
