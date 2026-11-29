import styles from "./stardew.module.css";
import { CARROT, CHICKEN, CLOUD, FENCE, SPROUT, SUN, Sprite, TREE } from "./sprites";

const CLOUDS = [
  { top: "8%", scale: 6, duration: 70, delay: -20 },
  { top: "18%", scale: 4, duration: 95, delay: -65 },
  { top: "4%", scale: 3, duration: 120, delay: -10 },
  { top: "26%", scale: 5, duration: 85, delay: -45 },
];

/** The farm scene behind the dialogue box: sky, sun, clouds, trees, fence, field and chickens. */
export default function Backdrop() {
  return (
    <>
      <Sprite {...SUN} scale={7} className={styles.sun} />

      {CLOUDS.map((c, i) => (
        <Sprite
          key={i}
          {...CLOUD}
          scale={c.scale}
          className={styles.cloud}
          style={{ top: c.top, animationDuration: `${c.duration}s`, animationDelay: `${c.delay}s` }}
        />
      ))}

      <div className={styles.horizon}>
        <div className={styles.treeGroup}>
          <Sprite {...TREE} scale={6} />
          <Sprite {...TREE} scale={4} />
          <Sprite {...TREE} scale={5} className={styles.hideSm} />
        </div>
        <div className={styles.treeGroup}>
          <Sprite {...TREE} scale={4} className={styles.hideSm} />
          <Sprite {...TREE} scale={5} />
          <Sprite {...TREE} scale={6} />
        </div>
      </div>

      <div className={styles.ground} />
      <div className={styles.fence} aria-hidden>
        {Array.from({ length: 30 }, (_, i) => (
          <Sprite key={i} {...FENCE} scale={4} style={{ flex: "none" }} />
        ))}
      </div>

      <div className={styles.field} aria-hidden>
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className={`${styles.plot} ${i >= 8 ? styles.hideSm : ""}`}>
            <Sprite {...(i % 3 === 1 ? CARROT : SPROUT)} scale={5} />
          </div>
        ))}
      </div>

      <div className={styles.chickens} aria-hidden>
        <Sprite {...CHICKEN} scale={4} className={styles.chicken} />
        <Sprite {...CHICKEN} scale={4} className={styles.chicken} />
      </div>
    </>
  );
}
