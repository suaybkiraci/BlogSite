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

/** Points left; flip with CSS for the right arrow. */
export const ARROW = {
  rows: [
    "...D",
    "..DD",
    ".DDD",
    "DDDD",
    ".DDD",
    "..DD",
    "...D",
  ],
  palette: { D: "#fff4d6" },
};

export const CHECK = {
  rows: [
    "......W",
    ".....WW",
    "W...WW.",
    "WW.WW..",
    ".WWW...",
    "..W....",
  ],
  palette: { W: "#fff4d6" },
};

export const CROSS = {
  rows: [
    "R...R",
    ".R.R.",
    "..R..",
    ".R.R.",
    "R...R",
  ],
  palette: { R: "#b13e2b" },
};

export const SCROLL = {
  rows: [
    ".BBBBBBBB.",
    "BPPPPPPPPB",
    ".BPPPPPPB.",
    ".BPLLLLPB.",
    ".BPPPPPPB.",
    ".BPLLLPPB.",
    ".BPPPPPPB.",
    ".BPLLLLPB.",
    "BPPPPPPPPB",
    ".BBBBBBBB.",
  ],
  palette: { B: "#5b3416", P: "#f8e3b2", L: "#c97a3a" },
};

export const TUFT = {
  rows: [
    "L...L.",
    "LM.LM.",
    ".MLMM.",
    "DMMMMD",
  ],
  palette: { L: "#8fd46a", M: "#63c74d", D: "#3e8948" },
};

const flower = (petal: string, light: string) => ({
  rows: [
    ".P.",
    "PCP",
    ".PS",
    "..S",
  ],
  palette: { P: petal, C: light, S: "#3e8948" },
});

export const FLOWER_WHITE = flower("#ffffff", "#feae34");
export const FLOWER_YELLOW = flower("#fee761", "#f77622");
export const FLOWER_PINK = flower("#f6757a", "#fee761");
export const FLOWER_BLUE = flower("#8b9bb4", "#ffffff");
