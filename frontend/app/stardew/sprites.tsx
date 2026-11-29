/**
 * Tiny pixel-art sprites drawn as SVG rects. Each sprite is a list of rows; every character
 * is a palette key and "." is transparent. All art here is original.
 */

type Palette = Record<string, string>;

export function Sprite({
  rows,
  palette,
  scale = 4,
  className,
  style,
}: {
  rows: string[];
  palette: Palette;
  scale?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const h = rows.length;
  const w = rows[0].length;
  return (
    <svg
      width={w * scale}
      height={h * scale}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      aria-hidden
      className={className}
      style={style}
    >
      {rows.flatMap((row, y) =>
        [...row].map((ch, x) =>
          ch === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={palette[ch]} />
        )
      )}
    </svg>
  );
}

export const HEART = {
  rows: [
    ".RR.RR.",
    "RWRRRRR",
    "RRRRRRR",
    ".RRRRR.",
    "..RRR..",
    "...R...",
  ],
  palette: { R: "#e4434b", W: "#ffd1d4" },
};

export const CLOUD = {
  rows: [
    ".....WWWW.......",
    "...WWWWWWWW.WW..",
    "..WWWWWWWWWWWWW.",
    ".WWWWWWWWWWWWWWW",
    "WWWWWWWWWWWWWWWW",
    "SWWWWWWWWWWWWWWS",
    ".SSSSSSSSSSSSSS.",
  ],
  palette: { W: "#ffffff", S: "#cfe9f6" },
};

export const SUN = {
  rows: [
    "....YYYY....",
    "..YYYYYYYY..",
    ".YYLLYYYYYY.",
    ".YLLYYYYYYY.",
    "YYLYYYYYYYYO",
    "YYYYYYYYYYYO",
    "YYYYYYYYYYYO",
    "YYYYYYYYYYOO",
    ".YYYYYYYYYO.",
    ".YYYYYYYYOO.",
    "..YYYYYOOO..",
    "....OOOO....",
  ],
  palette: { Y: "#ffd84a", L: "#fff4b0", O: "#f2a93b" },
};

export const TREE = {
  rows: [
    ".....GGGG.....",
    "...GGGGGGGG...",
    "..GGHHGGGGGG..",
    ".GGHHGGGGGGGG.",
    ".GHHGGGGGGGDG.",
    "GGGGGGGGGGGDDG",
    "GGGGGGGHGGGDDG",
    "GGGGGGHHGGGGDG",
    ".GGGGGGGGGGDG.",
    ".GDGGGGGGGDDG.",
    "..GDDGGGGDDG..",
    "....DDDDDD....",
    "......TT......",
    "......TT......",
    ".....TTTT.....",
    "....TT..TT....",
  ],
  palette: { G: "#3e8948", H: "#63c74d", D: "#265c42", T: "#8f563b" },
};

export const SPROUT = {
  rows: [
    "..L..",
    ".LLL.",
    "L.L.L",
    "..L..",
  ],
  palette: { L: "#63c74d" },
};

export const CARROT = {
  rows: [
    ".L.L.",
    "..L..",
    ".OOO.",
    "..O..",
  ],
  palette: { L: "#63c74d", O: "#f77622" },
};

export const CHICKEN = {
  rows: [
    "..RR......",
    ".WWWW.....",
    "WWKWW.....",
    "OWWWW...WW",
    ".WWWWWWWWW",
    ".WWWWWWWWS",
    "..WWWWWWS.",
    "...SSSSS..",
    "....Y..Y..",
    "...YY.YY..",
  ],
  palette: { W: "#ffffff", S: "#d9d2c5", K: "#262b44", R: "#e4434b", O: "#feae34", Y: "#feae34" },
};

export const FENCE = {
  rows: [
    ".PP.............",
    "PLPP............",
    "PLPPRRRRRRRRRRRR",
    "PLPPRRRRRRRRRRRR",
    "PLPPDDDDDDDDDDDD",
    "PLPP............",
    "PLPPRRRRRRRRRRRR",
    "PLPPRRRRRRRRRRRR",
    "PLPPDDDDDDDDDDDD",
    "PLPP............",
    "PDPP............",
  ],
  palette: { P: "#b86f50", L: "#e4a672", R: "#c47a50", D: "#743f39" },
};
