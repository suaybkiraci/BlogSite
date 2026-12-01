"use client";

import Link from "next/link";
import Backdrop from "./Backdrop";
import { pixel } from "./font";
import { HEART, SCROLL, Sprite } from "./sprites";
import styles from "./stardew.module.css";
import { useLockBodyScroll } from "./useLockBodyScroll";
import { useTypewriter } from "./useTypewriter";

const GREETING = "Çiftliğe hoş geldin! Bugün ne yapalım?";

/** Landing menu for /stardew: book a game night, or plan your day. */
export default function StardewHome() {
  useLockBodyScroll();
  const { shown, done } = useTypewriter(GREETING);

  return (
    <div className={`${styles.scene} ${pixel.variable}`}>
      <Backdrop />
      <main className={styles.stage}>
        <div className={styles.boxWrap}>
          <span className={styles.nameplate}>Şuayb</span>
          <div className={styles.frame}>
            <div className={styles.frameMid}>
              <div className={styles.paper}>
                <h1 className={styles.question} aria-label={GREETING}>
                  <span aria-hidden>{shown}</span>
                  {!done && <span className={styles.caret} aria-hidden />}
                </h1>
                <nav className={styles.menu} aria-label="Çiftlik menüsü">
                  <Link href="/stardew/randevu" className={`${styles.btn} ${styles.yes}`}>
                    <Sprite {...HEART} scale={3} /> Randevu al
                  </Link>
                  <Link href="/stardew/program" className={styles.btn}>
                    <Sprite {...SCROLL} scale={3} /> Program oluştur
                  </Link>
                </nav>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
