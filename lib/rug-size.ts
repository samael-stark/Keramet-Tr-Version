// Size filter for the shop: each rug is grouped under the closest of these
// areas (m²), calculated from its size text, e.g. "174 cm x 278 cm" = 4.84 m²
// -> "≈ 5 m²".
export const AREA_OPTIONS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 9, 10, 12] as const;

export type AreaOption = (typeof AREA_OPTIONS)[number];

const CM_PER_UNIT: Record<string, number> = { cm: 1, m: 100, ft: 30.48, in: 2.54 };

// Reads "W unit x H unit", e.g. "174 cm x 278 cm", "6 ft x 9 ft", "1,7 x 2,4 m".
// Without a unit, values under 10 are taken as metres, otherwise centimetres.
export function sizeToArea(size?: string | null): number | null {
  if (!size) return null;

  const parts = [
    ...size.replace(/,/g, ".").matchAll(/(\d+(?:\.\d+)?)\s*(cm|ft|in|m)?\b/gi),
  ].slice(0, 2);
  if (parts.length < 2) return null;

  let w = Number(parts[0][1]);
  let h = Number(parts[1][1]);
  if (!(w > 0 && h > 0)) return null;

  const unit = (parts[0][2] || parts[1][2] || "").toLowerCase();
  const wUnit = (parts[0][2] || unit).toLowerCase();
  const hUnit = (parts[1][2] || unit).toLowerCase();

  if (wUnit && hUnit) {
    w *= CM_PER_UNIT[wUnit];
    h *= CM_PER_UNIT[hUnit];
  } else if (w < 10 && h < 10) {
    w *= 100;
    h *= 100;
  }

  return (w * h) / 10000;
}

export function areaOption(size?: string | null): AreaOption | null {
  const area = sizeToArea(size);
  if (area === null) return null;

  let best: AreaOption = AREA_OPTIONS[0];
  for (const option of AREA_OPTIONS) {
    if (Math.abs(option - area) < Math.abs(best - area)) best = option;
  }
  return best;
}

export function areaLabel(option: number) {
  return `≈ ${option.toLocaleString("tr-TR")} m²`;
}
