import "./PixelAvatar.css";

/** One char per pixel: o outline, h hair, s skin, e eye, m mouth, a shirt, . empty. */
const SPRITE = [
  "................",
  ".....oooooo.....",
  "...ooohhhhooo...",
  "..ohhhhhhhhhho..",
  "..ohhhhhhhhhho..",
  "..ohhsssssshho..",
  "..ohssssssssho..",
  "..ossessssesso..",
  "..osssssssssso..",
  "..osssmmmmssso..",
  "...osssssssso...",
  "....oooooooo....",
  "...oaaaaaaaao...",
  "..oaaaaaaaaaao..",
  ".oaaaaaaaaaaaao.",
  ".oaaaaaaaaaaaao.",
];

interface Run {
  x: number;
  y: number;
  width: number;
  color: string;
}

/** Merges horizontal neighbours of the same colour so the SVG has far fewer rects. */
function toRuns(rows: readonly string[]): Run[] {
  const runs: Run[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const color = row[x]!;
      let end = x + 1;
      while (end < row.length && row[end] === color) end++;
      if (color !== ".") runs.push({ x, y, width: end - x, color });
      x = end;
    }
  });
  return runs;
}

const RUNS = toRuns(SPRITE);

/** Provisional avatar drawn in SVG; purely decorative. */
export function PixelAvatar() {
  return (
    <svg
      className="pixel-avatar"
      viewBox={`0 0 ${SPRITE[0]!.length} ${SPRITE.length}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {RUNS.map(({ x, y, width, color }) => (
        <rect
          key={`${x}-${y}`}
          className={`pixel-avatar__${color}`}
          x={x}
          y={y}
          width={width}
          height={1}
        />
      ))}
    </svg>
  );
}
