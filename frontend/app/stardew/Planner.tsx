"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import Backdrop from "./Backdrop";
import { pixel } from "./font";
import styles from "./stardew.module.css";
import s from "./planner.module.css";
import { useLockBodyScroll } from "./useLockBodyScroll";

// The board reads localStorage and the visitor's local date, so it only renders in the browser.
const PlannerBoard = dynamic(() => import("./PlannerBoard"), {
  ssr: false,
  loading: () => <p className={s.empty}>Yükleniyor...</p>,
});

/** /stardew/program: the farm scene with the planner inside the dialogue box. */
export default function Planner() {
  useLockBodyScroll();
  return (
    <div className={`${styles.scene} ${pixel.variable}`}>
      <Backdrop />

      <Link href="/stardew" className={styles.back}>
        &lt; geri
      </Link>

      <main className={s.stage}>
        <div className={`${styles.boxWrap} ${s.wrap}`}>
          <span className={styles.nameplate}>Programım</span>
          <div className={styles.frame}>
            <div className={styles.frameMid}>
              <div className={`${styles.paper} ${s.paper}`}>
                <PlannerBoard />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
