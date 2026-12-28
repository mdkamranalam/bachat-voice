import {
  BarChart3,
  Lightbulb,
  Sparkles,
  TrendingUp,
  Volume2,
  Loader2,
} from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatINR } from "../../../lib/api";
import type { AnalyticsSummary } from "../types/expense";

type Props = {
  monthSummary: AnalyticsSummary | null;
  monthlyBudget: number;
  onSpeakSummary: () => void;
  isSpeaking: boolean;
  spokenText: string | null;
  audioUrl: string | null;
};

const DONUT_COLORS = ["#F9A825", "#2F80ED", "#7C3AED", "#16C784", "#EC4899"];

export function CategoryChart({
  monthSummary,
  monthlyBudget,
  onSpeakSummary,
  isSpeaking,
  spokenText,
  audioUrl
}: Props) {
  const categories = monthSummary?.byCategory ?? [];
  const topTwo = categories.slice(0, 2).map((c) => ({
    name: c.category,
    value: Number(c.total),
    percentage: c.percentage,
  }));
  const restTotal = categories
    .slice(2)
    .reduce((sum, c) => sum + Number(c.total), 0);
  const restPct = categories.slice(2).reduce((sum, c) => sum + c.percentage, 0);

  const slices =
    restTotal > 0
      ? [
          ...topTwo,
          {
            name: "Others",
            value: Math.round(restTotal * 100) / 100,
            percentage: Math.round(restPct * 10) / 10,
          },
        ]
      : topTwo;

  const spent = Number(monthSummary?.totalSpent ?? 0);
  const pctUsed =
    monthlyBudget > 0 ? Math.round((spent / monthlyBudget) * 100) : 0;
  const remaining = Math.max(0, monthlyBudget - spent);

  const insightTitle =
    pctUsed >= 100
      ? "Budget exceeded"
      : pctUsed >= 80
        ? "Heads up!"
        : "You're on track!";

  const insightBody =
    !monthSummary || spent === 0
      ? "Log your first expense to unlock smart insights."
      : pctUsed >= 100
        ? `You've exceeded your monthly budget by ${formatINR(spent - monthlyBudget)}.`
        : `You've used ${pctUsed}% of your budget with ${formatINR(remaining)} remaining.`;

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
      {/* Spending Breakdown (Donut Chart) */}
      <div className="bv-card-shadow rounded-3xl border border-[#E6E4F5] bg-white p-4">
        <div className="mb-3 flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-[#4B3BE0]" />
          <h3 className="text-sm font-bold text-[#151238]">
            Spending Breakdown
          </h3>
        </div>

        {slices.length === 0 ? (
          <p className="py-10 text-center text-xs text-[#6B688A]">
            No expenses yet.
          </p>
        ) : (
          <div className="flex items-center gap-3">
            <div className="h-28 w-28 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={slices}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={30}
                    outerRadius={50}
                    paddingAngle={2}
                    strokeWidth={0}
                  >
                    {slices.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={DONUT_COLORS[idx % DONUT_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: number) => formatINR(val)}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #E6E4F5",
                      fontSize: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="flex-1 space-y-2">
              {slices.map((slice, idx) => (
                <div
                  key={slice.name}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 truncate">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor:
                          DONUT_COLORS[idx % DONUT_COLORS.length],
                      }}
                    />
                    <span className="truncate font-medium text-[#37335A]">
                      {slice.name}
                    </span>
                  </div>
                  <span className="font-bold text-[#151238]">
                    {Math.round(slice.percentage)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Smart Insight */}
      <div className="bv-card-shadow flex flex-col rounded-3xl border border-[#E6E4F5] bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-[#F59E0B]" />
            <h3 className="text-sm font-bold text-[#151238]">Smart Insight</h3>
          </div>

          <button
            type="button"
            onClick={onSpeakSummary}
            disabled={isSpeaking}
            className="inline-flex items-center gap-1 rounded-full bg-[#ECEAFA] px-3 py-1 text-[11px] font-semibold text-[#4B3BE0] transition hover:bg-[#DFDAF8] disabled:opacity-50"
          >
            {isSpeaking ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Volume2 className="h-3 w-3" />
            )}
            {isSpeaking ? "Speaking…" : "Listen"}
          </button>
        </div>

        {audioUrl && (
          <audio
            key={audioUrl}
            src={audioUrl}
            controls
            autoPlay
            className="mt-2 h-8 w-full"
          />
        )}

        {spokenText && (
          <p className="mt-2.5 rounded-xl bg-[#FAF9FF] px-3 py-2 text-[11px] italic text-[#4C486E]">
            “{spokenText}”
          </p>
        )}

        <div className="flex flex-1 items-center gap-3 rounded-2xl bg-[#EFEDFD] p-3.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#7C3AED] shadow-xs">
            <Sparkles className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-[#151238]">
              {insightTitle}
            </div>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[#4C486E]">
              {insightBody}
            </p>
          </div>
          <TrendingUp
            className={`h-6 w-6 shrink-0 ${
              pctUsed >= 100 ? "text-rose-500" : "text-[#16C784]"
            }`}
          />
        </div>
      </div>
    </section>
  );
}
