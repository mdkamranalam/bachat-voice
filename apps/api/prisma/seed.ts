import "dotenv/config";
import { PrismaClient, ExpenseCategory, PaymentMethod } from "@prisma/client";

const prisma = new PrismaClient();

function daysAgo(n: number): Date {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()),
  );
}

const sampleExpenses: Array<{
  amount: string;
  category: ExpenseCategory;
  description: string;
  merchant?: string;
  paymentMethod: PaymentMethod;
  daysAgo: number;
}> = [
  {
    amount: "250.00",
    category: "Food",
    description: "Lunch",
    paymentMethod: "UPI",
    daysAgo: 0,
  },
  {
    amount: "120.00",
    category: "Transport",
    description: "Auto ride",
    paymentMethod: "Cash",
    daysAgo: 0,
  },
  {
    amount: "40.00",
    category: "Food",
    description: "Evening chai",
    paymentMethod: "UPI",
    daysAgo: 1,
  },
  {
    amount: "680.00",
    category: "Groceries",
    description: "Weekly groceries",
    merchant: "Zepto",
    paymentMethod: "UPI",
    daysAgo: 1,
  },
  {
    amount: "1200.00",
    category: "Bills",
    description: "Electricity bill",
    merchant: "BESCOM",
    paymentMethod: "UPI",
    daysAgo: 2,
  },
  {
    amount: "350.00",
    category: "Food",
    description: "Dinner",
    merchant: "Swiggy",
    paymentMethod: "UPI",
    daysAgo: 3,
  },
  {
    amount: "200.00",
    category: "Transport",
    description: "Metro card recharge",
    paymentMethod: "UPI",
    daysAgo: 4,
  },
  {
    amount: "499.00",
    category: "Entertainment",
    description: "Movie tickets",
    merchant: "BookMyShow",
    paymentMethod: "Card",
    daysAgo: 5,
  },
  {
    amount: "850.00",
    category: "Shopping",
    description: "T-shirt",
    merchant: "Myntra",
    paymentMethod: "Card",
    daysAgo: 6,
  },
  {
    amount: "320.00",
    category: "Health",
    description: "Medicines",
    merchant: "Apollo Pharmacy",
    paymentMethod: "UPI",
    daysAgo: 8,
  },
  {
    amount: "1450.00",
    category: "Groceries",
    description: "Monthly ration",
    merchant: "DMart",
    paymentMethod: "UPI",
    daysAgo: 10,
  },
  {
    amount: "599.00",
    category: "Bills",
    description: "Broadband bill",
    merchant: "Airtel",
    paymentMethod: "BankTransfer",
    daysAgo: 12,
  },
];

async function main() {
  const count = await prisma.expense.count();
  if (count > 0) {
    console.log(`Database already has ${count} expenses. Skipping seed.`);
    return;
  }

  await prisma.expense.createMany({
    data: sampleExpenses.map(({ daysAgo: n, ...rest }) => ({
      ...rest,
      currency: "INR",
      transactionDate: daysAgo(n),
    })),
  });

  console.log(`Seeded ${sampleExpenses.length} expenses.`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
