/** Hilfen für Bögen in SVG. Winkel in Grad, 0 = rechts, 90 = unten (SVG zählt im Uhrzeigersinn). */

export const polar = (c: number, r: number, deg: number) => {
  const rad = (deg * Math.PI) / 180;
  return { x: c + r * Math.cos(rad), y: c + r * Math.sin(rad) };
};

/** Bogen von einem Winkel zum anderen. clockwise=true läuft mit steigendem Winkel. */
export function arc(c: number, r: number, from: number, to: number, clockwise: boolean) {
  const a = polar(c, r, from);
  const b = polar(c, r, to);
  const sweep = Math.abs(to - from);
  const large = sweep > 180 ? 1 : 0;
  return `M ${a.x} ${a.y} A ${r} ${r} 0 ${large} ${clockwise ? 1 : 0} ${b.x} ${b.y}`;
}

export const arcLength = (r: number, sweepDeg: number) => (Math.PI * r * sweepDeg) / 180;
