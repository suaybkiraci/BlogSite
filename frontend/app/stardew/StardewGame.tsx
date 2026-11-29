"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { stardewAPI } from "@/lib/api";
import styles from "./stardew.module.css";
import Backdrop from "./Backdrop";
import { pixel } from "./font";
import { HEART, Sprite } from "./sprites";
import { useLockBodyScroll } from "./useLockBodyScroll";

const QUESTION = "Benimle Stardew Valley oynar mısın?";

const TEASES = [
  "",
  "Hmm, emin misin?",
  "Tavuklar 'evet' diyor ama...",
  "Bu buton biraz utangaç.",
  "Hayır seçeneği hasat edildi.",
  "Kaçamazsın, çiftlik çok büyük!",
  "Bence 'Evet' çok daha güzel duruyor :)",
];

const DAYS_TR = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
const MONTHS_TR = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];

/** yyyy-mm-dd in the visitor's local time zone (for <input type="date">). */
function localISODate(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "2026-12-05T20:30:00" -> "5 Aralık Cumartesi · 20:30" (the value is a wall-clock time). */
function formatTR(iso: string) {
  const [datePart, timePart] = iso.split("T");
  const [y, m, d] = datePart.split("-").map(Number);
  const day = new Date(y, m - 1, d).getDay();
  return `${d} ${MONTHS_TR[m - 1]} ${DAYS_TR[day]} · ${timePart.slice(0, 5)}`;
}

type Point = { x: number; y: number };

function useTypewriter(text: string, speed = 45) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    // With reduced motion the whole sentence appears on the first tick
    const step = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? text.length : 1;
    const id = window.setInterval(() => {
      setCount((c) => {
        if (c >= text.length) {
          window.clearInterval(id);
          return c;
        }
        return Math.min(text.length, c + step);
      });
    }, speed);
    return () => window.clearInterval(id);
  }, [text, speed]);
  return { shown: text.slice(0, count), done: count >= text.length };
}

export default function StardewGame() {
  const { shown, done } = useTypewriter(QUESTION);
  const [noPos, setNoPos] = useState<Point | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [step, setStep] = useState<"ask" | "pick" | "done">("ask");
  const accepted = step !== "ask";
  const [form, setForm] = useState({ name: "", date: "", time: "20:00" });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [chosen, setChosen] = useState("");
  const [hearts, setHearts] = useState<{ id: number; left: number; scale: number; duration: number; delay: number }[]>([]);
  const noRef = useRef<HTMLButtonElement>(null);
  const yesRef = useRef<HTMLButtonElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const lastMove = useRef(0);

  useLockBodyScroll();

  /** Jump the "Hayır" button to a random spot away from the pointer and the "Evet" button. */
  const escape = useCallback((pointer?: Point) => {
    const btn = noRef.current;
    if (!btn) return;
    const now = performance.now();
    if (now - lastMove.current < 120) return;
    lastMove.current = now;

    const { width: bw, height: bh } = btn.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 16;
    const yes = yesRef.current?.getBoundingClientRect();
    const box = boxRef.current?.getBoundingClientRect();
    const hits = (r: DOMRect | undefined, x: number, y: number, m: number) =>
      !!r && x < r.right + m && x + bw > r.left - m && y < r.bottom + m && y + bh > r.top - m;

    // Prefer spots outside the dialogue box; on small screens settle for "not over Evet"
    let best: Point | null = null;
    let fallback: Point = { x: pad, y: pad };
    for (let i = 0; i < 60 && !best; i++) {
      const x = pad + Math.random() * Math.max(1, vw - bw - pad * 2);
      const y = pad + Math.random() * Math.max(1, vh - bh - pad * 2);
      const cx = x + bw / 2;
      const cy = y + bh / 2;
      const farFromPointer = !pointer || Math.hypot(cx - pointer.x, cy - pointer.y) > 180;
      if (!farFromPointer || hits(yes, x, y, 12)) continue;
      if (!hits(box, x, y, 8)) best = { x, y };
      else fallback = { x, y };
    }
    setNoPos(best ?? fallback);
    setAttempts((a) => a + 1);
  }, []);

  // Run away as soon as the pointer gets close, not only on hover.
  useEffect(() => {
    if (accepted) return;
    const onMove = (e: PointerEvent) => {
      const btn = noRef.current;
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
      const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
      if (Math.hypot(dx, dy) < 40) escape({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [accepted, escape]);

  const sayYes = () => {
    setForm((f) => ({ ...f, date: f.date || localISODate(new Date()) }));
    setStep("pick");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      const invite = await stardewAPI.create({
        name: form.name.trim() || undefined,
        play_date: form.date,
        play_time: form.time,
      });
      setChosen(formatTR(invite.play_at));
      setStep("done");
      celebrate();
    } catch (err) {
      setError((err as Error).message || "Gönderilemedi, tekrar dener misin?");
    } finally {
      setSending(false);
    }
  };

  const celebrate = () => {
    setHearts(
      Array.from({ length: 26 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        scale: 3 + Math.floor(Math.random() * 4),
        duration: 4 + Math.random() * 4,
        delay: Math.random() * 3,
      }))
    );
  };

  const noButton = (
    <button
      ref={noRef}
      type="button"
      className={`${styles.btn} ${styles.no} ${noPos ? styles.escaped : ""}`}
      style={noPos ? { left: noPos.x, top: noPos.y } : undefined}
      onPointerEnter={(e) => escape({ x: e.clientX, y: e.clientY })}
      onPointerDown={(e) => {
        e.preventDefault();
        escape({ x: e.clientX, y: e.clientY });
      }}
      onFocus={() => escape()}
      onClick={(e) => {
        e.preventDefault();
        escape();
      }}
    >
      Hayır
    </button>
  );

  const tease = TEASES[Math.min(attempts, TEASES.length - 1)];

  return (
    <div className={`${styles.scene} ${pixel.variable}`}>
      <Backdrop />

      <main className={styles.stage}>
        <div ref={boxRef} className={styles.boxWrap}>
          <span className={styles.nameplate}>Şuayb</span>
          <div className={styles.frame}>
            <div className={styles.frameMid}>
              <div className={styles.paper}>
                {!accepted ? (
                  <>
                    <h1 className={styles.question} aria-label={QUESTION}>
                      <span aria-hidden>{shown}</span>
                      {!done && <span className={styles.caret} aria-hidden />}
                    </h1>
                    <div className={styles.buttons}>
                      <button
                        ref={yesRef}
                        type="button"
                        className={`${styles.btn} ${styles.yes}`}
                        onClick={sayYes}
                      >
                        <Sprite {...HEART} scale={3} /> Evet!
                      </button>
                      {!noPos && noButton}
                    </div>
                    <p className={styles.tease} aria-live="polite">
                      {tease}
                    </p>
                  </>
                ) : step === "pick" ? (
                  <form className={styles.form} onSubmit={submit}>
                    <h1 className={styles.yay}>Yaşasın!</h1>
                    <p className={styles.yaySub}>Ne zaman oynayalım?</p>
                    <div className={styles.fields}>
                      <label className={styles.formField}>
                        <span>Gün</span>
                        <input
                          type="date"
                          required
                          min={localISODate(new Date())}
                          value={form.date}
                          onChange={(e) => setForm({ ...form, date: e.target.value })}
                          className={styles.input}
                        />
                      </label>
                      <label className={styles.formField}>
                        <span>Saat</span>
                        <input
                          type="time"
                          required
                          value={form.time}
                          onChange={(e) => setForm({ ...form, time: e.target.value })}
                          className={styles.input}
                        />
                      </label>
                      <label className={`${styles.formField} ${styles.formFieldWide}`}>
                        <span>Adın (isteğe bağlı)</span>
                        <input
                          type="text"
                          maxLength={60}
                          autoComplete="given-name"
                          value={form.name}
                          onChange={(e) => setForm({ ...form, name: e.target.value })}
                          className={styles.input}
                        />
                      </label>
                    </div>
                    <button type="submit" disabled={sending} className={`${styles.btn} ${styles.yes} ${styles.submit}`}>
                      {sending ? "Gönderiliyor..." : "Gönder"}
                    </button>
                    <p className={styles.error} role="alert">
                      {error}
                    </p>
                  </form>
                ) : (
                  <>
                    <h1 className={styles.yay}>Anlaştık!</h1>
                    <p className={styles.yaySub}>
                      {chosen}
                      <br />
                      Çiftlikte görüşürüz, tohumları ben getiriyorum!
                    </p>
                    <Link href="/" className={styles.home}>
                      siteye dön
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Once it has moved, the button lives at scene level: the dialogue box has a CSS filter,
          which would make position: fixed relative to the box instead of the viewport. */}
      {noPos && !accepted && noButton}

      {hearts.map((h) => (
        <Sprite
          key={h.id}
          {...HEART}
          scale={h.scale}
          className={styles.heart}
          style={{ left: `${h.left}%`, animationDuration: `${h.duration}s`, animationDelay: `${h.delay}s` }}
        />
      ))}
    </div>
  );
}
