/**
 * Sky sprites built from simple geometry (circles, rays) instead of hand-typed rows, so they can
 * be larger and shaded. Output is the same { rows, palette } shape that <Sprite> draws.
 * Everything is computed once at module load and is deterministic (same on server and browser).
 */

type SpriteData = { rows: string[]; palette: Record<string, string> };

function grid(w: number, h: number) {
  return Array.from({ length: h }, () => Array<string>(w).fill("."));
}
const toRows = (g: string[][]) => g.map((r) => r.join(""));

// ── sun: 36x36 canvas, shaded disc lit from the top left ──
const SUN_SIZE = 36;
const C = (SUN_SIZE - 1) / 2;
const R = 12.2;

function sunBody(): SpriteData {
  const g = grid(SUN_SIZE, SUN_SIZE);
  for (let y = 0; y < SUN_SIZE; y++) {
    for (let x = 0; x < SUN_SIZE; x++) {
      const dx = x - C;
      const dy = y - C;
      const d = Math.hypot(dx, dy);
      if (d > R) continue;
      const shade = (dx + dy) / (R * Math.SQRT2); // -1 top-left … 1 bottom-right
      let k = shade < -0.55 ? "W" : shade < 0.1 ? "L" : shade < 0.55 ? "Y" : "O";
      if (d > R - 1 && shade > -0.1) k = "O";
      g[y][x] = k;
    }
  }
  // small glint
  for (const [x, y] of [[11, 11], [12, 11], [11, 12], [13, 11], [11, 13]]) g[y][x] = "H";
  return {
    rows: toRows(g),
    palette: { H: "#ffffff", W: "#fff7c2", L: "#fee761", Y: "#feae34", O: "#f77622" },
  };
}

/** Rays between r0 and r1 at the given angles (degrees), two pixels thick. */
function rays(angles: number[], r0: number, r1: number): SpriteData {
  const g = grid(SUN_SIZE, SUN_SIZE);
  for (const deg of angles) {
    const a = (deg * Math.PI) / 180;
    const nx = -Math.sin(a);
    const ny = Math.cos(a);
    for (let r = r0; r <= r1; r += 0.5) {
      for (const t of [-0.5, 0.5]) {
        const x = Math.round(C + r * Math.cos(a) + t * nx);
        const y = Math.round(C + r * Math.sin(a) + t * ny);
        if (x >= 0 && y >= 0 && x < SUN_SIZE && y < SUN_SIZE) g[y][x] = r > r1 - 1.5 ? "L" : "Y";
      }
    }
  }
  return { rows: toRows(g), palette: { L: "#fee761", Y: "#feae34" } };
}

export const SUN_BODY = sunBody();
/** The two ray sets swap back and forth, so the sun seems to twinkle. */
export const SUN_RAYS_A = rays([0, 90, 180, 270], 14.5, 17.5);
export const SUN_RAYS_B = rays([45, 135, 225, 315], 14.5, 17);

// ── clouds: union of circles with a flat bottom, white top, blue-grey shadow underneath ──
function cloud(w: number, h: number, puffs: [number, number, number][]): SpriteData {
  const g = grid(w, h);
  const inside = (x: number, y: number) =>
    y < h && puffs.some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) <= r);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) continue;
      const topEdge = !inside(x, y - 1) || !inside(x, y - 2);
      let k = "W";
      if (y >= h - 2) k = "S";
      else if (y >= h - 4) k = "B";
      else if (!topEdge) k = "M";
      g[y][x] = k;
    }
  }
  return {
    rows: toRows(g),
    palette: { W: "#ffffff", M: "#f4fbff", B: "#e1f1fa", S: "#c0dbea" },
  };
}

export const CLOUD_BIG = cloud(34, 15, [[6, 10, 5], [13, 7, 6.5], [21, 6, 6], [28, 10, 5]]);
export const CLOUD_SMALL = cloud(22, 10, [[5, 6, 4], [11, 4, 4.5], [17, 6, 4]]);

// ── a small bird, two wing positions ──
export const BIRD_UP: SpriteData = {
  rows: ["D...D", ".D.D.", "..D.."],
  palette: { D: "#3a4466" },
};
export const BIRD_DOWN: SpriteData = {
  rows: [".....", "DD.DD", "..D.."],
  palette: { D: "#3a4466" },
};
