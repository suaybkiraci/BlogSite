"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { addTask, clearDoneTasks, deleteTask, listTasks, setTaskDone, type Task } from "./plannerActions";
import { ARROW, CHECK, CROSS, HEART, Sprite } from "./sprites";
import styles from "./stardew.module.css";
import s from "./planner.module.css";

/**
 * Daily / weekly planner with a to-do list (the inside of the dialogue box). Tasks are stored in
 * the backend (stardew_tasks) through the server actions in plannerActions.ts, a week at a time.
 */

type View = "day" | "week";

const VIEW_KEY = "stardew-planner-view";

const DAYS = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
const DAYS_SHORT = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];
const MONTHS = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];

const pad = (n: number) => String(n).padStart(2, "0");
const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function fromISO(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function addDays(iso: string, n: number) {
  const d = fromISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
}
/** Monday of the week that holds `iso`. */
function weekStart(iso: string) {
  const day = fromISO(iso).getDay();
  return addDays(iso, day === 0 ? -6 : 1 - day);
}
const dayLabel = (iso: string) => {
  const d = fromISO(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${DAYS[d.getDay()]}`;
};
const shortDate = (iso: string) => {
  const d = fromISO(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
};

/** Timed tasks first, in time order; untimed ones after, in the order they were added. */
function byTime(a: Task, b: Task) {
  if (a.time && b.time && a.time !== b.time) return a.time < b.time ? -1 : 1;
  if (a.time && !b.time) return -1;
  if (!a.time && b.time) return 1;
  return a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0;
}

function readView(): View {
  try {
    return window.localStorage.getItem(VIEW_KEY) === "week" ? "week" : "day";
  } catch {
    return "day";
  }
}

function writeView(v: View) {
  try {
    window.localStorage.setItem(VIEW_KEY, v);
  } catch {
    // Private mode: the view just isn't remembered
  }
}

/** Tasks not saved yet carry a temporary negative id. */
let tempId = 0;
const isSaved = (t: Task) => t.id > 0;

export default function PlannerBoard() {
  // Rendered only in the browser (see Planner), so the visitor's local date is available here.
  const [today] = useState(() => toISO(new Date()));
  const [cursor, setCursor] = useState(today);
  const [view, setView] = useState<View>(readView);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loadedWeeks, setLoadedWeeks] = useState<Set<string>>(() => new Set());
  const [error, setError] = useState("");

  const week = weekStart(cursor);
  const loading = !loadedWeeks.has(week);

  /** Fetch one week from the server and replace what we had for it. */
  const loadWeek = useCallback(async (start: string) => {
    const end = addDays(start, 6);
    const res = await listTasks(start, end);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setTasks((ts) => [...ts.filter((t) => t.day < start || t.day > end || !isSaved(t)), ...res.data]);
    setLoadedWeeks((w) => new Set(w).add(start));
  }, []);

  useEffect(() => {
    if (!loadedWeeks.has(week)) void loadWeek(week);
  }, [week, loadedWeeks, loadWeek]);

  // Coming back to the tab picks up changes made on another device.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void loadWeek(week);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [week, loadWeek]);

  const changeView = (v: View) => {
    setView(v);
    writeView(v);
  };

  const add = async (day: string, text: string, time = "") => {
    const clean = text.trim();
    if (!clean) return;
    setError("");
    const temp: Task = { id: --tempId, day, time: time || null, text: clean, done: false, created_at: new Date().toISOString() };
    setTasks((ts) => [...ts, temp]);
    const res = await addTask(day, clean, time || null);
    setTasks((ts) => (res.ok ? ts.map((t) => (t.id === temp.id ? res.data : t)) : ts.filter((t) => t.id !== temp.id)));
    if (!res.ok) setError(res.error);
  };

  const toggle = async (task: Task) => {
    if (!isSaved(task)) return;
    setError("");
    const done = !task.done;
    const flip = (value: boolean) => setTasks((ts) => ts.map((t) => (t.id === task.id ? { ...t, done: value } : t)));
    flip(done);
    const res = await setTaskDone(task.id, done);
    if (!res.ok) {
      flip(!done);
      setError(res.error);
    }
  };

  const remove = async (task: Task) => {
    if (!isSaved(task)) return;
    setError("");
    setTasks((ts) => ts.filter((t) => t.id !== task.id));
    const res = await deleteTask(task.id);
    if (!res.ok) {
      setTasks((ts) => [...ts, task]);
      setError(res.error);
    }
  };

  /** Remove the completed tasks of a day or week; unfinished ones are only deleted one by one. */
  const clearDone = async (start: string, end: string) => {
    setError("");
    const hit = (t: Task) => isSaved(t) && t.done && t.day >= start && t.day <= end;
    const removed = tasks.filter(hit);
    setTasks((ts) => ts.filter((t) => !hit(t)));
    const res = await clearDoneTasks(start, end);
    if (!res.ok) {
      setTasks((ts) => [...ts, ...removed]);
      setError(res.error);
    }
  };

  const byDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of tasks) map.set(t.day, [...(map.get(t.day) ?? []), t]);
    for (const list of map.values()) list.sort(byTime);
    return map;
  }, [tasks]);

  const tabs = (
      <div className={s.tabs} role="tablist" aria-label="Görünüm">
        {(["day", "week"] as const).map((v) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={view === v}
            className={`${s.btn} ${view === v ? s.btnOn : ""}`}
            onClick={() => changeView(v)}
          >
            {v === "day" ? "Günlük" : "Haftalık"}
          </button>
        ))}
      </div>
  );

  const notice = error ? (
    <p className={s.error} role="alert">
      {error}{" "}
      <button type="button" className={s.retry} onClick={() => { setError(""); void loadWeek(week); }}>
        yenile
      </button>
    </p>
  ) : null;

  // Tabs, date and progress stay pinned to the top of the box while the list scrolls.
  const ctx = { byDate, today, add, toggle, remove, clearDone, top: tabs, notice };

  return view === "day" ? (
    <DayView {...ctx} date={cursor} setDate={setCursor} loading={loading} />
  ) : (
    <WeekView
      {...ctx}
      start={week}
      setStart={setCursor}
      loading={loading}
      openDay={(d) => {
        setCursor(d);
        changeView("day");
      }}
    />
  );
}

type Ctx = {
  byDate: Map<string, Task[]>;
  today: string;
  add: (date: string, text: string, time?: string) => void;
  toggle: (task: Task) => void;
  remove: (task: Task) => void;
  clearDone: (start: string, end: string) => void;
  loading: boolean;
  /** view tabs, shown above the date */
  top: React.ReactNode;
  /** server error, if any, shown under the progress bar */
  notice: React.ReactNode;
};

/** "Tamamlananları sil", asking once before deleting. */
function ClearDoneBar({ list, onClear }: { list: Task[]; onClear: () => void }) {
  const [asking, setAsking] = useState(false);
  const doneCount = list.filter((t) => isSaved(t) && t.done).length;
  if (!doneCount) return null;

  if (asking) {
    return (
      <div className={s.clearBar} role="alertdialog" aria-label="Silmeyi onayla">
        <span className={s.clearAsk}>{doneCount} tamamlanmış görev silinecek. Emin misin?</span>
        <button
          type="button"
          className={`${s.btn} ${s.btnDanger}`}
          onClick={() => {
            onClear();
            setAsking(false);
          }}
        >
          Evet, sil
        </button>
        <button type="button" className={s.btn} onClick={() => setAsking(false)}>
          Vazgeç
        </button>
      </div>
    );
  }

  return (
    <div className={s.clearBar}>
      <button type="button" className={`${s.btn} ${s.btnSmall}`} onClick={() => setAsking(true)}>
        Tamamlananları sil ({doneCount})
      </button>
    </div>
  );
}

function Nav({ label, onPrev, onNext, onReset, resetLabel, showReset }: {
  label: string;
  onPrev: () => void;
  onNext: () => void;
  onReset: () => void;
  resetLabel: string;
  showReset: boolean;
}) {
  return (
    <div className={s.nav}>
      <button type="button" className={`${s.btn} ${s.arrow}`} onClick={onPrev} aria-label="Önceki">
        <Sprite {...ARROW} scale={3} />
      </button>
      <h1 className={s.navLabel} aria-live="polite">
        {label}
      </h1>
      <button type="button" className={`${s.btn} ${s.arrow}`} onClick={onNext} aria-label="Sonraki">
        <Sprite {...ARROW} scale={3} className={s.flip} />
      </button>
      {showReset && (
        <button type="button" className={`${s.btn} ${s.reset}`} onClick={onReset}>
          {resetLabel}
        </button>
      )}
    </div>
  );
}

function Progress({ done, total }: { done: number; total: number }) {
  if (!total) return null;
  const pct = Math.round((done / total) * 100);
  return (
    <div className={s.progress}>
      <div className={s.bar} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        <div className={s.barFill} style={{ width: `${pct}%` }} />
      </div>
      <span className={s.progressText}>
        {done} / {total} tamamlandı
      </span>
    </div>
  );
}

function TaskRow({ task, toggle, remove, compact }: {
  task: Task;
  toggle: Ctx["toggle"];
  remove: Ctx["remove"];
  compact?: boolean;
}) {
  return (
    <li className={`${s.task} ${compact ? s.taskCompact : ""} ${task.done ? s.taskDone : ""}`}>
      <label className={s.check}>
        <input type="checkbox" className={s.srOnly} checked={task.done} disabled={!isSaved(task)} onChange={() => toggle(task)} />
        <span className={s.box} aria-hidden>
          {task.done && <Sprite {...CHECK} scale={compact ? 2 : 3} />}
        </span>
        {task.time && <span className={s.time}>{task.time}</span>}
        <span className={s.text}>{task.text}</span>
      </label>
      <button type="button" className={s.remove} disabled={!isSaved(task)} onClick={() => remove(task)} aria-label={`Sil: ${task.text}`}>
        <Sprite {...CROSS} scale={compact ? 2 : 3} />
      </button>
    </li>
  );
}

function DayView({ byDate, today, add, toggle, remove, clearDone, loading, top, notice, date, setDate }: Ctx & {
  date: string;
  setDate: (d: string) => void;
}) {
  const [text, setText] = useState("");
  const [time, setTime] = useState("");
  const list = byDate.get(date) ?? [];
  const done = list.filter((t) => t.done).length;
  const allDone = list.length > 0 && done === list.length;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    add(date, text, time);
    setText("");
    setTime("");
  };

  return (
    <>
      <div className={s.stickyTop}>
        {top}
        <Nav
          label={`${dayLabel(date)}${date === today ? " · Bugün" : ""}`}
          onPrev={() => setDate(addDays(date, -1))}
          onNext={() => setDate(addDays(date, 1))}
          onReset={() => setDate(today)}
          resetLabel="Bugün"
          showReset={date !== today}
        />
        <Progress done={done} total={list.length} />
        {notice}
      </div>

      {allDone && (
        <p className={s.cheer}>
          <Sprite {...HEART} scale={3} /> Harika, bugünün işleri bitti!
        </p>
      )}

      {loading ? (
        <p className={s.empty}>Yükleniyor...</p>
      ) : list.length ? (
        <ul className={s.list}>
          {list.map((t) => (
            <TaskRow key={t.id} task={t} toggle={toggle} remove={remove} />
          ))}
        </ul>
      ) : (
        <p className={s.empty}>Bu gün için henüz bir şey yok. Aşağıdan ekleyebilirsin!</p>
      )}

      {!loading && <ClearDoneBar key={date} list={list} onClear={() => clearDone(date, date)} />}

      <form className={`${s.addForm} ${s.stickyBottom}`} onSubmit={submit}>
        <label className={s.field}>
          <span className={s.fieldLabel}>Saat</span>
          <span className={s.timeWrap}>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className={`${styles.input} ${s.input} ${time ? "" : s.timeEmpty}`}
            />
            {/* iOS shows an empty time box with no hint at all */}
            {!time && (
              <span className={s.timeHint} aria-hidden>
                saat
              </span>
            )}
          </span>
        </label>
        <label className={`${s.field} ${s.fieldGrow}`}>
          <span className={s.fieldLabel}>Yapılacak</span>
          <input
            type="text"
            required
            maxLength={120}
            value={text}
            placeholder="yapılacak iş"
            onChange={(e) => setText(e.target.value)}
            className={`${styles.input} ${s.input}`}
          />
        </label>
        <button type="submit" className={`${s.btn} ${s.btnOn} ${s.addBtn}`}>
          Ekle
        </button>
      </form>
    </>
  );
}

function WeekView({ byDate, today, add, toggle, remove, clearDone, loading, top, notice, start, setStart, openDay }: Ctx & {
  start: string;
  setStart: (d: string) => void;
  openDay: (d: string) => void;
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const all = days.flatMap((d) => byDate.get(d) ?? []);
  const thisWeek = weekStart(today);

  return (
    <>
      <div className={s.stickyTop}>
        {top}
        <Nav
          label={`${shortDate(days[0])} – ${shortDate(days[6])}`}
          onPrev={() => setStart(addDays(start, -7))}
          onNext={() => setStart(addDays(start, 7))}
          onReset={() => setStart(today)}
          resetLabel="Bu hafta"
          showReset={start !== thisWeek}
        />
        <Progress done={all.filter((t) => t.done).length} total={all.length} />
        {notice}
      </div>

      {loading && <p className={s.empty}>Yükleniyor...</p>}
      <div className={`${s.week} ${loading ? s.dim : ""}`} aria-busy={loading}>
        {days.map((d) => (
          <DayCard key={d} date={d} isToday={d === today} list={byDate.get(d) ?? []} {...{ add, toggle, remove, openDay }} />
        ))}
      </div>

      {!loading && (
        <ClearDoneBar key={start} list={all} onClear={() => clearDone(start, days[6])} />
      )}
    </>
  );
}

function DayCard({ date, isToday, list, add, toggle, remove, openDay }: {
  date: string;
  isToday: boolean;
  list: Task[];
  add: Ctx["add"];
  toggle: Ctx["toggle"];
  remove: Ctx["remove"];
  openDay: (d: string) => void;
}) {
  const [text, setText] = useState("");
  const d = fromISO(date);
  const done = list.filter((t) => t.done).length;

  return (
    <section className={`${s.card} ${isToday ? s.cardToday : ""}`}>
      <button type="button" className={s.cardHead} onClick={() => openDay(date)} title="Günü aç">
        <span>
          {DAYS_SHORT[d.getDay()]} <strong>{d.getDate()}</strong>
        </span>
        {list.length > 0 && (
          <span className={s.cardCount}>
            {done}/{list.length}
          </span>
        )}
      </button>
      {list.length > 0 && (
        <ul className={s.list}>
          {list.map((t) => (
            <TaskRow key={t.id} task={t} toggle={toggle} remove={remove} compact />
          ))}
        </ul>
      )}
      <form
        className={s.cardForm}
        onSubmit={(e) => {
          e.preventDefault();
          add(date, text);
          setText("");
        }}
      >
        <input
          type="text"
          maxLength={120}
          value={text}
          placeholder="+ ekle"
          aria-label={`${DAYS[d.getDay()]} için yapılacak ekle`}
          onChange={(e) => setText(e.target.value)}
          className={s.cardInput}
        />
      </form>
    </section>
  );
}
