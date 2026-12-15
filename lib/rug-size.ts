// Size filter for the shop: each rug is grouped under the closest of these
// areas (m²), calculated from its size text, e.g. "174 cm x 278 cm" = 4.84 m²
// -> "≈ 5 m²".
export const AREA_OPTIONS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 9, 10, 12] as const;

export type AreaOption = (typeof AREA_OPTIONS)[number];

// Reads "W x H" in cm (also accepts "W×H", commas as decimals, or values in m).
export function sizeToArea(size?: string | null): number | null {
  if (!size) return null;

  const numbers = (size.replace(/,/g, ".").match(/\d+(?:\.\d+)?/g) || []).map(Number);
  if (numbers.length < 2) return null;

  let [w, h] = numbers;
  if (!(w > 0 && h > 0)) return null;

  // Values in metres (e.g. "1.7 x 2.4 m") instead of centimetres.
  if (w < 10 && h < 10) {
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
