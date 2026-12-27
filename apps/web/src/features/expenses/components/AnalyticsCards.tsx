import { Target, Wallet, PiggyBank, ChevronDown } from "lucide-react";
import { formatINR } from "../../../lib/api";
import type { AnalyticsSummary } from "../types/expense";

type Props = {
  month: AnalyticsSummary | null;
  monthlyBudget: number;
  monthLabel: string;
  onEditBudget: () => void;
};

export function AnalyticsCards({
  month,
  monthlyBudget,
  monthLabel,
  onEditBudget,
}: Props) {
  const spent = Number(month?.totalSpent ?? 0);
  const remaining = Math.max(0, monthlyBudget - spent);
  const pct =
    monthlyBudget > 0 ? Math.min(100, (spent / monthlyBudget) * 100) : 0;
  const overBudget = spent > monthlyBudget;

  return (
    <section className="bv-hero-gradient relative flex h-full flex-col justify-between overflow-hidden rounded-3xl p-5 text-white shadow-[0_16px_36px_-14px_rgba(79,70,229,0.55)] sm:p-6">
      {/* Decorative subtle rising bar chart silhouette on the right */}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 80"
        className="pointer-events-none absolute bottom-3 right-4 h-24 w-32 opacity-15"
        fill="none"
      >
        <rect x="10" y="50" width="16" height="28" rx="4" fill="white" />
        <rect x="34" y="38" width="16" height="40" rx="4" fill="white" />
        <rect x="58" y="26" width="16" height="52" rx="4" fill="white" />
        <rect x="82" y="14" width="16" height="64" rx="4" fill="white" />
        <path
          d="M12 42 L44 26 L68 30 L96 8 M84 8 H96 V20"
          stroke="white"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {/* Top row */}
      <div className="relative flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15">
            <Target className="h-3.5 w-3.5 text-rose-200" />
          </span>
          <span className="text-sm font-medium text-indigo-100">
            Monthly Budget
          </span>
        </div>

        <button
          type="button"
          onClick={onEditBudget}
          className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white backdrop-blur transition hover:bg-white/25"
        >
          {monthLabel}
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Big budget number */}
      <div className="relative mt-2 text-4xl font-extrabold tracking-tight">
        {formatINR(monthlyBudget)}
      </div>

      {/* Progress bar */}
      <div className="relative mt-4 h-2.5 w-full max-w-[310px] overflow-hidden rounded-full bg-white/25">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            overBudget ? "bg-rose-400" : "bg-[#22E58B]"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Spent | Remaining */}
      <div className="relative mt-5 flex items-center gap-6">
        <div className="flex items-center gap-2.5">
          <Wallet className="h-6 w-6 text-indigo-200" />
          <div>
            <div className="text-[11px] font-medium text-indigo-200">Spent</div>
            <div className="text-lg font-bold leading-tight">
              {month ? formatINR(spent) : "—"}
            </div>
          </div>
        </div>

        <div className="h-9 w-px bg-white/25" />

        <div className="flex items-center gap-2.5">
          <PiggyBank className="h-6 w-6 text-indigo-200" />
          <div>
            <div className="text-[11px] font-medium text-indigo-200">
              {overBudget ? "Over by" : "Remaining"}
            </div>
            <div className="text-lg font-bold leading-tight">
              {month
                ? formatINR(overBudget ? spent - monthlyBudget : remaining)
                : "—"}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
