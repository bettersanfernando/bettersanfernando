export type ReplyLanguage = 'en' | 'fil' | 'taglish';

/** Lowercase ASCII words with stretched letters collapsed ("saaaan" -> "saan"). */
export function normalizeText(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\p{M}\p{Cf}]/gu, '')
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/([a-z])\1{2,}/g, (_, letter: string) =>
      'aeo'.includes(letter) ? letter + letter : letter
    )
    .replace(/[^a-z0-9ñ'-]+/g, ' ')
    .replace(/'s\b/g, '')
    .replace(/['-]+/g, ' ')
    .trim();
}

export function words(text: string): string[] {
  return normalizeText(text).split(/\s+/).filter(Boolean);
}

/** Damerau-Levenshtein distance, giving up early once it exceeds `max`. */
function distanceWithin(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false;
  const rows: number[][] = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    rows[i] = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, rows[i - 2][j - 2] + 1);
      }
      rows[i][j] = best;
    }
    if (Math.min(...rows[i]) > max) return false;
  }
  return rows[a.length][b.length] <= max;
}

/** Typo-tolerant word equality. Short words must match exactly. */
export function sameWord(typed: string, known: string): boolean {
  if (typed === known) return true;
  if (known.length < 5 || typed.length < 4) return false;
  if (typed[0] !== known[0] && known.length < 7) return false;
  return distanceWithin(typed, known, known.length >= 9 ? 2 : 1);
}

const FILIPINO = new Set(
  `ang ng mga sa po opo ba na pa ko ako mo ka kayo ninyo namin natin sya siya
  sila ito yan yun yung ung iyon paano pano san saan nasaan asan ano anu anong
  sino kailan kelan bakit magkano ilan alin pwede puwede pede kumuha kuha
  kailangan kelangan meron mayroon may wala walang hindi di oo gusto bayad
  magbayad magbabayad libre libreng tulong salamat kumusta kamusta kung kapag
  pag para lang naman din rin daw raw nga aq q nyo niyo dito dyan doon at o
  tungkol tanong numero gawin mag nag taga nakatira bukas sarado ngayon
  nanu nukarin makananu magkanu ninu kapilan ing king keng reng ku kaku`.split(
    /\s+/
  )
);
const ENGLISH = new Set(
  `the a an is are was were of to for in on and or what where when who how much
  many which can could do does did i my me you your we our need want get apply
  there about please have has with from this that it if any all happening
  should would will thanks thank hello tell show`.split(/\s+/)
);

/** Which language to answer in, from the words actually typed. */
export function detectLanguage(
  text: string,
  fallback: 'en' | 'fil' = 'en'
): ReplyLanguage {
  let filipino = 0;
  let english = 0;
  // "San" in a place name is not the Filipino "san" (where).
  const typed = words(text)
    .join(' ')
    .replace(
      /\bsan (?=(?:agustin|felipe|fernando|isidro|jose|juan|nicolas|pedro)\b)/g,
      ''
    );
  for (const word of typed.split(' ')) {
    if (FILIPINO.has(word)) filipino += 1;
    else if (ENGLISH.has(word)) english += 1;
  }
  if (filipino === 0 && english === 0) return fallback;
  if (filipino === 0) return 'en';
  if (english >= 3 && filipino === 1) return 'en';
  if (english >= 2 && english >= filipino) return 'taglish';
  return 'fil';
}

/** True when most letters are outside the Latin script. */
export function isUnsupportedScript(text: string): boolean {
  const letters = text.match(/\p{L}/gu) ?? [];
  const latin = text.match(/\p{Script=Latin}/gu) ?? [];
  return letters.length >= 3 && latin.length < letters.length / 2;
}
