/**
 * Finds structures by name — used by the Structures list and by links with ?q=… in the
 * address (the landing page search sends one).
 */
import { infoOf } from './data';
import { EYE_INFO } from './eyeInfo';
import { FOUNDATION_INFO } from './foundationInfo';
import { HEART_INFO } from './heartInfo';
import { normalizeName } from './nameMap';
import type { AnatomyRig } from './rig';
import { MODEL, type ModelId } from '../models';

export interface SearchResult {
  /** Everything worth listing for this search. */
  keys: string[];
  /** The one structure the search clearly means, if there is one. */
  top: string | null;
  /** Set when `top` was found through a part merged into it, e.g. "pons" in "Brainstem & spinal cord". */
  part: string | null;
}

const wordsOf = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

/** Every search word starts a word of the text — so "hyoid" finds the hyoid bone, not the thyroid. */
const matches = (text: string, q: string[]) => {
  const words = wordsOf(text);
  return q.every((w) => words.some((x) => x.startsWith(w)));
};

const hasWords = (text: string, q: string[]) => {
  const words = wordsOf(text);
  return q.every((w) => words.includes(w));
};

const startsWith = (text: string, q: string[]) => {
  const words = wordsOf(text);
  return q.every((w, i) => words[i] === w);
};

/** With more matches than this the search is a general word ("nerve"), so don't pick one. */
const MANY = 10;

/**
 * The only item, the exact name, or the only one whose name starts with the searched words. Whole words only:
 * "brain" should list the brainstem, not jump to it as if it were the answer.
 */
function clearWinner(keys: string[], q: string[]): string | null {
  const nameOf = (k: string) => infoOf(k).name;
  if (keys.length === 1) return hasWords(nameOf(keys[0]), q) ? keys[0] : null;
  const exact = keys.filter((k) => wordsOf(nameOf(k)).join(' ') === q.join(' '));
  if (exact.length === 1) return exact[0];
  if (keys.length > MANY) return null;
  const starting = keys.filter((k) => startsWith(nameOf(k), q));
  return starting.length === 1 ? starting[0] : null;
}

export function searchStructures(rig: AnatomyRig, query: string): SearchResult {
  const q = wordsOf(query);
  if (!q.length) return { keys: query.trim() ? [] : rig.keys, top: null, part: null };

  const nameOf = (k: string) => infoOf(k).name;
  const bySystem = rig.keys.filter((k) => matches(infoOf(k).sys, q));
  const plus = (keys: string[]) => [...new Set([...keys, ...bySystem])];

  // Parts of the model file that were merged into a bigger structure: part name → structure key.
  const short = q.join(' ');
  const parts = new Map<string, string>();
  for (const m of rig.meshes) {
    const part = normalizeName((m.userData.sourceName as string | undefined) ?? '');
    if (matches(part, q)) parts.set(part, m.userData.key as string);
  }
  const exactPart = [...parts].find(([part]) => wordsOf(part).join(' ') === short);

  // By name, or by the short key ("scm", "ica", "esophagus").
  const byName = rig.keys.filter((k) => k === short || matches(nameOf(k), q));
  if (byName.some((k) => startsWith(nameOf(k), q))) return { keys: plus(byName), top: clearWinner(byName, q), part: null };
  // "Frontal bone" is part of the cranium here; that beats "Sinus of frontal bone".
  if (exactPart) {
    const [part, key] = exactPart;
    return { keys: plus([key, ...byName]), top: key, part: byName.includes(key) ? null : part };
  }
  if (byName.length) return { keys: plus(byName), top: byName.includes(short) ? short : clearWinner(byName, q), part: null };

  if (parts.size) {
    const keys = [...new Set(parts.values())];
    const only = keys.length === 1 && [...parts.keys()].some((p) => hasWords(p, q));
    return { keys: plus(keys), top: only ? keys[0] : null, part: null };
  }
  if (bySystem.length) return { keys: bySystem, top: null, part: null };

  // Last resort: the middle of a word ("cleido").
  const loose = rig.keys.filter((k) => q.every((w) => nameOf(k).toLowerCase().includes(w)));
  return { keys: loose, top: null, part: null };
}

/** Another model that has a structure by this name — "orbital plate" is only in the eye model, for example. */
export function modelWith(query: string): ModelId | null {
  const q = wordsOf(query);
  if (!q.length) return null;
  const others: [ModelId, typeof EYE_INFO][] = [['eye', EYE_INFO], ['foundation', FOUNDATION_INFO], ['heart', HEART_INFO]];
  // Only the head model sends visitors on, so two models can never bounce a search between them.
  if (MODEL.id !== 'head-neck') return null;
  return others.find(([, info]) => Object.values(info).some((i) => matches(i.name, q)))?.[0] ?? null;
}
