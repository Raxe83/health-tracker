export type AiItem = {
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
};

/** Aktuelles Vision-Modell. Bei Bedarf hier austauschen. */
export const AI_MODEL = 'gemini-3.5-flash-lite';
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${AI_MODEL}:generateContent`;
const TIMEOUT_MS = 60000;

const SYSTEM_PROMPT = `Du schätzt Mahlzeiten auf Fotos. Antworte ausschließlich mit JSON ohne Text davor oder danach, im Format:
{"items":[{"name":"Haferflocken","grams":50,"kcal":370,"protein":13,"carbs":59,"fat":7}]}
Regeln: name auf Deutsch und allgemein (z. B. "Hähnchenbrust gebraten"), grams ist die geschätzte Portionsmenge in Gramm, kcal/protein/carbs/fat gelten pro 100 g. Zerlege das Gericht in einzelne Zutaten. Wenn kein Essen erkennbar ist, antworte {"items":[]}.`;

export class AiError extends Error {
  constructor(
    message: string,
    readonly kind: 'auth' | 'network' | 'response',
  ) {
    super(message);
  }
}

const toNum = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);

/** Liest die Modellantwort robust ein, auch wenn sie in einem Codeblock steht. */
export function parseItems(text: string): AiItem[] {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new AiError('Antwort ohne JSON', 'response');
  let data: unknown;
  try {
    data = JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new AiError('Antwort nicht lesbar', 'response');
  }
  const list = (data as { items?: unknown }).items;
  if (!Array.isArray(list)) throw new AiError('Antwort ohne Zutaten', 'response');
  return list
    .map((raw) => {
      const r = raw as Record<string, unknown>;
      return {
        name: typeof r.name === 'string' ? r.name.trim() : '',
        grams: Math.round(toNum(r.grams)),
        kcal: Math.round(toNum(r.kcal)),
        protein: Math.round(toNum(r.protein) * 10) / 10,
        carbs: Math.round(toNum(r.carbs) * 10) / 10,
        fat: Math.round(toNum(r.fat) * 10) / 10,
      };
    })
    .filter((i) => i.name.length > 0 && i.grams > 0);
}

export type Part = { inline_data: { mime_type: string; data: string } } | { text: string };

/** Schickt eine Anfrage an die Gemini API und liefert den Antworttext. */
export async function askGemini(system: string, parts: Part[], apiKey: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
      }),
    });
    if (!res.ok && res.status !== 429) {
      // Die echte Meldung der API anzeigen, statt jeden Fehler als falschen Key auszugeben.
      const raw = await res.text();
      let message = raw.slice(0, 200);
      try {
        message = (JSON.parse(raw) as { error?: { message?: string } }).error?.message ?? message;
      } catch {
        // Antwort war kein JSON, der Rohtext reicht.
      }
      const keyInvalid = /API key not valid|API_KEY_INVALID/i.test(raw);
      throw new AiError(`Fehler ${res.status}: ${message}`, keyInvalid ? 'auth' : 'response');
    }
    if (res.status === 429) throw new AiError('Tageslimit oder Rate-Limit erreicht, später erneut versuchen', 'response');
    const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    return (body.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('');
  } catch (e) {
    if (e instanceof AiError) throw e;
    throw new AiError('Keine Verbindung zur API', 'network');
  } finally {
    clearTimeout(timer);
  }
}

/** Sendet nur das Foto an die Gemini API und liefert einen editierbaren Vorschlag. */
export async function estimateMeal(base64: string, mimeType: string, apiKey: string): Promise<AiItem[]> {
  const text = await askGemini(
    SYSTEM_PROMPT,
    [{ inline_data: { mime_type: mimeType, data: base64 } }, { text: 'Was ist auf dem Foto und wie viel davon?' }],
    apiKey,
  );
  return parseItems(text);
}

const TEXT_PROMPT = `Du schätzt Nährwerte für ein Lebensmittel oder Gericht, das als Text beschrieben wird, z. B. "Banane, 1 Stück" oder "Spaghetti Bolognese, großer Teller". Antworte ausschließlich mit JSON ohne Text davor oder danach, im Format:
{"items":[{"name":"Banane","grams":120,"kcal":89,"protein":1.1,"carbs":23,"fat":0.3}]}
Regeln: genau ein Eintrag für das ganze Lebensmittel oder Gericht. name auf Deutsch, allgemein und ohne Mengenangabe. grams ist das Gewicht der genannten Menge in Gramm, bei fehlender Menge eine übliche Portion. kcal/protein/carbs/fat gelten pro 100 g. Wenn es kein Lebensmittel ist, antworte {"items":[]}.`;

/** Schätzt Nährwerte aus einer Texteingabe wie "Banane, 1 Stück". Liefert null, wenn nichts erkannt wurde. */
export async function estimateFromText(description: string, apiKey: string): Promise<AiItem | null> {
  const text = await askGemini(TEXT_PROMPT, [{ text: description.trim() }], apiKey);
  return parseItems(text)[0] ?? null;
}

/** Prüft einen Key mit einer kostenlosen Abfrage der Modellliste, ohne Foto. Liefert null bei Erfolg, sonst die Meldung. */
export async function testApiKey(apiKey: string): Promise<string | null> {
  try {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', {
      headers: { 'x-goog-api-key': apiKey },
    });
    if (res.ok) return null;
    const raw = await res.text();
    try {
      return (JSON.parse(raw) as { error?: { message?: string } }).error?.message ?? `Fehler ${res.status}`;
    } catch {
      return `Fehler ${res.status}`;
    }
  } catch {
    return 'Keine Verbindung zur API';
  }
}

function readJson(text: string): Record<string, unknown> {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new AiError('Antwort ohne JSON', 'response');
  try {
    return JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    throw new AiError('Antwort nicht lesbar', 'response');
  }
}

const INGREDIENTS_PROMPT = `Du bekommst eine Zutatenliste als Text, z. B. "200 g Spaghetti, 1 Zwiebel, 2 EL Olivenöl". Antworte ausschließlich mit JSON ohne Text davor oder danach, im Format:
{"items":[{"name":"Spaghetti","grams":200,"kcal":350,"protein":12,"carbs":72,"fat":1.5}]}
Regeln: ein Eintrag pro Zutat, name auf Deutsch, allgemein und ohne Mengenangabe, grams ist die Menge in Gramm (Stück, EL, Dosen usw. in Gramm umrechnen), kcal/protein/carbs/fat gelten pro 100 g.`;

/** Wandelt eine Zutatenliste als Text in Zutaten mit Gramm und Nährwerten pro 100 g um. */
export async function estimateIngredients(text: string, apiKey: string): Promise<AiItem[]> {
  return parseItems(await askGemini(INGREDIENTS_PROMPT, [{ text: text.trim() }], apiKey));
}

export type RecipeSuggestion = {
  /** Nur beim Einlesen aus einem Foto gesetzt: der Titel aus dem Buch. */
  name: string | null;
  servings: number;
  prepMinutes: number | null;
  items: AiItem[];
  steps: string[];
};

const RECIPE_PROMPT = `Du schlägst ein einfaches, alltagstaugliches Rezept für ein Gericht vor. Antworte ausschließlich mit JSON ohne Text davor oder danach, im Format:
{"servings":2,"prepMinutes":25,"items":[{"name":"Spaghetti","grams":200,"kcal":350,"protein":12,"carbs":72,"fat":1.5}],"steps":["Wasser salzen und die Nudeln kochen.","Sauce anbraten."]}
Regeln: alles auf Deutsch. servings ist die Zahl der Portionen, prepMinutes die gesamte Zeit von Start bis Essen. items sind die Zutaten mit allgemeinem Namen ohne Mengenangabe, grams die Menge in Gramm für das ganze Rezept, kcal/protein/carbs/fat pro 100 g. steps sind kurze, klare Schritte ohne Nummerierung, höchstens 8.`;

/** Lässt die AI zu einem Gerichtnamen Zutaten, Schritte und Zeit vorschlagen. */
export async function suggestRecipe(description: string, apiKey: string): Promise<RecipeSuggestion> {
  return parseSuggestion(await askGemini(RECIPE_PROMPT, [{ text: description.trim() }], apiKey));
}

function parseSuggestion(text: string): RecipeSuggestion {
  const data = readJson(text);
  const steps = Array.isArray(data.steps)
    ? data.steps.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).map((s) => s.trim())
    : [];
  const servings = toNum(data.servings);
  const minutes = Math.round(toNum(data.prepMinutes));
  return {
    name: typeof data.name === 'string' && data.name.trim() ? data.name.trim() : null,
    servings: servings >= 1 ? Math.round(servings) : 1,
    prepMinutes: minutes > 0 ? minutes : null,
    items: parseItems(JSON.stringify({ items: data.items })),
    steps,
  };
}

export type RecipeCheck = { kcal: number; protein: number; carbs: number; fat: number };

const CHECK_PROMPT = `Du schätzt die Nährwerte pro Portion für ein Rezept. Antworte ausschließlich mit JSON ohne Text davor oder danach, im Format:
{"kcal":520,"protein":24,"carbs":60,"fat":18}
Regeln: Werte gelten für genau eine Portion des fertigen Gerichts. Berücksichtige übliche Zutaten wie Öl beim Anbraten nur, wenn sie genannt sind.`;

/** Unabhängige AI-Schätzung pro Portion, zum Gegenprüfen der aus den Zutaten berechneten Werte. */
export async function estimateRecipeNutrition(description: string, apiKey: string): Promise<RecipeCheck> {
  const data = readJson(await askGemini(CHECK_PROMPT, [{ text: description.trim() }], apiKey));
  const kcal = Math.round(toNum(data.kcal));
  if (kcal <= 0) throw new AiError('Keine Schätzung erhalten', 'response');
  return {
    kcal,
    protein: Math.round(toNum(data.protein) * 10) / 10,
    carbs: Math.round(toNum(data.carbs) * 10) / 10,
    fat: Math.round(toNum(data.fat) * 10) / 10,
  };
}

const PHOTO_RECIPE_PROMPT = `Du liest ein Rezept von einem oder mehreren Fotos, z. B. Seiten aus einem Kochbuch. Gib das Rezept so wieder, wie es dort steht, erfinde nichts dazu. Antworte ausschließlich mit JSON ohne Text davor oder danach, im Format:
{"name":"Spaghetti Bolognese","servings":4,"prepMinutes":45,"items":[{"name":"Spaghetti","grams":400,"kcal":350,"protein":12,"carbs":72,"fat":1.5}],"steps":["Wasser salzen und die Nudeln kochen."]}
Regeln: alles auf Deutsch (übersetze andere Sprachen). name ist der Titel des Rezepts. servings ist die Zahl der Portionen laut Rezept. prepMinutes ist die Gesamtzeit laut Rezept, bei mehreren Angaben die Summe, ohne Angabe schätze sie. items sind alle Zutaten mit allgemeinem Namen ohne Mengenangabe, grams die Menge für das ganze Rezept in Gramm (Stück, EL, TL, Dosen, ml usw. in Gramm umrechnen), kcal/protein/carbs/fat pro 100 g der Zutat. steps sind die Zubereitungsschritte in Reihenfolge, kurz und klar, ohne Nummerierung. Wenn kein Rezept erkennbar ist, antworte {"items":[],"steps":[]}.`;

export type PhotoInput = { base64: string; mimeType: string };

/** Liest ein Rezept aus Fotos (z. B. Kochbuchseiten) und liefert Titel, Zutaten, Schritte, Zeit und Portionen. */
export async function readRecipeFromPhotos(photos: PhotoInput[], apiKey: string): Promise<RecipeSuggestion> {
  const parts: Part[] = photos.map((p) => ({ inline_data: { mime_type: p.mimeType, data: p.base64 } }));
  parts.push({ text: 'Lies das Rezept von diesen Fotos.' });
  return parseSuggestion(await askGemini(PHOTO_RECIPE_PROMPT, parts, apiKey));
}
