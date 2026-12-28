import { type FormEvent, useState } from "react";
import { Loader2, Plus, Sparkles, Target, Trash2, Volume2 } from "lucide-react";
import { formatINR } from "../../lib/api";
import type { GoalItem } from "../expenses/api/expensesApi";

type Props = {
  monthLabel: string;
  budgetDraft: string;
  onBudgetDraftChange: (val: string) => void;
  onSaveBudget: () => void;
  goals: GoalItem[];
  onCreateGoal: (
    name: string,
    targetAmt: number,
    currentAmt: number,
  ) => Promise<void>;
  onContribute: (id: string, amount: number) => Promise<void>;
  onDeleteGoal: (id: string) => Promise<void>;
  onAsk: (question: string, speak: boolean) => Promise<void>;
  isAsking: boolean;
  answer: string | null;
  answerAudioUrl: string | null;
};

export function GoalsPanel({
  monthLabel,
  budgetDraft,
  onBudgetDraftChange,
  onSaveBudget,
  goals,
  onCreateGoal,
  onContribute,
  onDeleteGoal,
  onAsk,
  isAsking,
  answer,
  answerAudioUrl,
}: Props) {
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [current, setCurrent] = useState("0");
  const [question, setQuestion] = useState("");
  const [speakReply, setSpeakReply] = useState(true);

  async function handleAddGoal(e: FormEvent) {
    e.preventDefault();
    const targetAmt = Number(target);
    const currentAmt = Number(current) || 0;
    if (!name.trim() || !Number.isFinite(targetAmt) || targetAmt <= 0) return;
    await onCreateGoal(name.trim(), targetAmt, currentAmt);
    setName("");
    setTarget("");
    setCurrent("0");
  }

  async function handleAsk(e: FormEvent) {
    e.preventDefault();
    if (!question.trim() || isAsking) return;
    await onAsk(question.trim(), speakReply);
  }

  return (
    <div className="space-y-5">
      {/* Top row: Budget + Ask AI */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="bv-card-shadow rounded-3xl border border-[#E6E4F5] bg-white p-5">
          <h2 className="text-sm font-bold text-[#151238]">
            Monthly Budget Limit
          </h2>
          <p className="mt-1 text-xs text-[#6B688A]">
            Synced to Neon PostgreSQL for {monthLabel}.
          </p>
          <div className="mt-4 flex gap-2">
            <input
              type="number"
              min="1"
              value={budgetDraft}
              onChange={(e) => onBudgetDraftChange(e.target.value)}
              className="flex-1 rounded-xl border border-[#DFDCF2] bg-[#FAF9FF] px-3 py-2 text-sm font-semibold text-[#151238] focus:border-[#4B3BE0] focus:outline-none"
            />
            <button
              type="button"
              onClick={onSaveBudget}
              className="bv-mic-gradient rounded-xl px-4 py-2 text-xs font-semibold text-white"
            >
              Save
            </button>
          </div>
        </div>

        {/* Grounded AI Coach */}
        <div className="bv-card-shadow rounded-3xl border border-[#E6E4F5] bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#151238]">
              <Sparkles className="h-4 w-4 text-[#4B3BE0]" />
              Ask Bachat Voice
            </h2>
            <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#6B688A]">
              <input
                type="checkbox"
                checked={speakReply}
                onChange={(e) => setSpeakReply(e.target.checked)}
                className="accent-[#4B3BE0]"
              />
              <Volume2 className="h-3.5 w-3.5" />
              Speak reply
            </label>
          </div>

          <form onSubmit={(e) => void handleAsk(e)} className="mt-3 flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder='e.g. "Is mahine kaise bachaoon?"'
              className="min-w-0 flex-1 rounded-xl border border-[#DFDCF2] bg-[#FAF9FF] px-3 py-2 text-xs text-[#151238] focus:border-[#4B3BE0] focus:outline-none"
            />
            <button
              type="submit"
              disabled={isAsking || !question.trim()}
              className="bv-mic-gradient inline-flex shrink-0 items-center gap-1 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              {isAsking ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                "Ask"
              )}
            </button>
          </form>

          {answer && (
            <div className="mt-3 rounded-2xl bg-[#EFEDFD] p-3 text-xs leading-relaxed text-[#2D2955]">
              {answer}
              {answerAudioUrl && (
                <audio
                  key={answerAudioUrl}
                  src={answerAudioUrl}
                  controls
                  autoPlay
                  className="mt-2 h-8 w-full"
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Savings Goals */}
      <div className="bv-card-shadow rounded-3xl border border-[#E6E4F5] bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <Target className="h-4 w-4 text-[#4B3BE0]" />
          <h2 className="text-sm font-bold text-[#151238]">Savings Goals</h2>
        </div>

        <form
          onSubmit={(e) => void handleAddGoal(e)}
          className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-12"
        >
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Goal name (e.g. Goa Trip)"
            className="rounded-xl border border-[#DFDCF2] bg-[#FAF9FF] px-3 py-2 text-xs text-[#151238] focus:border-[#4B3BE0] focus:outline-none sm:col-span-5"
          />
          <input
            type="number"
            min="1"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="Target ₹"
            className="rounded-xl border border-[#DFDCF2] bg-[#FAF9FF] px-3 py-2 text-xs text-[#151238] focus:border-[#4B3BE0] focus:outline-none sm:col-span-3"
          />
          <input
            type="number"
            min="0"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            placeholder="Saved ₹"
            className="rounded-xl border border-[#DFDCF2] bg-[#FAF9FF] px-3 py-2 text-xs text-[#151238] focus:border-[#4B3BE0] focus:outline-none sm:col-span-2"
          />
          <button
            type="submit"
            className="bv-mic-gradient inline-flex items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-white sm:col-span-2"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </form>

        {goals.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#6B688A]">
            No savings goals yet — add your first one above!
          </p>
        ) : (
          <div className="space-y-3">
            {goals.map((g) => (
              <div
                key={g.id}
                className="rounded-2xl border border-[#ECEAF6] bg-[#FAF9FF] p-3.5"
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[#151238]">
                      {g.name}
                    </div>
                    <div className="text-[11px] text-[#6B688A]">
                      {formatINR(g.currentAmt)} of {formatINR(g.targetAmt)} (
                      {g.percent}%)
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void onContribute(g.id, 500)}
                      className="rounded-lg bg-[#ECEAFA] px-2.5 py-1 text-[11px] font-semibold text-[#4B3BE0] hover:bg-[#DFDAF8]"
                    >
                      +₹500
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteGoal(g.id)}
                      aria-label={`Delete ${g.name}`}
                      className="rounded-lg p-1.5 text-[#8E8BA8] hover:bg-rose-50 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6E4F5]">
                  <div
                    className="h-full rounded-full bg-[#22E58B] transition-all"
                    style={{ width: `${Math.min(100, g.percent)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
