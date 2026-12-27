import {
  Car,
  HeartPulse,
  Home,
  GraduationCap,
  Film,
  Receipt,
  Search,
  ShoppingCart,
  Trash2,
  Utensils,
  Wallet,
} from "lucide-react";
import { formatINR } from "../../../lib/api";
import {
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type ExpenseRecord,
} from "../types/expense";

export function getCategoryIcon(category: ExpenseCategory) {
  switch (category) {
    case "Food":
      return Utensils;
    case "Transport":
      return Car;
    case "Groceries":
    case "Shopping":
      return ShoppingCart;
    case "Bills":
      return Receipt;
    case "Health":
      return HeartPulse;
    case "Entertainment":
      return Film;
    case "Education":
      return GraduationCap;
    case "Rent":
      return Home;
    default:
      return Wallet;
  }
}

export function formatFriendlyDate(dateStr: string): string {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  if (dateStr === today) return "Today";

  const y = new Date(`${today}T00:00:00.000Z`);
  y.setUTCDate(y.getUTCDate() - 1);
  if (dateStr === y.toISOString().slice(0, 10)) return "Yesterday";

  return dateStr;
}

type Props = {
  expenses: ExpenseRecord[];
  selectedCategory: ExpenseCategory | "";
  search: string;
  onCategoryChange: (cat: ExpenseCategory | "") => void;
  onSearchChange: (val: string) => void;
  onDelete: (id: string) => void;
  compact?: boolean;
};

export function ExpenseTable({
  expenses,
  selectedCategory,
  search,
  onCategoryChange,
  onSearchChange,
  onDelete,
  compact = false,
}: Props) {
  return (
    <section className="space-y-2.5">
      {!compact && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E8BA8]" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search expenses…"
              className="w-full rounded-xl border border-[#E6E4F5] bg-white py-2.5 pl-9 pr-3 text-xs text-[#151238] placeholder:text-[#8E8BA8] focus:border-[#4B3BE0] focus:outline-none"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) =>
              onCategoryChange(e.target.value as ExpenseCategory | "")
            }
            className="rounded-xl border border-[#E6E4F5] bg-white px-3 py-2.5 text-xs font-medium text-[#151238] focus:border-[#4B3BE0] focus:outline-none"
          >
            <option value="">All Categories</option>
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      )}

      {expenses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D7D4ED] bg-white/60 py-8 text-center text-xs text-[#6B688A]">
          No expenses yet. Speak or type one above!
        </div>
      ) : (
        <div className="space-y-2.5">
          {expenses.map((tx) => {
            const Icon = getCategoryIcon(tx.category);
            return (
              <div
                key={tx.id}
                className="bv-card-shadow flex items-center gap-3 rounded-2xl border border-[#ECEAF6] bg-white px-3.5 py-3 transition hover:border-[#D7D3F5]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EFEDFD] text-[#4B3BE0]">
                  <Icon className="h-5 w-5" />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold text-[#151238]">
                    {tx.description}
                  </div>
                  <div className="text-xs text-[#6B688A]">
                    {formatFriendlyDate(tx.transactionDate)} • {tx.category}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-[#151238]">
                    {formatINR(tx.amount)}
                  </span>
                  {!compact && (
                    <button
                      type="button"
                      onClick={() => onDelete(tx.id)}
                      aria-label={`Delete ${tx.description}`}
                      className="rounded-lg p-1.5 text-[#9B97B5] transition hover:bg-rose-50 hover:text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
