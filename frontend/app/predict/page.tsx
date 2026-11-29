"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { PageHeader } from "@/components/ui";
import {
  predictAPI,
  type Prediction,
  type ComparisonItem,
  type PredictionStats,
  type ModelInfo,
} from "@/lib/api";
import toast from "react-hot-toast";

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatPrice(n: number | null | undefined) {
  if (n == null) return "—";
  return n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function StatCard({ label, value, hint }: { label: string; value: string | number | null; hint?: string }) {
  return (
    <div className="flex flex-col gap-1.5 border-border py-5 pr-6 sm:[&:nth-child(even)]:border-l sm:[&:nth-child(even)]:pl-6 lg:[&:not(:first-child)]:border-l lg:[&:not(:first-child)]:pl-6">
      <span className="font-mono text-[13px] text-muted-foreground">{label}</span>
      <span className="font-mono text-3xl font-bold tracking-tight">{value ?? "—"}</span>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  );
}

function DirectionBadge({ direction }: { direction: string }) {
  const isUp = direction === "UP";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-xs font-semibold ${
        isUp ? "bg-primary/15 text-primary" : "bg-destructive/15 text-destructive"
      }`}
    >
      {isUp ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
      {isUp ? "up" : "down"}
    </span>
  );
}

function ErrorBar({ pct }: { pct: number }) {
  const clamped = Math.min(pct, 10);
  const color = pct < 1 ? "bg-primary" : pct < 3 ? "bg-warning" : "bg-destructive";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${(clamped / 10) * 100}%` }} />
      </div>
      <span className="font-mono text-xs text-muted-foreground">{pct.toFixed(2)}%</span>
    </div>
  );
}

function ResultIcon({ correct }: { correct: boolean | null | undefined }) {
  if (correct == null) return <Clock size={16} className="text-muted-foreground" aria-label="pending" />;
  return correct ? (
    <CheckCircle2 size={18} className="text-primary" aria-label="direction correct" />
  ) : (
    <XCircle size={18} className="text-destructive" aria-label="direction wrong" />
  );
}

export default function PredictPage() {
  const [stats, setStats] = useState<PredictionStats | null>(null);
  const [history, setHistory] = useState<Prediction[]>([]);
  const [comparisons, setComparisons] = useState<ComparisonItem[]>([]);
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [runningPrediction, setRunningPrediction] = useState(false);
  const [updatingActuals, setUpdatingActuals] = useState(false);
  const [showModelInfo, setShowModelInfo] = useState(false);
  const [activeTab, setActiveTab] = useState<"history" | "compare">("history");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [s, h, c] = await Promise.all([
        predictAPI.stats(),
        predictAPI.history(20),
        predictAPI.compare(20),
      ]);
      setStats(s);
      setHistory(h);
      setComparisons(c);
    } catch {
      toast.error("Could not load prediction data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRunPrediction = async () => {
    setRunningPrediction(true);
    try {
      const result = await predictAPI.run();
      toast.success(`Forecast: ${formatPrice(result.predicted_close)} ₺ (${formatDate(result.target_date)})`);
      fetchData();
    } catch (err: unknown) {
      toast.error((err as Error).message || "Could not run the model");
    } finally {
      setRunningPrediction(false);
    }
  };

  const handleUpdateActuals = async () => {
    setUpdatingActuals(true);
    try {
      const result = await predictAPI.updateActuals();
      toast.success(result.message);
      fetchData();
    } catch {
      toast.error("Update failed");
    } finally {
      setUpdatingActuals(false);
    }
  };

  const handleLoadModelInfo = async () => {
    if (modelInfo) {
      setShowModelInfo(!showModelInfo);
      return;
    }
    try {
      const info = await predictAPI.info();
      setModelInfo(info);
      setShowModelInfo(true);
    } catch {
      toast.error("Could not load model info");
    }
  };

  const latestPrediction = history[0] ?? null;
  const latestDirection = latestPrediction
    ? latestPrediction.predicted_close > latestPrediction.last_close
      ? "UP"
      : "DOWN"
    : null;

  if (loading) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-24 sm:px-6 lg:px-10">
        <p className="animate-pulse font-mono text-sm text-muted-foreground">loading model data…</p>
      </div>
    );
  }

  const thClass = "pb-3 pr-6 font-mono text-xs font-normal text-muted-foreground";
  const tabs = [
    { id: "history" as const, label: "history" },
    { id: "compare" as const, label: "predicted vs actual" },
  ];

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-24 pt-16 sm:px-6 lg:px-10 md:pt-18">
      <PageHeader
        prompt="python predict.py --ticker GARAN.IS"
        title="Stock predict"
        description="Daily closing-price forecast for Garanti BBVA (GARAN.IS) from an LSTM model trained on price history and Turkish macro indicators."
        action={
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handleRunPrediction} disabled={runningPrediction} className="btn-primary">
              {runningPrediction ? <Loader2 size={16} className="animate-spin" /> : <Brain size={16} />}
              {runningPrediction ? "running…" : "run model"}
            </button>
            <button type="button" onClick={handleUpdateActuals} disabled={updatingActuals} className="btn-outline">
              {updatingActuals ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
              update actuals
            </button>
          </div>
        }
      />

      {latestPrediction && (
        <section aria-label="Latest forecast" className="card mb-10 p-6 hover:border-border sm:p-8">
          <p className="mb-3 font-mono text-[13px] text-muted-foreground">
            latest forecast · target {formatDate(latestPrediction.target_date)}
          </p>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="font-mono text-5xl font-extrabold tracking-tighter sm:text-6xl">
                {formatPrice(latestPrediction.predicted_close)}
                <span className="ml-2 text-2xl font-normal text-muted-foreground">₺</span>
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {latestDirection && <DirectionBadge direction={latestDirection} />}
                <span className="font-mono text-sm text-muted-foreground">
                  last close {formatPrice(latestPrediction.last_close)} ₺
                </span>
              </div>
            </div>
            {latestPrediction.actual_close != null && (
              <div className="rounded-lg bg-muted px-5 py-4">
                <p className="font-mono text-xs text-muted-foreground">actual close</p>
                <p className="font-mono text-2xl font-bold">{formatPrice(latestPrediction.actual_close)} ₺</p>
                <p className="mt-1 flex items-center gap-2 font-mono text-xs text-muted-foreground">
                  <ResultIcon correct={latestPrediction.is_direction_correct} />
                  error {latestPrediction.error_pct?.toFixed(2)}%
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      <section aria-label="Model stats" className="mb-12 grid border-y border-border sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="forecasts" value={stats?.total_predictions ?? 0} />
        <StatCard label="with actuals" value={stats?.predictions_with_actual ?? 0} />
        <StatCard
          label="avg error"
          value={stats?.avg_error_pct != null ? `${stats.avg_error_pct.toFixed(2)}%` : null}
        />
        <StatCard
          label="direction accuracy"
          value={stats?.direction_accuracy_pct != null ? `${stats.direction_accuracy_pct.toFixed(1)}%` : null}
        />
      </section>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div role="tablist" aria-label="Prediction views" className="flex gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-10 rounded-md border px-3.5 font-mono text-[13px] transition ${
                activeTab === tab.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={handleLoadModelInfo}
          aria-expanded={showModelInfo}
          className="inline-flex min-h-10 items-center gap-2 font-mono text-[13px] text-muted-foreground transition hover:text-foreground"
        >
          model info {showModelInfo ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {showModelInfo && modelInfo && (
        <div className="mb-8 rounded-[10px] bg-muted p-5">
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["ticker", modelInfo.ticker],
              ["window", `${modelInfo.backcandles} days`],
              ["features", modelInfo.n_features],
              ["stock / macro", `${modelInfo.n_stock_features} / ${modelInfo.n_macro_features}`],
            ].map(([label, value]) => (
              <div key={String(label)}>
                <dt className="font-mono text-xs text-muted-foreground">{label}</dt>
                <dd className="font-mono font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          {modelInfo.scaler_columns && (
            <div className="mt-5">
              <p className="mb-2 font-mono text-xs text-muted-foreground">scaler columns</p>
              <div className="flex flex-wrap gap-1.5">
                {modelInfo.scaler_columns.map((col) => (
                  <span key={col} className="rounded bg-background px-2 py-0.5 font-mono text-[11px]">
                    {col}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === "history" &&
        (history.length === 0 ? (
          <div className="rounded-[10px] border border-dashed border-border p-8 font-mono text-sm text-muted-foreground">
            no forecasts yet. press &quot;run model&quot; to create the first one.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className={thClass}>target date</th>
                  <th className={thClass}>last close</th>
                  <th className={thClass}>forecast</th>
                  <th className={thClass}>direction</th>
                  <th className={thClass}>actual</th>
                  <th className={thClass}>error</th>
                  <th className="pb-3 font-mono text-xs font-normal text-muted-foreground">result</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {history.map((p) => (
                  <tr key={p.id} className="border-b border-border transition hover:bg-muted/50">
                    <td className="py-3.5 pr-6">{formatDate(p.target_date)}</td>
                    <td className="py-3.5 pr-6 text-muted-foreground">{formatPrice(p.last_close)} ₺</td>
                    <td className="py-3.5 pr-6 font-semibold">{formatPrice(p.predicted_close)} ₺</td>
                    <td className="py-3.5 pr-6">
                      <DirectionBadge direction={p.predicted_close > p.last_close ? "UP" : "DOWN"} />
                    </td>
                    <td className="py-3.5 pr-6">
                      {p.actual_close != null ? (
                        `${formatPrice(p.actual_close)} ₺`
                      ) : (
                        <span className="text-xs text-muted-foreground">pending</span>
                      )}
                    </td>
                    <td className="py-3.5 pr-6">{p.error_pct != null ? <ErrorBar pct={p.error_pct} /> : "—"}</td>
                    <td className="py-3.5">
                      <ResultIcon correct={p.is_direction_correct} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

      {activeTab === "compare" &&
        (comparisons.length === 0 ? (
          <div className="rounded-[10px] border border-dashed border-border p-8 font-mono text-sm text-muted-foreground">
            no comparisons yet. they appear once actual closing prices come in.
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {(() => {
              const maxBar = Math.max(...comparisons.map((x) => Math.max(x.predicted_close, x.actual_close)));
              return comparisons.map((c) => {
                const diff = c.predicted_close - c.actual_close;
                return (
                  <li key={c.id} className="card p-5">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm font-semibold">{formatDate(c.target_date)}</span>
                        <span
                          className={`rounded px-2 py-0.5 font-mono text-[11px] font-semibold ${
                            c.is_direction_correct ? "bg-primary/15 text-primary" : "bg-destructive/15 text-destructive"
                          }`}
                        >
                          {c.is_direction_correct ? "correct" : "wrong"}
                        </span>
                      </div>
                      <span className="font-mono text-xs text-muted-foreground">
                        error {c.error_pct.toFixed(2)}% ({diff > 0 ? "+" : ""}
                        {formatPrice(diff)} ₺)
                      </span>
                    </div>
                    <div className="flex flex-col gap-2">
                      {[
                        { label: "forecast", value: c.predicted_close, bar: "bg-primary/70" },
                        { label: "actual", value: c.actual_close, bar: "bg-muted-foreground/50" },
                      ].map((row) => (
                        <div key={row.label} className="flex items-center gap-3">
                          <span className="w-16 text-right font-mono text-xs text-muted-foreground">{row.label}</span>
                          <div className="relative h-6 flex-1 overflow-hidden rounded bg-muted">
                            <div
                              className={`absolute inset-y-0 left-0 rounded ${row.bar}`}
                              style={{ width: `${(row.value / maxBar) * 100}%` }}
                            />
                            <span className="absolute inset-y-0 flex items-center pl-2 font-mono text-[11px] font-semibold text-foreground">
                              {formatPrice(row.value)} ₺
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="mt-3 flex flex-wrap gap-4 font-mono text-xs text-muted-foreground">
                      <span>predicted {c.direction_predicted === "UP" ? "up" : "down"}</span>
                      <span>actual {c.direction_actual === "UP" ? "up" : "down"}</span>
                    </p>
                  </li>
                );
              });
            })()}
          </ul>
        ))}
    </div>
  );
}
