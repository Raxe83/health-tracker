/** Zerlegt "v1.2.3" oder "1.2" in Zahlen, fehlende Teile zählen als 0. Null bei unlesbaren Werten. */
export function parseVersion(text: string): [number, number, number] | null {
  const match = /^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?/.exec(text.trim());
  if (!match) return null;
  return [Number(match[1]), Number(match[2] ?? 0), Number(match[3] ?? 0)];
}

/** Ist `candidate` eine höhere Version als `current`? Unlesbare Angaben gelten als nicht neuer. */
export function isNewerVersion(candidate: string, current: string): boolean {
  const a = parseVersion(candidate);
  const b = parseVersion(current);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}
