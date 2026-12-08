/** Portionsangaben: aus Produktdaten lesen und in Worte fassen. */

export type Serving = {
  /** Gewicht einer Einheit, z. B. einer Scheibe. */
  grams: number | null;
  /** Name der Einheit in der Einzahl, null heißt schlicht "Portion". */
  label: string | null;
};

type Unit = { label: string; plural: string; words: string };

const UNITS: Unit[] = [
  { label: 'Scheibe', plural: 'Scheiben', words: 'scheiben?|slices?|tranches?' },
  { label: 'Stück', plural: 'Stück', words: 'stücke?|stueck|stk|pieces?|pcs' },
  { label: 'Riegel', plural: 'Riegel', words: 'riegel|bars?' },
  { label: 'Becher', plural: 'Becher', words: 'becher|cups?|pots?' },
  { label: 'Esslöffel', plural: 'Esslöffel', words: 'esslöffel|el|tbsp|tablespoons?' },
  { label: 'Teelöffel', plural: 'Teelöffel', words: 'teelöffel|tl|tsp|teaspoons?' },
  { label: 'Glas', plural: 'Gläser', words: 'glas|gläser|glass(es)?' },
  { label: 'Keks', plural: 'Kekse', words: 'kekse?|cookies?|biscuits?' },
];

export const SERVING_NAMES = ['Portion', 'Scheibe', 'Stück', 'Riegel', 'Becher', 'Esslöffel'];

const round1 = (n: number) => Math.round(n * 10) / 10;
const toNumber = (text: string) => parseFloat(text.replace(',', '.'));

/** Findet die Einheit und wie viele davon eine Portion sind, z. B. "2 Scheiben" oder "1/2 Riegel". */
function findUnit(text: string): { label: string; count: number } | null {
  for (const unit of UNITS) {
    // Vor der Einheit steht eine Anzahl oder zumindest kein Buchstabe, sonst wäre es nur ein Wortteil.
    const amount = '(\\d+(?:[.,]\\d+)?)(?:\\s*/\\s*(\\d+))?\\s*x?\\s*';
    const match = text.match(new RegExp(`(?:${amount}|(?:^|[^a-zäöüß]))(?:${unit.words})(?![a-zäöüß])`));
    if (!match) continue;
    const count = match[1] ? toNumber(match[1]) / (match[2] ? Number(match[2]) : 1) : 1;
    return { label: unit.label, count: count > 0 ? count : 1 };
  }
  return null;
}

/**
 * Liest die Angaben von Open Food Facts, z. B. serving_size "2 Scheiben (50 g)" mit serving_quantity 50.
 * Ergebnis ist immer eine Einheit: hier eine Scheibe mit 25 g.
 */
export function parseServing(servingSize: string | undefined, servingQuantity: number | null): Serving {
  const text = (servingSize ?? '').toLowerCase();
  const weight = text.match(/(\d+(?:[.,]\d+)?)\s*(?:g|gr|gramm|ml)(?![a-zäöüß])/);
  const total = servingQuantity && servingQuantity > 0 ? servingQuantity : weight ? toNumber(weight[1]) : null;
  const unit = findUnit(text);
  return {
    grams: total ? round1(total / (unit?.count ?? 1)) : null,
    label: unit?.label ?? null,
  };
}

/** "1 Scheibe", "2 Scheiben", "1,5 Portionen". */
export function servingCount(count: number, label: string | null): string {
  const name = label?.trim() || 'Portion';
  const plural = name === 'Portion' ? 'Portionen' : (UNITS.find((u) => u.label === name)?.plural ?? name);
  return `${String(round1(count)).replace('.', ',')} ${count === 1 ? name : plural}`;
}
