import Image from "next/image";
import styles from "./stardew.module.css";
import { BIRD_DOWN, BIRD_UP, CLOUD_BIG, CLOUD_SMALL, SUN_BODY, SUN_RAYS_A, SUN_RAYS_B } from "./skyArt";
import {
  FENCE,
  FLOWER_BLUE,
  FLOWER_PINK,
  FLOWER_WHITE,
  FLOWER_YELLOW,
  Sprite,
  TREE,
  TUFT,
} from "./sprites";

// Bigger, faster clouds read as nearer; small slow ones as far away.
const CLOUDS = [
  // x: where the cloud rests when the visitor asked for reduced motion
  { art: CLOUD_BIG, top: "7%", x: "62%", scale: 5, duration: 75, delay: -20 },
  { art: CLOUD_SMALL, top: "17%", x: "18%", scale: 4, duration: 100, delay: -70 },
  { art: CLOUD_SMALL, top: "3%", x: "40%", scale: 3, duration: 130, delay: -15 },
  { art: CLOUD_BIG, top: "24%", x: "80%", scale: 4, duration: 90, delay: -50 },
  { art: CLOUD_SMALL, top: "12%", x: "88%", scale: 2, duration: 160, delay: -110 },
];

/** A small flock: each bird offset a little so they don't fly in a straight line. */
const BIRDS = [
  { x: 0, y: 10 },
  { x: 22, y: 0 },
  { x: 40, y: 14 },
];

/**
 * Fixed spots (percent of the grass area) for tufts and flowers, so server and browser render
 * the same scene. Closer to the bottom = nearer the viewer = drawn a little bigger.
 */
const FLOWERS = [FLOWER_WHITE, FLOWER_YELLOW, FLOWER_PINK, FLOWER_BLUE];
const DECO = [
  [8, 22], [17, 30], [31, 18], [38, 40], [46, 26], [55, 34], [63, 20], [71, 44], [79, 28], [88, 36], [95, 22],
  [12, 58], [24, 70], [36, 62], [44, 84], [52, 66], [60, 78], [68, 60], [76, 86], [84, 68], [92, 80],
  [5, 90], [28, 94], [57, 96], [97, 94],
].map(([left, top], i) => ({
  left,
  top,
  sprite: i % 3 === 0 ? TUFT : FLOWERS[i % FLOWERS.length],
  scale: top > 55 ? 4 : 3,
}));

/**
 * Larger pixel-art pieces generated with PixelLab (public/stardew). `unoptimized` serves the PNG
 * as is: Next's image optimizer would resample it and blur the pixels.
 */
const PROPS = [
  { src: "/stardew/farmhouse.png", w: 128, h: 112, className: styles.farmhouse },
  { src: "/stardew/barn.png", w: 128, h: 112, className: styles.barn },
  { src: "/stardew/well.png", w: 64, h: 64, className: styles.well },
  { src: "/stardew/scarecrow.png", w: 64, h: 64, className: styles.scarecrow },
  { src: "/stardew/field.png", w: 160, h: 64, className: styles.field },
];

/**
 * The farm scene behind the dialogue box: sky, sun, clouds, birds, hills, trees, buildings, fence,
 * field and chickens.
 */
export default function Backdrop() {
  return (
    <>
      <div className={styles.sun} aria-hidden>
        <Sprite {...SUN_RAYS_A} scale={3} className={styles.raysA} />
        <Sprite {...SUN_RAYS_B} scale={3} className={styles.raysB} />
        <Sprite {...SUN_BODY} scale={3} />
      </div>

      {CLOUDS.map((c, i) => (
        <Sprite
          key={i}
          {...c.art}
          scale={c.scale}
          className={`${styles.cloud} ${i === 4 ? styles.hideSm : ""}`}
          style={
            {
              top: c.top,
              "--rest-x": c.x,
              animationDuration: `${c.duration}s`,
              animationDelay: `${c.delay}s`,
            } as React.CSSProperties
          }
        />
      ))}

      <div className={styles.flock} aria-hidden>
        {BIRDS.map((b, i) => (
          <span key={i} className={styles.bird} style={{ left: b.x, top: b.y, animationDelay: `${-i * 0.15}s` }}>
            <Sprite {...BIRD_UP} scale={3} className={styles.wingUp} />
            <Sprite {...BIRD_DOWN} scale={3} className={styles.wingDown} />
          </span>
        ))}
      </div>

      <div className={styles.hillsFar} aria-hidden />
      <div className={styles.hillsNear} aria-hidden />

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

      <div className={styles.ground} aria-hidden>
        {DECO.map((d, i) => (
          <Sprite
            key={i}
            {...d.sprite}
            scale={d.scale}
            className={`${styles.deco} ${i % 2 ? styles.hideSm : ""}`}
            style={{ left: `${d.left}%`, top: `${d.top}%` }}
          />
        ))}
      </div>

      {PROPS.map((p) => (
        <Image
          key={p.src}
          src={p.src}
          width={p.w}
          height={p.h}
          alt=""
          aria-hidden
          unoptimized
          priority
          className={`${styles.prop} ${p.className}`}
        />
      ))}
      <div className={styles.fence} aria-hidden>
        {Array.from({ length: 30 }, (_, i) => (
          <Sprite key={i} {...FENCE} scale={4} style={{ flex: "none" }} />
        ))}
      </div>

      <div className={styles.chickens} aria-hidden>
        {[0, 1].map((i) => (
          <Image key={i} src="/stardew/hen.png" width={32} height={32} alt="" unoptimized priority className={styles.chicken} />
        ))}
      </div>
    </>
  );
}
