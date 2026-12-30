import type { ZoneId } from "../types";
import { building, zones } from "../data/zones";

/** Drawing of the factory floor generated from the same data as the 3D scene. */
export function FloorPlan({ highlight, label, names }: { highlight: ZoneId[]; label: string; names: Record<ZoneId, { name: string }> }) {
  const { minX, minZ, maxX, maxZ } = building;
  const w = maxX - minX;
  const h = maxZ - minZ;
  return (
    <svg viewBox={`${minX - 1.5} ${minZ - 1.5} ${w + 3} ${h + 3}`} role="img" aria-label={`${label} ${highlight.map((z) => names[z].name).join(", ")}.`} className="w-full">
      <rect x={minX - 0.5} y={minZ - 0.5} width={w + 1} height={h + 1} fill="none" stroke="var(--color-steel)" strokeWidth="0.5" />
      {/* dock openings */}
      {[-32.2, -26.8, 23.6, 28, 32.4].map((x) => (
        <path key={x} d={`M${x - 1.5} ${maxZ + 0.5}h3`} stroke="var(--color-ink)" strokeWidth="0.9" />
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <g key={i} fill="var(--color-steel)">
          <rect x={minX + i * 12 - 0.45} y={minZ - 0.9} width="0.9" height="0.9" />
          <rect x={minX + i * 12 - 0.45} y={maxZ} width="0.9" height="0.9" />
        </g>
      ))}
      {zones.map((z) => {
        const on = highlight.includes(z.id);
        const [zw, zd] = z.size;
        return (
          <g key={z.id}>
            <rect
              x={z.position[0] - zw / 2}
              y={z.position[2] - zd / 2}
              width={zw}
              height={zd}
              fill={on ? "var(--color-accent)" : "var(--color-ground)"}
              stroke={on ? "var(--color-accent)" : "var(--color-edge-strong)"}
              strokeWidth="0.18"
              style={{ transition: "fill .3s, stroke .3s" }}
            />
            <text
              x={z.position[0] - zw / 2 + 0.8}
              y={z.position[2] - zd / 2 + 2.1}
              fontSize="1.5"
              fill={on ? "var(--color-ink)" : "var(--color-muted)"}
              fontWeight={on ? 600 : 400}
              style={{ fontStretch: "85%", transition: "fill .3s" }}
            >
              {wrap(names[z.id].name, zw).map((line, i) => (
                <tspan key={line} x={z.position[0] - zw / 2 + 0.8} dy={i ? 1.7 : 0}>
                  {line}
                </tspan>
              ))}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function wrap(name: string, width: number) {
  const max = Math.floor((width - 1.4) / 0.72);
  return name.split(" ").reduce<string[]>((lines, word) => {
    const last = lines[lines.length - 1];
    if (last && `${last} ${word}`.length <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
    return lines;
  }, []);
}
