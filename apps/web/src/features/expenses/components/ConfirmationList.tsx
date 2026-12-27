import { Check, Trash2, Sparkles, Loader2 } from "lucide-react";
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  type ExtractedTransaction,
} from "../types/expense";

type Props = {
  items: ExtractedTransaction[];
  notes?: string;
  needsClarification: boolean;
  isSaving: boolean;
  onUpdate: (index: number, patch: Partial<ExtractedTransaction>) => void;
  onRemove: (index: number) => void;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmationList({
  items,
  notes,
  needsClarification,
  isSaving,
  onUpdate,
  onRemove,
  onConfirm,
  onCancel,
}: Props) {
  if (items.length === 0 && !needsClarification && !notes) {
    return null;
  }

  return (
    <section className="bv-card-shadow rounded-3xl border border-[#C7C2F5] bg-white p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ECEAFA] text-[#4B3BE0]">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-[#151238]">
              Review &amp; Confirm
            </h3>
            <p className="text-[11px] text-[#6B688A]">
              Edit any field before saving to your budget.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl px-2.5 py-1.5 text-xs font-medium text-[#6B688A] transition hover:bg-[#F2F1FC] hover:text-[#151238]"
        >
          Dismiss
        </button>
      </div>

      {notes && (
        <div className="mb-3 rounded-2xl border border-[#DDD8FA] bg-[#F2F1FC] px-3.5 py-2.5 text-xs text-[#3730A3]">
          {notes}
        </div>
      )}

      {items.length > 0 && (
        <div className="space-y-2.5">
          {items.map((item, idx) => (
            <div
              key={`${idx}-${item.description}`}
              className="grid grid-cols-2 gap-2.5 rounded-2xl border border-[#E6E4F5] bg-[#FAF9FF] p-3 sm:grid-cols-12"
            >
              <label className="col-span-1 sm:col-span-2">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-[#6B688A]">
                  Amount (₹)
                </span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={item.amount}
                  onChange={(e) =>
                    onUpdate(idx, { amount: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#DFDCF2] bg-white px-2.5 py-1.5 text-sm font-semibold text-[#151238] focus:border-[#4B3BE0] focus:outline-none"
                />
              </label>

              <label className="col-span-1 sm:col-span-3">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-[#6B688A]">
                  Description
                </span>
                <input
                  type="text"
                  value={item.description}
                  onChange={(e) =>
                    onUpdate(idx, { description: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#DFDCF2] bg-white px-2.5 py-1.5 text-sm text-[#151238] focus:border-[#4B3BE0] focus:outline-none"
                />
              </label>

              <label className="col-span-1 sm:col-span-2">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-[#6B688A]">
                  Category
                </span>
                <select
                  value={item.category}
                  onChange={(e) =>
                    onUpdate(idx, {
                      category: e.target
                        .value as ExtractedTransaction["category"],
                    })
                  }
                  className="w-full rounded-xl border border-[#DFDCF2] bg-white px-2 py-1.5 text-xs text-[#151238] focus:border-[#4B3BE0] focus:outline-none"
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <label className="col-span-1 sm:col-span-2">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-[#6B688A]">
                  Payment
                </span>
                <select
                  value={item.paymentMethod}
                  onChange={(e) =>
                    onUpdate(idx, {
                      paymentMethod: e.target
                        .value as ExtractedTransaction["paymentMethod"],
                    })
                  }
                  className="w-full rounded-xl border border-[#DFDCF2] bg-white px-2 py-1.5 text-xs text-[#151238] focus:border-[#4B3BE0] focus:outline-none"
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </select>
              </label>

              <label className="col-span-1 sm:col-span-2">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-[#6B688A]">
                  Date
                </span>
                <input
                  type="date"
                  value={item.transactionDate}
                  onChange={(e) =>
                    onUpdate(idx, { transactionDate: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#DFDCF2] bg-white px-2 py-1.5 text-xs text-[#151238] focus:border-[#4B3BE0] focus:outline-none"
                />
              </label>

              <div className="col-span-1 flex items-end justify-end sm:col-span-1">
                <button
                  type="button"
                  onClick={() => onRemove(idx)}
                  aria-label="Remove transaction"
                  className="rounded-xl border border-[#E6E4F5] bg-white p-2 text-[#6B688A] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}

          <div className="flex justify-end pt-1">
            <button
              type="button"
              disabled={isSaving}
              onClick={onConfirm}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#15803D] disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Confirm &amp; Save ({items.length})
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
