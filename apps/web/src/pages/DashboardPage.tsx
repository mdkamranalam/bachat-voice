import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Clock,
  Home,
  Mic,
  ReceiptText,
  Settings,
  Target,
  User,
  Wallet,
} from "lucide-react";
import { expensesApi } from "../features/expenses/api/expensesApi";
import { AnalyticsCards } from "../features/expenses/components/AnalyticsCards";
import { CategoryChart } from "../features/expenses/components/CategoryChart";
import { ConfirmationList } from "../features/expenses/components/ConfirmationList";
import { ExpenseInputBar } from "../features/expenses/components/ExpenseInputBar";
import { ExpenseTable } from "../features/expenses/components/ExpenseTable";
import { formatINR } from "../lib/api";
import {
  LANGUAGE_OPTIONS,
  type AnalyticsSummary,
  type AppLanguage,
  type ExpenseCategory,
  type ExpenseRecord,
  type ExtractedTransaction,
} from "../features/expenses/types/expense";
import { useVoiceRecorder } from "../hooks/useVoiceRecorder";
import { GoalsPanel } from "../features/goals/GoalsPanel";
import type { GoalItem } from "../features/expenses/api/expensesApi";

type TabKey = "home" | "transactions" | "goals" | "settings";

const BUDGET_STORAGE_KEY = "bachat_voice_monthly_budget";

function getMonthLabel(): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

export function DashboardPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("home");
  const [language, setLanguage] = useState<AppLanguage>("hi");
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [spokenText, setSpokenText] = useState<string | null>(null);

  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const [goals, setGoals] = useState<GoalItem[]>([]);
  const [isAsking, setIsAsking] = useState(false);
  const [assistantAnswer, setAssistantAnswer] = useState<string | null>(null);
  const [answerAudioUrl, setAnswerAudioUrl] = useState<string | null>(null);

  const [monthlyBudget, setMonthlyBudget] = useState<number>(() => {
    const saved = Number(localStorage.getItem(BUDGET_STORAGE_KEY));
    return Number.isFinite(saved) && saved > 0 ? saved : 15000;
  });
  const [budgetDraft, setBudgetDraft] = useState<string>(String(monthlyBudget));

  const [inputText, setInputText] = useState("");
  const [sourceText, setSourceText] = useState<string | undefined>(undefined);
  const [candidates, setCandidates] = useState<ExtractedTransaction[]>([]);
  const [extractNotes, setExtractNotes] = useState<string | undefined>(
    undefined,
  );
  const [needsClarification, setNeedsClarification] = useState(false);

  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<
    ExpenseCategory | ""
  >("");
  const [search, setSearch] = useState("");
  const [monthSummary, setMonthSummary] = useState<AnalyticsSummary | null>(
    null,
  );

  const [isExtracting, setIsExtracting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const handleVoiceRecorded = useCallback(
    async (blob: Blob, filename: string) => {
      setIsTranscribing(true);
      setError(null);
      try {
        const { transcript } = await expensesApi.transcribe(
          blob,
          filename,
          language,
        );
        setInputText(transcript);
        await handleExtract(transcript);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not transcribe audio.",
        );
      } finally {
        setIsTranscribing(false);
      }
    },
    [language],
  );

  const {
    isRecording,
    seconds,
    maxSeconds,
    recError,
    startRecording,
    stopRecording,
  } = useVoiceRecorder((blob, filename) => {
    void handleVoiceRecorded(blob, filename);
  });

  const loadData = useCallback(async (cat: ExpenseCategory | "", q: string) => {
    try {
      const [listRes, monthRes, budgetRes, goalsRes] = await Promise.all([
        expensesApi.list({ category: cat, search: q }),
        expensesApi.summary("month"),
        expensesApi.getBudgets(),
        expensesApi.getGoals(),
      ]);
      setExpenses(listRes.expenses);
      setMonthSummary(monthRes);
      setGoals(goalsRes.goals);
      const overall = budgetRes.budgets.find((b) => b.category === null);
      if (overall) {
        const amt = Number(overall.limitAmt);
        setMonthlyBudget(amt);
        setBudgetDraft(String(amt));
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load data from the API.",
      );
    }
  }, []);

  async function handleSpeakSummary() {
    setIsSpeaking(true);
    setError(null);
    try {
      const res = await expensesApi.speakSummary("month", language);
      setSpokenText(res.text);

      const binary = atob(res.audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: res.mimeType || "audio/wav" });

      setAudioUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(blob);
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load voice summary.",
      );
    } finally {
      setIsSpeaking(false);
    }
  }

  useEffect(() => {
    void loadData(selectedCategory, search);
  }, [loadData, selectedCategory, search]);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3000);
  }

  async function saveBudget() {
    const val = Number(budgetDraft);
    if (!Number.isFinite(val) || val <= 0) return;
    await expensesApi.upsertBudget(val, null);
    setMonthlyBudget(val);
    showToast(`Monthly budget saved (${formatINR(val)})`);
  }

  async function handleAsk(question: string, speak: boolean) {
    setIsAsking(true);
    setError(null);
    try {
      const res = await expensesApi.askAssistant(question, language, speak);
      setAssistantAnswer(res.answer);
      if (res.audioBase64) {
        const binary = atob(res.audioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        const blob = new Blob([bytes], { type: res.mimeType || "audio/wav" });
        setAnswerAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
      } else {
        setAnswerAudioUrl(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not get answer.");
    } finally {
      setIsAsking(false);
    }
  }

  async function handleExtract(text: string) {
    setIsExtracting(true);
    setError(null);
    try {
      const result = await expensesApi.extract(text);
      setCandidates(result.transactions);
      setExtractNotes(result.notes || undefined);
      setNeedsClarification(result.needsClarification);
      setSourceText(text);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to extract expenses.",
      );
    } finally {
      setIsExtracting(false);
    }
  }

  async function handleScanReceipt(file: File) {
    setIsScanning(true);
    setError(null);
    try {
      const result = await expensesApi.scanReceipt(file);
      setCandidates(result.transactions);
      setExtractNotes(result.notes || undefined);
      setNeedsClarification(result.needsClarification);
      setSourceText(`Receipt: ${file.name}`);
      showToast(`Scanned "${file.name}" — please review before saving!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to scan receipt.");
    } finally {
      setIsScanning(false);
    }
  }

  function handleUpdateCandidate(
    index: number,
    patch: Partial<ExtractedTransaction>,
  ) {
    setCandidates((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    );
  }

  function handleRemoveCandidate(index: number) {
    setCandidates((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleConfirm() {
    if (candidates.length === 0) return;
    setIsSaving(true);
    setError(null);
    try {
      const count = candidates.length;
      await expensesApi.confirm(candidates, sourceText);
      setCandidates([]);
      setExtractNotes(undefined);
      setNeedsClarification(false);
      setSourceText(undefined);
      setInputText("");
      await loadData(selectedCategory, search);
      showToast(`Saved ${count} ${count === 1 ? "expense" : "expenses"}!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save expenses.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    try {
      await expensesApi.remove(id);
      await loadData(selectedCategory, search);
      showToast("Expense deleted.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete expense.",
      );
    }
  }

  const navItems: Array<{
    key: TabKey;
    label: string;
    icon: typeof Home;
  }> = [
    { key: "home", label: "Home", icon: Home },
    { key: "transactions", label: "Transactions", icon: ReceiptText },
    { key: "goals", label: "Goals", icon: Target },
    { key: "settings", label: "Settings", icon: Settings },
  ];

  const recentExpenses = expenses.slice(0, 5);

  return (
    <div className="min-h-screen bg-[#F4F3FC]">
      <div className="flex min-h-screen w-full flex-col lg:flex-row">
        {/* Desktop Left Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#E6E4F5] bg-white px-5 py-6 lg:sticky lg:top-0 lg:flex lg:h-screen">
          <div>
            <div className="flex items-center gap-3 px-1">
              <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-[#ECEAFA] text-[#4B3BE0]">
                <Wallet className="h-6 w-6" />
                <span className="bv-mic-gradient absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white text-white">
                  <Mic className="h-2.5 w-2.5" />
                </span>
              </div>
              <div>
                <h1 className="text-lg font-extrabold leading-tight tracking-tight text-[#151238]">
                  Bachat Voice
                </h1>
                <p className="text-[11px] font-medium text-[#6B688A]">
                  Your Money Assistant
                </p>
              </div>
            </div>

            <nav className="mt-8 space-y-1.5">
              {navItems.map(({ key, label, icon: Icon }) => {
                const active = activeTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveTab(key)}
                    className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                      active
                        ? "bg-[#EFEDFD] text-[#4B3BE0]"
                        : "text-[#5C587A] hover:bg-[#F6F5FD] hover:text-[#151238]"
                    }`}
                  >
                    <Icon
                      className="h-5 w-5"
                      strokeWidth={active ? 2.4 : 1.9}
                    />
                    {label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="rounded-2xl border border-[#E6E4F5] bg-[#F6F5FD] p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#6B688A]">
              AI Engine
            </div>
            <div className="mt-1 text-xs font-bold text-[#151238]">
              Sarvam AI
            </div>
            <p className="mt-0.5 text-[11px] text-[#6B688A]">
              Hindi · Hinglish · English
            </p>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col bg-[#FBFBFF] lg:bg-[#F4F3FC]">
          {/* Mobile / Tablet Header */}
          <header className="flex w-full items-center justify-between border-b border-[#ECEAF6] bg-white/90 px-4 py-3.5 backdrop-blur sm:px-6 lg:mx-auto lg:max-w-[1440px] lg:border-b-0 lg:bg-transparent lg:px-10 lg:pb-2 lg:pt-7">
            <div className="flex items-center gap-3 lg:hidden">
              <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ECEAFA] text-[#4B3BE0]">
                <Wallet className="h-5 w-5" />
                <span className="bv-mic-gradient absolute -bottom-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full border-2 border-white text-white">
                  <Mic className="h-2.5 w-2.5" />
                </span>
              </div>
              <div>
                <h1 className="text-base font-extrabold leading-tight tracking-tight text-[#151238]">
                  Bachat Voice
                </h1>
                <p className="text-[11px] font-medium text-[#6B688A]">
                  Your Money Assistant
                </p>
              </div>
            </div>

            <div className="hidden lg:block">
              <h2 className="text-xl font-extrabold tracking-tight text-[#151238]">
                {activeTab === "home"
                  ? "Dashboard"
                  : activeTab === "transactions"
                    ? "All Transactions"
                    : activeTab === "goals"
                      ? "Budget & Goals"
                      : "Settings"}
              </h2>
              <p className="text-xs text-[#6B688A]">{getMonthLabel()}</p>
            </div>

            <div className="flex items-center gap-2.5">
              <select
                aria-label="Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                className="rounded-full bg-[#ECEAFA] px-3 py-1.5 text-xs font-semibold text-[#2E2770] focus:outline-none focus:ring-2 focus:ring-[#4B3BE0]/30"
              >
                {LANGUAGE_OPTIONS.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setActiveTab("settings")}
                aria-label="Profile and settings"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ECEAFA] text-[#4B3BE0] transition hover:bg-[#E1DDF8]"
              >
                <User className="h-5 w-5" />
              </button>
            </div>
          </header>

          {/* Scrollable Content */}
          <main className="w-full flex-1 space-y-5 px-4 pb-24 pt-4 sm:px-6 lg:mx-auto lg:max-w-[1440px] lg:space-y-6 lg:px-10 lg:pb-12 lg:pt-4">
            {error && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            {toast && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700">
                {toast}
              </div>
            )}

            {activeTab === "home" && (
              <>
                {/* Top row: stacks on mobile, 2-column grid on tablet/desktop */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                  <div className="md:col-span-6 lg:col-span-5">
                    <AnalyticsCards
                      month={monthSummary}
                      monthlyBudget={monthlyBudget}
                      monthLabel={getMonthLabel()}
                      onEditBudget={() => setActiveTab("goals")}
                    />
                  </div>
                  <div className="md:col-span-6 lg:col-span-7">
                    <ExpenseInputBar
                      value={inputText}
                      language={language}
                      onChange={setInputText}
                      onSubmit={(t) => void handleExtract(t)}
                      onMicClick={() => {
                        if (isRecording) stopRecording();
                        else void startRecording();
                      }}
                      onScanReceipt={(file) => void handleScanReceipt(file)}
                      isRecording={isRecording}
                      isTranscribing={isTranscribing}
                      isScanning={isScanning}
                      recordingSeconds={seconds}
                      maxSeconds={maxSeconds}
                      isExtracting={isExtracting}
                    />
                  </div>
                </div>

                {/* Human-in-the-loop Review Card (full width when active) */}
                <ConfirmationList
                  items={candidates}
                  notes={extractNotes}
                  needsClarification={needsClarification}
                  isSaving={isSaving}
                  onUpdate={handleUpdateCandidate}
                  onRemove={handleRemoveCandidate}
                  onConfirm={() => void handleConfirm()}
                  onCancel={() => {
                    setCandidates([]);
                    setExtractNotes(undefined);
                    setNeedsClarification(false);
                  }}
                />

                {/* Bottom row: Recent Expenses + Breakdown/Insight */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  <div className="lg:col-span-7">
                    <div className="mb-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-[#151238]" />
                        <h2 className="text-sm font-bold text-[#151238]">
                          Recent Expenses
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab("transactions")}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#4B3BE0] hover:underline"
                      >
                        View All
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <ExpenseTable
                      expenses={recentExpenses}
                      selectedCategory=""
                      search=""
                      onCategoryChange={setSelectedCategory}
                      onSearchChange={setSearch}
                      onDelete={(id) => void handleDelete(id)}
                      compact
                    />
                  </div>

                  <div className="lg:col-span-5">
                    <CategoryChart
                      monthSummary={monthSummary}
                      monthlyBudget={monthlyBudget}
                      onSpeakSummary={() => void handleSpeakSummary()}
                      isSpeaking={isSpeaking}
                      spokenText={spokenText}
                      audioUrl={audioUrl}
                    />
                  </div>
                </div>
              </>
            )}

            {activeTab === "transactions" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#151238] lg:hidden">
                    All Transactions
                  </h2>
                  <span className="rounded-full bg-[#ECEAFA] px-3 py-1 text-xs font-semibold text-[#4B3BE0]">
                    {expenses.length} total
                  </span>
                </div>

                <ExpenseTable
                  expenses={expenses}
                  selectedCategory={selectedCategory}
                  search={search}
                  onCategoryChange={setSelectedCategory}
                  onSearchChange={setSearch}
                  onDelete={(id) => void handleDelete(id)}
                />
              </div>
            )}

            {activeTab === "goals" && (
              <GoalsPanel
                monthLabel={getMonthLabel()}
                budgetDraft={budgetDraft}
                onBudgetDraftChange={setBudgetDraft}
                onSaveBudget={() => void saveBudget()}
                goals={goals}
                onCreateGoal={async (n, t, c) => {
                  await expensesApi.createGoal({
                    name: n,
                    targetAmt: t,
                    currentAmt: c,
                  });
                  await loadData(selectedCategory, search);
                  showToast("Savings goal added!");
                }}
                onContribute={async (id, amt) => {
                  await expensesApi.contributeGoal(id, amt);
                  await loadData(selectedCategory, search);
                  showToast(`Added ${formatINR(amt)} to goal!`);
                }}
                onDeleteGoal={async (id) => {
                  await expensesApi.deleteGoal(id);
                  await loadData(selectedCategory, search);
                  showToast("Goal deleted.");
                }}
                onAsk={handleAsk}
                isAsking={isAsking}
                answer={assistantAnswer}
                answerAudioUrl={answerAudioUrl}
              />
            )}

            {activeTab === "settings" && (
              <div className="bv-card-shadow max-w-xl space-y-4 rounded-3xl border border-[#E6E4F5] bg-white p-5">
                <h2 className="text-base font-bold text-[#151238]">Settings</h2>
                <div className="flex items-center justify-between border-b border-[#F0EEF9] pb-3">
                  <span className="text-sm text-[#37335A]">
                    Display Language
                  </span>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                    className="rounded-lg bg-[#ECEAFA] px-3 py-1.5 text-xs font-semibold text-[#2E2770]"
                  >
                    {LANGUAGE_OPTIONS.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center justify-between border-b border-[#F0EEF9] pb-3">
                  <span className="text-sm text-[#37335A]">Currency</span>
                  <span className="text-xs font-bold text-[#151238]">
                    INR (₹)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[#37335A]">AI Engine</span>
                  <span className="rounded-full bg-[#ECEAFA] px-2.5 py-1 text-[11px] font-semibold text-[#4B3BE0]">
                    Sarvam AI
                  </span>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Bottom Navigation Bar (Mobile & Tablet only) */}
      <nav className="fixed bottom-0 left-0 right-0 z-20 grid grid-cols-4 border-t border-[#E8E6F5] bg-white px-2 pt-2 shadow-[0_-6px_24px_-12px_rgba(21,18,56,0.12)] lg:hidden">
        {navItems.map(({ key, label, icon: Icon }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className="flex flex-col items-center gap-1 pb-2 text-[11px] font-semibold transition"
            >
              <Icon
                className={`h-5 w-5 ${
                  active ? "text-[#4B3BE0]" : "text-[#4D4A68]"
                }`}
                strokeWidth={active ? 2.4 : 1.9}
              />
              <span className={active ? "text-[#4B3BE0]" : "text-[#4D4A68]"}>
                {label}
              </span>
              <span
                className={`mt-0.5 h-0.5 w-10 rounded-full transition ${
                  active ? "bg-[#4B3BE0]" : "bg-transparent"
                }`}
              />
            </button>
          );
        })}
      </nav>
    </div>
  );
}
