"use client";

import { useActionState } from "react";
import Backdrop from "./Backdrop";
import { unlock, type UnlockState } from "./actions";
import { pixel } from "./font";
import styles from "./stardew.module.css";
import { useLockBodyScroll } from "./useLockBodyScroll";

export default function PasswordGate({ configured, next = "/stardew" }: { configured: boolean; next?: string }) {
  useLockBodyScroll();
  const [state, formAction, pending] = useActionState<UnlockState, FormData>(unlock, { error: "" });

  return (
    <div className={`${styles.scene} ${pixel.variable}`}>
      <Backdrop />
      <main className={styles.stage}>
        <div className={styles.boxWrap}>
          <span className={styles.nameplate}>Şuayb</span>
          <div className={styles.frame}>
            <div className={styles.frameMid}>
              <div className={styles.paper}>
                <h1 className={styles.question}>Çiftliğe hoş geldin!</h1>
                {configured ? (
                  <form action={formAction} className={styles.gateForm}>
                    <input type="hidden" name="next" value={next} />
                    <label htmlFor="stardew-password" className={styles.yaySub}>
                      İçeri girmek için parolayı yaz.
                    </label>
                    <input
                      id="stardew-password"
                      name="password"
                      type="password"
                      inputMode="numeric"
                      autoComplete="off"
                      autoFocus
                      required
                      className={`${styles.input} ${styles.gateInput}`}
                    />
                    <button type="submit" disabled={pending} className={`${styles.btn} ${styles.yes}`}>
                      {pending ? "Kontrol ediliyor..." : "Gir"}
                    </button>
                    <p className={styles.error} role="alert">
                      {state.error}
                    </p>
                  </form>
                ) : (
                  <p className={styles.yaySub}>Kapı şu an kilitli. Biraz sonra tekrar dene.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
